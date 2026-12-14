//! loopwind-canvas.json: where each template sits on the canvas (in template pixels), its scrub
//! position, the props to render it with, and the camera. Cards are a list so their stacking order survives too.

use serde::{Deserialize, Serialize};
use std::path::Path;

#[derive(Serialize, Deserialize, Default)]
pub struct Store {
    #[serde(default)]
    pub camera: Camera,
    #[serde(default)]
    pub cards: Vec<CardPos>,
}

#[derive(Serialize, Deserialize, Clone, Copy)]
pub struct Camera {
    pub x: f64,
    pub y: f64,
    /// Terminal columns per template pixel
    pub zoom: f64,
}

impl Default for Camera {
    fn default() -> Self {
        Camera { x: -150.0, y: -300.0, zoom: 0.025 }
    }
}

#[derive(Serialize, Deserialize, Clone)]
pub struct CardPos {
    pub name: String,
    pub x: f64,
    pub y: f64,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub frame: Option<usize>,
    /// Props to render with; required props left out get example values
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub props: Option<serde_json::Value>,
}

pub fn load(path: &Path) -> Store {
    std::fs::read_to_string(path)
        .ok()
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or_default()
}

pub fn save(path: &Path, store: &Store) -> std::io::Result<()> {
    let tmp = path.with_extension("json.tmp");
    std::fs::write(&tmp, serde_json::to_string_pretty(store)? + "\n")?;
    std::fs::rename(tmp, path)
}
