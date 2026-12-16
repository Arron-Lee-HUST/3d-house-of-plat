import {LEVEL, WALL} from "./grid";
import {floorPlans} from "./floor-plans";
import {porticoLayout} from "./facade";

/**
 * 场地与院落（P2-1）
 *
 * 图纸依据：第 2 页 绿化总平面图（1:100）给出场地关系，第 14 页为围墙立面。
 * 说明：总平面具体尺寸与围墙做法尚未逐段量取，除"建筑外包尺寸"外，
 * 退界、围墙高度、铺装范围均为 DERIVED / ESTIMATED，标在下方常量里。
 *
 * 设计原则与立面一致：**所有位置由建筑轮廓派生**，不写死绝对坐标，
 * 建筑一旦平移或改尺，院落自动跟着走。
 */

export interface Rect { x0: number; x1: number; z0: number; z1: number }
export interface Pt { x: number; z: number }
export interface WallRun { id: string; a: Pt; b: Pt; height: number; thickness: number }

export interface Pavilion {
  x: number; z: number;
  radius: number;       // 六角亭外接圆半径（柱中线）
  columnHeight: number;
  roofRise: number;
  sides: number;
}

export interface SiteSpec {
  plot: Rect;
  building: Rect;
  setbacks: { front: number; rear: number; side: number };
  entranceX: number;
  gate: { x: number; z: number; width: number; pier: number };
  wallRuns: WallRun[];
  wallHeight: number;
  paving: { path: Rect; apron: Rect };
  deck: Rect;
  pavilion: Pavilion;
  trees: { x: number; z: number; h: number; r: number }[];
  shrubs: { x: number; z: number; r: number }[];
  flowers: { x: number; z: number; r: number }[];
  lamps: Pt[];
}

/**
 * 退界（ESTIMATED：总平面未逐段量取）
 *
 * 2026-12-15 调整：院子扩到原宅基面积的 **1.40 倍**（476.9 → 668.6 ㎡），
 * 让前院/侧院有足够的绿化与亭台尺度，观感更接近真实农家院。
 * 分配比例沿用原来的前院 : 后院 ≈ 2 : 1。
 */
export const SETBACK = { front: 10.0, rear: 5.0, side: 5.8 } as const;
/** 围墙（ESTIMATED：第 14 页立面未逐段量取） */
export const YARD_WALL = { height: 2.0, thickness: 0.24, coping: 0.08 } as const;
/** 大门 */
export const GATE = { width: 3.4, pier: 0.42 } as const;

const rnd = (seed => () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
})(20261215);

const rectOf = (pts: Pt[]): Rect => ({
  x0: Math.min(...pts.map(p => p.x)),
  x1: Math.max(...pts.map(p => p.x)),
  z0: Math.min(...pts.map(p => p.z)),
  z1: Math.max(...pts.map(p => p.z)),
});

const inside = (r: Rect, x: number, z: number, m = 0) =>
  x > r.x0 + m && x < r.x1 - m && z > r.z0 + m && z < r.z1 - m;

export function siteSpec(): SiteSpec {
  // 建筑外包：外轮廓 ± 半墙厚（即外抹灰面）
  const o = rectOf(floorPlans.F1.outline);
  const building: Rect = {
    x0: o.x0 - WALL.ext / 2, x1: o.x1 + WALL.ext / 2,
    z0: o.z0 - WALL.ext / 2, z1: o.z1 + WALL.ext / 2,
  };

  const plot: Rect = {
    x0: building.x0 - SETBACK.side,
    x1: building.x1 + SETBACK.side,
    z0: building.z0 - SETBACK.rear,
    z1: building.z1 + SETBACK.front,
  };

  // 入口中轴：门廊宽度中点（与柱廊、台阶共用同一套派生）
  const portico = porticoLayout("F1");
  const entranceX = portico ? (portico.x0 + portico.x1) / 2 : (o.x0 + o.x1) / 2;
  const porchZ = portico ? portico.porchZ : building.z1;

  const gate = { x: entranceX, z: plot.z1, width: GATE.width, pier: GATE.pier };

  const h = YARD_WALL.height, t = YARD_WALL.thickness;
  const wallRuns: WallRun[] = [
    { id: "YARD_WALL_REAR", a: { x: plot.x0, z: plot.z0 }, b: { x: plot.x1, z: plot.z0 }, height: h, thickness: t },
    { id: "YARD_WALL_WEST", a: { x: plot.x0, z: plot.z0 }, b: { x: plot.x0, z: plot.z1 }, height: h, thickness: t },
    { id: "YARD_WALL_EAST", a: { x: plot.x1, z: plot.z0 }, b: { x: plot.x1, z: plot.z1 }, height: h, thickness: t },
    { id: "YARD_WALL_FRONT_W", a: { x: plot.x0, z: plot.z1 }, b: { x: gate.x - gate.width / 2, z: plot.z1 }, height: h, thickness: t },
    { id: "YARD_WALL_FRONT_E", a: { x: gate.x + gate.width / 2, z: plot.z1 }, b: { x: plot.x1, z: plot.z1 }, height: h, thickness: t },
  ];

  // 台阶前沿 ≈ 门廊外沿 + 3 级踏面；通道自台阶前接到大门
  const stepsFront = porchZ + 1.05;
  const pathW = 2.6;
  const paving = {
    path: { x0: entranceX - pathW / 2, x1: entranceX + pathW / 2, z0: stepsFront, z1: plot.z1 },
    apron: { x0: entranceX - 1.45, x1: entranceX + 1.45, z0: porchZ, z1: stepsFront + 0.15 },
  };

  // 木平台：南侧东段（效果图近景的木甲板 + 室外家具）
  const deck: Rect = {
    x0: building.x1 - 3.6, x1: building.x1 - 0.4,
    z0: porchZ + 0.1, z1: porchZ + 3.2,
  };

  const trees: SiteSpec["trees"] = [];
  // 六角亭（亭台）：前院西侧，避开通道与木平台
  const pavilion: Pavilion = {
    x: plot.x0 + 4.6, z: plot.z1 - 3.5,
    radius: 2.3, columnHeight: 2.7, roofRise: 1.15, sides: 6,
  };
  const nearPavilion = (x: number, z: number, m = 0) =>
    Math.hypot(x - pavilion.x, z - pavilion.z) < pavilion.radius + 1.4 + m;

  const keepOut = (x: number, z: number) => {
    if (inside(building, x, z, -0.9)) return false;
    if (inside(paving.path, x, z, -0.8)) return false;
    if (inside(paving.apron, x, z, -0.6)) return false;
    if (inside(deck, x, z, -0.6)) return false;
    if (nearPavilion(x, z)) return false;
    if (Math.abs(x - gate.x) < gate.width / 2 + 1.0 && z > plot.z1 - 2.2) return false;
    return inside(plot, x, z, 1.2);
  };

  const rowZ = (z0: number, z1: number, step: number) => {
    const n = Math.max(1, Math.floor((z1 - z0) / step));
    return Array.from({ length: n }, (_, i) => z0 + (i + 0.5) * ((z1 - z0) / n));
  };

  for (const z of rowZ(plot.z0 + 1.6, plot.z1 - 1.6, 3.4)) {
    for (const x of [plot.x0 + 1.5, plot.x1 - 1.5]) {
      const jx = x + (rnd() - 0.5) * 0.6, jz = z + (rnd() - 0.5) * 0.8;
      if (keepOut(jx, jz)) trees.push({ x: jx, z: jz, h: 4.2 + rnd() * 2.2, r: 1.1 + rnd() * 0.5 });
    }
  }
  // 内侧错位一排，形成层次（不压建筑，靠 keepOut 保证）
  for (const z of rowZ(plot.z0 + 3.1, plot.z1 - 2.2, 3.9)) {
    for (const x of [plot.x0 + 3.0, plot.x1 - 3.0]) {
      const jx = x + (rnd() - 0.5) * 0.9, jz = z + (rnd() - 0.5) * 1.0;
      if (keepOut(jx, jz)) trees.push({ x: jx, z: jz, h: 3.2 + rnd() * 1.8, r: 0.85 + rnd() * 0.4 });
    }
  }
  for (const x of rowZ(plot.x0 + 2.2, plot.x1 - 2.2, 3.6)) {
    const jx = x + (rnd() - 0.5) * 0.8, jz = plot.z0 + 1.7 + (rnd() - 0.5) * 0.6;
    if (keepOut(jx, jz)) trees.push({ x: jx, z: jz, h: 4.5 + rnd() * 2.5, r: 1.2 + rnd() * 0.5 });
  }

  const shrubs: SiteSpec["shrubs"] = [];
  for (let x = building.x0 + 0.5; x < building.x1 - 0.3; x += 1.05) {
    const z = building.z1 + 0.55;
    const blocked = Math.abs(x - entranceX) < 2.4 || (x > deck.x0 - 0.4 && x < deck.x1 + 0.4);
    if (blocked) continue;
    shrubs.push({ x: x + (rnd() - 0.5) * 0.2, z, r: 0.34 + rnd() * 0.12 });
  }
  shrubs.push({ x: deck.x0 - 0.55, z: deck.z0 + 0.4, r: 0.38 });
  shrubs.push({ x: deck.x1 + 0.55, z: deck.z1 - 0.4, r: 0.36 });

  // 花丛：灌木带前侧与亭子周围
  const flowers: SiteSpec["flowers"] = [];
  for (let x = building.x0 + 0.7; x < building.x1 - 0.5; x += 1.6) {
    const z = building.z1 + 1.15;
    const blocked = Math.abs(x - entranceX) < 1.9 || (x > deck.x0 - 0.8 && x < deck.x1 + 0.8);
    if (blocked) continue;
    flowers.push({ x: x + (rnd() - 0.5) * 0.25, z, r: 0.42 + rnd() * 0.16 });
  }
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    flowers.push({
      x: pavilion.x + Math.cos(a) * (pavilion.radius + 0.75),
      z: pavilion.z + Math.sin(a) * (pavilion.radius + 0.75),
      r: 0.34 + rnd() * 0.12,
    });
  }

  const lamps: Pt[] = [
    { x: entranceX - pathW / 2 - 0.45, z: stepsFront + 1.6 },
    { x: entranceX + pathW / 2 + 0.45, z: stepsFront + 1.6 },
    { x: entranceX - pathW / 2 - 0.45, z: plot.z1 - 2.6 },
    { x: entranceX + pathW / 2 + 0.45, z: plot.z1 - 2.6 },
  ];

  return {
    plot, building, setbacks: {...SETBACK}, entranceX, gate, wallRuns,
    wallHeight: h, paving, deck, pavilion, trees, shrubs, flowers, lamps,
  };
}

export const GRADE = LEVEL.grade;