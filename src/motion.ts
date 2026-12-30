// Projected corner tracks run clockwise from the top left. Time is in
// source ticks: the cut was sampled at 25 fps from a faster animation.
export type Quad = [number, number, number, number, number, number, number, number];
export type Key = [number, number];
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (x: number, y: number, t: number) => x + t * (y - x);
export const tick = (f: number) => f + Math.floor(f / 5);

export function sample(t: number, keys: Key[]) {
  let i = 1;
  while (i < keys.length - 1 && keys[i][0] < t) i++;
  const [a, x] = keys[i - 1];
  const [b, y] = keys[i];
  return mix(x, y, clamp((t - a) / (b - a)));
}

// Separate the fast vertical camera move from the much slower free spin.
// Stations specify the optical centre of the lettering, not the bounding box.
const lift: Key[] = [
  [0, 1430],
  [1, 1251],
  [2, 1155],
  [3, 1078],
  [4, 1016],
  [6, 929],
  [7, 894],
  [8, 865],
  [9, 840],
  [10, 820],
  [12, 786],
  [13, 774],
  [14, 764],
  [15, 756],
  [16, 750],
  [19, 735],
  [24, 710],
  [28, 687],
  [30, 676],
  [36, 646],
  [42, 615],
  [48, 585],
  [51, 569],
  [54, 554],
  [60, 523],
  [64, 502],
  [66, 487],
  [67, 477],
  [68, 467],
  [69, 454],
  [70, 438],
  [72, 393],
  [73, 369],
  [74, 337],
  [75, 294],
  [76, 243],
];
const keyPoses: [number, Quad][] = [
  [2, [112, 910, 574, 1013, 506, 1407, 48, 1275]],
  [8, [106, 642, 580, 701, 533, 1094, 59, 1005]],
  [19, [97, 536, 578, 539, 561, 941, 76, 904]],
  [30, [92, 502, 574, 460, 586, 863, 95, 871]],
  [42, [88, 464, 568, 375, 614, 775, 118, 832]],
  [51, [86, 439, 561, 311, 632, 704, 135, 803]],
  [64, [85, 398, 553, 227, 659, 605, 162, 757]],
  [72, [84, 312, 543, 99, 675, 471, 181, 666]],
  [76, [82, 175, 537, -62, 686, 302, 187, 525]],
];

export function hero(t: number): Quad {
  const y =
    sample(t, lift) +
    sample(t, [
      [0, 112],
      [1, 7],
      [3, 4],
      [4, 0],
      [6, -2.4],
      [10, -2.3],
      [12, -0.6],
      [19, -0.5],
      [24, -1.3],
      [28, 0],
      [37, 0.9],
      [42, 1.9],
      [64, 2.1],
      [67, 3.6],
      [70, 2.6],
      [72, 4.6],
      [73, 2.2],
      [74, 2.4],
      [75, 5.8],
      [76, 8.1],
    ]);
  return keyPoses[0][1].map((_, axis) => {
    const local: Key[] = keyPoses.map(([k, q]) => [k, q[axis] - (axis % 2 === 1 ? sample(k, lift) : 0)]);
    return (
      sample(t, local) +
      (axis % 2 === 1
        ? y
        : sample(t, [
            [0, 4],
            [4, 2.5],
            [8, -0.8],
            [63, -0.84],
            [70, -0.3],
            [73, -0.5],
            [76, 1.55],
          ]))
    );
  }) as Quad;
}

export function exposure(t: number) {
  const speed = Math.abs(sample(t - 0.5, lift) - sample(t + 0.5, lift));
  return Math.max(1.1, speed * (t === 76 ? 1.05 : 0.48));
}

// Camera track measured at the plane of the far right group of cards.
export const drift = (t: number) =>
  sample(t, [
    [0, 302],
    [1, 200],
    [2, 141],
    [3, 103],
    [4, 74],
    [6, 45],
    [7, 32],
    [8, 20],
    [9, 13],
    [10, 0],
    [12, -16],
    [14, -27],
    [16, -35],
    [19, -45],
    [30, -74],
    [42, -107],
    [51, -138],
    [64, -179],
    [66, -188],
    [70, -209],
    [72, -232],
    [73, -245],
    [74, -261],
    [75, -282],
    [76, -305],
  ]);

// Animate shape, spin and flex through two registered poses, then add
// parallax according to the depth of the paper relative to the camera.
export function flight(t: number, a: Quad, b: Quad, parallax: number): Quad {
  const k = (t - 19) / 45;
  const offset = parallax * (drift(t) - mix(drift(19), drift(64), k));
  return a.map((v, i) => mix(v, b[i], k) + (i % 2 ? offset : 0)) as Quad;
}
