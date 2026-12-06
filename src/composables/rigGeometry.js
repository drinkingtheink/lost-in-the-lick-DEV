/*
 * The rocker's skeleton: the handful of points the legs hang off, and the one
 * function that draws a leg between them.
 *
 * Extracted because there are now TWO places that need it. The splash engine
 * writes legs every frame, and LickRocker -- the rocker in the reveal's
 * winning card -- walks him back and forth. Before this, LickRocker carried
 * the rest pose as two hardcoded `d` strings with a comment warning they would
 * go stale if any of these numbers moved. This is that warning fixed.
 *
 * #legL and #legR ship from RockerScene with NO `d` at all, so anything that
 * mounts that artwork has to draw them or render a legless character.
 */

export const PIVOT = { x: 310, y: 622 }                        // waist; the upper body rocks about this
export const HIP_L = { x: 246, y: 606 }, HIP_R = { x: 371, y: 606 }
export const ANK_L = { x: 245, y: 652 }, ANK_R = { x: 372, y: 652 }
export const HEEL_L = { x: 282, y: 728 }, HEEL_R = { x: 348, y: 728 }
export const REST_LEN = 46                                     // hip-to-ankle standing straight

/* A leg as a single quadratic. The knee is not drawn and does not exist: the
   curve bows outward by how far UNDER REST_LEN the hip-to-ankle distance has
   fallen, so compressing the rig bends the knees for free. `side` is -1 for
   the left leg and +1 for the right, which is the direction the bow goes. */
export function legD(hip, ank, side) {
  const dx = ank.x - hip.x, dy = ank.y - hip.y
  const len = Math.hypot(dx, dy)
  const slack = Math.max(0, REST_LEN - len) * 1.6 + 2
  const mx = (hip.x + ank.x) / 2 + side * slack
  const my = (hip.y + ank.y) / 2
  return `M${hip.x.toFixed(1)} ${hip.y.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${ank.x.toFixed(1)} ${ank.y.toFixed(1)}`
}

/* Rotate a point about a centre, in degrees. The hips ride the upper body, so
   anything swinging #top has to carry them with it or the legs detach. */
export function rotate(p, deg, c) {
  const a = deg * Math.PI / 180, s = Math.sin(a), co = Math.cos(a)
  const dx = p.x - c.x, dy = p.y - c.y
  return { x: c.x + dx * co - dy * s, y: c.y + dx * s + dy * co }
}
