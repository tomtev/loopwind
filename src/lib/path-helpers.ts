/**
 * Path following helpers for video animations
 * Returns position and rotation angle for elements following SVG paths
 */

export interface PathPoint {
  x: number;
  y: number;
  angle: number;
}

export interface Point {
  x: number;
  y: number;
}

/**
 * Follow a straight line from p0 to p1
 * @param p0 Start point
 * @param p1 End point
 * @param t Progress (0-1)
 * @returns Position and angle
 */
export function followLine(p0: Point, p1: Point, t: number): PathPoint {
  const x = p0.x + (p1.x - p0.x) * t;
  const y = p0.y + (p1.y - p0.y) * t;
  const angle = Math.atan2(p1.y - p0.y, p1.x - p0.x) * (180 / Math.PI);

  return { x, y, angle };
}

/**
 * Follow a quadratic Bezier curve
 * @param p0 Start point
 * @param p1 Control point
 * @param p2 End point
 * @param t Progress (0-1)
 * @returns Position and angle
 */
export function followQuadratic(p0: Point, p1: Point, p2: Point, t: number): PathPoint {
  // Position on curve: (1-t)²·P0 + 2(1-t)t·P1 + t²·P2
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;

  const x = mt2 * p0.x + 2 * mt * t * p1.x + t2 * p2.x;
  const y = mt2 * p0.y + 2 * mt * t * p1.y + t2 * p2.y;

  // Tangent (derivative): 2(1-t)(P1-P0) + 2t(P2-P1)
  const dx = 2 * mt * (p1.x - p0.x) + 2 * t * (p2.x - p1.x);
  const dy = 2 * mt * (p1.y - p0.y) + 2 * t * (p2.y - p1.y);
  const angle = Math.atan2(dy, dx) * (180 / Math.PI);

  return { x, y, angle };
}

/**
 * Follow a cubic Bezier curve
 * @param p0 Start point
 * @param p1 First control point
 * @param p2 Second control point
 * @param p3 End point
 * @param t Progress (0-1)
 * @returns Position and angle
 */
export function followCubic(p0: Point, p1: Point, p2: Point, p3: Point, t: number): PathPoint {
  // Position on curve: (1-t)³·P0 + 3(1-t)²t·P1 + 3(1-t)t²·P2 + t³·P3
  const mt = 1 - t;
  const mt2 = mt * mt;
  const mt3 = mt2 * mt;
  const t2 = t * t;
  const t3 = t2 * t;

  const x = mt3 * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t3 * p3.x;
  const y = mt3 * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t3 * p3.y;

  // Tangent (derivative)
  const dx = -3 * mt2 * p0.x + 3 * mt2 * p1.x - 6 * mt * t * p1.x - 3 * t2 * p2.x + 6 * mt * t * p2.x + 3 * t2 * p3.x;
  const dy = -3 * mt2 * p0.y + 3 * mt2 * p1.y - 6 * mt * t * p1.y - 3 * t2 * p2.y + 6 * mt * t * p2.y + 3 * t2 * p3.y;
  const angle = Math.atan2(dy, dx) * (180 / Math.PI);

  return { x, y, angle };
}

/**
 * Follow a circular path
 * @param cx Center x
 * @param cy Center y
 * @param radius Circle radius
 * @param t Progress (0-1, completes one full rotation)
 * @returns Position and angle
 */
export function followCircle(cx: number, cy: number, radius: number, t: number): PathPoint {
  const angleRadians = t * Math.PI * 2;
  const x = cx + radius * Math.cos(angleRadians);
  const y = cy + radius * Math.sin(angleRadians);

  // Tangent is perpendicular to radius (90 degrees ahead)
  const angle = (angleRadians * 180 / Math.PI) + 90;

  return { x, y, angle };
}

/**
 * Follow an elliptical path
 * @param cx Center x
 * @param cy Center y
 * @param rx Horizontal radius
 * @param ry Vertical radius
 * @param t Progress (0-1, completes one full rotation)
 * @returns Position and angle
 */
export function followEllipse(cx: number, cy: number, rx: number, ry: number, t: number): PathPoint {
  const angleRadians = t * Math.PI * 2;
  const x = cx + rx * Math.cos(angleRadians);
  const y = cy + ry * Math.sin(angleRadians);

  // Tangent for ellipse
  const dx = -rx * Math.sin(angleRadians);
  const dy = ry * Math.cos(angleRadians);
  const angle = Math.atan2(dy, dx) * (180 / Math.PI);

  return { x, y, angle };
}

/**
 * Follow an arc (portion of a circle)
 * @param cx Center x
 * @param cy Center y
 * @param radius Circle radius
 * @param startAngle Starting angle in degrees
 * @param endAngle Ending angle in degrees
 * @param t Progress (0-1)
 * @returns Position and angle
 */
export function followArc(
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  endAngle: number,
  t: number
): PathPoint {
  const startRad = (startAngle * Math.PI) / 180;
  const endRad = (endAngle * Math.PI) / 180;
  const angleRadians = startRad + (endRad - startRad) * t;

  const x = cx + radius * Math.cos(angleRadians);
  const y = cy + radius * Math.sin(angleRadians);

  // Tangent is perpendicular to radius (90 degrees ahead)
  const angle = (angleRadians * 180 / Math.PI) + 90;

  return { x, y, angle };
}
