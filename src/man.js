// Човешката фигура: зареждане на мрежата, скелет и решаване на позите (права и обратна кинематика).
import * as THREE from 'three';
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const D2R = Math.PI / 180;
const eul = (p = 0, y = 0, r = 0) =>
  new THREE.Quaternion().setFromEuler(new THREE.Euler(p * D2R, y * D2R, r * D2R, 'YXZ'));
/** Завъртане, което пренася двойката (посока, ос) от покой в новата двойка. */
function frame(dir, axis) {
  const d = dir.clone().normalize(),
    a = axis.clone().addScaledVector(d, -axis.dot(d)).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, a, d.clone().cross(a)));
}
const between = (d0, a0, d1, a1) => frame(d1, a1).multiply(frame(d0, a0).invert());

export class Man {
  constructor(meta, bin, tex) {
    this.meta = meta;
    this.group = new THREE.Group();
    const B = (this.B = {});
    this.bones = meta.bones.map((b, i) => {
      B[b.name] = i;
      const o = new THREE.Bone();
      o.name = b.name;
      return o;
    });
    this.head = meta.bones.map((b) => V(b.head));
    this.tail = meta.bones.map((b) => V(b.tail));
    this.off = meta.bones.map((b, i) =>
      b.parent < 0 ? this.head[i].clone() : this.head[i].clone().sub(this.head[b.parent]),
    );
    meta.bones.forEach((b, i) => {
      this.bones[i].position.copy(this.off[i]);
      if (b.parent >= 0) this.bones[b.parent].add(this.bones[i]);
    });
    this.group.add(this.bones[0]);
    this.group.updateMatrixWorld(true);
    this.skeleton = new THREE.Skeleton(this.bones);
    this.meshes = {};
    this.blinkers = [];
    for (const [name, m] of Object.entries(meta.meshes)) {
      const g = new THREE.BufferGeometry(),
        at = (A, k, n, norm) => new THREE.BufferAttribute(new A(bin, m[k][0], m[k][1]), n, norm);
      g.setAttribute('position', at(Float32Array, 'pos', 3));
      g.setAttribute('normal', at(Int16Array, 'nrm', 3, true));
      g.setAttribute('uv', at(Float32Array, 'uv', 2));
      g.setAttribute('skinIndex', at(Uint8Array, 'j', 4));
      g.setAttribute('skinWeight', at(Uint8Array, 'w', 4, true));
      g.setIndex(at(Uint16Array, 'idx', 1));
      if (m.blink) {
        const s = new Int16Array(bin, m.blink[0], m.blink[1]),
          f = new Float32Array(s.length);
        for (let i = 0; i < s.length; i++) f[i] = s[i] * 1e-5;
        g.morphAttributes.position = [new THREE.BufferAttribute(f, 3)];
        g.morphTargetsRelative = true;
      }
      const mesh = new THREE.SkinnedMesh(g, tex[name]);
      mesh.frustumCulled = false;
      mesh.castShadow = !['brow', 'lash', 'eyes'].includes(name);
      mesh.receiveShadow = true;
      mesh.bind(this.skeleton, new THREE.Matrix4());
      this.group.add(mesh);
      this.meshes[name] = mesh;
      if (m.blink) this.blinkers.push(mesh);
    }
    // анатомични оси в покой
    const h = (n) => this.head[B[n]],
      dir = (a, b) => h(b).clone().sub(h(a)).normalize();
    this.R = {};
    for (const s of ['l', 'r']) {
      const sg = s === 'l' ? 1 : -1,
        ua = dir('upperarm_' + s, 'lowerarm_' + s),
        fa = dir('lowerarm_' + s, 'hand_' + s);
      const fing = dir('hand_' + s, 'middle_01_' + s),
        across = dir('pinky_01_' + s, 'index_01_' + s);
      const palm = across.clone().cross(fing).multiplyScalar(-sg).normalize(); // сочи навън от дланта
      this.R[s] = {
        sg,
        ua,
        fa,
        hinge: ua.clone().cross(fa).normalize(),
        fing,
        palm,
        across,
        L1: h('upperarm_' + s).distanceTo(h('lowerarm_' + s)),
        L2: h('lowerarm_' + s).distanceTo(h('hand_' + s)),
        th: dir('thigh_' + s, 'calf_' + s),
        ca: dir('calf_' + s, 'foot_' + s),
        kx: v3(1, 0, 0),
        T1: h('thigh_' + s).distanceTo(h('calf_' + s)),
        T2: h('calf_' + s).distanceTo(h('foot_' + s)),
        ball: h('ball_' + s)
          .clone()
          .sub(h('foot_' + s)),
        ank: h('foot_' + s).y,
      };
      const c = [];
      for (const f of ['index', 'middle', 'ring', 'pinky'])
        for (const k of ['01', '02', '03']) {
          const i = B[`${f}_${k}_${s}`],
            d = this.tail[i].clone().sub(this.head[i]).normalize();
          c.push([i, d.clone().cross(palm).normalize(), k === '01' ? 72 : k === '02' ? 88 : 55]);
        }
      this.R[s].curl = c;
      this.R[s].thumb = ['01', '02', '03'].map((k) => {
        const i = B[`thumb_${k}_${s}`],
          d = this.tail[i].clone().sub(this.head[i]).normalize();
        return [
          i,
          d.clone().cross(palm.clone().addScaledVector(across, -0.6)).normalize(),
          k === '01' ? 18 : k === '02' ? 30 : 38,
        ];
      });
    }
    this.Q = this.bones.map(() => new THREE.Quaternion());
    this.P = this.bones.map(() => new THREE.Vector3());
  }
  blink(v) {
    for (const m of this.blinkers) m.morphTargetInfluences[0] = v;
  }
  /** Поза: вижте poses.js за описание на полетата. */
  pose(p) {
    const { Q, P, B, off, meta } = this,
      set = (n, q) => {
        const i = B[n],
          pa = meta.bones[i].parent;
        Q[i].copy(q);
        P[i].copy(off[i]).applyQuaternion(Q[pa]).add(P[pa]);
        return i;
      };
    Q[0].identity();
    P[0].copy(off[0]);
    const pq = eul(...p.rot);
    Q[1].copy(pq);
    P[1].set(p.pel[0], p.pel[1], p.pel[2]);
    const sp = p.spine;
    let q = pq;
    [
      ['spine_01', 0.3],
      ['spine_02', 0.35],
      ['spine_03', 0.35],
    ].forEach(([n, f]) => {
      q = q.clone().multiply(eul(sp[0] * f, sp[1] * f, sp[2] * f));
      set(n, q);
    });
    const chest = q;
    const hd = p.head;
    q = chest.clone().multiply(eul(hd[0] * 0.45, hd[1] * 0.45, hd[2] * 0.45));
    set('neck_01', q);
    q = q.clone().multiply(eul(hd[0] * 0.55, hd[1] * 0.55, hd[2] * 0.55));
    set('head', q);
    set('eye_l', q);
    set('eye_r', q);
    for (const s of ['l', 'r']) this.arm(s, p, chest, set);
    for (const s of ['l', 'r']) this.leg(s, p, pq, set);
    this.bones.forEach((b, i) => {
      const pa = meta.bones[i].parent;
      if (pa < 0) return;
      b.quaternion.copy(Q[pa]).invert().multiply(Q[i]);
      if (i === 1) b.position.copy(P[1]).sub(P[0]);
    });
  }
  arm(s, p, chest, set) {
    const { B, P, Q } = this,
      r = this.R[s],
      sg = r.sg,
      a0 = p['arm_' + s],
      a = a0.ikc
        ? {
            ...a0,
            ik: v3(a0.ikc[0] * sg, a0.ikc[1], a0.ikc[2])
              .applyQuaternion(chest)
              .add(P[B.spine_03])
              .toArray(),
          }
        : a0,
      M = (v) => v3(v[0] * sg, v[1], v[2]);
    const cw = (v) => M(v).applyQuaternion(chest),
      dirOf = (v) => (a.world ? M(v) : cw(v));
    let ua,
      fa,
      pole = (a.pw ? M(a.pole) : cw(a.pole)).normalize();
    // лопатката и ключицата помагат при вдигане на ръката
    const clav = (up, fw) => set('clavicle_' + s, chest.clone().multiply(eul(0, -fw * sg, up * sg)));
    const est = a.ik
      ? V(a.ik).sub(P[B['spine_03']]).normalize().applyQuaternion(chest.clone().invert()).y
      : V(a.ua).normalize().y;
    const auto = Math.max(0, est + 0.15) * 24;
    clav(a.shr[0] + auto, a.shr[1]);
    const sh = P[set('upperarm_' + s, chest)].clone();
    if (a.ik) {
      const t = V(a.ik).sub(sh);
      let L = Math.min(t.length(), (r.L1 + r.L2) * 0.998);
      t.normalize();
      const ca = (r.L1 * r.L1 + L * L - r.L2 * r.L2) / (2 * r.L1 * L),
        A = Math.acos(Math.min(1, Math.max(-1, ca)));
      const n = pole.clone().addScaledVector(t, -pole.dot(t)).normalize();
      ua = t.clone().multiplyScalar(Math.cos(A)).addScaledVector(n, Math.sin(A));
      fa = t.clone().multiplyScalar(L).addScaledVector(ua, -r.L1).normalize();
    } else {
      ua = dirOf(a.ua).normalize();
      fa = dirOf(a.fa).normalize();
    }
    const hinge = ua.clone().cross(fa).addScaledVector(ua.clone().cross(pole).normalize(), -0.12).normalize();
    const uq = between(r.ua, r.hinge, ua, hinge),
      fq = between(r.fa, r.hinge, fa, hinge);
    set('upperarm_' + s, uq);
    const inv = chest.clone().invert(),
      sw = chest
        .clone()
        .multiply(new THREE.Quaternion().setFromUnitVectors(r.ua, ua.clone().applyQuaternion(inv).normalize()));
    set('upperarm_tw_' + s, sw.slerp(uq, 0.4));
    set('lowerarm_' + s, fq);
    let palm = a.hw ? M(a.palm) : cw(a.palm),
      fd = a.fing ? (a.hw ? M(a.fing) : cw(a.fing)).normalize() : fa.clone();
    const hq = between(r.fing, r.palm, fd, palm);
    if (!a.fing) {
      // китката остава в естествения си ъгъл
      hq.copy(between(r.fing, r.palm, fa, palm));
    }
    const rel = fq.clone().invert().multiply(hq),
      ax = r.fa,
      tw = 2 * Math.atan2(rel.x * ax.x + rel.y * ax.y + rel.z * ax.z, rel.w);
    const t = Math.atan2(Math.sin(tw), Math.cos(tw));
    set('lowerarm_tw_' + s, fq.clone().multiply(new THREE.Quaternion().setFromAxisAngle(ax, t * 0.85)));
    set('hand_' + s, hq);
    for (const [i, axx, deg] of r.curl)
      set(
        this.meta.bones[i].name,
        Q[this.meta.bones[i].parent].clone().multiply(new THREE.Quaternion().setFromAxisAngle(axx, deg * a.grip * D2R)),
      );
    for (const [i, axx, deg] of r.thumb)
      set(
        this.meta.bones[i].name,
        Q[this.meta.bones[i].parent].clone().multiply(new THREE.Quaternion().setFromAxisAngle(axx, deg * a.grip * D2R)),
      );
  }
  leg(s, p, pq, set) {
    const { P } = this,
      r = this.R[s],
      sg = r.sg,
      l = p['leg_' + s];
    // стъпало: at = точка под глезена на пода; heel = вдигане на петата; pitch = наклон на цялото стъпало
    const S0 = -3.4; // подметката в покой е леко наклонена напред
    const yaw = l.yaw * sg,
      fq0 = eul(S0, yaw, 0),
      fq = eul(S0 + l.pitch + l.heel, yaw, l.roll * sg);
    const ank = v3(l.at[0], l.at[1] + r.ank, l.at[2]);
    if (l.heel) {
      const b = r.ball.clone().applyQuaternion(fq0).add(ank);
      ank.copy(b).sub(r.ball.clone().applyQuaternion(eul(S0 + l.heel, yaw, 0)));
    }
    const hip = P[set('thigh_' + s, pq)].clone(),
      t = ank.sub(hip),
      L = Math.min(t.length(), (r.T1 + r.T2) * 0.9995);
    t.normalize();
    const A = Math.acos(Math.min(1, Math.max(-1, (r.T1 * r.T1 + L * L - r.T2 * r.T2) / (2 * r.T1 * L))));
    const pole = v3(l.knee[0] * sg, l.knee[1], l.knee[2]),
      n = pole.addScaledVector(t, -pole.dot(t)).normalize();
    const th = t.clone().multiplyScalar(Math.cos(A)).addScaledVector(n, Math.sin(A)),
      ca = t.clone().multiplyScalar(L).addScaledVector(th, -r.T1).normalize();
    const hx = n.clone().cross(t).normalize().multiplyScalar(-1); // ос на коляното
    const hx1 = th.clone().cross(n).multiplyScalar(-1).normalize();
    if (hx1.dot(hx) < 0) hx1.negate();
    const kx = hx1;
    if (kx.dot(v3(1, 0, 0).applyQuaternion(pq)) < 0) kx.negate();
    const tq = between(r.th, r.kx, th, kx),
      cq = between(r.ca, r.kx, ca, kx);
    set('thigh_' + s, tq);
    const sw = pq
      .clone()
      .multiply(
        new THREE.Quaternion().setFromUnitVectors(r.th, th.clone().applyQuaternion(pq.clone().invert()).normalize()),
      );
    set('thigh_tw_' + s, sw.slerp(tq, 0.5));
    set('calf_' + s, cq);
    set('foot_' + s, fq);
    set('ball_' + s, l.heel ? eul(S0 + l.pitch, yaw, 0) : fq);
  }
  /** Точка и ориентация в дланта, за гирите. */
  gripMatrix(s, out) {
    const { B, P, Q } = this,
      r = this.R[s],
      i = B['hand_' + s];
    const c = this.head[B['middle_01_' + s]]
      .clone()
      .add(this.head[B['ring_01_' + s]])
      .multiplyScalar(0.5)
      .sub(this.head[i])
      .addScaledVector(r.palm, 0.034)
      .addScaledVector(r.fing, 0.008);
    const x = r.across.clone(),
      y = r.palm.clone().addScaledVector(x, -r.palm.dot(x)).normalize(),
      z = x.clone().cross(y);
    const q = Q[i]
      .clone()
      .multiply(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)));
    return out.compose(c.applyQuaternion(Q[i]).add(P[i]), q, v3(1, 1, 1));
  }
}
