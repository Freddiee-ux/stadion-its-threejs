import * as THREE from 'three';
import { rng } from './common.js?v=overall-20261202';

export function canvasTex(w, h, draw, { srgb = true, name = '' } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.name = name;
  return t;
}

function noise(g, w, h, n, colors, size, rnd) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[(rnd() * colors.length) | 0];
    g.globalAlpha = 0.25 + rnd() * 0.4;
    g.fillRect(rnd() * w, rnd() * h, size * (0.5 + rnd()), size * (0.5 + rnd()));
  }
  g.globalAlpha = 1;
}

const cache = {};
const once = (key, fn) => (cache[key] ??= fn());

export const groundTexture = () => once('ground', () => {
  const rnd = rng(202);
  const t = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#6f8a3e'; g.fillRect(0, 0, w, h);
    noise(g, w, h, 9000, ['#5b7631', '#8a9a4c', '#9b7d55', '#4d6a2a'], 4, rnd);
  }, { name: 'groundTex' });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
});

export const trackTexture = () => once('track', () => {
  const rnd = rng(303);
  const t = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#a8624a'; g.fillRect(0, 0, w, h);
    noise(g, w, h, 14000, ['#93533e', '#bd7a5e', '#8c6a4a', '#6d8a3c'], 3, rnd);
  }, { name: 'trackTex' });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(0.08, 0.08); // UV ShapeGeometry = meter
  return t;
});

export const ballTexture = () => once('ball', () => canvasTex(256, 128, (g, w, h) => {
  g.fillStyle = '#fafafa'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#111';
  for (let i = 0; i < 12; i++) {
    g.beginPath();
    const x = (i % 6) * w / 6 + (i < 6 ? 0 : w / 12), y = i < 6 ? h * 0.3 : h * 0.72;
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; g.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14); }
    g.fill();
  }
}, { name: 'ballTex' }));
