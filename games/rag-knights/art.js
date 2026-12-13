// Small drawing vocabulary shared by the scenery and the articulated sprites.
export const ink = '#192339';
const paths = new Map();
export function path(c, d, fill, stroke = ink, width = 3) {
  if (!paths.has(d)) paths.set(d, new Path2D(d));
  paint(c, paths.get(d), fill, stroke, width);
}
function paint(c, shape, fill, stroke, width) {
  if (fill) {
    c.fillStyle = fill;
    c.fill(shape);
  }
  if (stroke) {
    c.lineWidth = width;
    c.strokeStyle = stroke;
    c.stroke(shape);
  }
}
export function oval(c, x, y, rx, ry, fill, stroke, width = 3) {
  const p = new Path2D();
  p.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
  paint(c, p, fill, stroke, width);
}
export function poly(c, points, fill, stroke, width = 2) {
  const p = new Path2D();
  p.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) p.lineTo(points[i], points[i + 1]);
  if (fill) p.closePath();
  paint(c, p, fill, stroke, width);
}
export function gradient(c, top, bottom, ...colors) {
  const g = c.createLinearGradient(0, top, 0, bottom);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}
export function at(c, x, y, scale = 1, angle = 0, flip = 1) {
  c.save();
  c.translate(x, y);
  c.scale(scale * flip, scale);
  c.rotate(angle);
}
export function star(c, x, y, size, fill = '#fff8a9', angle = 0) {
  at(c, x, y, size, angle);
  poly(c, [0,-1, .27,-.28, .88,0, .27,.23, 0,1, -.23,.25, -.9,0, -.22,-.24], fill);
  c.restore();
}
export function randomSequence(seed) {
  return () => {
    seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
    return seed / 4294967296;
  };
}
