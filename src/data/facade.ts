/**
 * 立面构件生成（P0-2）
 *
 * 原则：立面构件的坐标**只能由外墙折线派生**，组件里不允许出现建筑绝对坐标。
 * 每个构件记录它属于哪条墙边（edgeId）以及在墙边上的位置（offset），
 * 渲染时才换算成世界坐标，所以墙面一变、构件自动跟着贴回去。
 *
 * 每类构件的世界坐标都满足同一个不变量（scripts/verify-geometry.ts 会校验）：
 *   构件中心到其所属墙边的垂距 == 墙厚/2 + 构件进深/2  （误差 ≤2mm）
 * 也就是说构件的背面**紧贴外抹灰面**，不会悬空、也不会埋进墙里。
 */
import {LEVEL, WALL} from "./grid";
import type {FloorId} from "../state/viewer-store";
import {floorPlans, planOpenings, type PlanPoint, type PlanOpening} from "./floor-plans";

export interface Edge {
  id: string;
  a: PlanPoint;
  b: PlanPoint;
  len: number;
  dir: PlanPoint;     // 单位方向 a→b
  normal: PlanPoint;  // 单位外法线
  angle: number;      // 绕 Y 的旋转角，使局部 +x 沿墙边
  index: number;
}

const centroid = (pts: PlanPoint[]): PlanPoint => ({
  x: pts.reduce((s, p) => s + p.x, 0) / pts.length,
  z: pts.reduce((s, p) => s + p.z, 0) / pts.length,
});

/** 某层外墙折线 → 逐边几何（含外法线） */
export function outlineEdges(floorId: FloorId): Edge[] {
  const plan = floorPlans[floorId];
  const inside = centroid(plan.outline);
  const edges: Edge[] = [];
  plan.outline.forEach((a, index) => {
    const b = plan.outline[(index + 1) % plan.outline.length];
    const dx = b.x - a.x, dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) return;
    const dir = {x: dx / len, z: dz / len};
    let normal = {x: dir.z, z: -dir.x};
    const mid = {x: (a.x + b.x) / 2, z: (a.z + b.z) / 2};
    // 法线指向建筑外：与"中点到内部点"的方向相反
    if (normal.x * (mid.x - inside.x) + normal.z * (mid.z - inside.z) < 0) {
      normal = {x: -normal.x, z: -normal.z};
    }
    edges.push({
      id: `${floorId}-E${index}`, a, b, len, dir, normal,
      angle: -Math.atan2(dz, dx), index,
    });
  });
  return edges;
}

/** 把洞口挂到它所属的墙边上（返回 edgeId + 沿边偏移），无法归属则返回 null */
export function locateOpening(opening: PlanOpening, edges: Edge[]) {
  for (const e of edges) {
    const ox = opening.center.x - e.a.x, oz = opening.center.z - e.a.z;
    const along = ox * e.dir.x + oz * e.dir.z;
    const perp = Math.abs(ox * e.normal.x + oz * e.normal.z);
    const half = opening.width / 2;
    if (perp < 0.22 && along - half >= -0.05 && along + half <= e.len + 0.05) {
      return {edge: e, offset: along};
    }
  }
  return null;
}

export type PieceKind = "sill" | "jamb" | "head" | "pilaster" | "course";

export interface FacadePiece {
  id: string;
  kind: PieceKind;
  floorId: FloorId;
  edgeId: string;
  /** 沿墙边位置（m，自 edge.a 起） */
  offset: number;
  /** 世界坐标（构件中心） */
  pos: [number, number, number];
  rotY: number;
  /** [沿墙边, 高, 进深] */
  size: [number, number, number];
}

const COURSE_LEVELS = [3.3, 6.3, 9.5];   // 二层/三层/檐口 处的腰线
const COURSE_SIZE: [number, number, number] = [0, 0.14, 0.30];

function place(edge: Edge, offset: number, y: number, size: [number, number, number]): {
  pos: [number, number, number]; rotY: number;
} {
  const faceOffset = WALL.ext / 2 + size[2] / 2;         // 背面贴外抹灰面
  return {
    pos: [
      edge.a.x + edge.dir.x * offset + edge.normal.x * faceOffset,
      y,
      edge.a.z + edge.dir.z * offset + edge.normal.z * faceOffset,
    ],
    rotY: edge.angle,
  };
}

/**
 * 生成某层所有立面装饰构件。
 * 返回的每一项都能被 verify-geometry 用"垂距不变量"校验。
 */
export function facadePieces(floorId: FloorId): FacadePiece[] {
  const edges = outlineEdges(floorId);
  const openings = planOpenings
    .filter(o => o.floorId === floorId)
    .map(o => ({opening: o, hit: locateOpening(o, edges)}))
    .filter((v): v is {opening: PlanOpening; hit: {edge: Edge; offset: number}} => v.hit !== null);

  const pieces: FacadePiece[] = [];
  const push = (kind: PieceKind, edge: Edge, offset: number, y: number,
                size: [number, number, number], id: string) => {
    const {pos, rotY} = place(edge, offset, y, size);
    pieces.push({id, kind, floorId, edgeId: edge.id, offset, pos, rotY, size});
  };

  // ① 洞口配件：窗台（挑出）+ 两侧套线 + 过梁压顶
  for (const {opening, hit} of openings) {
    if (opening.kind !== "window") continue;
    const {edge, offset} = hit;
    const w = opening.width, sill = opening.sillHeight, h = opening.height;
    push("sill", edge, offset, sill - 0.035,
      [w + 0.16, 0.07, 0.14], `${opening.id}-sill`);
    push("jamb", edge, offset - w / 2 - 0.035, sill + h / 2,
      [0.07, h + 0.14, 0.07], `${opening.id}-jamb-l`);
    push("jamb", edge, offset + w / 2 + 0.035, sill + h / 2,
      [0.07, h + 0.14, 0.07], `${opening.id}-jamb-r`);
    push("head", edge, offset, sill + h + 0.07,
      [w + 0.16, 0.09, 0.10], `${opening.id}-head`);
  }

  // ② 壁柱：沿每条墙边等分，避开洞口
  for (const edge of edges) {
    if (edge.len < 2.2) continue;
    const bays = Math.max(1, Math.round(edge.len / 3.2));
    for (let i = 0; i <= bays; i++) {
      const offset = (edge.len * i) / bays;
      if (offset < 0.35 || offset > edge.len - 0.35) continue;
      const clash = openings.some(({opening, hit}) =>
        hit.edge.id === edge.id &&
        Math.abs(hit.offset - offset) < opening.width / 2 + 0.45);
      if (clash) continue;
      push("pilaster", edge, offset, 4.75,
        [0.34, 9.5, 0.26], `${edge.id}-pilaster-${i}`);
    }
  }

  // ③ 腰线：沿每条墙边贯通（原来是一圈悬空的方盒）
  for (const y of COURSE_LEVELS) {
    for (const edge of edges) {
      push("course", edge, edge.len / 2, y,
        [edge.len, COURSE_SIZE[1], COURSE_SIZE[2]], `${edge.id}-course-${y}`);
    }
  }

  return pieces;
}

/* ──────────────────────────────────────────────────────────────────────
 * 入口柱廊 + 二层阳台 + 古典瓶式栏板（P0-4）
 *
 * 图纸依据：第 3 页效果图（入口柱廊承托二层阳台，古典白色栏板）；
 *          第 9 页 ①~⑥ 轴立面（中央阳台 + 瓶式栏板 + 方柱）。
 * 原实现里这一整套主立面语言**完全不存在**。
 *
 * 定位规则：柱廊坐在门廊前沿那条墙边上；阳台板从主南墙挑到门廊前沿，
 * 也就是"门廊上方即阳台"。所有数值由此派生，轮廓一变自动跟着走。
 * ────────────────────────────────────────────────────────────────────── */

export interface PorticoLayout {
  /** 门廊前沿（挂在它的 z 上） */
  porchZ: number;
  /** 阳台内边（主体南墙） */
  innerZ: number;
  x0: number;
  x1: number;
  /** 阳台板顶标高 */
  level: number;
  slabThickness: number;
  columns: {id: string; x: number; z: number; size: number}[];
  /** 栏板走向（阳台板外沿三边） */
  rails: {id: string; from: {x: number; z: number}; to: {x: number; z: number}}[];
  /** 瓶式栏杆中心点 */
  balusters: {x: number; z: number}[];
  /** 扶手顶标高 */
  handrailTop: number;
}

const BALUSTER_SPACING = 0.19;
const BALUSTER_HEIGHT = 0.90;   // 下枋 0.06 + 瓶身 0.90 + 扶手 0.10 = 1.06m ≥ 住宅阳台 1.05m
const COLUMN_SIZE = 0.42;
const COLUMN_INSET = 0.34;

export function porticoLayout(floorId: FloorId = "F1"): PorticoLayout | null {
  const edges = outlineEdges(floorId);
  const horiz = edges.filter(e => Math.abs(e.a.z - e.b.z) < 0.02);
  if (horiz.length < 2) return null;
  const front = horiz.reduce((m, e) => (e.a.z > m.a.z ? e : m), horiz[0]);
  const innerZ = horiz.filter(e => e.id !== front.id)
    .reduce((z, e) => Math.max(z, e.a.z), -Infinity);
  if (!Number.isFinite(innerZ) || front.a.z - innerZ < 0.8) return null;   // 没有门廊就退出

  const x0 = Math.min(front.a.x, front.b.x);
  const x1 = Math.max(front.a.x, front.b.x);
  const porchZ = front.a.z;
  const level = LEVEL.f2;                 // 阳台就是二层楼面标高

  const columns = [
    {id: "PORCH_COL_W", x: x0 + COLUMN_INSET + COLUMN_SIZE / 2, z: porchZ - COLUMN_SIZE / 2, size: COLUMN_SIZE},
    {id: "PORCH_COL_E", x: x1 - COLUMN_INSET - COLUMN_SIZE / 2, z: porchZ - COLUMN_SIZE / 2, size: COLUMN_SIZE},
  ];

  // 栏板：前沿 + 两侧（内侧贴墙，不设栏板）
  const railX0 = x0, railX1 = x1;
  const rails = [
    {id: "RAIL_FRONT", from: {x: railX0, z: porchZ}, to: {x: railX1, z: porchZ}},
    {id: "RAIL_WEST", from: {x: railX0, z: innerZ}, to: {x: railX0, z: porchZ}},
    {id: "RAIL_EAST", from: {x: railX1, z: innerZ}, to: {x: railX1, z: porchZ}},
  ];

  // 瓶式栏杆：沿每条栏板按 0.19m 布置，两端留 0.12m
  const balusters: {x: number; z: number}[] = [];
  for (const r of rails) {
    const len = Math.hypot(r.to.x - r.from.x, r.to.z - r.from.z);
    const usable = len - 0.24;
    if (usable <= 0.2) continue;
    const n = Math.max(1, Math.floor(usable / BALUSTER_SPACING));
    for (let i = 0; i < n; i++) {
      const t = (0.12 + (usable * (i + 0.5)) / n) / len;
      balusters.push({
        x: r.from.x + (r.to.x - r.from.x) * t,
        z: r.from.z + (r.to.z - r.from.z) * t,
      });
    }
  }

  return {
    porchZ, innerZ, x0, x1, level,
    slabThickness: 0.22,
    columns, rails, balusters,
    handrailTop: level + 0.06 + BALUSTER_HEIGHT + 0.10,
  };
}

export {BALUSTER_HEIGHT, BALUSTER_SPACING, COLUMN_SIZE};

/* ──────────────────────────────────────────────────────────────────────
 * 室内采光（P1-3）
 *
 * 现状：全场景 0 个室内光源 → 从室外看每一扇窗都是黑洞，这是外立面真实感最伤的
 * 一处（比材质参数影响大得多）。
 *
 * 做法：
 *   1. 每个窗洞内侧放一张暖色"内景卡"（自发光），成本几乎为 0，窗户立刻不像黑洞；
 *   2. 每层 2 盏低强度点光源做整体补光（数量受 WebGL 灯光上限约束，不做每间一盏）。
 * ────────────────────────────────────────────────────────────────────── */

export interface InteriorCard {
  id: string;
  floorId: FloorId;
  pos: [number, number, number];
  rotY: number;
  size: [number, number];
}

export function interiorCards(floorId: FloorId): InteriorCard[] {
  const edges = outlineEdges(floorId);
  const cards: InteriorCard[] = [];
  for (const o of planOpenings) {
    if (o.floorId !== floorId || o.kind !== "window") continue;
    const hit = locateOpening(o, edges);
    if (!hit) continue;
    const {edge, offset} = hit;
    // 卡贴在洞口内侧 60mm 处，朝室内
    const inset = WALL.ext / 2 + 0.06;
    cards.push({
      id: `${o.id}-interior-card`,
      floorId,
      pos: [
        edge.a.x + edge.dir.x * offset - edge.normal.x * inset,
        o.sillHeight + o.height / 2,
        edge.a.z + edge.dir.z * offset - edge.normal.z * inset,
      ],
      rotY: edge.angle,
      size: [o.width * 0.96, o.height * 0.96],
    });
  }
  return cards;
}