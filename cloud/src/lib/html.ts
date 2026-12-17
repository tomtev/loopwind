/** Tiny HTML templating for the dashboard: everything interpolated is escaped unless wrapped in raw(). */

export class Raw {
  constructor(public readonly value: string) {}
  toString() {
    return this.value;
  }
}
export const raw = (s: string) => new Raw(s);

export const esc = (s: unknown) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function piece(v: unknown): string {
  if (v === null || v === undefined || v === false) return '';
  if (v instanceof Raw) return v.value;
  if (Array.isArray(v)) return v.map(piece).join('');
  return esc(v);
}

export function html(strings: TemplateStringsArray, ...values: unknown[]): Raw {
  let out = strings[0];
  values.forEach((v, i) => {
    out += piece(v) + strings[i + 1];
  });
  return new Raw(out);
}

/**
 * Dashboard navigation without page reloads (like Hotwire Turbo): links and forms inside the team
 * dashboard fetch the next page and swap in its .shell, so work running in this tab (browser renders,
 * pollers) survives moving around. Anything else (sign-in, downloads, media, other sites) navigates
 * normally, and any failure falls back to a normal navigation.
 */
const NAV_SCRIPT = raw(`<script>
(() => {
  if (window.lwNavigate || !document.querySelector('.shell')) return;
  const SKIP = /^[/]platform[/](v|api|mcp|oauth|authorize|auth|login|logout|stripe)([/]|$)|[/]download$|[.]json$/;
  const handles = (url) => url.origin === location.origin && url.pathname.startsWith('/platform/') && !SKIP.test(url.pathname) && !url.pathname.endsWith('/');
  let seq = 0;

  // The dashboard replaces its shell on navigation. Resolve the current toggle each time.
  document.addEventListener('click', (event) => {
    const toggle = event.target.closest('.team-toggle');
    if (toggle) {
      toggle.setAttribute('aria-expanded', String(toggle.getAttribute('aria-expanded') !== 'true'));
    } else if (!event.target.closest('.side')) {
      document.querySelector('.team-toggle[aria-expanded="true"]')?.setAttribute('aria-expanded', 'false');
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const toggle = document.querySelector('.team-toggle[aria-expanded="true"]');
    if (toggle) {
      toggle.setAttribute('aria-expanded', 'false');
      toggle.focus();
    }
  });

  function runScripts(root) {
    root.querySelectorAll('script').forEach((old) => {
      const s = document.createElement('script');
      for (const a of old.attributes) s.setAttribute(a.name, a.value);
      s.textContent = old.textContent;
      old.replaceWith(s);
    });
  }

  async function navigate(href, { method = 'GET', body, replace = false, scroll = true } = {}) {
    const id = ++seq;
    document.documentElement.classList.add('lw-loading');
    let res;
    try {
      res = await fetch(href, { method, body, credentials: 'same-origin', headers: { 'x-lw-nav': '1' } });
    } catch { location.assign(href); return; }
    if (id !== seq) return; // a newer navigation won
    const finalUrl = new URL(res.url);
    const type = res.headers.get('content-type') || '';
    if (!type.includes('text/html') || !handles(finalUrl)) { location.assign(res.url); return; }
    const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
    const next = doc.querySelector('.shell');
    if (!next) { location.assign(res.url); return; }
    const url = finalUrl.pathname + finalUrl.search + (method === 'GET' ? new URL(href, location.href).hash : '');
    if (replace) history.replaceState({ lw: true }, '', url); else history.pushState({ lw: true }, '', url);
    document.title = doc.title;
    // Keep the sidebar's scroll position; swap everything else.
    const sideScroll = document.querySelector('.side')?.scrollTop ?? 0;
    document.querySelector('.shell').replaceWith(next);
    document.querySelector('.side') && (document.querySelector('.side').scrollTop = sideScroll);
    runScripts(next);
    document.documentElement.classList.remove('lw-loading');
    if (scroll) window.scrollTo(0, 0);
    window.dispatchEvent(new Event('lw:navigate'));
  }
  window.lwNavigate = (href, opts) => navigate(href, opts);

  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href]');
    if (!a || a.target || a.hasAttribute('download')) return;
    const url = new URL(a.href, location.href);
    if (!handles(url)) return;
    if (url.pathname === location.pathname && url.search === location.search && url.hash) return; // in-page anchor
    e.preventDefault();
    navigate(url.href);
  });

  document.addEventListener('submit', (e) => {
    if (e.defaultPrevented) return;
    const form = e.target;
    if (form.target || form.hasAttribute('data-reload')) return;
    const url = new URL(form.getAttribute('action') || location.href, location.href);
    if (!handles(url)) return;
    e.preventDefault();
    const method = (form.getAttribute('method') || 'get').toUpperCase();
    const data = new FormData(form, e.submitter);
    if (method === 'GET') {
      url.search = new URLSearchParams(data).toString();
      navigate(url.href);
    } else {
      navigate(url.href, { method, body: data });
    }
  });

  window.addEventListener('popstate', () => navigate(location.href, { replace: true, scroll: false }));
  history.replaceState({ lw: true }, '', location.href);
})();
</script>`);

export function page(body: Raw, opts: { title?: string; status?: number; headers?: HeadersInit } = {}): Response {
  const doc = html`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${opts.title ? `${opts.title} · ` : ''}loopwind</title>
<link rel="icon" href="/favicon.svg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>${raw(CSS)}</style>
</head>
<body>${body}${NAV_SCRIPT}</body>
</html>`;
  const headers = new Headers(opts.headers);
  headers.set('content-type', 'text/html; charset=utf-8');
  headers.set('x-frame-options', 'DENY');
  headers.set('referrer-policy', 'same-origin');
  return new Response(doc.value, { status: opts.status ?? 200, headers });
}

export const redirect = (to: string, headers?: HeadersInit) => {
  const h = new Headers(headers);
  h.set('location', to);
  return new Response(null, { status: 303, headers: h });
};

// Same mark as the website's Logo component.
export const logo = html`<a class="logo" href="/"><svg width="22" height="22" viewBox="0 0 100 100" fill="none"><path d="M50 15 C20 15, 10 45, 30 65 C45 80, 70 75, 75 55 C80 35, 60 25, 50 35 C40 45, 45 60, 55 60 C65 60, 70 50, 65 42" stroke="currentColor" stroke-width="8" stroke-linecap="round"/></svg>loopwind</a>`;

export function formatBytes(n: number | null | undefined): string {
  if (!n) return '—';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export function timeAgo(ms: number | null | undefined): string {
  if (!ms) return 'never';
  const s = Math.round((Date.now() - ms) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  return `${Math.round(s / 86400)}d ago`;
}

const CSS = `
:root{--bg:#0a0a0a;--fg:#ededed;--muted:#a1a1a1;--dim:#6b6b6b;--card:#111;--card2:#161616;--border:#262626;--accent:#6b7bff;--accent2:#4b5bf0;--ok:#34d399;--err:#f87171;color-scheme:dark}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--fg);font:14px/1.5 "Geist",ui-sans-serif,system-ui,-apple-system,sans-serif;-webkit-font-smoothing:antialiased;font-feature-settings:"rlig" 1,"calt" 1}
::selection{background:rgba(255,255,255,.18)}
a{color:inherit}
code,pre,.mono{font-family:"Geist Mono",ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12.5px}
pre{background:var(--card);border:1px solid var(--border);border-radius:10px;padding:12px 14px;overflow:auto;margin:0}
h1{font-size:22px;font-weight:600;letter-spacing:-.01em;margin:0 0 4px}
h2{font-size:15px;font-weight:600;margin:0 0 12px}
p{margin:0 0 12px}
.muted{color:var(--muted)}.dim{color:var(--dim)}.small{font-size:12.5px}
.shell{--header:64px;display:grid;grid-template-columns:288px minmax(0,1fr);grid-template-rows:var(--header) 1fr;min-height:100vh}
.site-header{grid-column:1/-1;display:flex;align-items:center;gap:40px;padding:0 36px;position:sticky;top:0;z-index:30;background:var(--bg);border-bottom:1px solid var(--border)}
.site-header .logo{padding:0;font-size:20px;letter-spacing:-.025em}
.site-header .logo svg{width:26px;height:26px}
.site-nav{display:flex;align-items:center;gap:28px}
.site-nav a{font-weight:500;color:var(--muted);text-decoration:none}
.site-nav a:hover,.site-nav a[aria-current]{color:var(--fg)}
.site-header .team-toggle{display:none}
.shell :target{scroll-margin-top:calc(var(--header) + 16px)}
.side{border-right:1px solid var(--border);padding:24px;display:flex;flex-direction:column;gap:20px;position:sticky;top:var(--header);height:calc(100dvh - var(--header));overflow-y:auto}
.main{padding:32px 40px 80px;max-width:1080px;width:100%;min-width:0}
.logo{display:flex;align-items:center;gap:8px;font-weight:600;font-size:18px;letter-spacing:-.01em;text-decoration:none;padding:0 12px}
.nav{display:flex;flex-direction:column;gap:2px}
.nav a{display:flex;align-items:center;gap:8px;padding:6px 12px;border-radius:7px;text-decoration:none;color:var(--muted)}
.nav a:hover{color:var(--fg);background:var(--card)}
.nav a.on{color:var(--fg);background:var(--card2);box-shadow:inset 0 0 0 1px var(--border)}
.nav a.sub{padding-left:26px;font-size:13px;position:relative}
.nav a.sub::before{content:'';position:absolute;left:14px;top:4px;bottom:4px;width:1px;background:var(--border)}
.nav-team{margin-top:auto}
.check{display:inline-flex;align-items:center;gap:6px;cursor:pointer;white-space:nowrap}
.check input{width:auto;margin:0}
.prompt-card .spread{flex-wrap:wrap}
.prompt-card details summary{cursor:pointer;color:var(--muted);font-size:12.5px;width:fit-content}
.prompt-card{border-color:rgb(245 158 11/.35);background:linear-gradient(180deg,rgb(245 158 11/.06),transparent 60%),var(--card)}
.agent-row{display:flex;flex-wrap:wrap;gap:8px 16px;color:var(--muted)}
.agent-chip{display:inline-flex;align-items:center;gap:6px;font-size:12.5px}
.agent-chip svg{width:15px;height:15px}
.lw-loading .main{opacity:.55;transition:opacity .15s .1s}
.team-picks{display:flex;flex-direction:column;border:1px solid var(--border);border-radius:14px;overflow:hidden}
.team-pick{display:flex;flex-direction:row;align-items:center;gap:12px;padding:12px 14px;cursor:pointer;color:var(--fg);transition:background .15s}
.team-pick+.team-pick{border-top:1px solid var(--border)}
.team-pick:hover{background:rgb(255 255 255/.03)}
.team-pick input{position:absolute;opacity:0;pointer-events:none}
.team-pick-name{display:flex;flex-direction:column;flex:1;min-width:0;line-height:1.3}
.team-check{flex:none;width:20px;height:20px;border-radius:6px;border:1.5px solid var(--border);display:grid;place-items:center;color:transparent;transition:all .15s}
.team-pick:has(input:checked){background:rgb(91 108 255/.08)}
.team-pick:has(input:checked) .team-check{background:#5b6cff;border-color:#5b6cff;color:#fff}
.team-pick:has(input:focus-visible) .team-check{outline:2px solid #6b7bff;outline-offset:2px}
.media-field{display:flex;align-items:center;gap:8px;border-radius:10px;transition:box-shadow .15s}
.media-field input[name]{flex:1;min-width:0}
.media-field.drop{box-shadow:0 0 0 2px #6b7bff}
.media-field.err input[name]{border-color:var(--err)}
.media-thumb{flex:none;width:38px;height:38px;border-radius:8px;border:1px solid var(--border);background-color:#111;background-position:center;background-size:cover;background-repeat:no-repeat;display:grid;place-items:center;color:var(--muted);font-size:12px}
.theme-chips{display:inline-flex;align-items:center}
.theme-chip{width:20px;height:20px;border-radius:50%;background:var(--c);border:2px solid var(--card);box-shadow:0 0 0 1px rgb(255 255 255/.14);margin-left:-5px}
.theme-chip:first-child{margin-left:0}
.theme[open] .theme-chips{display:none}
.theme-colors{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:6px 16px}
.theme-row{display:flex;align-items:center;gap:8px}
.theme-row input[type=color]{width:36px;height:32px;padding:2px;flex:none}
.theme-name{flex:1;min-width:0;font-size:12.5px;overflow:hidden;text-overflow:ellipsis}
.theme-font{border:1px solid var(--border);border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:8px;margin-bottom:8px}
.theme-files{display:flex;flex-direction:column;gap:6px}
/* Color field (lib/color-picker.ts) */
.cp{display:inline-flex;align-items:center;gap:6px;min-width:0}
.cp-swatch{display:inline-block;box-sizing:border-box;flex:none;width:32px;height:32px;border-radius:8px;border:1px solid var(--border);cursor:pointer;padding:0;
  background:linear-gradient(var(--c),var(--c)),repeating-conic-gradient(#3f3f46 0 25%,#27272a 0 50%) 0 0/10px 10px}
.cp-swatch:focus-visible{outline:2px solid #6b7bff;outline-offset:2px}
.cp-hex{width:96px;font-size:12.5px}
.cp-pop{position:fixed;z-index:100;width:240px;padding:12px;border-radius:12px;background:var(--card);border:1px solid var(--border);
  box-shadow:0 12px 40px rgb(0 0 0/.5);display:flex;flex-direction:column;gap:10px}
.cp-pop[hidden]{display:none}
.cp-sv{position:relative;height:150px;border-radius:8px;cursor:crosshair;touch-action:none;
  background:linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,hsl(var(--h) 100% 50%))}
.cp-sv i,.cp-hue i{position:absolute;width:14px;height:14px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px rgb(0 0 0/.4);transform:translate(-50%,-50%);pointer-events:none}
.cp-hue{position:relative;height:12px;border-radius:6px;cursor:pointer;touch-action:none;
  background:linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)}
.cp-hue i{top:50%}
.cp-presets{display:grid;grid-template-columns:repeat(11,1fr);gap:4px}
.cp-presets button{aspect-ratio:1;border-radius:5px;border:1px solid rgb(255 255 255/.12);cursor:pointer;padding:0}
.cp-row{display:flex;align-items:center;gap:6px}
.cp-row input{flex:1;min-width:0;font-size:12.5px}
.badge{display:inline-flex;align-items:center;gap:6px;font-size:11.5px;color:var(--fg);background:var(--card2);border:1px solid var(--border);border-radius:999px;padding:1px 8px 1px 6px}
.badge[hidden]{display:none}
.spinner{flex:none;box-sizing:border-box;width:10px;height:10px;border-radius:50%;border:2px solid rgb(245 158 11/.25);border-top-color:#6b7bff;animation:lw-spin .8s linear infinite}
@keyframes lw-spin{to{transform:rotate(360deg)}}
.job-card{padding:10px;display:flex;gap:14px;align-items:center}
.job-thumb{flex:0 0 128px;aspect-ratio:16/10;border-radius:8px;overflow:hidden;background:var(--card2);border:1px solid var(--border);display:flex;align-items:center;justify-content:center;text-decoration:none}
.job-thumb img,.job-thumb video{width:100%;height:100%;object-fit:contain;display:block}
.job-body{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}
.job-card .job{flex:1;padding:0}
.job-card .job:hover{background:none}
.jobs{display:flex;flex-direction:column;gap:4px}
.jobs .label{font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--dim);padding:0 12px 2px}
.job{display:flex;flex-direction:column;gap:5px;padding:7px 12px;border-radius:7px;text-decoration:none;color:var(--muted);font-size:12.5px}
.job:hover{background:var(--card)}
.job-name{color:var(--fg);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.job-stage{font-size:11.5px;white-space:nowrap}
.job-failed .job-stage{color:#f87171}
.job-cancelled .job-name{color:var(--muted)}
.bar{display:block;height:4px;border-radius:4px;background:var(--card2);overflow:hidden}
.bar>span{display:block;height:100%;background:linear-gradient(90deg,#6b7bff,#4b5bf0);border-radius:4px;transition:width .6s ease}
.job-queued .bar>span{width:30%!important;animation:lw-indet 1.2s ease-in-out infinite}
.job-done .bar>span{background:#34d399}
.job-failed .bar>span,.job-cancelled .bar>span{width:0!important}
@keyframes lw-indet{0%{transform:translateX(-100%)}100%{transform:translateX(340%)}}
.nav .label{font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--dim);padding:10px 12px 4px}
.history-row{padding:7px 0;border-top:1px solid var(--border);display:flex;flex-direction:column;gap:2px}
.history-row:first-of-type{border-top:0}
.history-row.on .mono:first-child{color:var(--fg)}
.props-line{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;font-size:11.5px}
.team-switch{position:relative}
.avatar{flex:none;display:inline-grid;place-items:center;width:var(--s,22px);height:var(--s,22px);border-radius:calc(var(--s,22px) * .3);background:var(--av);color:#fff;font-weight:600;font-size:calc(var(--s,22px) * .48);line-height:1;text-shadow:0 1px 1px rgb(0 0 0/.25);box-shadow:inset 0 0 0 1px rgb(255 255 255/.12)}
.team-switch summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--border);border-radius:10px;background:var(--card);color:var(--fg)}
.team-switch summary::-webkit-details-marker{display:none}
.team-switch summary:hover,.team-switch[open] summary{background:var(--card2)}
.team-switch .team-name{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500}
.team-switch summary svg{color:var(--muted);flex-shrink:0}
.team-menu{position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:20;display:flex;flex-direction:column;gap:2px;padding:4px;border:1px solid var(--border);border-radius:10px;background:var(--card);box-shadow:0 12px 32px rgb(0 0 0/.45)}
.team-menu a{padding:6px 8px;border-radius:6px;text-decoration:none;color:var(--muted);display:flex;justify-content:space-between;gap:6px}
.team-menu a:hover{background:var(--card2);color:var(--fg)}
.team-menu a.on{color:var(--fg)}
.user-name{min-width:0;max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.user{margin-left:auto;min-width:0;display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--muted)}
.user img{width:24px;height:24px;border-radius:50%}
.head{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;margin-bottom:24px}
.card{background:var(--card);border:1px solid var(--border);border-radius:12px;padding:18px}
.grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(260px,1fr))}
.stack{display:flex;flex-direction:column;gap:16px}
.row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.spread{display:flex;align-items:center;justify-content:space-between;gap:10px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:32px;padding:0 13px;border-radius:999px;border:1px solid var(--border);background:var(--card2);color:var(--fg);font:inherit;font-weight:500;cursor:pointer;text-decoration:none;white-space:nowrap}
.btn:hover{border-color:#3a3a3a}
.btn.primary{background:#5b6cff;color:#fff;border-color:#5b6cff}
.btn.warm{background:linear-gradient(145deg,var(--accent),var(--accent2));color:#fff;border:0}
.btn.ghost{background:transparent}
.btn.danger{color:var(--err)}
.btn.sm{height:26px;padding:0 10px;font-size:12.5px}
input,select,textarea{width:100%;background:var(--bg);border:1px solid var(--border);border-radius:8px;color:var(--fg);font:inherit;padding:7px 10px}
textarea{font-family:ui-monospace,Menlo,monospace;font-size:12.5px;min-height:70px;resize:vertical}
input[type=color]{padding:2px;height:34px;width:52px}
input[type=checkbox]{width:auto}
input:focus,select:focus,textarea:focus{outline:2px solid rgb(91 108 255/.4);border-color:#3a44a0}
label{display:flex;flex-direction:column;gap:5px;font-size:12.5px;color:var(--muted)}
label .hint{color:var(--dim);font-family:ui-monospace,Menlo,monospace;font-size:11px}
form.inline{display:flex;gap:8px;align-items:flex-end}
table{width:100%;border-collapse:collapse}
th{text-align:left;font-weight:500;color:var(--dim);font-size:12px;padding:8px 10px;border-bottom:1px solid var(--border)}
td{padding:10px;border-bottom:1px solid var(--border);vertical-align:middle}
.pill{display:inline-flex;align-items:center;height:20px;padding:0 8px;border-radius:999px;font-size:11px;font-weight:500;border:1px solid var(--border);color:var(--muted)}
.pill.ok{color:var(--ok);border-color:rgb(52 211 153/.3);background:rgb(52 211 153/.08)}
.pill.warm{color:var(--accent);border-color:rgb(91 108 255/.35);background:rgb(91 108 255/.1)}
.notice{border:1px solid rgb(91 108 255/.35);background:rgb(91 108 255/.08);border-radius:10px;padding:12px 14px;margin-bottom:18px}
.notice.err{border-color:rgb(248 113 113/.35);background:rgb(248 113 113/.07)}
.secret{display:flex;gap:8px;align-items:center}
.secret code{flex:1;background:var(--bg);border:1px solid var(--border);border-radius:8px;padding:8px 10px;overflow:auto;white-space:nowrap}
.meter{height:6px;border-radius:99px;background:var(--card2);overflow:hidden;margin:8px 0 4px}
.meter i{display:block;height:100%;background:linear-gradient(90deg,var(--accent),var(--accent2))}
.stat{font-size:24px;font-weight:600;letter-spacing:-.02em}
.media{background:#000;border-radius:8px;overflow:hidden;aspect-ratio:16/9;display:flex;align-items:center;justify-content:center}
.media img,.media video{width:100%;height:100%;object-fit:contain;display:block}
.tpl{display:flex;flex-direction:column;gap:10px;text-decoration:none}
.tpl:hover{border-color:#3a3a3a}
.thumbs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.thumb{aspect-ratio:16/10;border-radius:8px;overflow:hidden;background:var(--card2);border:1px solid var(--border);display:flex;align-items:center;justify-content:center;text-align:center;padding:0}
.thumb img,.thumb video{width:100%;height:100%;object-fit:contain;display:block}
.thumb.empty{grid-column:1/-1}
.props-form{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}
.props-form .wide{grid-column:1/-1}
.list-field{display:flex;flex-direction:column;gap:8px}
.list-items{display:flex;flex-direction:column;gap:10px}
.list-item{border:1px solid var(--border);border-radius:10px;padding:10px 12px 12px;background:rgb(255 255 255/.02)}
.list-item-head{display:flex;align-items:center;margin-bottom:8px}
.list-n{font-family:ui-monospace,Menlo,monospace;font-size:11px;color:var(--dim)}
.btn-icon{background:none;border:1px solid var(--border);border-radius:6px;color:var(--dim);width:26px;height:24px;padding:0;cursor:pointer;font-size:12px;line-height:1}
.btn-icon:hover:not(:disabled){color:var(--fg);border-color:var(--dim)}
.btn-icon:disabled,[data-list-add]:disabled{opacity:.35;cursor:default}
.list-field>[data-list-add]{align-self:flex-start}
.split{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:20px;align-items:start}
/* Template editor: the Render bar follows the window; a fade above it says more fields are below */
.render-bar{position:sticky;bottom:0;z-index:5;background:var(--card);margin:0 -18px -18px;padding:12px 18px 18px;border-radius:0 0 12px 12px}
.render-bar::before{content:'';position:absolute;left:0;right:0;bottom:100%;height:48px;background:linear-gradient(to bottom,transparent,var(--card));pointer-events:none;opacity:0;transition:opacity .2s}
.render-bar.stuck{border-top:1px solid var(--border)}
.render-bar.stuck::before{opacity:1}
.render-bar-end{position:absolute;left:0;right:0;bottom:0;height:1px;pointer-events:none}
.card:has(> .render-bar){position:relative}
/* Template editor: the preview, progress and history follow long props forms */
.preview-col{position:sticky;top:calc(var(--header) + 24px);max-height:calc(100vh - var(--header) - 48px);overflow-y:auto;scrollbar-width:thin}
/* The preview keeps its size (the template's own shape, at most 62% of the screen tall); the history scrolls in the space left. */
.preview-col>*{flex-shrink:0}
.preview-col>.media{max-height:62vh;align-self:center;width:100%;max-width:calc(62vh * var(--ar, 16/9))}
.preview-col>.history{flex-shrink:1;min-height:180px;display:flex;flex-direction:column}
.history-list{overflow-y:auto;min-height:0;scrollbar-width:thin;margin-right:-6px;padding-right:6px}
.use-props{flex:none;white-space:nowrap}
.center{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px}
.auth{width:100%;max-width:380px;display:flex;flex-direction:column;gap:16px}
.auth .logo{padding:0;margin-bottom:8px}
.tabs{display:flex;gap:4px;border-bottom:1px solid var(--border);margin-bottom:20px}
.tabs a{padding:8px 12px;text-decoration:none;color:var(--muted);border-bottom:2px solid transparent;margin-bottom:-1px}
.tabs a.on{color:var(--fg);border-color:var(--accent)}
@media (max-width:820px){
  .shell{--header:100px;grid-template-columns:minmax(0,1fr);grid-template-rows:var(--header) 1fr}
  .site-header{display:grid;grid-template-columns:1fr auto auto;grid-template-rows:56px 44px;gap:0 8px;padding:0 16px}
  .site-header .logo{font-size:18px;gap:5px}
  .site-header .team-toggle{display:inline-flex;padding:0 10px}
  .site-nav{grid-row:2;grid-column:1/-1;justify-content:space-between;gap:6px;font-size:clamp(12px,3.6vw,14px);white-space:nowrap}
  .user-name,.user img{display:none}
  .side{display:none;position:fixed;inset:var(--header) 0 auto;z-index:25;background:var(--bg);overscroll-behavior:contain;height:auto;max-height:calc(100dvh - var(--header));border-right:none;border-bottom:1px solid var(--border);padding:16px;gap:12px}
  .site-header:has(.team-toggle[aria-expanded=true]) + .side{display:flex}
  .main{padding:24px 18px}
  .preview-col{position:static;max-height:none}
  .split{grid-template-columns:1fr}
}
`;

/** Colors for team avatars: picked from the team id, so a team always gets the same one. */
const AVATAR_COLORS = [
  ['#f59e0b', '#ea580c'], ['#f43f5e', '#be123c'], ['#8b5cf6', '#6d28d9'], ['#3b82f6', '#1d4ed8'], ['#06b6d4', '#0e7490'],
  ['#10b981', '#047857'], ['#84cc16', '#4d7c0f'], ['#ec4899', '#be185d'], ['#6366f1', '#4338ca'], ['#14b8a6', '#0f766e'],
];

/** A small square with the team's initial on its color. */
export function teamAvatar(team: { id: string; name: string }, size = 22): Raw {
  let h = 0;
  for (const ch of team.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const [a, b] = AVATAR_COLORS[h % AVATAR_COLORS.length];
  const initial = (team.name.trim()[0] ?? '?').toUpperCase();
  return html`<span class="avatar" style="--s:${size}px;--av:linear-gradient(145deg,${a},${b})" aria-hidden="true">${initial}</span>`;
}
