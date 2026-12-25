import { makeStage } from './scene.js';
import { EX } from './exercises.js';
import { sample, cycle } from './poses.js';
window.boot = async () => {
  const [meta, bin] = await Promise.all([
    fetch('assets/man.json').then((r) => r.json()),
    fetch('assets/man.bin').then((r) => r.arrayBuffer()),
  ]);
  const tex = Object.fromEntries(
    ['skin', 'shirt', 'shorts', 'shoes', 'eyes']
      .map((k) => [k, `assets/${k}.jpg`])
      .concat(['hair', 'brow', 'lash'].map((k) => [k, `assets/${k}.webp`])),
  );
  const c = document.createElement('canvas');
  window.S = await makeStage(c, { meta, bin, tex }, { keep: true });
  window.EX = EX;
  return Object.keys(EX);
};
/** Кадър: упражнение, време като част от цикъла, размер, промяна на камерата. */
window.shot = (id, f, w, h, cam) => {
  const ex = { ...EX[id] };
  if (cam) ex.cam = { ...ex.cam, ...cam };
  S.renderer.setSize(w, h, false);
  S.show(ex);
  S.apply(sample(ex.keys, f * cycle(ex.keys)), ex);
  S.view(ex, w / h);
  S.renderer.render(S.scene, S.camera);
  return S.renderer.domElement.toDataURL('image/jpeg', 0.9);
};
