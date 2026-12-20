// missions.js — three courier sorties over the Ember Vale, dawn to storm dusk.
// One job: what each sortie asks, where its rings hang, how its sky is lit.

const ring = (x, y, z, r = 30) => ({ x, y, z, r, done: false, flash: 0 });

export const MISSIONS = [
  {
    id: 'dawn-post',
    name: '1 · Dawn Post',
    brief: 'Six brass rings on the morning round, then home to runway 36.',
    detail: 'Gentle air. Learn throttle, bank and the flare.',
    fuel: 100, wind: { x: 1.5, z: -0.5, gust: 0.6 }, par: 150,
    rings: [
      ring(0, 150, 620), ring(240, 185, 980), ring(520, 210, 760),
      ring(430, 175, 300), ring(90, 155, 60), ring(-160, 140, 420),
    ],
    palette: {
      skyTop: '#3d5a96', skyMid: '#8fb8dd', skyLow: '#f6c98b', sun: '#fff3c4',
      sunAz: 0.7, sunEl: 0.20, fog: 'rgba(246,201,139,',
      meadow: [106, 168, 92], fieldA: [196, 176, 92], fieldB: [128, 186, 104],
      fieldC: [88, 146, 96], highland: [102, 128, 96], rock: [124, 118, 138],
      sand: [226, 205, 156], water: [64, 140, 196], tree: [46, 110, 66],
    },
  },
  {
    id: 'lake-mail',
    name: '2 · Lake Mail',
    brief: 'Low over the water, through the town gate, home before the fuel sighs.',
    detail: 'Tighter rings, a crosswind off the lake, less fuel.',
    fuel: 78, wind: { x: -4.5, z: 1.5, gust: 1.6 }, par: 175,
    rings: [
      ring(-140, 130, 640, 27), ring(-520, 105, 1020, 26), ring(-760, 88, 1330, 25),
      ring(-300, 120, 1560, 26), ring(260, 150, 1420, 26), ring(520, 128, 880, 24),
      ring(240, 140, 380, 26), ring(-60, 132, 700, 27),
    ],
    palette: {
      skyTop: '#2e6db4', skyMid: '#7fc0e8', skyLow: '#dff2f2', sun: '#ffffff',
      sunAz: -0.9, sunEl: 0.55, fog: 'rgba(210,238,244,',
      meadow: [92, 176, 96], fieldA: [214, 190, 96], fieldB: [112, 196, 110],
      fieldC: [76, 158, 104], highland: [96, 138, 104], rock: [128, 134, 150],
      sand: [234, 216, 170], water: [38, 132, 204], tree: [38, 118, 70],
    },
  },
  {
    id: 'storm-ledger',
    name: '3 · Storm Ledger',
    brief: 'The last ledger must fly tonight, whatever the sky is doing.',
    detail: 'Dusk, gusting wind, nine rings and a short tank. For steady hands.',
    fuel: 64, wind: { x: 6.5, z: -3.0, gust: 3.4 }, par: 200,
    rings: [
      ring(120, 170, 700, 26), ring(560, 230, 1080, 25), ring(880, 260, 640, 24),
      ring(640, 200, 120, 24), ring(60, 185, -160, 25), ring(-520, 215, 180, 24),
      ring(-820, 180, 760, 24), ring(-420, 150, 1280, 25), ring(140, 160, 980, 26),
    ],
    palette: {
      skyTop: '#2c2447', skyMid: '#6d4a72', skyLow: '#f08a4b', sun: '#ffb066',
      sunAz: 2.4, sunEl: 0.07, fog: 'rgba(240,138,75,',
      meadow: [84, 128, 84], fieldA: [172, 138, 82], fieldB: [96, 142, 92],
      fieldC: [66, 112, 86], highland: [84, 96, 94], rock: [108, 96, 120],
      sand: [208, 176, 140], water: [52, 96, 150], tree: [34, 86, 60],
    },
  },
];

export function freshRings(mission) {
  return mission.rings.map((r) => ({ ...r, done: false, flash: 0 }));
}
