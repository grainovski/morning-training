// Упражненията: поза по ключови кадри + указания. Подбрани за мъже 55+: умерено натоварване, без скокове,
// без дълбоки кофички на стол и без пълни коремни преси с дръпване на врата.
import { P, mirror, base } from './poses.js';
import { guided } from './guide.js';
const X = {};
const CROSS = {
  ua: [0.16, -0.8, 0.52],
  fa: [-0.8, 0.6, 0.1],
  pole: [1, -0.6, -0.2],
  palm: [-0.1, -0.1, -1],
  fing: [-0.75, 0.6, -0.12],
  grip: 0.08,
}; // ръце, кръстосани на гърдите
/** alt: изпълнява движението веднъж за едната и веднъж за другата страна. */
const alt = (keys) => [...keys, ...keys.map(([t, p]) => [t, mirror(p)])];
const HIPS = {
  ua: [0.75, -0.62, -0.28],
  fa: [-0.72, -0.5, 0.3],
  pole: [1, 0, -0.6],
  palm: [-0.5, -0.3, -0.2],
  fing: [-0.75, -0.35, 0.55],
  grip: 0.12,
}; // ръце на кръста
const FWD = { ua: [0.05, -0.05, 1], fa: [-0.02, 0, 1], pole: [0.6, -1, 0], palm: [-1, -0.2, 0], grip: 0.1 };
const side = { az: 0, h: 2.05 };

// ───────── Загрявка ─────────
{
  const up = P({
    pel: [-0.03, 0.925, 0],
    rot: [0, -4, 0],
    spine: [2, 8, 0],
    legL: { at: [0.12, 0.3, 0.16], pitch: 18, knee: [0, 0, 1] },
    armL: { ua: [0.12, -1, -0.42], fa: [0.02, -0.25, 1] },
    armR: { ua: [0.12, -1, 0.38], fa: [-0.12, 0.25, 1] },
  });
  X.march = {
    keys: alt([
      [0.55, up],
      [0.55, P({ arms: { ua: [0.12, -1, 0], fa: [0, -0.25, 1] } })],
    ]),
    face: 38,
  };
}
{
  const a = (u, f) => P({ arms: { shr: [u, f] }, spine: [f * -0.12, 0, 0] });
  X.shoulderRoll = {
    keys: [
      [0.8, a(-4, 10)],
      [0.8, a(20, 9)],
      [0.8, a(17, -16)],
      [0.8, a(-6, -12)],
    ],
    face: 22,
    cam: { y: 1.25, h: 1.3, w: 0.9 },
  };
}
{
  const open = P({
      spine: [-7, 0, 0],
      arms: { ua: [1, -0.05, -0.22], fa: [1, 0, -0.12], pole: [0, -1, -0.3], palm: [0, 0.15, 1], grip: 0.08 },
    }),
    close = P({
      spine: [5, 0, 0],
      arms: { ua: [0.02, -0.08, 1], fa: [-0.42, 0, 1], pole: [0.8, -0.8, 0], palm: [-1, -0.1, -0.1], grip: 0.1 },
    });
  X.armOpen = {
    keys: [
      [1.2, close],
      [1.2, open],
    ],
    face: 28,
    cam: { w: 1.9 },
  };
}
{
  const t = (y) =>
    P({
      rot: [0, y * 0.25, 0],
      spine: [1, y, 0],
      head: [0, y * 0.1, 0],
      arms: {
        ua: [0.85, -0.35, 0.35],
        fa: [-1, 0.02, 0.42],
        pole: [1, -0.3, -0.2],
        palm: [0, -1, 0],
        fing: [-1, 0, 0.2],
        grip: 0.12,
      },
    });
  X.torsoTwist = {
    keys: [
      [1.3, t(38)],
      [1.3, t(-38)],
    ],
    face: 15,
  };
}
{
  const s = P({
    spine: [0, 0, 24],
    pel: [-0.045, 0.92, 0],
    rot: [0, 0, 3],
    head: [0, 0, 6],
    armR: { ua: [0.42, 1, 0.05], fa: [-0.45, 1, 0.05], pole: [1, 0, 0], palm: [-0.7, -0.7, 0], grip: 0.08 },
    armL: HIPS,
  });
  // навеждане наляво с вдигната дясна ръка (Z+ е към дясно за гледащия напред, затова огледално)
  const m = mirror(
    P({
      ...{},
      spine: [0, 0, 24],
      pel: [0.045, 0.92, 0],
      rot: [0, 0, 3],
      head: [0, 0, 6],
      armL: { ua: [0.42, 1, 0.05], fa: [-0.45, 1, 0.05], pole: [1, 0, 0], palm: [-0.7, -0.7, 0], grip: 0.08 },
      armR: HIPS,
    }),
  );
  X.sideBend = {
    keys: alt([
      [1.1, m],
      [0.5, m],
      [1.0, P({ arms: HIPS })],
    ]),
    face: 0,
    cam: { h: 2.35, y: 1.03 },
  };
}

// ───────── Без уреди ─────────
const wide = (o = {}) => ({ at: [0.17, 0, 0], yaw: 14, knee: [0.24, 0, 1], ...o });
{
  const up = P({ legs: wide(), arms: { ...FWD, ua: [0.12, -0.95, 0.3], fa: [0.02, -0.8, 0.6] } });
  X.squat = {
    keys: [
      [1.7, up],
      [
        0.4,
        P({
          pel: [0, 0.56, -0.27],
          rot: [30, 0, 0],
          spine: [8, 0, 0],
          head: [-26, 0, 0],
          legs: wide(),
          arms: { ...FWD, ua: [0.08, 0.42, 1], fa: [-0.02, 0.42, 1] },
        }),
      ],
      [
        1.4,
        P({
          pel: [0, 0.56, -0.27],
          rot: [30, 0, 0],
          spine: [8, 0, 0],
          head: [-26, 0, 0],
          legs: wide(),
          arms: { ...FWD, ua: [0.08, 0.42, 1], fa: [-0.02, 0.42, 1] },
        }),
      ],
      [0.4, up],
    ],
    face: 52,
  };
}
{
  const s = P({ arms: HIPS }),
    b = P({
      pel: [0, 0.665, -0.16],
      rot: [5, 0, 0],
      legL: { at: [0.12, 0, 0.22], knee: [0.05, 0, 1], yaw: 4 },
      legR: { at: [-0.12, 0, -0.62], heel: 48, knee: [0.05, -0.2, 1], yaw: 2 },
      arms: HIPS,
    });
  const s2 = P({
    pel: [0, 0.915, 0.02],
    legL: { at: [0.12, 0, 0.22], yaw: 4 },
    legR: { at: [-0.12, 0.1, -0.22], pitch: 28, yaw: 3 },
    arms: HIPS,
  });
  const st = P({
    pel: [0, 0.915, 0.12],
    legL: { at: [0.12, 0, 0.22], yaw: 4 },
    legR: { at: [-0.12, 0, 0.12], yaw: 4 },
    arms: HIPS,
  });
  X.lunge = {
    keys: alt([
      [0.7, st],
      [1.1, s2],
      [0.4, b],
      [1.0, b],
      [0.6, s2],
    ]),
    face: 62,
    cam: { x: 0 },
  };
}
{
  const h = 46,
    a = { ua: [0.12, -1, 0.04], fa: [0.06, -1, 0.2] };
  X.calf = {
    keys: [
      [1.2, P({ arms: a })],
      [0.7, P({ pel: [0, 1.012, 0.078], legs: { heel: h }, arms: a })],
      [1.6, P({ pel: [0, 1.012, 0.078], legs: { heel: h }, arms: a })],
      [0.4, P({ arms: a })],
    ],
    face: 76,
  };
}
{
  // лицева опора на стена: стената е към +Z
  const H = {
    ik: [0.23, 1.34, 0.69],
    pole: [0.75, -0.8, -0.1],
    pw: 1,
    palm: [0.1, 0.05, 1],
    hw: 1,
    fing: [-0.08, 1, 0.05],
    grip: 0.04,
  };
  const L = { at: [0.12, 0, 0], yaw: 3, knee: [0, 0, 1] };
  const far = P({ pel: [0, 0.915, 0.115], rot: [7, 0, 0], legs: { ...L, heel: 4 }, arms: H }),
    near = P({ pel: [0, 0.9, 0.215], rot: [14, 0, 0], legs: { ...L, heel: 15 }, arms: H, head: [-6, 0, 0] });
  X.wallPush = {
    keys: [
      [1.6, far],
      [0.3, near],
      [1.2, near],
      [0.3, far],
    ],
    props: { wall: [0, 0, 0.765] },
    face: -72,
    cam: { x: -0.3 },
  };
}
const MATCAM = (o = {}) => ({ y: 0.42, h: 1.25, w: 1.95, el: 14, ...o });
{
  // мост: по гръб, глава към -Z
  const A = {
    ik: [0.32, 0.05, -0.02],
    pole: [1, 0.4, 0],
    pw: 1,
    palm: [0, -1, 0],
    hw: 1,
    fing: [0.1, -0.03, 1],
    grip: 0.05,
  };
  const L = { at: [0.13, 0.012, 0.5], yaw: 4, knee: [0.02, 1, 0.25] };
  const d = P({ pel: [0, 0.125, 0.06], rot: [-90, 0, 0], spine: [4, 0, 0], head: [8, 0, 0], legs: L, arms: A }),
    u = P({ pel: [0, 0.385, 0.1], rot: [-117, 0, 0], spine: [2, 0, 0], head: [34, 0, 0], legs: L, arms: A });
  X.bridge = {
    keys: [
      [1.4, d],
      [0.9, u],
      [1.5, u],
      [0.4, d],
    ],
    props: { mat: [0, 0, -0.1] },
    face: 80,
    cam: MATCAM({ x: 0 }),
  };
}
{
  // птица-куче: на четири крака, глава към +Z
  const H = {
      ik: [0.17, 0.075, 0.44],
      pole: [0.35, 0, -1],
      pw: 1,
      palm: [0, -1, 0],
      hw: 1,
      fing: [0, 0, 1],
      grip: 0.03,
    },
    K = { at: [0.11, 0.02, -0.52], pitch: 78, knee: [0, -1, 0.9], yaw: 0 };
  const b = { pel: [0, 0.5, -0.13], rot: [83, 0, 0], spine: [4, 0, 0], head: [-34, 0, 0] };
  const s = P({ ...b, arms: H, legs: K }),
    e = P({
      ...b,
      arms: H,
      legs: K,
      armR: {
        ik: [-0.19, 0.58, 0.97],
        pole: [0.6, -1, 0],
        pw: 1,
        palm: [-1, 0, 0],
        hw: 1,
        fing: [0, 0.03, 1],
        grip: 0.06,
      },
      legL: { at: [0.11, 0.43, -0.93], pitch: 80, knee: [0, -1, 0.3], yaw: 0 },
    });
  X.birdDog = {
    keys: alt([
      [1.4, s],
      [1.2, e],
      [1.3, e],
      [0.4, s],
    ]),
    props: { mat: [0, 0, 0] },
    face: 78,
    cam: MATCAM({ w: 2.15 }),
  };
}
{
  // мъртъв бръмбар
  const A = { ua: [0.05, 0.03, 1], fa: [0, 0.03, 1], pole: [1, -0.3, 0], palm: [-1, 0, 0], grip: 0.06 },
    T = { at: [0.1, 0.46, 0.49], pitch: 0, knee: [0, 1, -0.2], yaw: 0 };
  const b = { pel: [0, 0.125, 0.02], rot: [-88, 0, 0], spine: [6, 0, 0], head: [10, 0, 0], arms: A, legs: T };
  const s = P(b),
    e = P({
      ...b,
      armR: { ...A, ua: [0.14, 1, 0.22], fa: [0.05, 1, 0.2] },
      legL: { at: [0.1, 0.12, 0.82], pitch: 5, knee: [0, 1, 0.1], yaw: 0 },
    });
  X.deadBug = {
    keys: alt([
      [1.4, s],
      [0.4, e],
      [1.4, e],
      [0.3, s],
    ]),
    props: { mat: [0, 0, 0] },
    face: 80,
    cam: MATCAM({ w: 2.1 }),
  };
}
{
  // планк на лакти от колене
  const A = {
      ik: [0.12, 0.075, 0.6],
      pole: [0.25, -1, -0.5],
      pw: 1,
      palm: [-1, 0, 0],
      hw: 1,
      fing: [-0.25, 0, 1],
      grip: 0.75,
    },
    K = { at: [0.1, 0.1, -0.98], pitch: 105, knee: [0, -1, 0.3], yaw: 0 };
  const f = (d) =>
    P({ pel: [0, 0.235 + d, -0.17], rot: [74, 0, 0], spine: [2, 0, 0], head: [-10, 0, 0], arms: A, legs: K });
  X.plank = {
    keys: [
      [1.8, f(0)],
      [1.8, f(0.008)],
    ],
    props: { mat: [0, 0, -0.22] },
    face: 80,
    cam: MATCAM({ w: 2.2, y: 0.35 }),
  };
}
{
  const arms = {
    ua: [0.86, 0.42, 0.1],
    fa: [-0.86, 0.44, -0.1],
    pole: [1, 0.1, 0],
    palm: [-0.5, -0.5, -0.3],
    fing: [-0.6, 0.75, -0.25],
    grip: 0.15,
  };
  const s = P({ arms }),
    c = P({
      pel: [-0.05, 0.92, 0],
      rot: [-3, -10, 0],
      spine: [24, 24, 0],
      arms: { ...arms, ua: [0.62, 0.3, 0.7], fa: [-0.8, 0.5, -0.35] },
      legL: { at: [0.03, 0.46, 0.16], pitch: 15, knee: [-0.25, 0, 1], yaw: 0 },
      legR: { at: [-0.11, 0, 0] },
    });
  X.kneeElbow = {
    keys: alt([
      [1.0, s],
      [0.35, c],
      [0.95, c],
      [0.2, s],
    ]),
    face: 18,
  };
}
{
  const s = P({ pel: [-0.04, 0.925, 0], arms: HIPS, legL: { at: [0.1, 0.01, 0] } }),
    o = P({
      pel: [-0.075, 0.925, 0],
      rot: [0, 0, -2],
      spine: [0, 0, 4],
      arms: HIPS,
      legL: { at: [0.52, 0.2, 0], roll: -22, yaw: 4 },
    });
  X.legSide = {
    keys: alt([
      [1.2, s],
      [0.5, o],
      [1.2, o],
      [0.2, s],
    ]),
    face: 0,
  };
}

// ───────── Стол ─────────
const SIT = (o = {}) => ({ at: [0.15, 0, 0.33], yaw: 8, knee: [0.12, 0.4, 1], ...o });
const CH = { chair: [0, 0, -0.1] };
{
  const X1 = {
    ua: [0.16, -0.8, 0.52],
    fa: [-0.8, 0.6, 0.1],
    pole: [1, -0.6, -0.2],
    palm: [-0.1, -0.1, -1],
    fing: [-0.75, 0.6, -0.12],
    grip: 0.08,
  }; // ръце кръстосани на гърдите
  const sit = P({ pel: [0, 0.555, -0.08], rot: [2, 0, 0], legs: SIT(), arms: X1 }),
    lean = P({
      pel: [0, 0.565, -0.03],
      rot: [36, 0, 0],
      spine: [8, 0, 0],
      head: [-24, 0, 0],
      legs: SIT({ at: [0.15, 0, 0.27] }),
      arms: X1,
    }),
    up = P({ pel: [0, 0.925, 0.27], legs: { at: [0.15, 0, 0.27] }, arms: X1 });
  const sit2 = P({ pel: [0, 0.555, -0.08], rot: [2, 0, 0], legs: SIT({ at: [0.15, 0, 0.27] }), arms: X1 });
  X.sitStand = {
    keys: [
      [0.8, sit2],
      [1.0, lean],
      [0.7, up],
      [1.5, up],
      [0.6, lean],
    ],
    props: CH,
    face: 48,
    cam: { y: 0.84, h: 1.95 },
  };
}
{
  // лицева опора с ръце на седалката: столът е към +Z, обърнат към човека
  const H = {
      ik: [0.19, 0.51, 0.66],
      pole: [0.75, -0.1, -0.8],
      pw: 1,
      palm: [0.1, -1, -0.1],
      hw: 1,
      fing: [0.15, -0.15, 1],
      grip: 0.1,
    },
    L = { at: [0.09, 0, -0.74], heel: 40, yaw: 0, knee: [0, 0, 1] };
  const u = P({
      pel: [0, 0.665, -0.05],
      rot: [59, 0, 0],
      spine: [0, 0, 0],
      head: [-12, 0, 0],
      arms: H,
      legs: { ...L, heel: 28 },
    }),
    d = P({
      pel: [0, 0.535, 0.02],
      rot: [71, 0, 0],
      spine: [0, 0, 0],
      head: [-14, 0, 0],
      arms: H,
      legs: { ...L, heel: 34 },
    });
  X.chairPush = {
    keys: [
      [1.7, u],
      [0.3, d],
      [1.2, d],
      [0.3, u],
    ],
    props: { chair: [0, 0, 0.78, 180] },
    face: 74,
    cam: { y: 0.6, h: 1.55, w: 2.1 },
  };
}
const BACK = {
    ik: [0.15, 0.985, 0.4],
    pole: [0.6, -0.7, -0.6],
    pw: 1,
    palm: [0, -1, 0.2],
    hw: 1,
    fing: [-0.1, -0.35, 1],
    grip: 0.42,
  },
  CB = { chair: [0, 0, 0.66] }; // хваща облегалката
{
  X.chairCalf = {
    keys: [
      [1.2, P({ arms: BACK })],
      [0.8, P({ pel: [0, 1.012, 0.078], legs: { heel: 46 }, arms: BACK })],
      [1.6, P({ pel: [0, 1.012, 0.078], legs: { heel: 46 }, arms: BACK })],
      [0.4, P({ arms: BACK })],
    ],
    props: CB,
    face: 66,
    cam: { x: 0.2 },
  };
}
{
  const s = P({ rot: [3, 0, 0], arms: BACK }),
    k = P({
      rot: [12, 0, 0],
      spine: [-6, 0, 0],
      arms: BACK,
      legL: { at: [0.13, 0.16, -0.42], pitch: 32, yaw: 4, knee: [0, 0, 1] },
    });
  X.chairHipExt = {
    keys: alt([
      [1.2, s],
      [0.6, k],
      [1.3, k],
      [0.3, s],
    ]),
    props: CB,
    face: 68,
    cam: { x: 0.1, w: 1.5 },
  };
}
{
  const G = {
    ik: [0.225, 0.475, -0.1],
    pole: [0.5, 0, -1],
    pw: 1,
    palm: [-0.8, -0.4, 0],
    hw: 1,
    fing: [0, -0.7, 0.7],
    grip: 0.45,
  };
  const s = P({ pel: [0, 0.555, -0.1], legs: SIT(), arms: G }),
    e = P({
      pel: [0, 0.555, -0.1],
      rot: [-3, 0, 0],
      legs: SIT(),
      arms: G,
      legL: { at: [0.14, 0.43, 0.77], pitch: -22, yaw: 2, knee: [0, 1, 0.3] },
    });
  X.legExt = {
    keys: alt([
      [1.2, s],
      [0.9, e],
      [1.3, e],
      [0.3, s],
    ]),
    props: CH,
    face: 58,
    cam: { y: 0.75, h: 1.75, w: 1.5 },
  };
  const L = P({
      pel: [0, 0.555, -0.02],
      rot: [-16, 0, 0],
      legs: { at: [0.09, 0.02, 0.46], yaw: 2, knee: [0, 0.6, 1], pitch: -4 },
      arms: { ...G, ik: [0.215, 0.475, -0.02] },
    }),
    U = P({
      pel: [0, 0.555, -0.02],
      rot: [-16, 0, 0],
      spine: [16, 0, 0],
      legs: { at: [0.09, 0.34, 0.34], yaw: 2, knee: [0, 1, 0.5], pitch: 4 },
      arms: { ...G, ik: [0.215, 0.475, -0.02] },
    });
  X.seatedKnees = {
    keys: [
      [1.3, L],
      [0.5, U],
      [1.3, U],
      [0.2, L],
    ],
    props: CH,
    face: 60,
    cam: { y: 0.75, h: 1.75, w: 1.5 },
  };
}
{
  const A = { ...BACK, ik: [-0.33, 0.985, 0.02] };
  const cb = { chair: [0.44, 0, 0.2, -90] },
    hold = {
      ik: [-0.3, 0.975, 0.1],
      pole: [0.8, -0.5, -0.6],
      pw: 1,
      palm: [0.15, -1, 0],
      hw: 1,
      fing: [0.55, -0.35, 0.7],
      grip: 0.35,
    };
  const Lg = {
    legL: { at: [0.1, 0, 0.36], yaw: 3, knee: [0.03, 0, 1] },
    legR: { at: [-0.1, 0, -0.36], heel: 40, yaw: 2, knee: [0.03, -0.1, 1] },
  };
  const u = P({ pel: [0, 0.855, 0.02], ...Lg, armR: hold, armL: HIPS }),
    d = P({ pel: [0, 0.62, 0.0], rot: [3, 0, 0], ...Lg, armR: { ...hold }, armL: HIPS });
  d.leg_r.heel = 52;
  X.splitSquat = {
    keys: [
      [1.6, u],
      [0.4, d],
      [1.3, d],
      [0.3, u],
    ].map(([t, p]) => [t, mirror(p)]),
    props: cb,
    face: 62,
    sides: 1,
    cam: { w: 1.5 },
  };
}

// ───────── Гирички ─────────
const HANG = { ua: [0.16, -1, 0.03], fa: [0.07, -1, 0.16], palm: [-1, 0, 0.05], grip: 0.92 };
{
  const s = P({ arms: { ...HANG, fa: [0.1, -1, 0.16], palm: [-0.3, 0.05, 1] } }),
    c = P({ arms: { ...HANG, ua: [0.13, -1, 0.1], fa: [0.06, 0.92, 0.62], palm: [0, 0.5, -1] } });
  const m = P({ arms: { ...HANG, ua: [0.13, -1, 0.06], fa: [0.08, -0.1, 1], palm: [0, 1, 0.1] } });
  X.curl = {
    keys: [
      [0.75, s],
      [0.7, m],
      [0.3, c],
      [0.95, c],
      [0.95, m],
      [0.2, s],
    ],
    db: 2,
    face: 40,
  };
}
{
  const lo = { ua: [0.72, -0.72, 0.18], fa: [0.02, 1, 0.1], pole: [0.6, -1, 0], palm: [0, 0, 1], grip: 0.92 },
    hi = { ua: [0.4, 1, 0.1], fa: [-0.12, 1, 0.04], pole: [1, 0, 0.15], palm: [0, 0, 1], grip: 0.92 },
    mid = { ua: [0.92, 0.15, 0.16], fa: [-0.02, 1, 0.06], pole: [0.8, -0.6, 0], palm: [0, 0, 1], grip: 0.92 };
  const k = (o, a = {}) => [
    [0.8, P({ ...o, arms: { ...lo, ...a } })],
    [0.8, P({ ...o, arms: { ...mid, ...a } })],
    [0.3, P({ ...o, arms: { ...hi, ...a } })],
    [0.9, P({ ...o, arms: { ...hi, ...a } })],
    [0.9, P({ ...o, arms: { ...mid, ...a } })],
    [0.2, P({ ...o, arms: { ...lo, ...a } })],
  ];
  X.press = { keys: k({}), db: 2, face: 24, cam: { h: 2.4, y: 1.06 } };
  X.seatedPress = {
    keys: k({ pel: [0, 0.555, -0.1], legs: SIT() }),
    db: 2,
    props: CH,
    face: 24,
    cam: { h: 2.05, y: 0.9 },
  };
}
{
  // със свити лакти: лостът е къс, затова 4 кг са умерени за раменете
  const d = P({
      arms: { ...HANG, ua: [0.16, -1, 0.04], fa: [0.04, -0.12, 1], pole: [0.2, -1, -0.6], palm: [-1, 0, 0] },
    }),
    u = P({ arms: { ...HANG, ua: [1, -0.12, 0.16], fa: [0.1, -0.1, 1], pole: [1, -0.3, -0.6], palm: [0, -1, 0] } });
  X.lateral = {
    keys: [
      [1.4, d],
      [0.4, u],
      [1.8, u],
      [0.3, d],
    ],
    db: 2,
    face: 24,
    cam: { w: 1.5 },
  };
}
const HINGE = { pel: [0, 0.85, -0.2], rot: [56, 0, 0], spine: [4, 0, 0], head: [-26, 0, 0] };
{
  const d = P({ ...HINGE, arms: { ...HANG, ua: [0.1, -0.52, 0.86], fa: [0.04, -0.55, 0.84], palm: [-1, 0, 0] } }),
    u = P({ ...HINGE, arms: { ...HANG, ua: [0.28, -0.93, -0.36], fa: [-0.02, -0.52, 0.86], palm: [-1, 0, 0] } });
  X.row = {
    keys: [
      [1.1, d],
      [0.5, u],
      [1.4, u],
      [0.3, d],
    ],
    db: 2,
    face: 62,
  };
}
{
  const s = P({ arms: { ...HANG, ua: [0.1, -1, 0.12], fa: [0.02, -1, 0.22], palm: [-0.15, 0, -1] } }),
    d = P({
      pel: [0, 0.86, -0.22],
      rot: [62, 0, 0],
      spine: [4, 0, 0],
      head: [-24, 0, 0],
      arms: { ...HANG, ua: [0.08, -0.5, 0.86], fa: [0.0, -0.5, 0.86], palm: [-0.1, -0.8, -0.6] },
    });
  X.rdl = {
    keys: [
      [1.9, s],
      [0.4, d],
      [1.4, d],
      [0.4, s],
    ],
    db: 2,
    face: 64,
  };
}
{
  const G = {
    ikc: [0.062, 0.115, 0.235],
    pole: [0.55, -1, 0],
    palm: [-1, 0.25, 0.1],
    fing: [-0.12, 0.75, 0.65],
    grip: 0.22,
  };
  const u = P({ legs: wide(), arms: G }),
    d = P({ pel: [0, 0.56, -0.25], rot: [27, 0, 0], spine: [5, 0, 0], head: [-20, 0, 0], legs: wide(), arms: G });
  X.goblet = {
    keys: [
      [1.8, u],
      [0.4, d],
      [1.4, d],
      [0.4, u],
    ],
    db: 'l',
    goblet: 1,
    face: 50,
  };
}
{
  const b = {
    pel: [0, 0.125, 0.1],
    rot: [-88, 0, 0],
    spine: [2, 0, 0],
    head: [6, 0, 0],
    legs: { at: [0.14, 0.012, 0.56], yaw: 4, knee: [0.02, 1, 0.25] },
  };
  const lo = P({
      ...b,
      arms: { ua: [0.86, -0.5, 0.03], fa: [-0.05, 0.0, 1], pole: [0.6, 0, -1], palm: [0, -1, 0], grip: 0.92 },
    }),
    hi = P({
      ...b,
      arms: { ua: [0.16, -0.02, 1], fa: [-0.08, 0, 1], pole: [1, -0.6, 0], palm: [0, -1, 0], grip: 0.92 },
    });
  X.floorPress = {
    keys: [
      [1.3, lo],
      [0.4, hi],
      [1.6, hi],
      [0.3, lo],
    ],
    db: 2,
    props: { mat: [0, 0, -0.05] },
    face: 72,
    cam: MATCAM({ el: 18 }),
  };
}
{
  const up = P({ pel: [-0.03, 0.925, 0], legL: { at: [0.12, 0.3, 0.16], pitch: 18, knee: [0, 0, 1] }, arms: HANG });
  X.dbMarch = {
    keys: alt([
      [0.8, up],
      [0.8, P({ arms: HANG })],
    ]),
    db: 2,
    face: 38,
  };
}
{
  // гребане с една ръка с опора на седалката: столът е отпред, обърнат към човека
  const sup = {
    ik: [-0.13, 0.5, 0.57],
    pole: [0.3, 0, -1],
    pw: 1,
    palm: [0, -1, 0],
    hw: 1,
    fing: [0, -0.1, 1],
    grip: 0.08,
  };
  const b = {
    pel: [0.02, 0.8, -0.15],
    rot: [64, 0, 0],
    spine: [2, 0, 0],
    head: [-20, 0, 0],
    armR: sup,
    legL: { at: [0.15, 0, -0.28], yaw: 8 },
    legR: { at: [-0.12, 0, 0.1], yaw: 6 },
  };
  const d = P({ ...b, armL: { ...HANG, ua: [0.1, -0.45, 0.9], fa: [0.04, -0.47, 0.88], palm: [-1, 0, 0] } }),
    u = P({
      ...b,
      spine: [2, 4, 0],
      armL: { ...HANG, ua: [0.24, -0.95, -0.32], fa: [0, -0.42, 0.9], palm: [-1, 0, 0] },
    });
  X.oneRow = {
    keys: [
      [1.1, d],
      [0.5, u],
      [1.4, u],
      [0.3, d],
    ].map(([t, p]) => [t, mirror(p)]),
    db: 'r',
    props: { chair: [0, 0, 0.7, 180] },
    face: 62,
    sides: 1,
    cam: { y: 0.75, h: 1.8, w: 1.75 },
  };
}
{
  const H = { ...HANG, ua: [0.2, -1, 0.1], fa: [0.1, -1, 0.16] },
    H2 = { ...HANG, ua: [0.22, -0.8, 0.6], fa: [0.12, -0.8, 0.6] };
  const f = SIT({ at: [0.15, 0, 0.27] }),
    sit = P({
      pel: [0, 0.555, -0.08],
      rot: [2, 0, 0],
      legs: f,
      arms: { ...H, ua: [0.3, -1, 0.1], fa: [0.16, -1, 0.22] },
    }),
    lean = P({ pel: [0, 0.565, -0.03], rot: [36, 0, 0], spine: [6, 0, 0], head: [-22, 0, 0], legs: f, arms: H2 }),
    up = P({ pel: [0, 0.925, 0.27], legs: { at: [0.15, 0, 0.27] }, arms: H });
  X.sitStandDb = {
    keys: [
      [0.8, sit],
      [1.0, lean],
      [0.7, up],
      [1.5, up],
      [0.6, lean],
    ],
    db: 2,
    props: CH,
    face: 48,
    cam: { y: 0.84, h: 1.95 },
  };
}

// ───────── Уред за коремни преси ─────────
const BP = { bench: [0, 0, 0] },
  BCAM = { y: 0.52, h: 1.5, w: 2.35, el: 10 };
const BL = { at: [0.115, 0.185, 0.655], pitch: 22, yaw: 0, knee: [0, 1, 0.15] };
const lie = (pit, sp, o = {}) =>
  P({
    pel: [0, 0.395, 0.02],
    rot: [pit, 0, 0],
    spine: [sp, 0, 0],
    head: [Math.min(sp * 0.35, 14), 0, 0],
    legs: BL,
    arms: CROSS,
    ...o,
  });
{
  X.benchCrunch = {
    keys: [
      [1.3, lie(-95, 2)],
      [0.6, lie(-88, 44)],
      [1.8, lie(-88, 44)],
      [0.4, lie(-95, 2)],
    ],
    props: BP,
    face: 80,
    cam: BCAM,
  };
}
{
  const s = lie(-95, 2),
    c = lie(-86, 42, { spine: [40, 26, 0], head: [8, 6, 0] });
  X.benchTwist = {
    keys: alt([
      [1.4, s],
      [0.5, c],
      [1.6, c],
      [0.3, s],
    ]),
    props: BP,
    face: 66,
    cam: BCAM,
  };
}
{
  const F = { ...FWD, ua: [0.1, -0.12, 1], fa: [0, 0.05, 1] },
    u = lie(-22, 16, { arms: F, pel: [0, 0.405, 0.02], head: [2, 0, 0] }),
    d = lie(-58, 24, { arms: { ...F, ua: [0.1, 0.02, 1] }, head: [10, 0, 0] });
  X.benchNeg = {
    keys: [
      [2.6, u],
      [0.8, d],
      [1.5, d],
      [0.4, u],
    ],
    props: BP,
    face: 78,
    cam: { ...BCAM, h: 1.7, y: 0.62 },
  };
}
{
  const H = {
    ik: [0.2, 0.4, -1.03],
    pole: [1, 0.7, 0.1],
    pw: 1,
    palm: [-1, 0, 0],
    hw: 1,
    fing: [-0.1, 0.35, -0.9],
    grip: 0.8,
  };
  const g = (at) =>
    P({
      pel: [0, 0.395, 0.02],
      rot: [-94, 0, 0],
      spine: [2, 0, 0],
      head: [4, 0, 0],
      arms: H,
      legs: { at, pitch: -15, yaw: 0, knee: [0, 1, 0.2] },
    });
  const a = g([0.09, 0.46, 0.72]),
    u = P({
      pel: [0, 0.41, 0.0],
      rot: [-104, 0, 0],
      spine: [14, 0, 0],
      head: [6, 0, 0],
      arms: H,
      legs: { at: [0.09, 0.8, 0.34], pitch: -5, yaw: 0, knee: [0, 1, -0.4] },
    });
  X.benchKnees = {
    keys: [
      [1.4, a],
      [0.5, u],
      [1.7, u],
      [0.3, a],
    ],
    props: BP,
    face: 78,
    cam: { ...BCAM, h: 1.7, y: 0.62 },
  };
}

// ───────── Разтягане ─────────
{
  const o = P({
    spine: [-10, 0, 0],
    head: [-4, 0, 0],
    arms: {
      ua: [0.75, -0.62, -0.55],
      fa: [0.35, -0.9, -0.45],
      pole: [0.5, 0, -1],
      palm: [0, 0.2, 1],
      grip: 0.06,
      shr: [-4, -14],
    },
  });
  X.chestStretch = {
    keys: [
      [2, P({ arms: { palm: [-0.4, 0, 1] } })],
      [3, o],
      [1.5, o],
    ],
    face: 40,
    cam: { w: 1.5 },
  };
}
{
  const l = P({
    pel: [0, 0.845, 0.04],
    rot: [4, 0, 0],
    legL: { at: [0.12, 0, 0.36], yaw: 2, knee: [0.05, 0, 1] },
    legR: { at: [-0.12, 0, -0.3], yaw: 2, knee: [0.05, 0, 1] },
    arms: { ...HIPS },
  });
  const l2 = P({
    pel: [0, 0.8, 0.1],
    rot: [7, 0, 0],
    legL: { at: [0.12, 0, 0.36], yaw: 2, knee: [0.05, 0, 1] },
    legR: { at: [-0.12, 0, -0.3], yaw: 2, knee: [0.05, 0, 1] },
    arms: { ...HIPS },
  });
  X.calfStretch = {
    keys: [
      [2.4, l],
      [3, l2],
    ],
    face: 66,
    sides: 1,
    cam: { w: 1.5 },
  };
}
{
  const s = P({ arms: { palm: [-1, 0, 0] } }),
    m = P({ arms: { ua: [1, 0.02, 0.12], fa: [1, 0.1, 0.1], pole: [0, -1, 0], palm: [0, 0.6, 0.6], grip: 0.08 } }),
    u = P({
      spine: [-4, 0, 0],
      head: [-6, 0, 0],
      arms: { ua: [0.32, 1, 0.06], fa: [-0.04, 1, 0.02], pole: [1, 0, 0], palm: [-1, 0, 0], grip: 0.06 },
    });
  X.breathe = {
    keys: [
      [1.8, s],
      [1.8, m],
      [0.8, u],
      [2.0, u],
      [2.2, m],
    ],
    face: 12,
    cam: { h: 2.5, y: 1.1, w: 1.8 },
  };
}
{
  const s = P({
    pel: [0, 0.555, -0.06],
    legs: SIT({ at: [0.13, 0, 0.33] }),
    legL: { at: [0.13, 0.02, 0.7], pitch: -24, yaw: 2, knee: [0, 1, 0.2] },
    arms: { ik: [0.13, 0.615, 0.2], pole: [0.6, 0, -1], pw: 1, palm: [0, -1, 0], hw: 1, fing: [0, -0.3, 1], grip: 0.1 },
  });
  const f = P({
    pel: [0, 0.555, -0.06],
    rot: [30, 0, 0],
    spine: [6, 0, 0],
    head: [-10, 0, 0],
    legs: SIT({ at: [0.13, 0, 0.33] }),
    legL: { at: [0.13, 0.02, 0.7], pitch: -24, yaw: 2, knee: [0, 1, 0.2] },
    arms: {
      ik: [0.13, 0.54, 0.36],
      pole: [0.6, 0, -1],
      pw: 1,
      palm: [0, -1, -0.1],
      hw: 1,
      fing: [0, -0.35, 1],
      grip: 0.1,
    },
  });
  X.hamStretch = {
    keys: [
      [2.4, s],
      [3, f],
      [1, f],
    ],
    props: CH,
    face: 62,
    sides: 1,
    cam: { y: 0.75, h: 1.75, w: 1.6 },
  };
}
// ───────── Тай Чи и Чигун ─────────
// Опростени движения с висок стоеж. Всяко е поредица от тактове (guide.js), в които се движи само едно нещо:
// или стъпката, или тежестта, или ръцете. Началната поза е еднаква за двете страни.
// Китките са зададени спрямо гърдите [навън, нагоре, напред], за да следват завъртането на трупа.
const H = (x, y, z, palm, fing, o = {}) => ({ ikc: [x, y, z], palm, fing, pole: [0.8, -1, -0.1], grip: 0.1, ...o });
const DOWN = [0, -1, 0],
  UP = [0, 1, 0];
const BALL = H(0.16, -0.06, 0.34, [-1, 0, 0], [-0.15, 0.15, 1]), // въображаема топка между дланите
  REST = H(0.2, -0.3, 0.12, DOWN, [0, 0, 1]); // ръцете спокойно долу
// ръце на кръста, зададени с китките, за да преминат плавно в останалите положения
const WAIST = H(0.17, -0.09, 0.03, [-0.5, -0.3, -0.2], [-0.75, -0.35, 0.55], { pole: [1, 0, -0.6], grip: 0.12 });
const TC = { at: [0.2, 0, 0], yaw: 14, knee: [0.2, 0, 1] };
{
  // държане на топката: ръцете не се менят, мести се само тежестта
  const m = P({ pel: [0, 0.87, 0], legs: TC, arms: BALL }),
    r = P({ pel: [0.12, 0.855, 0], rot: [0, 6, 0], spine: [0, 12, 0], legs: TC, arms: BALL });
  X.tcBall = guided({
    full: {
      from: m,
      sides: 1,
      beats: [
        { say: 'Тежестта надясно', to: r },
        { say: 'В средата', to: m },
      ],
    },
    face: 10,
    cam: { w: 1.5 },
  });
}
{
  // ръце като облаци: една ръка, после завъртане с нея, после връщане
  const turn = { pel: [0.11, 0.855, 0], rot: [0, 10, 0], spine: [0, 26, 0], legs: TC },
    mid = { pel: [0, 0.87, 0], legs: TC },
    hi = H(-0.01, 0.25, 0.38, [-0.25, 0, -1], [-0.75, 0.65, 0.15]);
  X.tcClouds = guided({
    full: {
      from: P({ ...mid, arms: REST }),
      sides: 1,
      beats: [
        {
          say: 'Дясната ръка пред лицето',
          via: [[0.45, P({ ...mid, arms: REST, armL: H(0.02, -0.08, 0.36, [-0.2, 0, -1], [-1, 0.1, 0.2]) })]],
          to: P({ ...mid, arms: REST, armL: hi }),
        },
        { say: 'Завъртете се надясно', to: P({ ...turn, arms: REST, armL: hi }) },
        {
          say: 'Отпуснете и в средата',
          via: [[0.45, P({ ...turn, arms: REST, armL: H(0.3, 0.02, 0.32, [0, -1, 0.3], [0.2, 0.1, 1]) })]],
          to: P({ ...mid, arms: REST }),
        },
      ],
    },
    legs: {
      from: P({ ...mid, arms: WAIST }),
      sides: 1,
      beats: [
        { say: 'Завъртете се надясно', to: P({ ...turn, arms: WAIST }) },
        { say: 'В средата', to: P({ ...mid, arms: WAIST }) },
      ],
    },
    face: 0,
    cam: { w: 1.6 },
  });
}
const FOOT = { at: [0.14, 0, 0], yaw: 16, knee: [0.16, 0, 1] };
/** Крачка напред: стъпка с петата, тежестта напред, (ръцете) и връщане. a = ръцете, докато краката се движат, b = крайното им положение. */
const stepBeats = (a, b, words) => {
  const legR = { ...FOOT, at: [-0.14, 0, 0] },
    front = { ...FOOT, at: [0.17, 0, 0.36], yaw: 8 },
    onBack = { pel: [-0.1, 0.875, 0], legR },
    lifted = P({ ...onBack, ...a, legL: { ...FOOT, at: [0.16, 0.06, 0.18], pitch: -6, yaw: 10 } }),
    heel = P({ ...onBack, pel: [-0.085, 0.86, 0.02], ...a, legL: { ...front, at: [0.17, 0.012, 0.36], pitch: -16 } }),
    fwd = { pel: [0.07, 0.85, 0.2], rot: [0, 4, 0], legR, legL: front },
    from = P({ pel: [0, 0.89, 0], legs: FOOT, ...a });
  return {
    from,
    sides: 1,
    beats: [
      {
        say: 'Стъпка надясно, с петата',
        via: [
          [0.35, P({ ...onBack, ...a, legL: { ...FOOT, at: [0.14, 0.012, 0], heel: 10 } })],
          [0.68, lifted],
        ],
        to: heel,
      },
      { say: 'Тежестта напред', to: P({ ...fwd, ...a }) },
      ...(b ? [{ say: words, to: P({ ...fwd, spine: [1, 8, 0], ...b }) }] : []),
      {
        say: 'Върнете се',
        via: [
          [0.4, heel],
          [0.65, lifted],
          [0.86, P({ ...onBack, pel: [-0.06, 0.88, 0], ...a, legL: { ...FOOT, at: [0.14, 0.03, 0] } })],
        ],
        to: from,
      },
    ],
  };
};
{
  // гривата на дивия кон: предната ръка се вдига, другата слиза до бедрото
  const b = {
    armL: H(0.12, 0.27, 0.44, [-0.5, 0.35, -0.8], [0, 0.75, 0.65]),
    armR: H(0.2, -0.3, 0.12, DOWN, [0.05, 0, 1]),
  };
  X.tcMane = guided({
    full: stepBeats({ arms: BALL }, b, 'Дясната ръка нагоре'),
    legs: stepBeats({ arms: WAIST }),
    face: 24,
    cam: { w: 1.5 },
  });
}
{
  // покрай коляното с тласък: ръката откъм стъпилия крак е спокойно до коляното, другата бута напред
  const b = { armL: REST, armR: H(0.03, 0.2, 0.455, [0, 0.05, 1], [-0.05, 1, 0.15]) };
  X.tcBrush = guided({
    full: stepBeats({ arms: REST }, b, 'Лявата длан напред'),
    legs: stepBeats({ arms: WAIST }),
    face: 24,
    cam: { w: 1.5 },
  });
}
{
  // златен петел на един крак: ниско коляно, ръката от същата страна се вдига заедно с него
  const ROOT = { at: [0.1, 0, 0], yaw: 12 };
  const rooster = (a, up, words) => {
    const from = P({ pel: [0, 0.908, 0], legs: ROOT, ...a }),
      light = P({ pel: [-0.085, 0.905, 0], legs: ROOT, legL: { ...ROOT, at: [0.1, 0.012, 0.02], heel: 12 }, ...a }),
      knee = P({
        pel: [-0.088, 0.912, 0],
        legs: ROOT,
        legL: { at: [0.1, 0.28, 0.16], pitch: 14, yaw: 4, knee: [0.05, 0, 1] },
        ...a,
        ...up,
      });
    return {
      from,
      sides: 1,
      beats: [
        { say: 'Тежестта наляво', to: light },
        { say: words, via: [[0.75, knee]], to: knee },
        { say: 'Спуснете', via: [[0.5, light]], to: from },
      ],
    };
  };
  X.tcRooster = guided({
    full: rooster(
      { arms: REST },
      { armL: H(0.1, 0.22, 0.34, [-1, 0, 0.1], [0, 1, 0.3], { pole: [0.3, -1, 0] }) },
      'Дясно коляно и дясна ръка нагоре',
    ),
    legs: rooster({ arms: WAIST }, {}, 'Дясното коляно нагоре'),
    face: 26,
  });
}
// Чигун: два такта, вдишване при отваряне и издишване при връщане.
const QG = { at: [0.17, 0, 0], yaw: 8, knee: [0.16, 0, 1] };
{
  // двете ръце подпират небето
  const low = P({ pel: [0, 0.905, 0], legs: QG, arms: H(0.085, -0.2, 0.24, UP, [-1, 0, 0.15]) }),
    chest = P({ pel: [0, 0.91, 0], legs: QG, arms: H(0.085, 0.14, 0.24, [0, 0.5, -0.8], [-1, 0.1, 0.1]) });
  const face = P({
    pel: [0, 0.914, 0],
    legs: QG,
    arms: H(0.085, 0.4, 0.26, [0, 0.5, 1], [-1, 0.1, 0], { pole: [1, -0.2, 0] }),
  });
  const up = P({
    pel: [0, 0.918, 0],
    spine: [-3, 0, 0],
    head: [-10, 0, 0],
    legs: QG,
    arms: H(0.085, 0.74, 0.06, UP, [-1, 0, -0.1], { pole: [1, 0, 0] }),
  });
  const out = P({
    pel: [0, 0.912, 0],
    legs: QG,
    arms: H(0.62, 0.24, 0.08, [0.2, -1, 0.3], [1, 0.1, 0.1], { pole: [0.2, -1, -0.2] }),
  });
  X.qgHeaven = guided({
    full: {
      from: low,
      beats: [
        {
          say: 'Вдишване, ръцете нагоре',
          via: [
            [0.35, chest],
            [0.62, face],
          ],
          to: up,
        },
        { say: 'Издишване, надолу отстрани', via: [[0.5, out]], to: low },
      ],
    },
    face: 14,
    cam: { h: 2.55, y: 1.12, w: 1.6 },
  });
}
{
  // опъване на лъка: стъпалата и височината не се менят
  const W = { at: [0.27, 0, 0], yaw: 20, knee: [0.36, 0, 1] },
    body = { pel: [0, 0.868, 0], legs: W };
  const d = P({
    ...body,
    head: [0, 50, 0],
    armL: {
      ua: [1, 0.04, 0.1],
      fa: [1, 0.06, 0.04],
      pole: [0, -1, -0.3],
      palm: [1, 0, 0.1],
      fing: [-0.05, 1, 0.1],
      grip: 0.15,
    },
    armR: {
      ua: [0.93, -0.1, 0.14],
      fa: [-0.95, 0.1, 0.32],
      pole: [1, -0.1, -0.2],
      palm: [0, -0.3, -1],
      fing: [-1, 0.1, 0.1],
      grip: 0.8,
    },
  });
  const c = P({
    ...body,
    arms: {
      ua: [0.18, -0.62, 0.72],
      fa: [-0.62, 0.62, 0.42],
      pole: [1, -0.8, 0],
      palm: [-0.3, 0, -1],
      fing: [-0.5, 0.85, 0.15],
      grip: 0.12,
    },
  });
  X.qgBow = guided({
    full: {
      from: c,
      sides: 1,
      beats: [
        { say: 'Вдишване, опънете надясно', to: d },
        { say: 'Издишване, съберете ръцете', to: c },
      ],
    },
    face: 0,
    cam: { w: 2.0 },
  });
}
{
  // разделяне на небето и земята: едната ръка натиска спокойно надолу, движи се само другата
  const body = { pel: [0, 0.91, 0], legs: QG },
    down = H(0.22, -0.32, 0.08, DOWN, [0, 0, 1], { pole: [0.5, 0, -1] }),
    front = H(0.06, 0.12, 0.32, UP, [-0.8, 0, 0.5]);
  const c = P({ ...body, arms: down }),
    s = P({
      ...body,
      spine: [-2, 0, 0],
      head: [-4, 0, 0],
      arms: down,
      armL: H(0.13, 0.72, 0.06, UP, [-1, 0, 0.1], { pole: [1, 0, 0] }),
    }),
    via = [[0.5, P({ ...body, arms: down, armL: front })]];
  X.qgSplit = guided({
    full: {
      from: c,
      sides: 1,
      beats: [
        { say: 'Вдишване, дясната ръка нагоре', via, to: s },
        { say: 'Издишване, надолу', via, to: c },
      ],
    },
    face: 14,
    cam: { h: 2.5, y: 1.1, w: 1.5 },
  });
}
{
  // мъдрият бухал: движи се само главата
  const body = {
      pel: [0, 0.91, 0],
      legs: QG,
      arms: { ua: [0.16, -1, 0.04], fa: [0.1, -1, 0.18], palm: [-1, 0, -0.2] },
    },
    c = P(body);
  X.qgOwl = guided({
    full: {
      from: c,
      sides: 1,
      beats: [
        { say: 'Вдишване, поглед надясно', to: P({ ...body, spine: [0, 6, 0], head: [0, 56, 0] }) },
        { say: 'Издишване, в средата', to: c },
      ],
    },
    face: 0,
    cam: { y: 1.3, h: 1.35, w: 1.0 },
  });
}
export const EX = X;
