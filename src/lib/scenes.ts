import { bezier, toEase, type Bezier, type CurveName } from './easing.js';
import React from 'react';
import type { CSSProperties } from 'react';

/**
 * Scenes: split a video into back-to-back scenes with transitions between them.
 *
 * Inside a scene, `tw`, `frame` and `progress` are scene-relative, so
 * `enter-fade-in/0/500` starts when the scene starts, not when the video starts.
 *
 *   return scenes([
 *     { duration: 2000, render: ({ tw }) => <Intro tw={tw} /> },
 *     { duration: 4000, transition: 'slide-left', render: ({ tw }) => <List tw={tw} /> },
 *   ], { transition: 'fade', transitionDuration: 500, loop: true });
 */

export type SceneTransition =
  | 'none'
  | 'fade'
  | 'slide-left'
  | 'slide-right'
  | 'slide-up'
  | 'slide-down'
  | 'push-left'
  | 'push-right'
  | 'push-up'
  | 'push-down'
  | 'zoom'
  | 'blur';

export interface SceneContext {
  /** tw() scoped to this scene: animation times count from the scene start */
  tw: (classes: string) => CSSProperties;
  /** Frame within this scene (0 at scene start) */
  frame: number;
  /** 0–1 through this scene */
  progress: number;
  /** Scene duration in ms */
  durationMs: number;
  /** Scene index */
  index: number;
  /** Smooth counter timed from the scene start: count(12400, { duration: 1500, suffix: '+' }) */
  count: (to: number, opts?: any) => any;
  /** Embedded video frame timed from the scene start: <img src={video('clip')} /> */
  video: (keyOrPath: string, opts?: any) => string;
  /** Animated pointer timed from the scene start: pointer([{ x, y }, { x, y, at: 1200, click: true }]) */
  pointer: (stops: any[], opts?: any) => any;
  /** Stagger-animate text timed from the scene start: split('Hello world', { by: 'chars', preset: 'blur' }) */
  split: (text: string, opts?: any) => any;
  /** Size text to fit a box, like the template's fit(); className animations are timed from the scene start */
  fit: (text: unknown, opts?: any) => any;
}

export interface Scene {
  /** Scene length in ms (includes the transition into the next scene) */
  duration: number;
  /** Transition INTO this scene (overrides the default) */
  transition?: SceneTransition;
  /** Transition length in ms (overrides the default) */
  transitionDuration?: number;
  /** How long morphs into this scene take in ms. Default: the transition duration (or 600 for `none`) */
  morphDuration?: number;
  /** Easing of the transition into this scene: a curve name ('house', 'settle', 'fade'…) or [x1, y1, x2, y2] */
  transitionEase?: Ease;
  /** Easing of morphs into this scene. Default: 'travel' */
  morphEase?: Ease;
  render: (ctx: SceneContext) => any;
}

export interface ScenesOptions {
  /** Default transition between scenes. Default: 'fade' */
  transition?: SceneTransition;
  /** Default transition length in ms. Default: 500 */
  transitionDuration?: number;
  /** Default morph length in ms. Default: each scene's transition duration */
  morphDuration?: number;
  /** Default transition easing. Default: a symmetric fade for fade/blur, 'travel' for pushes, and for slides
   *  and zoom 'through' on the outgoing scene and 'settle' on the incoming one */
  transitionEase?: Ease;
  /** Default morph easing. Default: 'travel' */
  morphEase?: Ease;
  /** Transition from the last scene back into the first for seamless loops. Default: false */
  loop?: boolean;
  /**
   * Shared background drawn once behind every scene (Tailwind classes, or a render function).
   * Keep scenes transparent and put the background here so exits can overlap the next scene.
   */
  background?: string | ((ctx: { tw: (classes: string) => CSSProperties; frame: number; progress: number }) => any);
}

/** Parse an animation time: 500, [500ms] or [0.5s] → ms */
function parseTime(value: string): number {
  if (value.startsWith('[') && value.endsWith(']')) {
    const inner = value.slice(1, -1);
    if (inner.endsWith('ms')) return parseFloat(inner.slice(0, -2));
    if (inner.endsWith('s')) return parseFloat(inner.slice(0, -1)) * 1000;
    return parseFloat(inner);
  }
  return parseFloat(value);
}

const TIMED_ANIMATION = /^(enter|exit|animate)-[\w-]+(?:-\[[^\]]*\])?\/(\[[\d.]+(?:ms|s)?\]|[\d.]+)\/(\[[\d.]+(?:ms|s)?\]|[\d.]+)$/;

const MORPH_CLASS = /^morph-(?:\[([^\]]+)\]|([\w-]+))$/;

/**
 * Morph names are stored on the style object under a symbol: object spread copies symbol keys,
 * so `{ ...tw('morph-[logo]'), width: 56 }` keeps its tag, while the renderer ignores them.
 */
export const MORPH_KEY = Symbol.for('loopwind.morph');

/** The morph name of a style object, if it has one */
/**
 * Scene-relative frame as a whole number. Scene offsets are in ms, so the frame count picks up
 * floating-point error (2.9999999 instead of 3); a plain floor would then repeat one frame and
 * skip the next, making frame-driven animation stall and jump.
 */
function wholeFrame(frame: number): number {
  return Math.floor(frame + 1e-6);
}

export function morphNameOf(style: any): string | undefined {
  return style && typeof style === 'object' ? style[MORPH_KEY] : undefined;
}

/** A laid-out box, in px from the top-left of the scenes area */
export interface MorphBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

// Text styles a morph snapshot must carry with it, since it's drawn outside its parents
const INHERITED_STYLES = [
  'color', 'fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'lineHeight', 'letterSpacing',
  'textAlign', 'textTransform', 'textDecoration', 'textShadow', 'whiteSpace', 'wordBreak', 'textWrap',
] as const;

/** createElement with children passed the way JSX does (separate args, so static children need no keys) */
function rebuild(node: any, props: any, children: any) {
  const nextProps = { ...props, key: node.key ?? undefined };
  delete nextProps.children;
  return Array.isArray(children)
    ? React.createElement(node.type, nextProps, ...children)
    : React.createElement(node.type, nextProps, children);
}

/** Expand function components and fragments into plain elements so they can be inspected */
function expand(node: any): any {
  if (node == null || typeof node !== 'object') return node;
  if (Array.isArray(node)) return node.map(expand);
  if (!React.isValidElement(node)) return node;
  const { type, props } = node as any;
  if (typeof type === 'function') return expand(type(props));
  if (type === React.Fragment) return expand(props.children);
  if (props.children === undefined) return node;
  return rebuild(node, props, expand(props.children));
}

interface Tagged {
  element: any;
  inherited: CSSProperties;
}

/** Find elements tagged with morph-* classes, with the text styles they inherit */
function collectMorphs(node: any, names: Map<object, string>, inherited: CSSProperties, out: Map<string, Tagged>) {
  if (node == null || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    node.forEach((child) => collectMorphs(child, names, inherited, out));
    return;
  }
  if (!React.isValidElement(node)) return;
  const props: any = (node as any).props;
  const style = props.style;
  const name = morphNameOf(style);
  if (name && !out.has(name)) out.set(name, { element: node, inherited });
  let next = inherited;
  if (style) {
    next = { ...inherited };
    for (const key of INHERITED_STYLES) if (style[key] !== undefined) (next as any)[key] = style[key];
  }
  collectMorphs(props.children, names, next, out);
}

/** Copy of a tree with the given morph elements made invisible (their space is kept) */
function hideMorphs(node: any, names: Map<object, string>, hidden: Set<string>): any {
  if (node == null || typeof node !== 'object') return node;
  if (Array.isArray(node)) return node.map((child) => hideMorphs(child, names, hidden));
  if (!React.isValidElement(node)) return node;
  const props: any = (node as any).props;
  const name = morphNameOf(props.style);
  const style = name && hidden.has(name) ? { ...props.style, opacity: 0 } : props.style;
  if (style === props.style && props.children === undefined) return node;
  return rebuild(node, { ...props, style }, hideMorphs(props.children, names, hidden));
}

/** A morph snapshot: the element drawn at its natural size, scaled and moved onto `box` */
function snapshot(tagged: Tagged, natural: MorphBox, box: MorphBox, opacity: number, key: string) {
  const { element, inherited } = tagged;
  const style: any = { ...(element.props.style || {}) };
  for (const k of Object.keys(style)) if (k.startsWith('margin') || k === 'position' || k === 'left' || k === 'top' || k === 'right' || k === 'bottom') delete style[k];
  const clone = React.createElement(element.type, {
    ...element.props,
    style: { ...style, width: natural.width, height: natural.height, flexShrink: 0 },
  });

  let sx = box.width / Math.max(natural.width, 1);
  let sy = box.height / Math.max(natural.height, 1);
  // When the aspect ratio changes (e.g. text re-wrapping), scale uniformly so text isn't stretched
  if (Math.abs(Math.log(sx / sy)) > 0.08) sx = sy;

  const x = box.left + box.width / 2 - natural.width / 2;
  const y = box.top + box.height / 2 - natural.height / 2;
  return React.createElement(
    'div',
    {
      key,
      style: {
        ...inherited,
        position: 'absolute',
        display: 'flex',
        // Whole pixels in left/top (layout snaps to them), the sub-pixel rest in the transform,
        // so slow morphs glide instead of stepping
        left: Math.floor(x),
        top: Math.floor(y),
        width: natural.width,
        height: natural.height,
        opacity,
        transform: `translate(${(x - Math.floor(x)).toFixed(3)}px, ${(y - Math.floor(y)).toFixed(3)}px) scaleX(${sx}) scaleY(${sy})`,
        transformOrigin: '50% 50%',
      } as CSSProperties,
    },
    clone
  );
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Tracks the scene's own animations while it renders */
interface SceneTracker {
  /** When the scene's last timed enter/exit animation ends (ms, scene time) */
  lastAnimationEnd: number;
  /** Whether the scene animates its own exit with exit-* classes */
  hasExit: boolean;
  /** When the scene's last exit-* animation ends (ms, scene time) */
  lastExitEnd: number;
}

interface ScenesRuntime {
  /**
   * Layout boxes of morph elements in a rendered snapshot, or undefined if not measured yet
   * (the renderer measures it and renders the frame again).
   */
  getBoxes?: (key: string, element: any, names: Map<object, string>) => Map<string, MorphBox> | undefined;
  /** Current time in ms */
  timeMs: number;
  fps: number;
  width: number;
  height: number;
  makeTw: (ctx: { frame: number; totalFrames: number; durationMs: number; progress: number }) => (classes: string) => CSSProperties;
  /** Smooth counter helper, evaluated at a given frame */
  count?: (to: number, opts?: any) => any;
  /** Video frame helper, evaluated at a given frame */
  video?: (keyOrPath: string, opts?: any) => string;
  /** Pointer helper, evaluated at a given frame */
  pointer?: (stops: any[], opts?: any) => any;
  /** Text splitter, evaluated at a given frame */
  split?: (text: string, opts?: any) => any;
  /** Makes fit() for a scene, given the scene's tw */
  makeFit?: (tw: (classes: string) => any) => (text: unknown, opts?: any) => any;
}

type Ease = CurveName | Bezier;
const FADE = bezier('fade');
/**
 * Default transition curves, per stageshow: across a cut the outgoing scene accelerates into it
 * ('through') and the incoming one arrives at speed and settles ('settle'). Pushes move both scenes
 * as one piece, so they share 'travel'; crossfades use a symmetric fade.
 */
function transitionCurves(type: SceneTransition, ease?: Ease): { in: (t: number) => number; out: (t: number) => number } {
  const custom = toEase(ease);
  if (custom) return { in: custom, out: custom };
  if (type === 'fade' || type === 'blur' || type === 'none') return { in: FADE, out: FADE };
  if (type.startsWith('push-')) return { in: bezier('travel'), out: bezier('travel') };
  return { in: bezier('settle'), out: bezier('through') };
}
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

/** Styles for the scene leaving (p: 0 → 1) */
function outgoingStyle(type: SceneTransition, p: number, w: number, h: number): CSSProperties {
  switch (type) {
    case 'none':
      return { opacity: p < 1 ? 1 : 0 };
    case 'fade':
    case 'slide-left':
    case 'slide-right':
    case 'slide-up':
    case 'slide-down':
      // Old scene fades out underneath the new one
      return { opacity: 1 - p };
    case 'push-left':
      return { transform: `translateX(${-p * w}px)` };
    case 'push-right':
      return { transform: `translateX(${p * w}px)` };
    case 'push-up':
      return { transform: `translateY(${-p * h}px)` };
    case 'push-down':
      return { transform: `translateY(${p * h}px)` };
    case 'zoom':
      return { opacity: 1 - p, transform: `scale(${1 + 0.08 * p})` };
    case 'blur':
      return { opacity: 1 - p, filter: `blur(${16 * p}px)` };
  }
}

/** Styles for the scene arriving (p: 0 → 1) */
function incomingStyle(type: SceneTransition, p: number, w: number, h: number): CSSProperties {
  const q = 1 - p;
  switch (type) {
    case 'none':
      return { opacity: p > 0 ? 1 : 0 };
    case 'fade':
      return { opacity: p };
    case 'slide-left':
    case 'push-left':
      return { transform: `translateX(${q * w}px)` };
    case 'slide-right':
    case 'push-right':
      return { transform: `translateX(${-q * w}px)` };
    case 'slide-up':
    case 'push-up':
      return { transform: `translateY(${q * h}px)` };
    case 'slide-down':
    case 'push-down':
      return { transform: `translateY(${-q * h}px)` };
    case 'zoom':
      return { opacity: p, transform: `scale(${0.92 + 0.08 * p})` };
    case 'blur':
      return { opacity: p, filter: `blur(${16 * q}px)` };
  }
}

export function createScenes(runtime: ScenesRuntime) {
  return function scenes(list: Scene[], options: ScenesOptions = {}) {
    if (!Array.isArray(list) || list.length === 0) return null;

    const defaultTransition = options.transition ?? 'fade';
    const defaultTransitionMs = options.transitionDuration ?? 500;
    const { timeMs, fps, width, height, makeTw } = runtime;

    // Scenes are back to back; scene i+1 starts `transitionDuration` before scene i ends,
    // so the two overlap during the transition.
    const starts: number[] = [];
    const transitions: { type: SceneTransition; ms: number; ease: { in: (t: number) => number; out: (t: number) => number } }[] = [];
    let cursor = 0;
    list.forEach((scene, i) => {
      const t = {
        type: scene.transition ?? defaultTransition,
        ms: scene.transition === 'none' ? 0 : scene.transitionDuration ?? defaultTransitionMs,
        ease: transitionCurves(scene.transition ?? defaultTransition, scene.transitionEase ?? options.transitionEase),
      };
      transitions.push(t);
      if (i > 0) cursor -= Math.min(t.ms, list[i - 1].duration);
      starts.push(cursor);
      cursor += scene.duration;
    });

    // Render a scene at a scene-relative time. The clock starts at 0 and keeps running past
    // `duration`, so exit animations can carry on into the next scene.
    const renderScene = (i: number, localMs: number) => {
      const scene = list[i];
      const durationMs = scene.duration;
      const sceneMs = Math.max(localMs, 0);
      const totalFrames = Math.max(1, (durationMs / 1000) * fps);
      const frame = (sceneMs / 1000) * fps;
      const progress = clamp01(sceneMs / durationMs);
      const baseTw = makeTw({ frame, totalFrames, durationMs, progress });
      const tracker: SceneTracker = { lastAnimationEnd: 0, hasExit: false, lastExitEnd: 0 };
      const morphNames = new Map<object, string>();
      const sceneTw = (classes: string) => {
        let morphName: string | undefined;
        const rest: string[] = [];
        for (const cls of String(classes || '').split(/\s+/)) {
          const morph = cls.match(MORPH_CLASS);
          if (morph) {
            morphName = morph[1] ?? morph[2];
            continue;
          }
          rest.push(cls);
          const m = cls.match(TIMED_ANIMATION);
          if (!m) continue;
          const animEnd = parseTime(m[2]) + parseTime(m[3]);
          tracker.lastAnimationEnd = Math.max(tracker.lastAnimationEnd, animEnd);
          if (m[1] === 'exit') {
            tracker.hasExit = true;
            tracker.lastExitEnd = Math.max(tracker.lastExitEnd, animEnd);
          }
        }
        // Always a fresh object, so it identifies this element
        const style: any = { ...baseTw(rest.join(' ')) };
        if (morphName) {
          style[MORPH_KEY] = morphName;
          morphNames.set(style, morphName);
        }
        return style;
      };
      const content = expand(scene.render({ tw: sceneTw, frame: wholeFrame(frame), progress, durationMs, index: i, count: (to: number, opts: any = {}) => runtime.count?.(to, { frame, ...opts }), video: (keyOrPath: string, opts: any = {}) => runtime.video?.(keyOrPath, { frame, ...opts }) ?? '', pointer: (stops: any[], opts: any = {}) => runtime.pointer?.(stops, { frame, ...opts }) ?? null, split: (text: string, opts: any = {}) => runtime.split?.(text, { frame, ...opts }) ?? null, fit: runtime.makeFit ? runtime.makeFit(sceneTw) : () => ({}) }));
      return { content, tracker, morphNames };
    };

    const layer = (key: string, content: any, style: CSSProperties) =>
      React.createElement(
        'div',
        {
          key,
          style: { position: 'absolute', top: 0, left: 0, width, height, display: 'flex', ...style } as CSSProperties,
        },
        content
      );

    // [sort order, element]: scenes in order; a scene running its own exit goes above the next one
    const layers: [number, any][] = [];
    const last = list.length - 1;
    const loopT = options.loop ? transitions[0] : null;
    const loopStart = loopT ? cursor - loopT.ms : Infinity;

    // Morphs: elements tagged morph-[name] in two consecutive scenes move from one to the other
    const morphPairs: { from: number; to: number; fromMs: number; toMs: number; start: number; ms: number }[] = [];
    for (let i = 1; i <= last; i++) {
      const ms = list[i].morphDuration ?? options.morphDuration ?? (transitions[i].ms || 600);
      morphPairs.push({ from: i - 1, to: i, fromMs: starts[i] - starts[i - 1], toMs: ms, start: starts[i], ms });
    }
    if (loopT && loopT.ms > 0 && last > 0) {
      // Back into the first scene, which restarts at 0 when the video loops
      morphPairs.push({ from: last, to: 0, fromMs: loopStart - starts[last], toMs: 0, start: loopStart, ms: cursor - loopStart });
    }

    const hiddenByScene = new Map<number, Set<string>>();
    let morphOverlay: any = null;
    const activePair = runtime.getBoxes ? morphPairs.find((m) => timeMs >= m.start && timeMs < m.start + m.ms) : undefined;
    if (activePair) {
      const a = renderScene(activePair.from, activePair.fromMs);
      const b = renderScene(activePair.to, activePair.toMs);
      const taggedA = new Map<string, Tagged>();
      const taggedB = new Map<string, Tagged>();
      collectMorphs(a.content, a.morphNames, {}, taggedA);
      collectMorphs(b.content, b.morphNames, {}, taggedB);
      const shared = [...taggedA.keys()].filter((name) => taggedB.has(name));
      if (shared.length > 0) {
        const boxesA = runtime.getBoxes!(`${activePair.from}@${activePair.fromMs}`, layer('measure', a.content, {}), a.morphNames);
        const boxesB = runtime.getBoxes!(`${activePair.to}@${activePair.toMs}`, layer('measure', b.content, {}), b.morphNames);
        if (boxesA && boxesB) {
          const morphEase = toEase(list[activePair.to].morphEase ?? options.morphEase) ?? bezier('travel');
          const e = morphEase(clamp01((timeMs - activePair.start) / activePair.ms));
          const names = shared.filter((name) => boxesA.has(name) && boxesB.has(name));
          const hidden = new Set(names);
          hiddenByScene.set(activePair.from, hidden);
          hiddenByScene.set(activePair.to, hidden);
          morphOverlay = layer(
            'morphs',
            names.flatMap((name) => {
              const from = boxesA.get(name)!;
              const to = boxesB.get(name)!;
              const box = {
                left: lerp(from.left, to.left, e),
                top: lerp(from.top, to.top, e),
                width: lerp(from.width, to.width, e),
                height: lerp(from.height, to.height, e),
              };
              // New snapshot fades in over the first half, old one fades out over the second
              return [
                snapshot(taggedA.get(name)!, from, box, 1 - clamp01((e - 0.5) * 2), `${name}-from`),
                snapshot(taggedB.get(name)!, to, box, clamp01(e * 2), `${name}-to`),
              ];
            }),
            {}
          );
        }
      }
    }

    for (let i = 0; i <= last; i++) {
      const start = starts[i];
      const end = start + list[i].duration;
      if (timeMs < start) continue;

      const localMs = timeMs - start;
      const rendered = renderScene(i, localMs);
      const { tracker } = rendered;
      const hidden = hiddenByScene.get(i);
      const content = hidden ? hideMorphs(rendered.content, rendered.morphNames, hidden) : rendered.content;

      if (timeMs >= end) {
        // Past its duration: the last scene holds (unless looping); others stay only while their exits run
        const holds = i === last && !options.loop;
        const exiting = tracker.hasExit && localMs < tracker.lastExitEnd;
        if (!holds && !exiting) continue;
      }

      let style: CSSProperties = {};

      // Transition in (not for the first scene)
      const tIn = transitions[i];
      if (i > 0 && tIn.ms > 0 && localMs < tIn.ms) {
        style = incomingStyle(tIn.type, tIn.ease.in(clamp01(localMs / tIn.ms)), width, height);
      }

      // Transition out (into the next scene, or back to the first when looping).
      // Scenes with their own exit-* animations handle their exit and are drawn on top instead.
      const next = i < last ? transitions[i + 1] : loopT;
      const outStart = i < last ? starts[i + 1] : loopStart;
      let order = i;
      if (next && timeMs >= outStart) {
        // A scene "runs its own exit" only if an exit-* animation is still going when the transition
        // starts. Exits that finished earlier (or exits on a single element) get the normal transition.
        const outStartLocal = outStart - start;
        const ownExit = tracker.hasExit && tracker.lastExitEnd > outStartLocal;
        if (ownExit) {
          // Drawn above the next scene while its exits play out; whatever is left fades away over the
          // last part of the exit, so opaque scene backgrounds never hard-cut.
          order = i + 1.5;
          const fadeMs = Math.max(1, Math.min(next.ms || 300, tracker.lastExitEnd - outStartLocal));
          const fadeStart = tracker.lastExitEnd - fadeMs;
          style = { ...style, opacity: 1 - FADE(clamp01((localMs - fadeStart) / fadeMs)) };
        } else if (next.ms > 0) {
          style = { ...style, ...outgoingStyle(next.type, next.ease.out(clamp01((timeMs - outStart) / next.ms)), width, height) };
        }
      }

      layers.push([order, layer(`scene-${i}`, content, style)]);
    }

    // Looping: bring the first scene (frozen at its start) back in over the last scene
    if (loopT && loopT.ms > 0 && timeMs >= loopStart) {
      const p = loopT.ease.in(clamp01((timeMs - loopStart) / loopT.ms));
      const first = renderScene(0, 0);
      const hidden = hiddenByScene.get(0);
      const content = hidden ? hideMorphs(first.content, first.morphNames, hidden) : first.content;
      layers.push([last + 1, layer('scene-loop', content, incomingStyle(loopT.type, p, width, height))]);
    }

    // Morphing elements fly above everything
    if (morphOverlay) layers.push([Infinity, morphOverlay]);

    layers.sort((a, b) => a[0] - b[0]);

    // Shared background behind every scene
    let background: any = null;
    if (options.background) {
      const bgTw = makeTw({ frame: (timeMs / 1000) * fps, totalFrames: Math.max(1, (cursor / 1000) * fps), durationMs: cursor, progress: clamp01(timeMs / cursor) });
      const bgContent =
        typeof options.background === 'function'
          ? options.background({ tw: bgTw, frame: wholeFrame((timeMs / 1000) * fps), progress: clamp01(timeMs / cursor) })
          : React.createElement('div', { style: { display: 'flex', width, height, ...bgTw(options.background) } as CSSProperties });
      background = layer('scenes-background', bgContent, {});
    }

    return React.createElement(
      'div',
      { style: { position: 'relative', display: 'flex', width, height, overflow: 'hidden' } as CSSProperties },
      ...(background ? [background] : []),
      ...layers.map(([, el]) => el)
    );
  };
}

/** Total length of a scene list in ms, accounting for overlapping transitions */
export function scenesDuration(list: Scene[], options: ScenesOptions = {}): number {
  const defaultMs = options.transitionDuration ?? 500;
  return list.reduce((total, scene, i) => {
    if (i === 0) return scene.duration;
    const ms = scene.transition === 'none' ? 0 : scene.transitionDuration ?? defaultMs;
    return total + scene.duration - Math.min(ms, list[i - 1].duration);
  }, 0);
}
