export const SURFACE_Y = 0.14;
const deg = Math.PI / 180;

/**
 * Every place the dive stops. Positions are world units; `depth` is what the gauge reads.
 * sub, cable, focus and boat are in the stop's own frame, looking down -z.
 */
export const STOPS = [
  { id: "surface", depth: 0, pos: [0, SURFACE_Y, 0], yaw: 0, pitch: -3 * deg, hold: 0, shift: 0.2, lift: 0.0, boat: [0.55, 0, -8.6], cable: [0.7, 0, -8.6], sub: [0.75, -1.6, -6.8], subPhone: [1.0, -3.95, -7.6], focus: [-5, -3, -10], sweep: 0.6 },
  { id: "slidesgpt", depth: 12, pos: [0, -14, 0], yaw: 14 * deg, pitch: 3 * deg, hold: 70, shift: 0.18, lift: 0.17, cable: [-0.8, 0, -25], sub: [-1.9, -2.2, -8.6], subPhone: [-1.1, -2.6, -9] },
  { id: "mirzapur", depth: 38, pos: [0, -44, 0], yaw: 60 * deg, pitch: -1 * deg, hold: 80, side: "right", shift: 0.2, lift: 0.17, cable: [-4.5, 0, -24], sub: [0.9, -1.95, -7.2], subPhone: [0.75, -2.0, -8], focus: [0.6, 0.9, -13.5], reach: 13, cone: [0.885, 0.985] },
  { id: "copverse", depth: 110, pos: [0, -84, 0], yaw: 112 * deg, pitch: -2 * deg, hold: 80, shift: 0.18, lift: 0.17, cable: [6.4, 0, -15], sub: [1.5, -1.6, -7.5], subPhone: [-1.2, 0.8, -8], focus: [0.6, -0.8, -13], reach: 13 },
  { id: "namma", depth: 400, pos: [0, -124, 0], yaw: 168 * deg, pitch: 0, hold: 90, side: "right", shift: 0.21, lift: 0.17, cable: [0, 0, -17.5], sub: [-1.9, -2.5, -8.5], subPhone: [-1.6, -2.9, -9], focus: [0, -1.2, -14], lamp: 0.35, sweep: 1 },
  { id: "pipeline", depth: 780, pos: [0, -164, 0], yaw: 222 * deg, pitch: 0, hold: 90, shift: 0.18, lift: 0.17, cable: [5, 0, -22], sub: [2.7, -2.75, -9.2], subPhone: [1.6, -3.3, -10.5], focus: [1, -0.4, -12], lamp: 0.3 },
  { id: "dark", depth: 1000, pos: [0, -204, 0], yaw: 272 * deg, pitch: 0, hold: 90, shift: 0.17, lift: 0.12, cable: [7, 0, -18], sub: [-0.4, -1.2, -7], subPhone: [0, -1.6, -8], focus: [2.4, 0.6, -14], sweep: 3 },
  { id: "government", depth: 2600, pos: [0, -250, 0], yaw: 322 * deg, pitch: 2 * deg, hold: 110, shift: 0.13, lift: 0.12, cable: [7.6, 0, -19], sub: [-2.4, -2.2, -7.6], subPhone: [-1.1, -2.7, -8.5], focus: [0.5, 0.6, -13], sweep: 3.2, cone: [0.955, 0.99], lamp: 1.15 },
  { id: "machines", depth: 3900, pos: [0, -300, 0], yaw: 360 * deg, pitch: -5 * deg, hold: 60, shift: 0.17, lift: 0.17, cable: [-1.6, 0, -11], sub: [-1.0, 0.4, -7.2], subPhone: [-0.9, 0.9, -8], focus: [2.2, -2.2, -13], sweep: 2.4, lamp: 0.55 },
  { id: "workstation", depth: 3902, pos: [24, -300.4, 0], yaw: 360 * deg, pitch: -4 * deg, hold: 70, side: "right", shift: 0.16, lift: 0.17, cable: [0, 0, 0], sub: [2.05, 1.7, -8.2], subPhone: [-1.4, 1.9, -8], lamp: 0.5, focus: [0.1, -0.7, -9.2], reach: 9, sweep: 0.9 },
  { id: "pi", depth: 3905, pos: [48, -300.8, 0], yaw: 360 * deg, pitch: -6 * deg, hold: 70, shift: 0.17, lift: 0.17, cable: [0, 0, 0], sub: [-2.35, 1.0, -7.6], subPhone: [-1.3, 1.5, -8], lamp: 0.45, focus: [0.1, -1.1, -7.4], reach: 7.5, sweep: 0.7 },
  { id: "hetzner", depth: 3911, pos: [74, -300.2, 0], yaw: 360 * deg, pitch: 2.4 * deg, hold: 70, side: "right", shift: 0.15, lift: 0.16, cable: [0, 0, 0], sub: [-2.6, -0.4, -8.8], subPhone: [-1.9, -0.6, -9.5], lamp: 0.6, focus: [0, 0.4, -11], reach: 11, sweep: 1.4 },
  { id: "june", depth: 3960, pos: [112, -300, -14], yaw: 360 * deg, pitch: -26 * deg, hold: 80, shift: 0.0, lift: 0.0, travel: 20, cable: [0, 0, 0], sub: [3.6, -2.6, -10], subPhone: [1.9, -5.4, -10], focus: [0, -9, -14], lamp: 0.0 },
  { id: "write", depth: 0, pos: [0, SURFACE_Y, 0], yaw: 360 * deg, pitch: -3 * deg, hold: 0, travel: 110, shift: 0.2, lift: 0.0, cable: [0, 0, 0], sub: [1.15, -1.35, -6.6], subPhone: [-0.5, -4.35, -7.8], focus: [-5, -2, -10], sweep: 0.3 },
];
