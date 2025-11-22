/**
 * Text along path helpers for video animations
 * Returns JSX elements with text characters positioned along paths
 */
import React from 'react';
import type { PathPoint } from './path-helpers.js';

interface Point {
  x: number;
  y: number;
}

interface TextPathOptions {
  fontSize?: string;
  fontWeight?: string;
  color?: string;
  letterSpacing?: number;
  [key: string]: any;
}

/**
 * Render text along any path using a path follower function
 * @param text The text string to render
 * @param pathFollower Function that takes progress (0-1) and returns {x, y, angle}
 * @param options Style options (fontSize, fontWeight, color, etc.)
 * @param tw Tailwind function from template props
 * @returns Array of positioned character elements
 */
export function onPath(
  text: string,
  pathFollower: (t: number) => PathPoint,
  options: TextPathOptions = {},
  tw: (classes: string) => any
) {
  const chars = text.split('');
  const letterSpacing = options.letterSpacing || 0;
  const totalChars = chars.length;
  const charSpacing = totalChars > 1 ? (1 - letterSpacing * (totalChars - 1)) / (totalChars - 1) : 1;

  // Build Tailwind classes from options
  const classes: string[] = [];
  if (options.fontSize) classes.push(`text-${options.fontSize}`);
  if (options.fontWeight) classes.push(`font-${options.fontWeight}`);
  if (options.color) classes.push(`text-${options.color}`);

  const twStyles = classes.length > 0 ? tw(classes.join(' ')) : {};

  return chars.map((char, i) => {
    const t = i * charSpacing + i * letterSpacing;
    const pos = pathFollower(t);

    return (
      <div
        key={i}
        style={{
          display: 'flex',
          position: 'absolute',
          left: pos.x,
          top: pos.y,
          transform: `translate(-50%, -50%) rotate(${pos.angle}deg)`,
          ...twStyles,
          ...options.style,
        }}
      >
        {char}
      </div>
    );
  });
}

/**
 * Render text along a circle
 * @param text The text to render
 * @param cx Center X
 * @param cy Center Y
 * @param radius Circle radius
 * @param offset Rotation offset (0-1)
 * @param pathHelpers Path helpers from template props
 * @param options Style options
 * @param tw Tailwind function
 */
export function onCircle(
  text: string,
  cx: number,
  cy: number,
  radius: number,
  offset: number,
  pathHelpers: any,
  options: TextPathOptions,
  tw: (classes: string) => any
) {
  return onPath(
    text,
    (t) => pathHelpers.followCircle(cx, cy, radius, (t + offset) % 1),
    options,
    tw
  );
}

/**
 * Render text along a quadratic Bezier curve
 */
export function onQuadratic(
  text: string,
  p0: Point,
  p1: Point,
  p2: Point,
  pathHelpers: any,
  options: TextPathOptions,
  tw: (classes: string) => any
) {
  return onPath(
    text,
    (t) => pathHelpers.followQuadratic(p0, p1, p2, t),
    options,
    tw
  );
}

/**
 * Render text along a cubic Bezier curve
 */
export function onCubic(
  text: string,
  p0: Point,
  p1: Point,
  p2: Point,
  p3: Point,
  pathHelpers: any,
  options: TextPathOptions,
  tw: (classes: string) => any
) {
  return onPath(
    text,
    (t) => pathHelpers.followCubic(p0, p1, p2, p3, t),
    options,
    tw
  );
}

/**
 * Render text along an arc
 */
export function onArc(
  text: string,
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  endAngle: number,
  pathHelpers: any,
  options: TextPathOptions,
  tw: (classes: string) => any
) {
  return onPath(
    text,
    (t) => pathHelpers.followArc(cx, cy, radius, startAngle, endAngle, t),
    options,
    tw
  );
}
