// Стаята, светлината и уредите.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Man } from './man.js';

const rnd = (() => {
  let s = 7;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
})();
function canvasTex(w, h, draw, rep = [1, 1], srgb = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...rep);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const planks = () =>
  canvasTex(
    1024,
    1024,
    (g, w, h) => {
      const rows = 8,
        rh = h / rows;
      for (let r = 0; r < rows; r++) {
        let x = -rnd() * 500;
        while (x < w) {
          const L = 420 + rnd() * 260,
            l = 150 + rnd() * 30;
          g.save();
          g.beginPath();
          g.rect(x, r * rh, L, rh);
          g.clip();
          g.fillStyle = `rgb(${l + 6},${l},${l - 8})`;
          g.fillRect(x, r * rh, L, rh);
          for (let k = 0; k < 60; k++) {
            const y = r * rh + rnd() * rh,
              a = rnd() * 0.13;
            g.strokeStyle = rnd() < 0.55 ? `rgba(95,85,75,${a})` : `rgba(235,230,220,${a})`;
            g.lineWidth = 0.6 + rnd() * 2.6;
            g.beginPath();
            g.moveTo(x, y);
            g.bezierCurveTo(x + L * 0.3, y + rnd() * 14 - 7, x + L * 0.6, y + rnd() * 14 - 7, x + L, y + rnd() * 8 - 4);
            g.stroke();
          }
          g.restore();
          g.fillStyle = 'rgba(70,62,55,.55)';
          g.fillRect(x + L - 1, r * rh, 1.6, rh);
          x += L;
        }
        g.fillStyle = 'rgba(70,62,55,.6)';
        g.fillRect(0, r * rh, w, 1.6);
      }
    },
    [3.2, 3.2],
  );
const wood = () =>
  canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#7d4a28';
    g.fillRect(0, 0, w, h);
    for (let k = 0; k < 170; k++) {
      const x = rnd() * w;
      g.strokeStyle = `rgba(${rnd() < 0.5 ? '60,26,8' : '190,115,60'},${rnd() * 0.22})`;
      g.lineWidth = 0.5 + rnd() * 3;
      g.beginPath();
      g.moveTo(x, 0);
      g.bezierCurveTo(x + rnd() * 16 - 8, h * 0.3, x + rnd() * 16 - 8, h * 0.7, x + rnd() * 8 - 4, h);
      g.stroke();
    }
  });
const fabric = (n, a) =>
  canvasTex(
    128,
    128,
    (g, w, h) => {
      const im = g.createImageData(w, h);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4,
            k = 128 + a * (Math.sin((x * Math.PI) / 2 + (y % 4)) * 30 + (rnd() - 0.5) * 60);
          im.data[i] = im.data[i + 1] = im.data[i + 2] = k;
          im.data[i + 3] = 255;
        }
      g.putImageData(im, 0, 0);
    },
    [n, n],
    false,
  );

const box = (w, h, d, m, r = 0.006) => {
  const o = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m);
  o.castShadow = o.receiveShadow = true;
  return o;
};
const at = (o, x, y, z, rx = 0, ry = 0, rz = 0) => {
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  return o;
};
const tube = (pts, r, m, closed = false) => {
  const o = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(
        pts.map((p) => new THREE.Vector3(...p)),
        closed,
        'catmullrom',
        0.35,
      ),
      48,
      r,
      14,
      closed,
    ),
    m,
  );
  o.castShadow = o.receiveShadow = true;
  return o;
};
const rod = (a, b, r, m) => {
  const A = new THREE.Vector3(...a),
    B = new THREE.Vector3(...b),
    o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 22), m);
  o.position.copy(A).add(B).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize());
  o.castShadow = o.receiveShadow = true;
  return o;
};

export const SEAT = 0.455; // височина на седалката
/** Стол: облегалката е към -Z, човек седи с лице към +Z. */
function makeChair() {
  const g = new THREE.Group(),
    t = wood(),
    m = new THREE.MeshStandardMaterial({ map: t, color: 0xdcc8b8, roughness: 0.5 }),
    s = new THREE.MeshStandardMaterial({ map: t, color: 0xf0d2b4, roughness: 0.45 });
  g.add(at(box(0.44, 0.035, 0.43, s, 0.014), 0, SEAT - 0.0175, 0));
  for (const x of [-0.19, 0.19]) {
    g.add(at(box(0.036, SEAT - 0.035, 0.036, m), x, (SEAT - 0.035) / 2, 0.185));
    g.add(at(box(0.036, SEAT, 0.038, m), x, SEAT / 2, -0.19));
    g.add(at(box(0.036, 0.52, 0.03, m), x, SEAT + 0.245, -0.215, -0.1));
    g.add(at(box(0.022, 0.03, 0.36, m), x, 0.2, 0));
  }
  g.add(
    at(box(0.37, 0.055, 0.02, m), 0, SEAT - 0.06, 0.19),
    at(box(0.37, 0.055, 0.02, m), 0, SEAT - 0.06, -0.19),
    at(box(0.35, 0.028, 0.02, m), 0, 0.27, 0.185),
  );
  g.add(
    at(box(0.42, 0.085, 0.026, m, 0.01), 0, SEAT + 0.475, -0.239, -0.1),
    at(box(0.36, 0.035, 0.02, m), 0, SEAT + 0.1, -0.2, -0.1),
  );
  for (let i = -2; i <= 2; i++) g.add(at(box(0.034, 0.36, 0.012, m, 0.004), i * 0.066, SEAT + 0.28, -0.219, -0.1));
  return g;
}
/** Шестостенна гиричка, дръжката е по X. */
function makeDumbbell() {
  const g = new THREE.Group(),
    m = new THREE.MeshStandardMaterial({ color: 0x6d7073, roughness: 0.62 }),
    h = new THREE.MeshStandardMaterial({ color: 0x8b8e91, roughness: 0.5 });
  const s = new THREE.Shape(),
    R = 0.043;
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + Math.PI / 6;
    s[i ? 'lineTo' : 'moveTo'](R * Math.cos(a), R * Math.sin(a));
  }
  s.closePath();
  const hex = new THREE.ExtrudeGeometry(s, {
    depth: 0.034,
    bevelEnabled: true,
    bevelThickness: 0.009,
    bevelSize: 0.008,
    bevelSegments: 3,
  });
  hex.translate(0, 0, -0.017);
  hex.rotateY(Math.PI / 2);
  for (const x of [-0.083, 0.083]) {
    const o = new THREE.Mesh(hex, m);
    o.position.x = x;
    o.castShadow = o.receiveShadow = true;
    g.add(o);
  }
  g.add(rod([-0.07, 0, 0], [0.07, 0, 0], 0.0145, h));
  return g;
}
/** Лежанка за коремни преси: главата е към -Z, ролките за глезените са към +Z. */
function makeBench() {
  const g = new THREE.Group(),
    pad = new THREE.MeshStandardMaterial({ color: 0x17191c, roughness: 0.55, bumpMap: fabric(6, 0.5), bumpScale: 0.3 }),
    st = new THREE.MeshStandardMaterial({ color: 0x23262a, roughness: 0.38, metalness: 0.55 }),
    foam = new THREE.MeshStandardMaterial({ color: 0x101112, roughness: 0.95 }),
    cap = new THREE.MeshStandardMaterial({ color: 0x3a3d41, roughness: 0.5 });
  g.add(at(box(0.3, 0.055, 0.8, pad, 0.024), 0, 0.262, -0.33, -0.1)); // дълга възглавница
  g.add(at(box(0.3, 0.05, 0.36, pad, 0.022), 0, 0.385, 0.215, -0.62)); // повдигната къса част под бедрата
  g.add(rod([0, 0.19, -0.72], [0, 0.27, 0.12], 0.02, st), rod([0, 0.27, 0.1], [0, 0.44, 0.44], 0.02, st));
  g.add(
    rod([0, 0.43, 0.42], [0, 0.035, 0.8], 0.024, st),
    rod([-0.23, 0.035, 0.8], [0.23, 0.035, 0.8], 0.03, st),
    rod([0, 0.27, 0.08], [0, 0.24, 0.605], 0.014, st),
  );
  g.add(rod([-0.23, 0.265, 0.72], [0.23, 0.265, 0.72], 0.013, st), rod([0, 0.24, 0.6], [0, 0.265, 0.72], 0.016, st));
  for (const x of [-0.135, 0.135]) {
    g.add(rod([x - 0.075, 0.265, 0.72], [x + 0.075, 0.265, 0.72], 0.05, foam));
    g.add(rod([x * 1.57 - 0.004, 0.265, 0.72], [x * 1.57 + 0.004, 0.265, 0.72], 0.03, cap));
  }
  for (const s of [-1, 1]) {
    g.add(rod([s * 0.235, 0.035, 0.8], [s * 0.25, 0.035, 0.8], 0.034, cap));
    g.add(
      tube(
        [
          [s * 0.03, 0.19, -0.7],
          [s * 0.16, 0.06, -0.8],
          [s * 0.2, 0.045, -0.95],
          [s * 0.2, 0.12, -1.05],
          [s * 0.2, 0.4, -1.09],
        ],
        0.016,
        st,
      ),
      rod([s * 0.2, 0.2, -1.066], [s * 0.2, 0.43, -1.094], 0.023, foam),
    );
  }
  return g;
}
export async function makeStage(canvas, data, opts = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: !!opts.keep,
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xa9c6d6);
  const light = () => {
    scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;
  };
  light();
  // телефонът може да отнеме графичната памет; отраженията са сметнати в нея и се правят наново
  canvas.addEventListener('webglcontextrestored', () => {
    light();
    opts.restored?.();
  });
  scene.environmentIntensity = 0.42;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 30);
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.0);
  sun.position.set(2.6, 3.6, 3.0);
  sun.target.position.set(0, 0.6, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -1.7, right: 1.7, top: 1.7, bottom: -1.5, near: 0.5, far: 9 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.012;
  sun.shadow.radius = 5;
  const fill = new THREE.DirectionalLight(0xcfe2ff, 0.55);
  fill.position.set(-3, 2.2, 2.5);
  scene.add(sun, sun.target, fill, new THREE.HemisphereLight(0xe8f2ff, 0x9a8d7e, 0.55));
  // стая
  const room = new THREE.Group();
  scene.add(room);
  const wallM = new THREE.MeshStandardMaterial({ color: 0x8fb9cf, roughness: 0.95 }),
    white = new THREE.MeshStandardMaterial({ color: 0xe6e4df, roughness: 0.7 });
  const floorT = planks(),
    floor = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 9),
      new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.5 }),
    );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  room.add(floor);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(9, 4), wallM);
  wall.position.set(0, 2, -1.75);
  wall.receiveShadow = true;
  room.add(wall);
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(9, 4), wallM);
    w.position.set(s * 2.9, 2, 1);
    w.rotation.y = (-s * Math.PI) / 2;
    room.add(w);
  }
  room.add(
    at(
      box(5.8, 0.08, 0.02, new THREE.MeshStandardMaterial({ color: 0xb9aea2, roughness: 0.6 }), 0.004),
      0,
      0.04,
      -1.74,
    ),
  );
  const cur = new THREE.PlaneGeometry(1.1, 3.4, 90, 1),
    cp = cur.attributes.position;
  for (let i = 0; i < cp.count; i++) cp.setZ(i, Math.sin(cp.getX(i) * 46) * 0.035 + Math.sin(cp.getX(i) * 19) * 0.02);
  cur.computeVertexNormals();
  const curtain = new THREE.Mesh(
    cur,
    new THREE.MeshStandardMaterial({
      color: 0xf4f4f2,
      roughness: 0.9,
      side: THREE.DoubleSide,
      emissive: 0xffffff,
      emissiveIntensity: 0.16,
    }),
  );
  curtain.position.set(2.15, 1.72, -1.62);
  room.add(curtain);
  // човек
  const L = new THREE.TextureLoader(),
    T = async (u) => {
      const t = await L.loadAsync(u);
      t.flipY = false;
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    };
  const [skin, shirt, shorts, shoes, hair, brow, lash, eyes] = await Promise.all(
    ['skin', 'shirt', 'shorts', 'shoes', 'hair', 'brow', 'lash', 'eyes'].map((k) => T(data.tex[k])),
  );
  const cut = (map, a) =>
    new THREE.MeshStandardMaterial({
      map,
      alphaTest: a,
      side: THREE.DoubleSide,
      roughness: 0.75,
      envMapIntensity: 0.6,
    });
  const mats = {
    body: new THREE.MeshPhysicalMaterial({
      map: skin,
      color: 0xe6d8d0,
      roughness: 0.56,
      bumpMap: skin,
      bumpScale: 1.6,
      sheen: 0.25,
      sheenRoughness: 0.5,
      sheenColor: new THREE.Color(0xff8a66),
    }),
    shirt: new THREE.MeshStandardMaterial({
      map: shirt,
      roughness: 0.82,
      bumpMap: fabric(26, 1),
      bumpScale: 0.5,
      side: THREE.DoubleSide,
    }),
    shorts: new THREE.MeshStandardMaterial({
      map: shorts,
      roughness: 0.86,
      bumpMap: fabric(20, 1),
      bumpScale: 0.6,
      side: THREE.DoubleSide,
    }),
    shoes: new THREE.MeshStandardMaterial({ map: shoes, roughness: 0.7, side: THREE.DoubleSide }),
    hair: cut(hair, 0.42),
    brow: cut(brow, 0.3),
    lash: cut(lash, 0.3),
    eyes: new THREE.MeshPhysicalMaterial({ map: eyes, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 }),
  };
  const man = new Man(data.meta, data.bin, mats),
    stage = new THREE.Group();
  scene.add(stage);
  stage.add(man.group);
  man.group.position.y = opts.lift ?? 0.0105;
  // уреди
  const props = {
    chair: makeChair(),
    bench: makeBench(),
    mat: box(
      0.72,
      0.012,
      1.9,
      new THREE.MeshStandardMaterial({ color: 0x3b3f45, roughness: 0.95, bumpMap: fabric(14, 1), bumpScale: 0.8 }),
      0.005,
    ),
    dbL: makeDumbbell(),
    dbR: makeDumbbell(),
    wall: new THREE.Group(),
  };
  const w3 = box(2.6, 2.6, 0.1, new THREE.MeshStandardMaterial({ color: 0xe2e6e6, roughness: 0.95 }), 0.002);
  w3.position.set(-0.85, 1.3, 0.051);
  props.wall.add(w3);
  props.mat.position.y = 0.006;
  for (const p of Object.values(props)) {
    p.visible = false;
    stage.add(p);
  }
  const M = new THREE.Matrix4();
  function show(ex) {
    for (const p of Object.values(props)) p.visible = false;
    for (const [k, pos] of Object.entries(ex.props ?? {})) {
      const p = props[k];
      p.visible = true;
      if (pos) {
        p.position.set(pos[0], pos[1] + (k === 'mat' ? 0.006 : 0), pos[2]);
        p.rotation.y = ((pos[3] ?? 0) * Math.PI) / 180;
      }
    }
    stage.rotation.y = ((ex.face ?? 0) * Math.PI) / 180;
  }
  function apply(pose, ex) {
    man.pose(pose);
    if (ex.db)
      for (const s of ['l', 'r']) {
        const o = props[s === 'l' ? 'dbL' : 'dbR'];
        o.visible = ex.db === 2 || ex.db === s;
        if (!o.visible) continue;
        if (ex.goblet) continue;
        man.gripMatrix(s, M);
        M.decompose(o.position, o.quaternion, o.scale);
        o.position.y += man.group.position.y;
      }
    if (ex.goblet) {
      const a = man.P[man.B.hand_l],
        b = man.P[man.B.hand_r],
        q = man.Q[man.B.spine_03];
      const o = props.dbL;
      o.visible = true;
      props.dbR.visible = false;
      o.position.set(0, 0.014, 0.062).applyQuaternion(q).add(a.clone().add(b).multiplyScalar(0.5));
      o.quaternion.copy(q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)));
    }
  }
  const view = (ex, aspect, pad) => {
    const c = ex.cam ?? {},
      az = ((c.az ?? 0) * Math.PI) / 180,
      el = ((c.el ?? 7) * Math.PI) / 180,
      ty = c.y ?? 0.9,
      h = c.h ?? 2.05,
      w = c.w ?? 1.25;
    const f = Math.tan((camera.fov * Math.PI) / 360),
      d = Math.max(h / 2 / f, w / 2 / f / aspect) + 0.25,
      t = new THREE.Vector3(c.x ?? 0, ty, 0);
    camera.aspect = aspect;
    if (pad) camera.setViewOffset(pad.w, pad.h - pad.top, 0, -pad.top, pad.w, pad.h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    camera.position.set(t.x + d * Math.sin(az) * Math.cos(el), ty + d * Math.sin(el), d * Math.cos(az) * Math.cos(el));
    camera.lookAt(t);
    return t;
  };
  return { renderer, scene, camera, man, props, show, apply, view, stage };
}
