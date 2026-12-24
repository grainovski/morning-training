// Упражненията: поза по ключови кадри + указания. Подбрани за мъже 55+: умерено натоварване, без скокове,
// без дълбоки кофички на стол и без пълни коремни преси с дръпване на врата.
import { P, mirror, base, flow } from './poses.js';
const X = {};
const CROSS = { ua: [.16, -.80, .52], fa: [-.80, .60, .10], pole: [1, -.6, -.2], palm: [-.1, -.1, -1], fing: [-.75, .60, -.12], grip: .08 };  // ръце, кръстосани на гърдите
/** alt: изпълнява движението веднъж за едната и веднъж за другата страна. */
const alt = (keys) => [...keys, ...keys.map(([t, p]) => [t, mirror(p)])];
const HIPS = { ua: [.75, -.62, -.28], fa: [-.72, -.50, .30], pole: [1, 0, -.6], palm: [-.5, -.3, -.2], fing: [-.75, -.35, .55], grip: .12 };  // ръце на кръста
const FWD = { ua: [.05, -.05, 1], fa: [-.02, 0, 1], pole: [.6, -1, 0], palm: [-1, -.2, 0], grip: .1 };
const side = { az: 0, h: 2.05 };

// ───────── Загрявка ─────────
{ const up = P({ pel: [-.03, .925, 0], rot: [0, -4, 0], spine: [2, 8, 0],
    legL: { at: [.12, .30, .16], pitch: 18, knee: [0, 0, 1] }, armL: { ua: [.12, -1, -.42], fa: [.02, -.25, 1] }, armR: { ua: [.12, -1, .38], fa: [-.12, .25, 1] } });
  X.march = { keys: alt([[.55, up], [.55, P({ arms: { ua: [.12, -1, 0], fa: [0, -.25, 1] } })]]), face: 38 }; }
{ const a = (u, f) => P({ arms: { shr: [u, f] }, spine: [f * -.12, 0, 0] });
  X.shoulderRoll = { keys: [[.8, a(-4, 10)], [.8, a(20, 9)], [.8, a(17, -16)], [.8, a(-6, -12)]], face: 22, cam: { y: 1.25, h: 1.3, w: .9 } }; }
{ const open = P({ spine: [-7, 0, 0], arms: { ua: [1, -.05, -.22], fa: [1, 0, -.12], pole: [0, -1, -.3], palm: [0, .15, 1], grip: .08 } }), close = P({ spine: [5, 0, 0], arms: { ua: [.02, -.08, 1], fa: [-.42, 0, 1], pole: [.8, -.8, 0], palm: [-1, -.1, -.1], grip: .1 } });
  X.armOpen = { keys: [[1.2, close], [1.2, open]], face: 28, cam: { w: 1.9 } }; }
{ const t = (y) => P({ rot: [0, y * .25, 0], spine: [1, y, 0], head: [0, y * .1, 0], arms: { ua: [.85, -.35, .35], fa: [-1, .02, .42], pole: [1, -.3, -.2], palm: [0, -1, 0], fing: [-1, 0, .2], grip: .12 } });
  X.torsoTwist = { keys: [[1.3, t(38)], [1.3, t(-38)]], face: 15 }; }
{ const s = P({ spine: [0, 0, 24], pel: [-.045, .92, 0], rot: [0, 0, 3], head: [0, 0, 6], armR: { ua: [.42, 1, .05], fa: [-.45, 1, .05], pole: [1, 0, 0], palm: [-.7, -.7, 0], grip: .08 }, armL: HIPS });
  // навеждане наляво с вдигната дясна ръка (Z+ е към дясно за гледащия напред, затова огледално)
  const m = mirror(P({ ...{}, spine: [0, 0, 24], pel: [.045, .92, 0], rot: [0, 0, 3], head: [0, 0, 6], armL: { ua: [.42, 1, .05], fa: [-.45, 1, .05], pole: [1, 0, 0], palm: [-.7, -.7, 0], grip: .08 }, armR: HIPS }));
  X.sideBend = { keys: alt([[1.1, m], [.5, m], [1.0, P({ arms: HIPS })]]), face: 0, cam: { h: 2.35, y: 1.03 } }; }

// ───────── Без уреди ─────────
const wide = (o = {}) => ({ at: [.17, 0, 0], yaw: 14, knee: [.24, 0, 1], ...o });
{ const up = P({ legs: wide(), arms: { ...FWD, ua: [.12, -.95, .3], fa: [.02, -.8, .6] } });
  X.squat = { keys: [[1.7, up], [.4, P({ pel: [0, .56, -.27], rot: [30, 0, 0], spine: [8, 0, 0], head: [-26, 0, 0], legs: wide(), arms: { ...FWD, ua: [.08, .42, 1], fa: [-.02, .42, 1] } })], [1.4, P({ pel: [0, .56, -.27], rot: [30, 0, 0], spine: [8, 0, 0], head: [-26, 0, 0], legs: wide(), arms: { ...FWD, ua: [.08, .42, 1], fa: [-.02, .42, 1] } })], [.4, up]], face: 52 }; }
{ const s = P({ arms: HIPS }), b = P({ pel: [0, .665, -.16], rot: [5, 0, 0], legL: { at: [.12, 0, .22], knee: [.05, 0, 1], yaw: 4 }, legR: { at: [-.12, 0, -.62], heel: 48, knee: [.05, -.2, 1], yaw: 2 }, arms: HIPS });
  const s2 = P({ pel: [0, .915, .02], legL: { at: [.12, 0, .22], yaw: 4 }, legR: { at: [-.12, .10, -.22], pitch: 28, yaw: 3 }, arms: HIPS });
  const st = P({ pel: [0, .915, .12], legL: { at: [.12, 0, .22], yaw: 4 }, legR: { at: [-.12, 0, .12], yaw: 4 }, arms: HIPS });
  X.lunge = { keys: alt([[.7, st], [1.1, s2], [.4, b], [1.0, b], [.6, s2]]), face: 62, cam: { x: 0 } }; }
{ const h = 46, a = { ua: [.12, -1, .04], fa: [.06, -1, .2] };
  X.calf = { keys: [[1.2, P({ arms: a })], [.7, P({ pel: [0, 1.012, .078], legs: { heel: h }, arms: a })], [1.6, P({ pel: [0, 1.012, .078], legs: { heel: h }, arms: a })], [.4, P({ arms: a })]], face: 76 }; }
{ // лицева опора на стена: стената е към +Z
  const H = { ik: [.23, 1.34, .69], pole: [.75, -.8, -.1], pw: 1, palm: [.1, .05, 1], hw: 1, fing: [-.08, 1, .05], grip: .04 };
  const L = { at: [.12, 0, 0], yaw: 3, knee: [0, 0, 1] };
  const far = P({ pel: [0, .915, .115], rot: [7, 0, 0], legs: { ...L, heel: 4 }, arms: H }), near = P({ pel: [0, .90, .215], rot: [14, 0, 0], legs: { ...L, heel: 15 }, arms: H, head: [-6, 0, 0] });
  X.wallPush = { keys: [[1.6, far], [.3, near], [1.2, near], [.3, far]], props: { wall: [0, 0, .765] }, face: -72, cam: { x: -.3 } }; }
const MATCAM = (o = {}) => ({ y: .42, h: 1.25, w: 1.95, el: 14, ...o });
{ // мост: по гръб, глава към -Z
  const A = { ik: [.32, .05, -.02], pole: [1, .4, 0], pw: 1, palm: [0, -1, 0], hw: 1, fing: [.1, -.03, 1], grip: .05 };
  const L = { at: [.13, .012, .50], yaw: 4, knee: [.02, 1, .25] };
  const d = P({ pel: [0, .125, .06], rot: [-90, 0, 0], spine: [4, 0, 0], head: [8, 0, 0], legs: L, arms: A }), u = P({ pel: [0, .385, .10], rot: [-117, 0, 0], spine: [2, 0, 0], head: [34, 0, 0], legs: L, arms: A });
  X.bridge = { keys: [[1.4, d], [.9, u], [1.5, u], [.4, d]], props: { mat: [0, 0, -.1] }, face: 80, cam: MATCAM({ x: 0 }) }; }
{ // птица-куче: на четири крака, глава към +Z
  const H = { ik: [.17, .075, .44], pole: [.35, 0, -1], pw: 1, palm: [0, -1, 0], hw: 1, fing: [0, 0, 1], grip: .03 }, K = { at: [.11, .02, -.52], pitch: 78, knee: [0, -1, .9], yaw: 0 };
  const b = { pel: [0, .50, -.13], rot: [83, 0, 0], spine: [4, 0, 0], head: [-34, 0, 0] };
  const s = P({ ...b, arms: H, legs: K }), e = P({ ...b, arms: H, legs: K, armR: { ik: [-.19, .58, .97], pole: [.6, -1, 0], pw: 1, palm: [-1, 0, 0], hw: 1, fing: [0, .03, 1], grip: .06 }, legL: { at: [.11, .43, -.93], pitch: 80, knee: [0, -1, .3], yaw: 0 } });
  X.birdDog = { keys: alt([[1.4, s], [1.2, e], [1.3, e], [.4, s]]), props: { mat: [0, 0, 0] }, face: 78, cam: MATCAM({ w: 2.15 }) }; }
{ // мъртъв бръмбар
  const A = { ua: [.05, .03, 1], fa: [0, .03, 1], pole: [1, -.3, 0], palm: [-1, 0, 0], grip: .06 }, T = { at: [.10, .46, .49], pitch: 0, knee: [0, 1, -.2], yaw: 0 };
  const b = { pel: [0, .125, .02], rot: [-88, 0, 0], spine: [6, 0, 0], head: [10, 0, 0], arms: A, legs: T };
  const s = P(b), e = P({ ...b, armR: { ...A, ua: [.14, 1, .22], fa: [.05, 1, .2] }, legL: { at: [.10, .12, .82], pitch: 5, knee: [0, 1, .1], yaw: 0 } });
  X.deadBug = { keys: alt([[1.4, s], [.4, e], [1.4, e], [.3, s]]), props: { mat: [0, 0, 0] }, face: 80, cam: MATCAM({ w: 2.1 }) }; }
{ // планк на лакти от колене
  const A = { ik: [.12, .075, .60], pole: [.25, -1, -.5], pw: 1, palm: [-1, 0, 0], hw: 1, fing: [-.25, 0, 1], grip: .75 }, K = { at: [.10, .10, -.98], pitch: 105, knee: [0, -1, .3], yaw: 0 };
  const f = (d) => P({ pel: [0, .235 + d, -.17], rot: [74, 0, 0], spine: [2, 0, 0], head: [-10, 0, 0], arms: A, legs: K });
  X.plank = { keys: [[1.8, f(0)], [1.8, f(.008)]], props: { mat: [0, 0, -.22] }, face: 80, cam: MATCAM({ w: 2.2, y: .35 }) }; }
{ const arms = { ua: [.86, .42, .10], fa: [-.86, .44, -.10], pole: [1, .1, 0], palm: [-.5, -.5, -.3], fing: [-.6, .75, -.25], grip: .15 };
  const s = P({ arms }), c = P({ pel: [-.05, .92, 0], rot: [-3, -10, 0], spine: [24, 24, 0], arms: { ...arms, ua: [.62, .30, .7], fa: [-.8, .5, -.35] }, legL: { at: [.03, .46, .16], pitch: 15, knee: [-.25, 0, 1], yaw: 0 }, legR: { at: [-.11, 0, 0] } });
  X.kneeElbow = { keys: alt([[1.0, s], [.35, c], [.95, c], [.2, s]]), face: 18 }; }
{ const s = P({ pel: [-.04, .925, 0], arms: HIPS, legL: { at: [.10, .01, 0] } }), o = P({ pel: [-.075, .925, 0], rot: [0, 0, -2], spine: [0, 0, 4], arms: HIPS, legL: { at: [.52, .20, 0], roll: -22, yaw: 4 } });
  X.legSide = { keys: alt([[1.2, s], [.5, o], [1.2, o], [.2, s]]), face: 0 }; }

// ───────── Стол ─────────
const SIT = (o = {}) => ({ at: [.15, 0, .33], yaw: 8, knee: [.12, .4, 1], ...o });
const CH = { chair: [0, 0, -.10] };
{ const X1 = { ua: [.16, -.80, .52], fa: [-.80, .60, .10], pole: [1, -.6, -.2], palm: [-.1, -.1, -1], fing: [-.75, .60, -.12], grip: .08 };   // ръце кръстосани на гърдите
  const sit = P({ pel: [0, .555, -.08], rot: [2, 0, 0], legs: SIT(), arms: X1 }), lean = P({ pel: [0, .565, -.03], rot: [36, 0, 0], spine: [8, 0, 0], head: [-24, 0, 0], legs: SIT({ at: [.15, 0, .27] }), arms: X1 }), up = P({ pel: [0, .925, .27], legs: { at: [.15, 0, .27] }, arms: X1 });
  const sit2 = P({ pel: [0, .555, -.08], rot: [2, 0, 0], legs: SIT({ at: [.15, 0, .27] }), arms: X1 });
  X.sitStand = { keys: [[.8, sit2], [1.0, lean], [.7, up], [1.5, up], [.6, lean]], props: CH, face: 48, cam: { y: .84, h: 1.95 } }; }
{ // лицева опора с ръце на седалката: столът е към +Z, обърнат към човека
  const H = { ik: [.19, .51, .66], pole: [.75, -.1, -.8], pw: 1, palm: [.1, -1, -.1], hw: 1, fing: [.15, -.15, 1], grip: .1 }, L = { at: [.09, 0, -.74], heel: 40, yaw: 0, knee: [0, 0, 1] };
  const u = P({ pel: [0, .665, -.05], rot: [59, 0, 0], spine: [0, 0, 0], head: [-12, 0, 0], arms: H, legs: { ...L, heel: 28 } }), d = P({ pel: [0, .535, .02], rot: [71, 0, 0], spine: [0, 0, 0], head: [-14, 0, 0], arms: H, legs: { ...L, heel: 34 } });
  X.chairPush = { keys: [[1.7, u], [.3, d], [1.2, d], [.3, u]], props: { chair: [0, 0, .78, 180] }, face: 74, cam: { y: .6, h: 1.55, w: 2.1 } }; }
const BACK = { ik: [.15, .985, .40], pole: [.6, -.7, -.6], pw: 1, palm: [0, -1, .2], hw: 1, fing: [-.1, -.35, 1], grip: .42 }, CB = { chair: [0, 0, .66] };  // хваща облегалката
{ X.chairCalf = { keys: [[1.2, P({ arms: BACK })], [.8, P({ pel: [0, 1.012, .078], legs: { heel: 46 }, arms: BACK })], [1.6, P({ pel: [0, 1.012, .078], legs: { heel: 46 }, arms: BACK })], [.4, P({ arms: BACK })]], props: CB, face: 66, cam: { x: .2 } }; }
{ const s = P({ rot: [3, 0, 0], arms: BACK }), k = P({ rot: [12, 0, 0], spine: [-6, 0, 0], arms: BACK, legL: { at: [.13, .16, -.42], pitch: 32, yaw: 4, knee: [0, 0, 1] } });
  X.chairHipExt = { keys: alt([[1.2, s], [.6, k], [1.3, k], [.3, s]]), props: CB, face: 68, cam: { x: .1, w: 1.5 } }; }
{ const G = { ik: [.225, .475, -.10], pole: [.5, 0, -1], pw: 1, palm: [-.8, -.4, 0], hw: 1, fing: [0, -.7, .7], grip: .45 };
  const s = P({ pel: [0, .555, -.10], legs: SIT(), arms: G }), e = P({ pel: [0, .555, -.10], rot: [-3, 0, 0], legs: SIT(), arms: G, legL: { at: [.14, .43, .77], pitch: -22, yaw: 2, knee: [0, 1, .3] } });
  X.legExt = { keys: alt([[1.2, s], [.9, e], [1.3, e], [.3, s]]), props: CH, face: 58, cam: { y: .75, h: 1.75, w: 1.5 } };
  const L = P({ pel: [0, .555, -.02], rot: [-16, 0, 0], legs: { at: [.09, .02, .46], yaw: 2, knee: [0, .6, 1], pitch: -4 }, arms: { ...G, ik: [.215, .475, -.02] } }), U = P({ pel: [0, .555, -.02], rot: [-16, 0, 0], spine: [16, 0, 0], legs: { at: [.09, .34, .34], yaw: 2, knee: [0, 1, .5], pitch: 4 }, arms: { ...G, ik: [.215, .475, -.02] } });
  X.seatedKnees = { keys: [[1.3, L], [.5, U], [1.3, U], [.2, L]], props: CH, face: 60, cam: { y: .75, h: 1.75, w: 1.5 } }; }
{ const A = { ...BACK, ik: [-.33, .985, .02] };
  const cb = { chair: [.44, 0, .20, -90] }, hold = { ik: [-.30, .975, .10], pole: [.8, -.5, -.6], pw: 1, palm: [.15, -1, 0], hw: 1, fing: [.55, -.35, .7], grip: .35 };
  const Lg = { legL: { at: [.10, 0, .36], yaw: 3, knee: [.03, 0, 1] }, legR: { at: [-.10, 0, -.36], heel: 40, yaw: 2, knee: [.03, -.1, 1] } };
  const u = P({ pel: [0, .855, .02], ...Lg, armR: hold, armL: HIPS }), d = P({ pel: [0, .62, .0], rot: [3, 0, 0], ...Lg, armR: { ...hold }, armL: HIPS }); d.leg_r.heel = 52;
  X.splitSquat = { keys: [[1.6, u], [.4, d], [1.3, d], [.3, u]].map(([t, p]) => [t, mirror(p)]), props: cb, face: 62, sides: 1, cam: { w: 1.5 } }; }

// ───────── Гирички ─────────
const HANG = { ua: [.16, -1, .03], fa: [.07, -1, .16], palm: [-1, 0, .05], grip: .92 };
{ const s = P({ arms: { ...HANG, fa: [.10, -1, .16], palm: [-.3, .05, 1] } }), c = P({ arms: { ...HANG, ua: [.13, -1, .10], fa: [.06, .92, .62], palm: [0, .5, -1] } });
  const m = P({ arms: { ...HANG, ua: [.13, -1, .06], fa: [.08, -.1, 1], palm: [0, 1, .1] } });
  X.curl = { keys: [[.75, s], [.7, m], [.3, c], [.95, c], [.95, m], [.2, s]], db: 2, face: 40 }; }
{ const lo = { ua: [.72, -.72, .18], fa: [.02, 1, .10], pole: [.6, -1, 0], palm: [0, 0, 1], grip: .92 }, hi = { ua: [.40, 1, .10], fa: [-.12, 1, .04], pole: [1, 0, .15], palm: [0, 0, 1], grip: .92 }, mid = { ua: [.92, .15, .16], fa: [-.02, 1, .06], pole: [.8, -.6, 0], palm: [0, 0, 1], grip: .92 };
  const k = (o, a = {}) => [[.8, P({ ...o, arms: { ...lo, ...a } })], [.8, P({ ...o, arms: { ...mid, ...a } })], [.3, P({ ...o, arms: { ...hi, ...a } })], [.9, P({ ...o, arms: { ...hi, ...a } })], [.9, P({ ...o, arms: { ...mid, ...a } })], [.2, P({ ...o, arms: { ...lo, ...a } })]];
  X.press = { keys: k({}), db: 2, face: 24, cam: { h: 2.4, y: 1.06 } };
  X.seatedPress = { keys: k({ pel: [0, .555, -.10], legs: SIT() }), db: 2, props: CH, face: 32, cam: { h: 2.05, y: .9 } }; }
{ // със свити лакти: лостът е къс, затова 4 кг са умерени за раменете
  const d = P({ arms: { ...HANG, ua: [.16, -1, .04], fa: [.04, -.12, 1], pole: [.2, -1, -.6], palm: [-1, 0, 0] } }), u = P({ arms: { ...HANG, ua: [1, -.12, .16], fa: [.10, -.10, 1], pole: [1, -.3, -.6], palm: [0, -1, 0] } });
  X.lateral = { keys: [[1.4, d], [.4, u], [1.8, u], [.3, d]], db: 2, face: 24, cam: { w: 1.5 } }; }
const HINGE = { pel: [0, .85, -.20], rot: [56, 0, 0], spine: [4, 0, 0], head: [-26, 0, 0] };
{ const d = P({ ...HINGE, arms: { ...HANG, ua: [.10, -.52, .86], fa: [.04, -.55, .84], palm: [-1, 0, 0] } }), u = P({ ...HINGE, arms: { ...HANG, ua: [.28, -.93, -.36], fa: [-.02, -.52, .86], palm: [-1, 0, 0] } });
  X.row = { keys: [[1.1, d], [.5, u], [1.4, u], [.3, d]], db: 2, face: 62 }; }
{ const s = P({ arms: { ...HANG, ua: [.10, -1, .12], fa: [.02, -1, .22], palm: [-.15, 0, -1] } }), d = P({ pel: [0, .86, -.22], rot: [62, 0, 0], spine: [4, 0, 0], head: [-24, 0, 0], arms: { ...HANG, ua: [.08, -.50, .86], fa: [.0, -.50, .86], palm: [-.1, -.8, -.6] } });
  X.rdl = { keys: [[1.9, s], [.4, d], [1.4, d], [.4, s]], db: 2, face: 64 }; }
{ const G = { ikc: [.062, .115, .235], pole: [.55, -1, 0], palm: [-1, .25, .1], fing: [-.12, .75, .65], grip: .22 };
  const u = P({ legs: wide(), arms: G }), d = P({ pel: [0, .56, -.25], rot: [27, 0, 0], spine: [5, 0, 0], head: [-20, 0, 0], legs: wide(), arms: G });
  X.goblet = { keys: [[1.8, u], [.4, d], [1.4, d], [.4, u]], db: 'l', goblet: 1, face: 50 }; }
{ const b = { pel: [0, .125, .10], rot: [-88, 0, 0], spine: [2, 0, 0], head: [6, 0, 0], legs: { at: [.14, .012, .56], yaw: 4, knee: [.02, 1, .25] } };
  const lo = P({ ...b, arms: { ua: [.86, -.50, .03], fa: [-.05, .0, 1], pole: [.6, 0, -1], palm: [0, -1, 0], grip: .92 } }), hi = P({ ...b, arms: { ua: [.16, -.02, 1], fa: [-.08, 0, 1], pole: [1, -.6, 0], palm: [0, -1, 0], grip: .92 } });
  X.floorPress = { keys: [[1.3, lo], [.4, hi], [1.6, hi], [.3, lo]], db: 2, props: { mat: [0, 0, -.05] }, face: 72, cam: MATCAM({ el: 18 }) }; }
{ const up = P({ pel: [-.03, .925, 0], legL: { at: [.12, .30, .16], pitch: 18, knee: [0, 0, 1] }, arms: HANG });
  X.dbMarch = { keys: alt([[.8, up], [.8, P({ arms: HANG })]]), db: 2, face: 38 }; }
{ // гребане с една ръка с опора на седалката: столът е отпред, обърнат към човека
  const sup = { ik: [-.13, .50, .57], pole: [.3, 0, -1], pw: 1, palm: [0, -1, 0], hw: 1, fing: [0, -.1, 1], grip: .08 };
  const b = { pel: [.02, .80, -.15], rot: [64, 0, 0], spine: [2, 0, 0], head: [-20, 0, 0], armR: sup, legL: { at: [.15, 0, -.28], yaw: 8 }, legR: { at: [-.12, 0, .10], yaw: 6 } };
  const d = P({ ...b, armL: { ...HANG, ua: [.10, -.45, .9], fa: [.04, -.47, .88], palm: [-1, 0, 0] } }), u = P({ ...b, spine: [2, 4, 0], armL: { ...HANG, ua: [.24, -.95, -.32], fa: [0, -.42, .9], palm: [-1, 0, 0] } });
  X.oneRow = { keys: [[1.1, d], [.5, u], [1.4, u], [.3, d]].map(([t, p]) => [t, mirror(p)]), db: 'r', props: { chair: [0, 0, .70, 180] }, face: 62, sides: 1, cam: { y: .75, h: 1.8, w: 1.75 } }; }
{ const H = { ...HANG, ua: [.20, -1, .10], fa: [.10, -1, .16] }, H2 = { ...HANG, ua: [.22, -.80, .60], fa: [.12, -.80, .60] };
  const f = SIT({ at: [.15, 0, .27] }), sit = P({ pel: [0, .555, -.08], rot: [2, 0, 0], legs: f, arms: { ...H, ua: [.30, -1, .10], fa: [.16, -1, .22] } }), lean = P({ pel: [0, .565, -.03], rot: [36, 0, 0], spine: [6, 0, 0], head: [-22, 0, 0], legs: f, arms: H2 }), up = P({ pel: [0, .925, .27], legs: { at: [.15, 0, .27] }, arms: H });
  X.sitStandDb = { keys: [[.8, sit], [1.0, lean], [.7, up], [1.5, up], [.6, lean]], db: 2, props: CH, face: 48, cam: { y: .84, h: 1.95 } }; }

// ───────── Уред за коремни преси ─────────
const BP = { bench: [0, 0, 0] }, BCAM = { y: .52, h: 1.5, w: 2.35, el: 10 };
const BL = { at: [.115, .185, .655], pitch: 22, yaw: 0, knee: [0, 1, .15] };
const lie = (pit, sp, o = {}) => P({ pel: [0, .395, .02], rot: [pit, 0, 0], spine: [sp, 0, 0], head: [Math.min(sp * .35, 14), 0, 0], legs: BL, arms: CROSS, ...o });
{ X.benchCrunch = { keys: [[1.3, lie(-95, 2)], [.6, lie(-88, 44)], [1.8, lie(-88, 44)], [.4, lie(-95, 2)]], props: BP, face: 80, cam: BCAM }; }
{ const s = lie(-95, 2), c = lie(-86, 42, { spine: [40, 26, 0], head: [8, 6, 0] }); X.benchTwist = { keys: alt([[1.4, s], [.5, c], [1.6, c], [.3, s]]), props: BP, face: 66, cam: BCAM }; }
{ const F = { ...FWD, ua: [.10, -.12, 1], fa: [0, .05, 1] }, u = lie(-22, 16, { arms: F, pel: [0, .405, .02], head: [2, 0, 0] }), d = lie(-58, 24, { arms: { ...F, ua: [.10, .02, 1] }, head: [10, 0, 0] });
  X.benchNeg = { keys: [[2.6, u], [.8, d], [1.5, d], [.4, u]], props: BP, face: 78, cam: { ...BCAM, h: 1.7, y: .62 } }; }
{ const H = { ik: [.2, .40, -1.03], pole: [1, .7, .1], pw: 1, palm: [-1, 0, 0], hw: 1, fing: [-.1, .35, -.9], grip: .8 };
  const g = (at) => P({ pel: [0, .395, .02], rot: [-94, 0, 0], spine: [2, 0, 0], head: [4, 0, 0], arms: H, legs: { at, pitch: -15, yaw: 0, knee: [0, 1, .2] } });
  const a = g([.09, .46, .72]), u = P({ pel: [0, .41, .0], rot: [-104, 0, 0], spine: [14, 0, 0], head: [6, 0, 0], arms: H, legs: { at: [.09, .80, .34], pitch: -5, yaw: 0, knee: [0, 1, -.4] } });
  X.benchKnees = { keys: [[1.4, a], [.5, u], [1.7, u], [.3, a]], props: BP, face: 78, cam: { ...BCAM, h: 1.7, y: .62 } }; }

// ───────── Разтягане ─────────
{ const o = P({ spine: [-10, 0, 0], head: [-4, 0, 0], arms: { ua: [.75, -.62, -.55], fa: [.35, -.9, -.45], pole: [.5, 0, -1], palm: [0, .2, 1], grip: .06, shr: [-4, -14] } });
  X.chestStretch = { keys: [[2, P({ arms: { palm: [-.4, 0, 1] } })], [3, o], [1.5, o]], face: 40, cam: { w: 1.5 } }; }
{ const l = P({ pel: [0, .845, .04], rot: [4, 0, 0], legL: { at: [.12, 0, .36], yaw: 2, knee: [.05, 0, 1] }, legR: { at: [-.12, 0, -.30], yaw: 2, knee: [.05, 0, 1] }, arms: { ...HIPS } });
  const l2 = P({ pel: [0, .80, .10], rot: [7, 0, 0], legL: { at: [.12, 0, .36], yaw: 2, knee: [.05, 0, 1] }, legR: { at: [-.12, 0, -.30], yaw: 2, knee: [.05, 0, 1] }, arms: { ...HIPS } });
  X.calfStretch = { keys: [[2.4, l], [3, l2]], face: 66, sides: 1, cam: { w: 1.5 } }; }
{ const s = P({ arms: { palm: [-1, 0, 0] } }), m = P({ arms: { ua: [1, .02, .12], fa: [1, .1, .1], pole: [0, -1, 0], palm: [0, .6, .6], grip: .08 } }), u = P({ spine: [-4, 0, 0], head: [-6, 0, 0], arms: { ua: [.32, 1, .06], fa: [-.04, 1, .02], pole: [1, 0, 0], palm: [-1, 0, 0], grip: .06 } });
  X.breathe = { keys: [[1.8, s], [1.8, m], [.8, u], [2.0, u], [2.2, m]], face: 12, cam: { h: 2.5, y: 1.1, w: 1.8 } }; }
{ const s = P({ pel: [0, .555, -.06], legs: SIT({ at: [.13, 0, .33] }), legL: { at: [.13, .02, .70], pitch: -24, yaw: 2, knee: [0, 1, .2] }, arms: { ik: [.13, .615, .20], pole: [.6, 0, -1], pw: 1, palm: [0, -1, 0], hw: 1, fing: [0, -.3, 1], grip: .1 } });
  const f = P({ pel: [0, .555, -.06], rot: [30, 0, 0], spine: [6, 0, 0], head: [-10, 0, 0], legs: SIT({ at: [.13, 0, .33] }), legL: { at: [.13, .02, .70], pitch: -24, yaw: 2, knee: [0, 1, .2] }, arms: { ik: [.13, .54, .36], pole: [.6, 0, -1], pw: 1, palm: [0, -1, -.1], hw: 1, fing: [0, -.35, 1], grip: .1 } });
  X.hamStretch = { keys: [[2.4, s], [3, f], [1, f]], props: CH, face: 62, sides: 1, cam: { y: .75, h: 1.75, w: 1.6 } }; }
// ───────── Тай Чи и Чигун ─────────
// Бавни непрекъснати движения: меки колене, малка крачка с петата напред, завъртане от кръста.
// Китките са зададени спрямо гърдите [навън, нагоре, напред], за да следват завъртането на трупа.
const H = (x, y, z, palm, fing, o = {}) => ({ ikc: [x, y, z], palm, fing, pole: [.8, -1, -.1], grip: .1, ...o });
const DOWN = [0, -1, 0], UP = [0, 1, 0];
const TOP = H(.02, .17, .33, DOWN, [-1, 0, .25]), LOW = H(-.02, -.16, .30, UP, [-1, .05, .3]);       // „топката“: горна и долна ръка
const TC = { at: [.23, 0, 0], yaw: 14, knee: [.22, 0, 1] };
{ // държане на топката с прехвърляне на тежестта
  const r = P({ pel: [-.11, .835, 0], rot: [0, -8, 0], spine: [1, -22, 0], legs: TC, armR: TOP, armL: LOW });
  const m = P({ pel: [0, .855, 0], spine: [1, 0, 0], legs: TC, armR: H(.17, .06, .36, [-1, -.1, 0], [-.2, .2, 1]), armL: H(.17, -.04, .36, [-1, .1, 0], [-.2, .2, 1]) });
  X.tcBall = { keys: flow(alt([[.9, r], [1.5, r], [1.6, m]])), face: 18, cam: { w: 1.5 } }; }
{ // ръце като облаци
  const hi = H(-.02, .27, .38, [-.25, 0, -1], [-.75, .65, .15]), lo = H(-.02, -.17, .28, [0, -.5, -1], [-1, -.1, .2]);
  const c = P({ pel: [0, .845, 0], spine: [0, 6, 0], legs: TC, armL: hi, armR: lo });
  const e = P({ pel: [.12, .835, 0], rot: [0, 10, 0], spine: [0, 34, 0], legs: TC, armL: H(.12, .24, .40, [0, -.4, 1], [-.2, .9, .4]), armR: H(-.08, -.02, .32, [-.1, .2, -1], [-1, .35, .15]) });
  X.tcClouds = { keys: flow(alt([[1.9, c], [1.9, e]])), face: 0, cam: { w: 1.7 } }; }
const STEP = { yaw: 12, knee: [.12, 0, 1] }, BACKF = { at: [-.15, 0, -.05], yaw: 34, knee: [.45, 0, 1] };
/** Крачка с левия крак: събрани стъпала → петата напред → тежестта напред → назад. a = ръце преди крачката, b = след нея. */
const stepFwd = (a, b, mid) => { const back = { pel: [-.10, .845, -.03], legR: BACKF, spine: [1, -14, 0] };
  return alt([
    [1.0, P({ ...back, ...a, legL: { ...STEP, at: [.15, .012, -.05], heel: 14 } })],
    [.8, P({ ...back, ...a, legL: { ...STEP, at: [.18, .07, .17], pitch: -8 } })],
    [1.5, P({ ...back, pel: [-.07, .825, 0], ...a, legL: { ...STEP, at: [.24, .012, .40], pitch: -16 } })],
    [1.2, P({ pel: [.03, .82, .13], rot: [0, 5, 0], spine: [1, 2, 0], ...mid, legR: BACKF, legL: { ...STEP, at: [.24, 0, .40] } })],
    [1.1, P({ pel: [.10, .81, .22], rot: [0, 10, 0], spine: [2, 12, 0], ...b, legR: BACKF, legL: { ...STEP, at: [.24, 0, .40] } })],
    [1.1, P({ pel: [.10, .81, .22], rot: [0, 10, 0], spine: [2, 12, 0], ...b, legR: BACKF, legL: { ...STEP, at: [.24, 0, .40] } })],
    [.9, P({ pel: [-.07, .84, .02], ...mid, legR: BACKF, legL: { ...STEP, at: [.22, .05, .28], pitch: -12 } })],
    [.8, P({ pel: [-.05, .85, -.03], ...mid, legR: BACKF, legL: { ...BACKF, at: [.15, .035, -.05], heel: 6 } })],
  ]); };
{ // разделяне на гривата на дивия кон
  const a = { armR: TOP, armL: LOW }, mid = { armR: H(.08, .02, .33, DOWN, [-.7, 0, .7]), armL: H(.06, .08, .36, [-.5, .5, -.6], [-.5, .4, .7]) };
  const b = { armL: H(.12, .30, .44, [-.5, .35, -.8], [.0, .75, .65]), armR: H(.20, -.30, .10, DOWN, [.05, 0, 1]) };
  X.tcMane = { keys: flow(stepFwd(a, b, mid)), face: 40, cam: { w: 1.6 } }; }
{ // докосване на коляното с тласък напред
  const a = { armR: H(.12, .33, .16, [-.3, -.1, 1], [-.1, 1, .2]), armL: H(-.05, .08, .30, DOWN, [-1, 0, .3]) }, mid = { armR: H(.08, .28, .28, [-.1, 0, 1], [0, 1, .2]), armL: H(.06, -.27, .34, DOWN, [-.4, -.1, 1]) };
  const b = { armR: H(.03, .20, .455, [0, .05, 1], [-.05, 1, .15]), armL: H(.24, -.32, .14, DOWN, [0, 0, 1]) };
  X.tcBrush = { keys: flow(stepFwd(a, b, mid)), face: 40, cam: { w: 1.6 } }; }
{ // златен петел на един крак
  const s = P({ pel: [-.05, .905, 0], legR: { at: [-.10, 0, 0] }, legL: { at: [.09, .012, .02], heel: 12 }, armL: H(.16, -.24, .20, DOWN, [0, 0, 1]), armR: H(.18, -.28, .10, DOWN, [0, 0, 1]) });
  const u = P({ pel: [-.085, .915, 0], legR: { at: [-.10, 0, 0], yaw: 14 }, legL: { at: [.10, .36, .16], pitch: 18, yaw: 4, knee: [.05, 0, 1] }, armL: H(.10, .24, .34, [-1, 0, .1], [0, 1, .3], { pole: [.3, -1, 0] }), armR: H(.20, -.30, .08, DOWN, [0, 0, 1]) });
  X.tcRooster = { keys: flow(alt([[1.9, s], [2.2, u], [1.7, u]])), face: 32 }; }
const QG = { at: [.17, 0, 0], yaw: 8, knee: [.16, 0, 1] };
{ // двете ръце подпират небето
  const low = P({ pel: [0, .905, 0], legs: QG, arms: H(.085, -.20, .24, UP, [-1, 0, .15]) }), chest = P({ pel: [0, .912, 0], legs: QG, arms: H(.085, .14, .24, [0, .5, -.8], [-1, .1, .1]) });
  const face = P({ pel: [0, .918, 0], legs: QG, arms: H(.085, .40, .26, [0, .5, 1], [-1, .1, 0], { pole: [1, -.2, 0] }) });
  const up = P({ pel: [0, .922, 0], spine: [-3, 0, 0], head: [-10, 0, 0], legs: QG, arms: H(.085, .74, .06, UP, [-1, 0, -.1], { pole: [1, 0, 0] }) });
  const out = P({ pel: [0, .915, 0], legs: QG, arms: H(.62, .24, .08, [.2, -1, .3], [1, .1, .1], { pole: [.2, -1, -.2] }) });
  X.qgHeaven = { keys: flow([[1.7, low], [1.2, chest], [1.6, face], [2.2, up], [2.0, up], [2.2, out]]), face: 16, cam: { h: 2.55, y: 1.12, w: 1.6 } }; }
{ // опъване на лъка
  const W = { at: [.36, 0, 0], yaw: 24, knee: [.5, 0, 1] };
  const d = P({ pel: [0, .765, -.03], rot: [4, 0, 0], legs: W, head: [0, 62, 0], armL: { ua: [1, .04, .10], fa: [1, .06, .04], pole: [0, -1, -.3], palm: [1, 0, .1], fing: [-.05, 1, .1], grip: .15 }, armR: { ua: [.93, -.10, .14], fa: [-.95, .10, .32], pole: [1, -.1, -.2], palm: [0, -.3, -1], fing: [-1, .1, .1], grip: .8 } });
    const c = P({ pel: [0, .86, 0], legs: W, armL: { ua: [.18, -.62, .72], fa: [-.62, .62, .42], pole: [1, -.8, 0], palm: [-.3, 0, -1], fing: [-.5, .85, .15], grip: .12 }, armR: { ua: [.18, -.62, .72], fa: [-.62, .62, .42], pole: [1, -.8, 0], palm: [-.3, 0, -1], fing: [-.5, .85, .15], grip: .12 } });
  X.qgBow = { keys: flow(alt([[2.1, c], [1.6, d], [1.9, d]])), face: 0, cam: { w: 2.0 } }; }
{ // разделяне на небето и земята
  const c = P({ pel: [0, .90, 0], legs: QG, armL: H(-.01, .02, .28, UP, [-1, 0, .2]), armR: H(-.01, .10, .30, DOWN, [-1, 0, .2]) });
  const s = P({ pel: [0, .922, 0], spine: [-2, 0, 0], head: [-4, 0, 0], legs: QG, armL: H(.13, .72, .06, UP, [-1, 0, .1], { pole: [1, 0, 0] }), armR: H(.24, -.34, .04, DOWN, [0, 0, 1], { pole: [.5, 0, -1] }) });
  X.qgSplit = { keys: flow(alt([[2.1, c], [1.8, s], [1.9, s]])), face: 14, cam: { h: 2.5, y: 1.1, w: 1.5 } }; }
{ // мъдрият бухал гледа назад
  const c = P({ pel: [0, .905, 0], legs: QG, arms: { ua: [.16, -1, .08], fa: [.10, -1, .22], palm: [-.6, 0, -.8] } });
  const t = P({ pel: [0, .918, 0], spine: [-4, 12, 0], head: [0, 58, 0], legs: QG, arms: { ua: [.34, -1, -.18], fa: [.30, -1, -.02], palm: [.2, 0, 1], grip: .06, shr: [-4, -12] } });
  X.qgOwl = { keys: flow(alt([[1.9, c], [1.7, t], [1.8, t]])), face: 10, cam: { y: 1.2, h: 1.5, w: 1.1 } }; }
export const EX = X;
