/**
 * 屋面几何（P0-5 重做 · 2026-12-15 用户指令）
 *
 * ## 为什么要重做
 * 旧实现：屋面按写死矩形 (-4.35..7.35 / -0.3..13.35) 铺满，且分两套脊高
 * （12.0 / 12.5）互相垂直交叉。两个后果：
 *   1. 屋面整个盖住了 F3 东南角的露天晾晒露台；
 *   2. 两条正交脊 + 四处转折 + 山墙封板，俯视就是"一坨错乱的斜面"。
 *
 * ## 现在的规则
 * 1. **顶层是正常楼层，屋顶就是屋顶，不是阁楼**
 *    檐口 9.500 正好压在 F3 层顶（6.300 + 3.200），其上没有楼板/房间。
 * 2. **简化**：整栋只有一个屋面体量、一道正脊、一个统一坡度。
 *    不再是"两块体量各一套斜脊"。
 * 3. **只覆盖房间部分**：屋面平面 = 房间包围盒 **减去**"东南缺口"。
 *    缺口由房间按 z 分带反推（每一带的最东边），共两级台阶：
 *      · 露台（x 3.39..6.69, z 6.88..11.77）—— F3 房间之外，露天
 *      · 更东南的空缺（x > -0.03, z > 10.56）
 *    坡面被这两个"象限"裁切后，露台上方不再有任何屋面。
 *
 * ## 证据等级
 * 檐口 9.500 / 最高点 12.500 = **DRAWING**（立面标注，用户已确认）；
 * 分带与裁切 = **DERIVED**（F3 房间边界反推）；坡度 = 由两者反算。
 */
import {floorPlans} from "./floor-plans";
import {ROOF} from "./grid";
import {porticoLayout} from "./facade";

export interface Rect { x0: number; x1: number; z0: number; z1: number }
export type P3 = [number, number, number];

/** 名字带这些词的房间不盖屋面（露天） */
const OPEN_TO_SKY = /露台|阳台|平台|天井/;

/**
 * 剖切象限：移除 {x > x ∧ z > z}（side="E"）或 {x < x ∧ z > z}（side="W"）的区域。
 * 屋面平面不是简单矩形 —— 东南角要让给露天露台（E），西南角要让给入口门廊西侧（W）。
 */
export interface Cutter { side: "E" | "W"; x: number; z: number }

export interface RoofBlock {
  id: string;
  /** 屋面外边界（含出檐） */
  rect: Rect;
  ridgeAxis: "x" | "z";
  ridgeElevation: number;
  ridgeStart: P3;
  ridgeEnd: P3;
  /** 坡面（已裁切，每片都是凸多边形） */
  facets: { name: string; poly: P3[] }[];
  /** 斜脊（hip 线）：檐口角点 → 脊端 */
  hips: { name: string; a: P3; b: P3 }[];
  /** 缺口边缘（被象限裁切出来的断口）—— 用于收边泛水/封檐板 */
  notchEdges: { name: string; a: P3; b: P3 }[];
  /** 檐口线段（封檐板），已按缺口裁掉 */
  eaves: { name: string; a: [number, number]; b: [number, number] }[];
}

export interface RoofSpec {
  eave: number;
  ridge: number;
  /** 统一坡度（高差 / 水平距离） */
  pitch: number;
  overhang: number;
  blocks: RoofBlock[];
  /** 露天区域（屋面不得覆盖） */
  openAreas: Rect[];
  cutters: Cutter[];
}

const rectOf = (pts: { x: number; z: number }[]): Rect => ({
  x0: Math.min(...pts.map(p => p.x)), x1: Math.max(...pts.map(p => p.x)),
  z0: Math.min(...pts.map(p => p.z)), z1: Math.max(...pts.map(p => p.z)),
});

/** 被某个洞（象限）挖掉的点 */
const removed = (x: number, z: number, cutters: Cutter[]) =>
  cutters.some(c => (c.side === "E" ? x > c.x + 1e-9 : x < c.x - 1e-9) && z > c.z + 1e-9);

/** 用 x=value 或 z=value 的轴对齐平面裁多边形（Sutherland–Hodgman，单半平面） */
function clipAxis(poly: P3[], axis: 0 | 2, value: number, keepBelow: boolean): P3[] {
  const inside = (p: P3) => keepBelow ? p[axis] <= value + 1e-9 : p[axis] >= value - 1e-9;
  const out: P3[] = [];
  for (let i = 0; i < poly.length; i++) {
    const cur = poly[i], nxt = poly[(i + 1) % poly.length];
    const ci = inside(cur), ni = inside(nxt);
    if (ci) out.push(cur);
    if (ci !== ni) {
      const t = (value - cur[axis]) / (nxt[axis] - cur[axis]);
      out.push([
        cur[0] + (nxt[0] - cur[0]) * t,
        cur[1] + (nxt[1] - cur[1]) * t,
        cur[2] + (nxt[2] - cur[2]) * t,
      ]);
    }
  }
  return out;
}

/** 投影面积（用于丢弃退化碎片） */
function areaXZ(poly: P3[]): number {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    a += p[0] * q[2] - q[0] * p[2];
  }
  return Math.abs(a) / 2;
}

/**
 * 从一个凸多边形里挖掉若干"东南象限"。
 * 每个象限把多边形切成两块（都在半平面内裁剪 → 结果仍是凸的），因此可以继续用扇形三角化。
 */
function subtractQuadrants(poly: P3[], cutters: Cutter[]): P3[][] {
  let pieces: P3[][] = [poly];
  for (const c of cutters) {
      pieces = pieces.flatMap(p => {
        // 与该象限完全不相交 → 不做切分（否则会留下无意义的内部拼缝，
        // 拼缝又会被误判成"缺口边缘"去长泛水）
        const maxX = Math.max(...p.map(v => v[0]));
        const minX = Math.min(...p.map(v => v[0]));
        const maxZ = Math.max(...p.map(v => v[2]));
        if (maxZ <= c.z + 1e-9) return [p];
        if (c.side === "E" ? maxX <= c.x + 1e-9 : minX >= c.x - 1e-9) return [p];

        // 外层：该 x 侧（含边界）；内层：另一侧且 z 在缺口以北
        const outer = clipAxis(p, 0, c.x, c.side === "E");     // E: x ≤ cx / W: x ≥ cx
        const innerSide = clipAxis(p, 0, c.x, c.side !== "E"); // E: x ≥ cx / W: x ≤ cx
        const inner = clipAxis(innerSide, 2, c.z, true);       // 且 z ≤ cz
        return [outer, inner].filter(q => q.length >= 3 && areaXZ(q) > 1e-4);
      });
    }
  return pieces;
}

/** 轴对齐线段按缺口切段，丢掉落在缺口里的部分 */
function splitSegment(a: [number, number], b: [number, number], cutters: Cutter[]) {
  const horizontal = Math.abs(a[1] - b[1]) < 1e-9;
  const fixed = horizontal ? a[1] : a[0];
  const from = horizontal ? Math.min(a[0], b[0]) : Math.min(a[1], b[1]);
  const to = horizontal ? Math.max(a[0], b[0]) : Math.max(a[1], b[1]);

  // 缺口边界落在该线段上的位置，作为切点
  const cuts = new Set<number>([from, to]);
  for (const c of cutters) {
    const v = horizontal ? c.x : c.z;
    if (v > from + 1e-6 && v < to - 1e-6) cuts.add(v);
  }
  const ts = [...cuts].sort((x, y) => x - y);

  const out: { a: [number, number]; b: [number, number] }[] = [];
  for (let i = 0; i < ts.length - 1; i++) {
    const t0 = ts[i], t1 = ts[i + 1];
    if (t1 - t0 < 0.05) continue;
    const mid = (t0 + t1) / 2;
    if (removed(horizontal ? mid : fixed, horizontal ? fixed : mid, cutters)) continue;
    out.push(horizontal
      ? {a: [t0, fixed], b: [t1, fixed]}
      : {a: [fixed, t0], b: [fixed, t1]});
  }
  return out;
}

export function roofSpec(): RoofSpec {
  const f3 = floorPlans.F3;
  const eave = ROOF.eave;
  const ridge = ROOF.ridge;
  const O = ROOF.overhang;

  const rooms = f3.rooms.filter(r => r.name && !OPEN_TO_SKY.test(r.name));
  const openAreas = f3.rooms.filter(r => r.name && OPEN_TO_SKY.test(r.name)).map(r => rectOf(r.polygon));

  // ── 0. 覆盖基准 = F3 楼层轮廓多边形 + 入口门廊投影 ─────────────────────
  // 为什么用**轮廓**而不是房间并集：房间之间在西侧中部有凹口（无房间但有楼板），
  // 用房间并集会让"西边界"在 z 向反复跳变，反推出假的西侧缺口，把整片屋面切掉。
  // F3 轮廓本身已经绕开了东南露台（露台在轮廓之外），正好是"要盖的部分"。
  const outline2d = f3.outline.map(p => ({x: p.x, z: p.z}));

  // 入口门廊（含其上方二层阳台带）：用户要求门前必须有屋顶遮挡
  const portico = porticoLayout("F1");
  const projections: Rect[] = [];
  if (portico) {
    // 门廊正北就是 F3 衣帽间（z1 = 10.557）；取与门廊 x 范围重叠≥1m 的房间里**最大**的南边界
    const inRange = rooms
      .map(r => rectOf(r.polygon))
      .filter(r => Math.min(r.x1, portico.x1) - Math.max(r.x0, portico.x0) >= 1.0);
    if (inRange.length) {
      projections.push({x0: portico.x0, x1: portico.x1, z0: Math.max(...inRange.map(r => r.z1)), z1: portico.porchZ});
    }
  }

  /** 某 z 区间内、轮廓（或投影）实际覆盖的 x 范围 */
  const extentInBand = (za: number, zb: number) => {
    let minX = Infinity, maxX = -Infinity;
    const consider = (x: number) => { if (x < minX) minX = x; if (x > maxX) maxX = x; };
    // 轮廓边与本带求交
    const poly = outline2d;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      if (a.z >= za - 1e-9 && a.z <= zb + 1e-9) consider(a.x);
      if (b.z >= za - 1e-9 && b.z <= zb + 1e-9) consider(b.x);
      // 横穿带边界的竖边：夹在带内 → 整条边都在带内，x 相同
      if ((a.z < za && b.z > zb) || (b.z < za && a.z > zb)) consider(a.x);
      // 边跨过 za 或 zb：插值取交点在带内
      for (const zc of [za, zb]) {
        if ((a.z - zc) * (b.z - zc) < 0) {
          const t = (zc - a.z) / (b.z - a.z);
          consider(a.x + (b.x - a.x) * t);
        }
      }
    }
    for (const r of projections) {
      const lo = Math.max(za, r.z0), hi = Math.min(zb, r.z1);
      if (hi - lo > 1e-9) { consider(r.x0); consider(r.x1); }
    }
    return Number.isFinite(minX) ? {minX, maxX} : null;
  };

  // ── 1. 按 z 分带 → 反推东南/西南缺口（台阶状轮廓） ─────────────────────
  const zsAll = [
    ...outline2d.map(p => Number(p.z.toFixed(3))),
    ...projections.flatMap(r => [Number(r.z0.toFixed(3)), Number(r.z1.toFixed(3))]),
  ];
  const zs = [...new Set(zsAll)].sort((a, b) => a - b);
  const bands: {z0: number; z1: number; east: number; west: number}[] = [];
  for (let i = 0; i < zs.length - 1; i++) {
    const za = zs[i], zb = zs[i + 1];
    if (zb - za < 0.05) continue;
    const ext = extentInBand(za + 1e-4, zb - 1e-4);
    if (!ext) continue;
    bands.push({z0: za, z1: zb, east: ext.maxX, west: ext.minX});
  }

  const cuttersRaw: Cutter[] = [];
    for (let i = 1; i < bands.length; i++) {
      if (bands[i].east < bands[i - 1].east - 0.01) cuttersRaw.push({side: "E", x: bands[i].east, z: bands[i].z0});
      if (bands[i].west > bands[i - 1].west + 0.01) cuttersRaw.push({side: "W", x: bands[i].west, z: bands[i].z0});
    }

    /**
     * 缺口位置修正：
     *   · 缺口另一侧是**露天露台** → 贴墙切（不让屋檐伸到露台上方，否则又变成"盖住露台"）；
     *   · 另一侧是室外空气 → 向外退一个出檐 O（墙边要留檐口）。
     */
    const cutters: Cutter[] = cuttersRaw.map(c => {
      const hitsOpen = openAreas.some(a =>
        c.side === "E" ? (a.x1 > c.x && a.z1 > c.z) : (a.x0 < c.x && a.z1 > c.z));
      if (hitsOpen) return c;
      return {side: c.side, x: c.side === "E" ? c.x + O : c.x - O, z: c.z};
    });

  // ── 2. 屋面外边界：覆盖范围包围盒 + 四周出檐 ────────────────────────────
  const oxs = outline2d.map(p => p.x), ozs = outline2d.map(p => p.z);
  const all = {
    x0: Math.min(...oxs, ...projections.map(r => r.x0)),
    x1: Math.max(...oxs, ...projections.map(r => r.x1)),
    z0: Math.min(...ozs, ...projections.map(r => r.z0)),
    z1: Math.max(...ozs, ...projections.map(r => r.z1)),
  };
  const rect: Rect = {x0: all.x0 - O, x1: all.x1 + O, z0: all.z0 - O, z1: all.z1 + O};

  const w = rect.x1 - rect.x0, d = rect.z1 - rect.z0;
  const ridgeAxis: "x" | "z" = w >= d ? "x" : "z";
  const halfSpan = Math.min(w, d) / 2;
  const pitch = (ridge - eave) / halfSpan;
  const xc = (rect.x0 + rect.x1) / 2, zc = (rect.z0 + rect.z1) / 2;

  // ── 3. 四坡顶坡面（单一脊） ────────────────────────────────────────────
  let ridgeStart: P3, ridgeEnd: P3, rawFacets: {name: string; poly: P3[]}[] = [];
  if (ridgeAxis === "x") {
    const A: P3 = [rect.x0 + halfSpan, ridge, zc];
    const B: P3 = [rect.x1 - halfSpan, ridge, zc];
    ridgeStart = A; ridgeEnd = B;
    rawFacets = [
      {name: "SLOPE_N", poly: [[rect.x0, eave, rect.z0], [rect.x1, eave, rect.z0], B, A]},
      {name: "SLOPE_S", poly: [[rect.x1, eave, rect.z1], [rect.x0, eave, rect.z1], A, B]},
      {name: "HIP_W", poly: [[rect.x0, eave, rect.z0], [rect.x0, eave, rect.z1], A]},
      {name: "HIP_E", poly: [[rect.x1, eave, rect.z1], [rect.x1, eave, rect.z0], B]},
    ];
  } else {
    const A: P3 = [xc, ridge, rect.z0 + halfSpan];
    const B: P3 = [xc, ridge, rect.z1 - halfSpan];
    ridgeStart = A; ridgeEnd = B;
    rawFacets = [
      {name: "SLOPE_W", poly: [[rect.x0, eave, rect.z1], [rect.x0, eave, rect.z0], A, B]},
      {name: "SLOPE_E", poly: [[rect.x1, eave, rect.z0], [rect.x1, eave, rect.z1], B, A]},
      {name: "HIP_N", poly: [[rect.x0, eave, rect.z0], [rect.x1, eave, rect.z0], A]},
      {name: "HIP_S", poly: [[rect.x1, eave, rect.z1], [rect.x0, eave, rect.z1], B]},
    ];
  }

  // ── 4. 用缺口裁坡面（露台上方不再有屋面） ──────────────────────────────
  const facets: RoofBlock["facets"] = [];
  for (const f of rawFacets) {
    const pieces = subtractQuadrants(f.poly, cutters);
    pieces.forEach((poly, i) => facets.push({name: pieces.length > 1 ? `${f.name}_${i}` : f.name, poly}));
  }

  // ── 5. 斜脊：只保留没被缺口吃掉的角 ────────────────────────────────────
  const corners: {name: string; x: number; z: number; ridgePt: P3}[] = [
    {name: "NW", x: rect.x0, z: rect.z0, ridgePt: ridgeStart},
    {name: "NE", x: rect.x1, z: rect.z0, ridgePt: ridgeStart},
    {name: "SW", x: rect.x0, z: rect.z1, ridgePt: ridgeEnd},
    {name: "SE", x: rect.x1, z: rect.z1, ridgePt: ridgeEnd},
  ];
  const hips: RoofBlock["hips"] = corners
    .filter(c => !removed(c.x, c.z, cutters))
    .map(c => ({name: `HIP_${c.name}`, a: [c.x, eave, c.z] as P3, b: c.ridgePt}));

  // ── 6. 檐口封檐板：四条边按缺口切段 ────────────────────────────────────
  const edges: [string, [number, number], [number, number]][] = [
    ["EAVE_N", [rect.x0, rect.z0], [rect.x1, rect.z0]],
    ["EAVE_S", [rect.x0, rect.z1], [rect.x1, rect.z1]],
    ["EAVE_W", [rect.x0, rect.z0], [rect.x0, rect.z1]],
    ["EAVE_E", [rect.x1, rect.z0], [rect.x1, rect.z1]],
  ];
  const eaves: RoofBlock["eaves"] = [];
  for (const [name, a, b] of edges)
    splitSegment(a, b, cutters).forEach((s, i) =>
      eaves.push({name: `${name}_${i}`, a: s.a, b: s.b}));

  const block: RoofBlock = {
    id: "MAIN", rect, ridgeAxis, ridgeElevation: ridge,
    ridgeStart, ridgeEnd, facets, hips, eaves, notchEdges: (() => {
      // 缺口边缘 = 落在裁切平面上、且**恰好一侧落在缺口象限里**的边。
      // 两个要点：
      //   1. 只判"贴着裁切平面"不够 —— 象限切分会在共面碎片之间留下内部拼缝；
      //   2. 切出来的碎片有长边横跨"缺口段"和"非缺口段"，必须先按裁切坐标打断再逐段判定。
      const edges: { name: string; a: P3; b: P3 }[] = [];
      const seen = new Set<string>();
      const eps = 0.025;

      /** 边在三维上线性插值取点 */
      const lerp = (p: P3, q: P3, t: number): P3 =>
        [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];

      const push = (a: P3, b: P3) => {
        const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        if (len < 0.08) return;
        const key = [a, b].map(v => v.map(n => n.toFixed(3)).join(",")).sort().join("|");
        if (seen.has(key)) return;
        seen.add(key);
        edges.push({name: `NOTCH_EDGE_${edges.length}`, a, b});
      };

      for (const f of facets) {
        for (let i = 0; i < f.poly.length; i++) {
          const p = f.poly[i], q = f.poly[(i + 1) % f.poly.length];

          for (const c of cutters) {
            const onX = Math.abs(p[0] - c.x) < 1e-6 && Math.abs(q[0] - c.x) < 1e-6;
            const onZ = Math.abs(p[2] - c.z) < 1e-6 && Math.abs(q[2] - c.z) < 1e-6;
            if (!onX && !onZ) continue;

            // 该边沿自身方向的参数范围（onX 边沿 z 变化，onZ 边沿 x 变化）
            const alongAxis = onX ? 2 : 0;
            const lo = Math.min(p[alongAxis], q[alongAxis]);
            const hi = Math.max(p[alongAxis], q[alongAxis]);

            // 打断点：其它裁切器落在该范围内的坐标
            const breaks = new Set<number>([lo, hi]);
            for (const c2 of cutters) {
              const v = alongAxis === 2 ? c2.z : c2.x;
              if (v > lo + 1e-6 && v < hi - 1e-6) breaks.add(v);
            }
            const ts = [...breaks].sort((a, b) => a - b);

            for (let k = 0; k < ts.length - 1; k++) {
              const t0 = (ts[k] - p[alongAxis]) / (q[alongAxis] - p[alongAxis]);
              const t1 = (ts[k + 1] - p[alongAxis]) / (q[alongAxis] - p[alongAxis]);
              if (Math.abs(t1 - t0) < 1e-9) continue;

              const a = lerp(p, q, Math.min(t0, t1));
              const b = lerp(p, q, Math.max(t0, t1));
              const mx = (a[0] + b[0]) / 2, mz = (a[2] + b[2]) / 2;

              // 法向两侧是否落在缺口象限里
              const outside = onX
                ? [removed(mx + eps, mz, cutters), removed(mx - eps, mz, cutters)]
                : [removed(mx, mz + eps, cutters), removed(mx, mz - eps, cutters)];
              if (!outside[0] && !outside[1]) continue;      // 内部拼缝 → 跳过

              push(a, b);
            }
          }
        }
      }
      return edges;
    })(),
  };

  return {eave, ridge, pitch, overhang: O, blocks: [block], openAreas, cutters};
}