import * as THREE from "three";

/**
 * 世界空间 UV 的方盒几何（P1-1）
 *
 * 问题：three 的 BoxGeometry 每个面 UV 都是 0..1，于是同一张贴图在 1m 墙垛和 8m 外墙上
 * 被拉伸成完全不同的尺度 —— 近看糊、远看噪，是最容易被察觉的"假"。
 *
 * 做法：按每个面的真实尺寸重算 UV，令 1 个贴图单元 = 1 个 tile（默认 1m），
 * 这样任何尺寸的墙面纹理密度都一致。
 *
 * 六个面在 BoxGeometry 中的顺序：+x, -x, +y, -y, +z, -z，每面 4 个顶点。
 */

const FACE_DIMS = (w: number, h: number, d: number): [number, number][] => [
  [d, h], // +x
  [d, h], // -x
  [w, d], // +y
  [w, d], // -y
  [w, h], // +z
  [w, h], // -z
];

export function worldUVBox(w: number, h: number, d: number, tile = 1): THREE.BoxGeometry {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.getAttribute("uv") as THREE.BufferAttribute;
  const dims = FACE_DIMS(w, h, d);
  for (let f = 0; f < 6; f++) {
    const [fw, fh] = dims[f];
    for (let i = 0; i < 4; i++) {
      const k = f * 4 + i;
      uv.setXY(k, (uv.getX(k) * fw) / tile, (uv.getY(k) * fh) / tile);
    }
  }
  uv.needsUpdate = true;
  g.computeBoundingSphere();
  return g;
}

// 同尺寸的墙很多，缓存避免每帧重建几何
const cache = new Map<string, THREE.BoxGeometry>();

export function cachedWorldUVBox(w: number, h: number, d: number, tile = 1): THREE.BoxGeometry {
  const key = `${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}|${tile}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const g = worldUVBox(w, h, d, tile);
  cache.set(key, g);
  return g;
}