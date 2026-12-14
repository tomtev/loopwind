//! A pool of Node render workers (worker.mjs). Jobs wait in one shared queue; a newer frame request
//! for a card replaces its older one still waiting, so scrubbing never builds a backlog.

use std::collections::{HashMap, HashSet, VecDeque};
use std::io::{BufRead, BufReader, Write};
use std::path::Path;
use std::process::{Child, ChildStdin, ChildStdout, Command, Stdio};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::mpsc::Sender;
use std::sync::{Arc, Condvar, Mutex};
use std::thread;

use serde_json::{json, Value};

#[derive(Clone, Debug)]
pub struct Meta {
    pub video: bool,
    pub width: u32,
    pub height: u32,
    pub fps: f64,
    pub frames: usize,
}

#[derive(Clone)]
pub struct Image {
    pub width: u32,
    pub height: u32,
    /// The PNG in base64, sent to the terminal as it is
    pub png: std::sync::Arc<String>,
    /// Unique per image received, so the terminal is sent each one once
    pub serial: u64,
}

static SERIAL: AtomicU64 = AtomicU64::new(1);

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum JobKind {
    Meta,
    /// The template's prop fields and current values, for the props editor
    Props,
    Frame { frame: usize, width: u32 },
}

#[derive(Clone, Debug)]
pub struct Job {
    pub card: String,
    /// The card's version when asked: bumped when its file changes, so stale results are dropped
    pub version: u64,
    pub kind: JobKind,
    pub props: Option<Value>,
    /// A frame wanted soon (video playback), not now: kept alongside the card's other frame jobs
    pub prefetch: bool,
}

pub enum Reply {
    Meta(Job, Result<Meta, String>),
    Props(Job, Result<Value, String>),
    Frame(Job, Result<Image, String>),
}

#[derive(Default)]
struct QueueState {
    jobs: VecDeque<Job>,
    closed: bool,
    /// Workers that have rendered a frame of each template. A worker's first frame of a template
    /// is slow (~2s: it loads the template's fonts, images and video clips), later ones take
    /// milliseconds, so a template's frames go to workers that have it loaded.
    warm: HashMap<String, HashSet<usize>>,
    /// (template, worker) warm-ups started, so each worker warms up once per template
    warming: HashSet<(String, usize)>,
}

impl QueueState {
    /// The next job for worker `w`, and whether it is a warm-up (rendered and thrown away). Frames go
    /// to workers that have the template loaded (any worker while none has). An idle worker without
    /// it warms up on a waiting frame's template, without taking that frame, so it can join after.
    fn pick(&mut self, w: usize) -> Option<(Job, bool)> {
        let fits = |j: &Job| {
            !matches!(j.kind, JobKind::Frame { .. }) || self.warm.get(&j.card).map_or(true, |s| s.is_empty() || s.contains(&w))
        };
        if let Some(i) = self.jobs.iter().position(fits) {
            return self.jobs.remove(i).map(|j| (j, false));
        }
        let j = self.jobs.iter().find(|j| matches!(j.kind, JobKind::Frame { .. }) && !self.warming.contains(&(j.card.clone(), w)))?.clone();
        self.warming.insert((j.card.clone(), w));
        Some((j, true))
    }
}

pub struct Pool {
    queue: Arc<(Mutex<QueueState>, Condvar)>,
    /// Bumped when templates change on disk: each worker forgets its compiled templates before its next job
    generation: Arc<AtomicU64>,
    children: Vec<Child>,
}

impl Pool {
    pub fn start(count: usize, worker: &Path, dist: &Path, loopwind_dir: &Path, tx: Sender<crate::Msg>) -> anyhow::Result<Pool> {
        let queue = Arc::new((Mutex::new(QueueState::default()), Condvar::new()));
        let generation = Arc::new(AtomicU64::new(0));
        let mut children = Vec::new();
        for index in 0..count.max(1) {
            let mut child = Command::new("node")
                .arg(worker)
                .arg(dist)
                .arg(loopwind_dir)
                .stdin(Stdio::piped())
                .stdout(Stdio::piped())
                .stderr(Stdio::null())
                .spawn()
                .map_err(|e| anyhow::anyhow!("could not start node ({e}): loopwind canvas needs Node.js"))?;
            let stdin = child.stdin.take().unwrap();
            let stdout = BufReader::new(child.stdout.take().unwrap());
            let (q, g, tx) = (queue.clone(), generation.clone(), tx.clone());
            thread::spawn(move || run_worker(index, stdin, stdout, q, g, tx));
            children.push(child);
        }
        Ok(Pool { queue, generation, children })
    }

    /// Queue a job. It replaces a waiting job of the same kind for the same card, so scrubbing never
    /// builds a backlog; prefetch jobs (the next frames of a playing video) queue up in order instead.
    pub fn push(&self, job: Job, urgent: bool) {
        let (lock, cvar) = &*self.queue;
        let mut st = lock.lock().unwrap();
        if !job.prefetch {
            let same = |j: &Job| j.card == job.card && !j.prefetch && std::mem::discriminant(&j.kind) == std::mem::discriminant(&job.kind);
            st.jobs.retain(|j| !same(j));
        }
        if urgent {
            st.jobs.push_front(job);
        } else {
            st.jobs.push_back(job);
        }
        cvar.notify_all(); // the job may suit only some workers
    }

    /// Drop waiting frame jobs for cards that are no longer wanted
    pub fn retain(&self, keep: impl Fn(&Job) -> bool) {
        self.queue.0.lock().unwrap().jobs.retain(|j| keep(j));
    }

    pub fn reload(&self) {
        let mut st = self.queue.0.lock().unwrap();
        st.warm.clear();
        st.warming.clear();
        self.generation.fetch_add(1, Ordering::SeqCst);
    }
}

impl Drop for Pool {
    fn drop(&mut self) {
        self.queue.0.lock().unwrap().closed = true;
        self.queue.1.notify_all();
        for c in &mut self.children {
            let _ = c.kill();
        }
    }
}

fn run_worker(
    index: usize,
    mut stdin: ChildStdin,
    mut stdout: BufReader<ChildStdout>,
    queue: Arc<(Mutex<QueueState>, Condvar)>,
    generation: Arc<AtomicU64>,
    tx: Sender<crate::Msg>,
) {
    let mut seen_gen = 0u64;
    let mut id = 0u64;
    let mut call = |stdin: &mut ChildStdin, stdout: &mut BufReader<ChildStdout>, mut req: Value| -> Result<Value, String> {
        id += 1;
        req["id"] = json!(id);
        writeln!(stdin, "{req}").map_err(|e| format!("worker stopped: {e}"))?;
        let mut line = String::new();
        if stdout.read_line(&mut line).map_err(|e| e.to_string())? == 0 {
            return Err("worker stopped".into());
        }
        let v: Value = serde_json::from_str(&line).map_err(|e| e.to_string())?;
        if v["ok"].as_bool() == Some(true) {
            Ok(v)
        } else {
            Err(v["error"].as_str().unwrap_or("render failed").to_string())
        }
    };

    loop {
        let (job, warmup) = {
            let (lock, cvar) = &*queue;
            let mut st = lock.lock().unwrap();
            loop {
                if st.closed {
                    return;
                }
                if let Some(j) = st.pick(index) {
                    break j;
                }
                st = cvar.wait(st).unwrap();
            }
        };

        let g = generation.load(Ordering::SeqCst);
        if g != seen_gen {
            let _ = call(&mut stdin, &mut stdout, json!({ "cmd": "reload" }));
            seen_gen = g;
        }

        let reply = match job.kind {
            JobKind::Meta => {
                let r = call(&mut stdin, &mut stdout, json!({ "cmd": "meta", "template": job.card })).map(|v| Meta {
                    video: v["type"] == "video",
                    width: v["width"].as_u64().unwrap_or(1200) as u32,
                    height: v["height"].as_u64().unwrap_or(630) as u32,
                    fps: v["fps"].as_f64().unwrap_or(30.0),
                    frames: v["frames"].as_u64().unwrap_or(1).max(1) as usize,
                });
                Reply::Meta(job, r)
            }
            JobKind::Props => {
                let r = call(&mut stdin, &mut stdout, json!({ "cmd": "props", "template": job.card, "props": job.props.clone().unwrap_or(json!({})) }));
                Reply::Props(job, r)
            }
            JobKind::Frame { frame, width } => {
                let r = call(&mut stdin, &mut stdout, json!({ "cmd": "frame", "template": job.card, "frame": frame, "width": width, "props": job.props.clone().unwrap_or(json!({})) }))
                    .and_then(|v| {
                        let w = v["width"].as_u64().unwrap_or(0) as u32;
                        let h = v["height"].as_u64().unwrap_or(0) as u32;
                        let serial = SERIAL.fetch_add(1, Ordering::Relaxed);
                        let png = v["png"].as_str().unwrap_or("").to_string();
                        if w == 0 || h == 0 || png.is_empty() {
                            return Err("empty frame".into());
                        }
                        Ok(Image { width: w, height: h, png: std::sync::Arc::new(png), serial })
                    });
                Reply::Frame(job, r)
            }
        };
        if let Reply::Frame(j, Ok(_)) = &reply {
            let (lock, cvar) = &*queue;
            lock.lock().unwrap().warm.entry(j.card.clone()).or_default().insert(index);
            cvar.notify_all(); // jobs held for workers with this template loaded can come here now
        }
        if warmup {
            continue;
        }
        let stopped = matches!(&reply, Reply::Meta(_, Err(e)) | Reply::Frame(_, Err(e)) | Reply::Props(_, Err(e)) if e.starts_with("worker stopped"));
        if tx.send(crate::Msg::Reply(reply)).is_err() || stopped {
            return;
        }
    }
}
