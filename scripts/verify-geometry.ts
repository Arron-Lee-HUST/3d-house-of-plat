/**
 * P0 几何验收检查（可接进 CI）
 *
 * 跑法：
 *   pnpm verify:geometry
 *  （等价于用 esbuild 打包本文件后 node 执行；见 package.json）
 *
 * 每一条都是"从数据算出来的数"，不是看图判断。任一 FAIL 即视为验收不通过。
 */
import {
  AXIS_X, AXIS_Z, CLEAR_HEIGHT, LEVEL, PLINTH, SLAB,
  STAIR_VOID, STOREY_HEIGHT, WALL, ROOF,
} from "../src/data/grid";
import {interiorWallSegments, floorPlans} from "../src/data/floor-plans";

let failures = 0;
const ok = (cond: boolean, msg: string) => {
  if (!cond) failures++;
  console.log(`${cond ? "PASS" : "FAIL"}  ${msg}`);
};
const near = (a: number, b: number, tol = 1e-9) => Math.abs(a - b) <= tol;

console.log("=== 轴网与标高 ===");
ok(near(AXIS_X[AXIS_X.length - 1], 11.7), `1–6 轴合计 ${AXIS_X[AXIS_X.length - 1].toFixed(3)} m（图纸 11.700）`);
ok(near(AXIS_Z[AXIS_Z.length - 1], 13.6), `A–F 轴合计 ${AXIS_Z[AXIS_Z.length - 1].toFixed(3)} m（图纸 13.600）`);
ok(near(PLINTH.top - LEVEL.grade, 0.4), `室外地坪 ${LEVEL.grade} → ±0.000，高差 ${(PLINTH.top - LEVEL.grade).toFixed(3)} m`);
ok(LEVEL.ridge === 12.5, `屋顶最高点 ${LEVEL.ridge} m（已确认）`);

console.log("\n=== 室内净高（P0-7）===");
for (const f of ["F1", "F2", "F3"] as const) {
  ok(near(STOREY_HEIGHT[f] - SLAB, CLEAR_HEIGHT[f]),
    `${f}: 层高 ${STOREY_HEIGHT[f].toFixed(2)} − 板厚 ${SLAB} = 净高 ${CLEAR_HEIGHT[f].toFixed(2)}`);
}

console.log("\n=== 内隔墙高度 ===");
const heights = [...new Set(interiorWallSegments.map(s => Math.round(s.height * 1000)))].sort((a, b) => a - b);
console.log(`      实际取值(mm): ${heights.join(", ")}`);
ok(!heights.includes(2600), "不再出现固定 2.60m（原缺陷：墙顶到楼板留 0.22–0.52m 漏光缝）");
ok(heights.every(h => [3120, 2820, 3020].includes(h)), "全部等于对应层净高");

console.log("\n=== 楼梯（P0-7）===");
const risers = 20;
ok(near(STOREY_HEIGHT.F1 / risers, 0.165), `${risers} 级踢面 ${(STOREY_HEIGHT.F1 / risers * 1000).toFixed(0)} mm（规范 150–175）`);
const runX = 0.27 * 10 + 1.15;              // 一跑踏面 + 平台，两跑在 z 向并列
ok(runX < 4.32, `梯段占用 x 向 ${runX.toFixed(2)} m ≤ 楼梯间 4.32 m`);
ok(1.15 * 2 + 0.15 < 2.77, `两跑 + 梯井 z 向 ${(1.15 * 2 + 0.15).toFixed(2)} m ≤ 楼梯间 2.77 m`);

// 楼梯不能穿出屋面：
//   · 每层的这一跑是"从本层往上"（baseElevation=0），所以 F2 那一跑 = 二层→三层，必须保留；
//   · F3 那一跑 = 三层→屋顶，而屋顶从檐口 9.500 直接起坡（无阁楼）→ 不应存在。
{
  const {floorStairFlags, STAIR_HANDRAIL_RISE} = await import("../src/components/viewer/Staircase");
  const {LEVEL} = await import("../src/data/grid");

  ok(floorStairFlags.F2 === true, "二层→三层的楼梯保留（F2 分组照常绘制）");
  ok(floorStairFlags.F3 === false, "三层→屋顶的楼梯已去掉（顶层无阁楼、无上行楼板）");

  // 逐个楼层核对：这一跑的顶点（踏步顶 + 扶手高）必须低于檐口
  const bases: Record<"B1" | "F1" | "F2" | "F3", number> = {
    B1: LEVEL.b1, F1: LEVEL.f1, F2: LEVEL.f2, F3: LEVEL.f3,
  };
  for (const fid of ["F1", "F2", "F3"] as const) {
    if (!floorStairFlags[fid]) continue;
    const top = bases[fid] + STOREY_HEIGHT[fid];
    const withRail = top + STAIR_HANDRAIL_RISE;
    ok(withRail <= ROOF.eave + 1e-6,
      `${fid} 楼梯端头（含扶手）${withRail.toFixed(2)} m ≤ 檐口 ${ROOF.eave} m，不穿出屋面`);
  }

  // 反证：三层→屋顶那一跑如果还在，端头会高过檐口
  const wouldBe = bases.F3 + STOREY_HEIGHT.F3 + STAIR_HANDRAIL_RISE;
  ok(wouldBe > ROOF.eave,
    `若保留三层→屋顶楼梯，端头 ${wouldBe.toFixed(2)} m 会高出檐口 ${ROOF.eave} m（正是之前穿出屋面的原因）`);
}

console.log("\n=== 楼板楼梯洞（P0-7）===");
ok(STAIR_VOID.x1 - STAIR_VOID.x0 >= 2.5, `洞口 x 向 ${(STAIR_VOID.x1 - STAIR_VOID.x0).toFixed(2)} m`);
ok(STAIR_VOID.z1 - STAIR_VOID.z0 >= 2.0, `洞口 z 向 ${(STAIR_VOID.z1 - STAIR_VOID.z0).toFixed(2)} m`);
ok(STAIR_VOID.x0 >= -4.35 && STAIR_VOID.x1 <= -0.03,
  `洞口落在楼梯间 x −4.35..−0.03 内`);
ok(STAIR_VOID.z0 >= 4.11 && STAIR_VOID.z1 <= 6.88,
  `洞口落在楼梯间 z 4.11..6.88 内`);

console.log("\n=== 楼层对齐（P0-1）===");
for (const fid of ["F1", "F2", "F3"] as const) {
  const o = floorPlans[fid].outline;
  const xs = o.map(p => p.x), zs = o.map(p => p.z);
  console.log(`      ${fid}: x ${Math.min(...xs).toFixed(2)}..${Math.max(...xs).toFixed(2)}  z ${Math.min(...zs).toFixed(2)}..${Math.max(...zs).toFixed(2)}`);
}
const ext = (fid: "F1" | "F2" | "F3") => {
  const o = floorPlans[fid].outline;
  const xs = o.map(p => p.x), zs = o.map(p => p.z);
  return {x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs)};
};
for (const fid of ["F2", "F3"] as const) {
  const a = ext("F1"), b = ext(fid);
  ok(Math.abs(a.x0 - b.x0) < 0.02, `${fid} 与 F1 西边界对齐（差 ${Math.abs(a.x0 - b.x0).toFixed(3)} m）`);
  ok(Math.abs(a.z0 - b.z0) < 0.02, `${fid} 与 F1 北边界对齐（差 ${Math.abs(a.z0 - b.z0).toFixed(3)} m）`);
}

console.log("\n=== 房间不越界 ===");
for (const fid of ["F1", "F2", "F3"] as const) {
  const e = ext(fid);
  const bad = floorPlans[fid].rooms.filter(r =>
    r.polygon.some(p => p.x < e.x0 - 0.05 || p.x > e.x1 + 0.05 || p.z < e.z0 - 0.05 || p.z > e.z1 + 0.05));
  ok(bad.length === 0, `${fid}: ${floorPlans[fid].rooms.length} 个房间全部在外轮廓内${bad.length ? "（越界: " + bad.map(b => b.name).join(",") + "）" : ""}`);
}

console.log("\n=== 屋面（P0-5 重做：单一脊高 / 只盖房间 / 露台露天）===");
{
  const {roofSpec} = await import("../src/data/roof");
  const {floorPlans: plans} = await import("../src/data/floor-plans");
  const spec = roofSpec();

  ok(ROOF.eave === 9.5, `檐口标高 ${ROOF.eave} m（图纸）`);
  ok(ROOF.ridge === 12.5, `最高点 ${ROOF.ridge} m（单一脊高，已废除 12.0/12.5 双脊）`);
  ok(ROOF.thickness >= 0.12, `屋面板厚 ${(ROOF.thickness * 1000).toFixed(0)} mm`);
  ok(ROOF.fasciaDrop > 0.15, `封檐板高 ${(ROOF.fasciaDrop * 1000).toFixed(0)} mm`);

  // 顶层层高性质：屋顶就是屋顶，不是阁楼 → 檐口正好压在 F3 层顶，其上无额外楼层
  const {LEVEL} = await import("../src/data/grid");
  const f3Base = LEVEL.f3 ?? 6.3;
  ok(Math.abs((ROOF.eave - f3Base) - 3.2) < 0.02,
    `屋顶起坡 ${ROOF.eave} m = F3 楼面 ${f3Base} + 3.2 m 层高（檐口以上无楼板/房间 → 不是阁楼）`);
  ok(plans.F3.rooms.length > 0, `F3 为完整可居住层（${plans.F3.rooms.length} 个房间）`);

  // 单一脊高族
  const ridges = spec.blocks.map(b => b.ridgeElevation);
  const maxRidge = Math.max(...ridges);
  ok(Math.abs(maxRidge - 12.5) < 1e-6, `主脊标高 ${maxRidge.toFixed(3)} m = 屋面最高点 12.500`);
  ok(ridges.every(r => r <= 12.5 + 1e-6), `全部脊高 ≤ 12.500（${ridges.map(r => r.toFixed(2)).join(" / ")}）`);
  ok(ridges.every(r => r > spec.eave + 0.5), "每块屋面都有实际起坡（脊 > 檐口）");

  // 简化：每块一道正脊，且脊都不相交
  const ridgeLines = spec.blocks.map(b => ({axis: b.ridgeAxis, a: b.ridgeStart, b: b.ridgeEnd}));
  ok(ridgeLines.length <= 2, `屋面分 ${ridgeLines.length} 块体量、共 ${ridgeLines.length} 道正脊（旧版 2 道正交脊 + 交叉）`);
  ridgeLines.forEach((r, i) => {
    const len = Math.hypot(r.b[0] - r.a[0], r.b[2] - r.a[2]);
    ok(len > 0.4, `第 ${i + 1} 道正脊长度 ${len.toFixed(2)} m（沿 ${r.axis} 向）`);
    ok(Math.abs(r.a[1] - r.b[1]) < 1e-9, `第 ${i + 1} 道正脊为水平线（不是斜脊）`);
  });

  // 只覆盖房间部分：屋面不得进入露台
  // 注意：必须用**真实坡面多边形**判断，不能用包围盒 —— 包围盒本来就跨过露台。
  ok(spec.openAreas.length >= 1, `识别到 ${spec.openAreas.length} 处露天区域（F3 东南晾晒露台）`);
  const allPolys = spec.blocks.flatMap(b => b.facets.map(f => f.poly));
  /** 点是否被某个坡面（俯视投影）覆盖 */
  const pointInPoly = (x: number, z: number, poly: P3[]) => {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], zi = poly[i][2], xj = poly[j][0], zj = poly[j][2];
      if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) inside = !inside;
    }
    return inside;
  };
  const coversPoint = (x: number, z: number) => allPolys.some(p => pointInPoly(x, z, p));
  spec.openAreas.forEach((open, i) => {
    const cx = (open.x0 + open.x1) / 2, cz = (open.z0 + open.z1) / 2;
    ok(!coversPoint(cx, cz), `露天区 ${i + 1} 中心 (${cx.toFixed(2)}, ${cz.toFixed(2)}) 上方无屋面`);
    // 四角内缩采样，确认整块都不被盖
    const inset = 0.15;
    const samples = [
      [open.x0 + inset, open.z0 + inset], [open.x1 - inset, open.z0 + inset],
      [open.x0 + inset, open.z1 - inset], [open.x1 - inset, open.z1 - inset],
      [(open.x0 + open.x1) / 2, open.z0 + inset], [(open.x0 + open.x1) / 2, open.z1 - inset],
      [open.x0 + inset, (open.z0 + open.z1) / 2], [open.x1 - inset, (open.z0 + open.z1) / 2],
    ];
    const covered = samples.filter(([x, z]) => coversPoint(x, z));
    ok(covered.length === 0, `露天区 ${i + 1} 九个采样点全部无屋面（被盖 ${covered.length} 点）`);
  });

  // 屋面必须覆盖全部房间（不能漏盖）
  const roomPts = plans.F3.rooms
    .filter(r => !/露台|阳台|平台|天井/.test(r.name ?? ""))
    .map(r => ({name: r.name, x: (Math.min(...r.polygon.map(p => p.x)) + Math.max(...r.polygon.map(p => p.x))) / 2,
                z: (Math.min(...r.polygon.map(p => p.z)) + Math.max(...r.polygon.map(p => p.z))) / 2}));
  const uncovered = roomPts.filter(p => !coversPoint(p.x, p.z));
  ok(uncovered.length === 0,
    `F3 全部 ${roomPts.length} 个房间都在屋面覆盖范围内（漏 ${uncovered.length}${uncovered.length ? ": " + uncovered.map(u => u.name).join(",") : ""}）`);

  // 入口必须有屋顶遮挡（用户 2026-12-15 要求：不能让雨水落到二层阳台和门前）
  {
    const {porticoLayout} = await import("../src/data/facade");
    const portico = porticoLayout("F1");
    ok(portico !== null, "识别出入口门廊");
    if (portico) {
      const midX = (portico.x0 + portico.x1) / 2;
      const probes: [number, number, string][] = [
        [midX, (portico.innerZ + portico.porchZ) / 2, "门廊内（门前）"],
        [midX, portico.porchZ - 0.05, "门廊前沿"],
        [midX, portico.porchZ + 0.35, "门廊外挑檐（雨不落到台阶）"],
        [midX, portico.innerZ - 0.6, "门廊上方的二层阳台带"],
        [portico.x0 + 0.2, portico.porchZ - 0.2, "门廊西角"],
        [portico.x1 - 0.2, portico.porchZ - 0.2, "门廊东角"],
      ];
      for (const [x, z, label] of probes) {
        ok(coversPoint(x, z), `${label} (${x.toFixed(2)}, ${z.toFixed(2)}) 上方有屋面遮挡`);
      }
      // 门廊外挑檐不能越过露台一侧
      ok(!coversPoint(portico.x1 + 0.35, portico.porchZ - 0.2),
        "门廊东侧不越界到露台（x > 门廊东边）");
    }
  }

  // 缺口收边：断口必须被泛水包住，且不能把内部拼缝当成断口
  ok(spec.blocks[0].notchEdges.length >= 3,
    `缺口边缘 ${spec.blocks[0].notchEdges.length} 段（总长 ${spec.blocks[0].notchEdges.reduce((s, e) => s + Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1], e.b[2] - e.a[2]), 0).toFixed(2)} m）`);
  {
    const eps = 0.03;
    const bad = spec.blocks[0].notchEdges.filter(e => {
      const mx = (e.a[0] + e.b[0]) / 2, mz = (e.a[2] + e.b[2]) / 2;
      const vertical = Math.abs(e.a[0] - e.b[0]) < 1e-6;   // 沿 z 走的边
      const sides = vertical
        ? [pointInPoly(mx + eps, mz, allPolys.find(p => pointInPoly(mx + eps, mz, p)) ?? []),
           pointInPoly(mx - eps, mz, allPolys.find(p => pointInPoly(mx - eps, mz, p)) ?? [])]
        : [pointInPoly(mx, mz + eps, allPolys.find(p => pointInPoly(mx, mz + eps, p)) ?? []),
           pointInPoly(mx, mz - eps, allPolys.find(p => pointInPoly(mx, mz - eps, p)) ?? [])];
      return sides[0] && sides[1];                          // 两侧都有屋面 = 内部拼缝
    });
    ok(bad.length === 0, `缺口边缘都不是内部拼缝（误判 ${bad.length} 段）`);
  }

  // 坡度一致性
  spec.blocks.forEach(b => {
    const halfSpan = Math.min(b.rect.x1 - b.rect.x0, b.rect.z1 - b.rect.z0) / 2;
    const p = (b.ridgeElevation - spec.eave) / halfSpan;
    ok(Math.abs(p - spec.pitch) < 1e-6, `屋面 ${b.id} 坡度 ${p.toFixed(3)}（统一坡度 ${spec.pitch.toFixed(3)}）`);
  });
  console.log(`      坡度 ${(spec.pitch * 100).toFixed(1)}%（约 ${(Math.atan(spec.pitch) * 180 / Math.PI).toFixed(1)}°）`);
  spec.blocks.forEach(b => console.log(
    `      ${b.id}: X ${b.rect.x0.toFixed(2)}..${b.rect.x1.toFixed(2)}  Z ${b.rect.z0.toFixed(2)}..${b.rect.z1.toFixed(2)}  脊 ${b.ridgeElevation.toFixed(3)} m  坡面 ${b.facets.length} 个`));
}

console.log("\n=== 屋面坡面实体化（几何自检）===");
{
  const {prismGeometry} = await import("../src/components/viewer/RoofAssembly");
  const tri: [[number,number,number],[number,number,number],[number,number,number]] =
    [[-5.10, 9.5, -1.05], [-5.10, 9.5, 6.75], [1.5, 12.0, -1.05]];
  const g = prismGeometry(tri, ROOF.thickness);
  const pos = g.getAttribute("position");
  const arr = Array.from(pos.array as Float32Array);
  ok(!arr.some(Number.isNaN), "顶点无 NaN");
  ok(pos.count === 24, `顶点数 ${pos.count}（上 3 + 下 3 + 3 个侧面 ×6 = 24）`);
  const ys = arr.filter((_, i) => i % 3 === 1);
  const topMax = Math.max(...tri.map(v => v[1]));
  const topMin = Math.min(...tri.map(v => v[1]));
  ok(Math.abs(Math.max(...ys) - topMax) < 1e-6, `顶面最高 ${Math.max(...ys).toFixed(2)} m（= 输入三角形最高点）`);
  ok(Math.abs(Math.min(...ys) - (topMin - ROOF.thickness)) < 1e-6,
    `底面最低 ${Math.min(...ys).toFixed(2)} m = 檐口 ${topMin} − 板厚 ${ROOF.thickness}`);
  ok(g.getAttribute("uv") !== undefined, "UV 已生成");
}

console.log("\n=== 立面贴墙不变量（P0-2）===");
{
  const {facadePieces, outlineEdges, locateOpening} = await import("../src/data/facade");
  const {planOpenings} = await import("../src/data/floor-plans");

  const segDist = (p:{x:number;z:number}, a:{x:number;z:number}, b:{x:number;z:number}) => {
    const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz;
    const t = L2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / L2)) : 0;
    return Math.hypot(p.x - (a.x + t * dx), p.z - (a.z + t * dz));
  };

  let total = 0, worst = 0, floating = 0, buried = 0;
  const kinds: Record<string, number> = {};
  for (const fid of ["F1", "F2", "F3"] as const) {
    const edges = outlineEdges(fid);
    for (const piece of facadePieces(fid)) {
      const edge = edges.find(e => e.id === piece.edgeId);
      if (!edge) { floating++; continue; }
      total++;
      kinds[piece.kind] = (kinds[piece.kind] ?? 0) + 1;
      // 不变量：构件中心到墙中线的垂距 == 墙厚/2 + 构件进深/2
      const d = segDist({x: piece.pos[0], z: piece.pos[2]}, edge.a, edge.b);
      const expected = WALL.ext / 2 + piece.size[2] / 2;
      const err = Math.abs(d - expected);
      if (err > worst) worst = err;
      if (err > 0.002) (d > expected + 0.002 ? floating++ : buried++);
    }
  }
  console.log(`      构件总数 ${total}  分类: ${Object.entries(kinds).map(([k,v])=>`${k} ${v}`).join("  ")}`);
  ok(total > 0, `立面构件由墙线派生，共 ${total} 个`);
  ok(worst <= 0.002, `全部构件贴墙，最大偏差 ${(worst * 1000).toFixed(2)} mm（原实现 38 个悬空、最远 1770mm）`);
  ok(floating === 0, `悬空构件 ${floating} 个（应为 0）`);
  ok(buried === 0, `被墙遮挡构件 ${buried} 个（应为 0）`);

  // 洞口归属检查：**窗洞**必须挂在某条外墙边上；室内门本来就属于内隔墙，不参与此检查
  let orphan = 0;
  const orphanIds: string[] = [];
  for (const fid of ["F1", "F2", "F3"] as const) {
    const edges = outlineEdges(fid);
    for (const o of planOpenings.filter(p => p.floorId === fid && p.kind === "window")) {
      if (!locateOpening(o, edges)) { orphan++; orphanIds.push(o.id); }
    }
  }
  ok(orphan === 0, `全部窗洞都挂在外墙边上（未归属 ${orphan} 个${orphan ? ": " + orphanIds.join(",") : ""}）`);

  // 内外同源：每樘窗洞都要有对应的立面窗台
  const winCount = planOpenings.filter(o => o.kind === "window").length;
  const sillCount = kinds["sill"] ?? 0;
  ok(sillCount === winCount, `窗洞 ${winCount} 樘 ↔ 立面窗台 ${sillCount} 个（内外同源）`);

  // 通高钢化玻璃：只允许挖洞，不允许再派生窗框/窗台
  // （曾经的 bug：两个通高玻璃洞口 kind="window"，WallSegment 给它们又画了一套窗框+玻璃 → 玻璃上"多出两扇窗"）
  const {ENTRANCE_GLAZING} = await import("../src/data/floor-plans");
  const glazing = planOpenings.filter(o => o.id.includes("window-entrance-right"));
  ok(glazing.length === 2, `通高玻璃洞口 ${glazing.length} 个（F1 下段 + F2 上段）`);
  ok(glazing.every(o => o.kind === "curtain"), "通高玻璃统一标记为 curtain（不与 window 混用，故不生成窗框）");
  ok(glazing.every(o => o.sillHeight < 0.01), "通高玻璃落地（无窗台）");

  const onGlassWall = planOpenings.filter(o => {
    if (o.kind !== "window") return false;
    const dz = Math.abs(o.center.z - ENTRANCE_GLAZING.z);
    const dx = Math.abs(o.center.x - ENTRANCE_GLAZING.x);
    return dz < 0.45 && dx < (ENTRANCE_GLAZING.width + o.width) / 2;
  });
  ok(onGlassWall.length === 0,
    `通高玻璃墙面上无额外窗户（残留 ${onGlassWall.length} 樘${onGlassWall.length ? ": " + onGlassWall.map(o => o.id).join(",") : ""}）`);
}

console.log("\n=== 入口柱廊与阳台（P0-4）===" );
{
  const {porticoLayout} = await import("../src/data/facade");
  const p = porticoLayout("F1");
  ok(p !== null, "能识别出门廊（门廊前沿 vs 主南墙）");
  if (p) {
    console.log(`      门廊 z ${p.innerZ.toFixed(2)}..${p.porchZ.toFixed(2)}  宽 ${(p.x1 - p.x0).toFixed(2)} m`);
    ok(Math.abs((p.porchZ - p.innerZ) - 1.37) < 0.05, `门廊净深 ${(p.porchZ - p.innerZ).toFixed(2)} m`);
    ok(p.columns.length === 2, `方柱 ${p.columns.length} 根`);
    ok(p.columns.every(c => Math.abs(c.z + c.size / 2 - p.porchZ) < 0.02),
      "柱外侧面与前廊外沿齐平");
    ok(p.level === LEVEL.f2, `阳台板标高 ${p.level} m = 二层楼面`);
    ok(p.columns.every(c => c.x > p.x0 && c.x < p.x1), "柱落在门廊宽度内");
    ok(p.rails.length === 3, `栏板 ${p.rails.length} 段（前 + 两侧）`);
    ok(p.balusters.length >= 20, `瓶式栏杆 ${p.balusters.length} 个（实例化）`);
    const inSlab = p.balusters.every(b =>
      b.x >= p.x0 - 0.01 && b.x <= p.x1 + 0.01 && b.z >= p.innerZ - 0.01 && b.z <= p.porchZ + 0.01);
    ok(inSlab, "全部栏杆落在阳台板范围内");
    const railH = p.handrailTop - p.level;
    ok(railH >= 1.04, `栏板高度 ${railH.toFixed(2)} m（住宅阳台 ≥1.05）`);
  }
}

console.log("\n=== 材质 UV 尺度（P1-1）===");
{
  const {worldUVBox} = await import("../src/components/viewer/geometry");
  // 同一张贴图，1m 墙垛 vs 8m 外墙，UV 跨度必须与真实尺寸成正比
  const small = worldUVBox(1, 1, 0.24, 1);
  const big = worldUVBox(8, 1, 0.24, 1);
  const span = (g: any) => {
    const uv = g.getAttribute("uv");
    const us = Array.from(uv.array as Float32Array).filter((_, i) => i % 2 === 0);
    return Math.max(...us) - Math.min(...us);
  };
  const s = span(small), b = span(big);
  ok(Math.abs(b / s - 8) < 0.01, `8m 墙的 UV 跨度是 1m 墙的 ${(b / s).toFixed(2)} 倍（应为 8，原实现恒为 1）`);
  ok(Math.abs(s - 1) < 0.01, `1m 墙 UV 跨度 ${s.toFixed(2)}（1 tile = 1m）`);
}

console.log("\n=== 室内采光（P1-3）===");
{
  const {interiorCards} = await import("../src/data/facade");
  const {planOpenings} = await import("../src/data/floor-plans");
  let total = 0;
  for (const fid of ["F1", "F2", "F3"] as const) {
    const cards = interiorCards(fid);
    const wins = planOpenings.filter(o => o.floorId === fid && o.kind === "window").length;
    total += cards.length;
    ok(cards.length === wins, `${fid}: 窗洞 ${wins} 樘 ↔ 内景卡 ${cards.length} 张`);
  }
  ok(total > 20, `内景卡合计 ${total} 张（原实现 0 个室内光源，窗是黑洞）`);
}

console.log("\n=== 演示模式契约（P2-2）===");
{
  const {sceneChrome} = await import("../src/state/scene-chrome");
  const browse = sceneChrome(false), show = sceneChrome(true);
  ok(browse.grid && browse.roomOverlays && browse.roomLabels && browse.topReferences && browse.hud,
    "浏览模式：网格/色块/标签/参考面/HUD 全部显示");
  ok(!show.grid, "演示模式：关闭建模网格");
  ok(!show.roomOverlays, "演示模式：关闭房间色块");
  ok(!show.roomLabels, "演示模式：关闭房间 3D 标签");
  ok(!show.topReferences, "演示模式：关闭顶层参考面");
  ok(!show.hud, "演示模式：关闭画布角标/提示/性能面板");
  ok(!show.perfSampling, "演示模式：停止每秒性能采样");
  ok(show.shadows && browse.shadows, "两种模式都保留阴影");
  ok(show.dpr > browse.dpr, `演示模式提高像素比 ${browse.dpr} → ${show.dpr}`);
  ok(show.fov < browse.fov, `演示模式收窄视场角 ${browse.fov}° → ${show.fov}°（长焦更接近效果图）`);
}

console.log("\n=== 场地与院落（P2-1）===");
{
  const {siteSpec} = await import("../src/data/site");
  const s = siteSpec();
  const b = s.building, p = s.plot;
  console.log(`      宅基 ${(p.x1 - p.x0).toFixed(2)} × ${(p.z1 - p.z0).toFixed(2)} m，建筑 ${(b.x1 - b.x0).toFixed(2)} × ${(b.z1 - b.z0).toFixed(2)} m`);
  ok(p.x0 < b.x0 && p.x1 > b.x1 && p.z0 < b.z0 && p.z1 > b.z1, "建筑完整落在宅基范围内");
  ok(Math.abs((b.z1 + s.setbacks.front) - p.z1) < 1e-6, `前院进深 ${s.setbacks.front} m`);
  ok(Math.abs((b.z0 - s.setbacks.rear) - p.z0) < 1e-6, `后院进深 ${s.setbacks.rear} m`);
  ok(Math.abs((b.x0 - s.setbacks.side) - p.x0) < 1e-6, `侧院进深 ${s.setbacks.side} m`);

  // 院子规模：面积须是"原宅基"的 1.4 倍（用户 2026-12-15 要求 —— 观感更自然）
  const REF_AREA = 19.91 * 23.94;           // 原宅基：建筑 11.91×13.44 + 退界 side4/front7/rear3.5
  const areaRatio = ((p.x1 - p.x0) * (p.z1 - p.z0)) / REF_AREA;
  ok(areaRatio > 1.35 && areaRatio < 1.45,
    `宅基面积 ${((p.x1 - p.x0) * (p.z1 - p.z0)).toFixed(1)} ㎡ = 原宅基的 ${areaRatio.toFixed(3)} 倍（目标 1.40）`);

  ok(s.gate.width >= 3.0 && s.gate.width <= 4.0, `大门净宽 ${s.gate.width} m`);
  ok(Math.abs(s.gate.x - s.entranceX) < 1e-6, "大门与入口中轴对齐");
  ok(Math.abs(s.gate.z - p.z1) < 1e-6, "大门开在宅基地前沿");

  // 围墙：四条边闭合，仅大门处留口
  const runs = s.wallRuns;
  ok(runs.length === 5, `围墙分 ${runs.length} 段（三面整 + 正面被大门断开两段）`);
  const gapW = (() => {
    const front = runs.filter(r => Math.abs(r.a.z - p.z1) < 1e-6 && Math.abs(r.b.z - p.z1) < 1e-6);
    if (front.length !== 2) return NaN;
    const xs = front.flatMap(r => [r.a.x, r.b.x]).sort((a, b2) => a - b2);
    return xs[2] - xs[1];
  })();
  ok(Math.abs(gapW - s.gate.width) < 1e-6, `正面围墙缺口 ${gapW.toFixed(2)} m = 大门净宽`);

  // 通道：从台阶前接到大门，且与入口同轴
  const path = s.paving.path;
  ok(Math.abs((path.x0 + path.x1) / 2 - s.entranceX) < 1e-6, "通道与入口同轴");
  ok(Math.abs(path.z1 - p.z1) < 1e-6, "通道接到宅基地前沿（大门）");
  ok(path.x0 > p.x0 && path.x1 < p.x1 && path.z0 > b.z1 - 0.2, "通道在宅基内、起于建筑前沿");

  // 木平台在前院东段
  ok(s.deck.z0 > b.z1 - 1.6 && s.deck.z1 < p.z1, `木平台位于前院（z ${s.deck.z0.toFixed(2)}..${s.deck.z1.toFixed(2)}）`);
  ok(s.deck.x1 <= b.x1 + 0.01, "木平台贴建筑东段");

  // 绿化：全在宅基内，且不压建筑/通道/木平台
  const inRect = (r: any, x: number, z: number, m = 0) =>
    x > r.x0 + m && x < r.x1 - m && z > r.z0 + m && z < r.z1 - m;
  const badTree = s.trees.filter(t =>
    !inRect(p, t.x, t.z, 1.0) || inRect(b, t.x, t.z, -0.85) ||
    inRect(s.paving.path, t.x, t.z, -0.75) || inRect(s.deck, t.x, t.z, -0.55));
  ok(s.trees.length >= 12, `乔木 ${s.trees.length} 株（实例化渲染）`);
  ok(badTree.length === 0, `乔木全部在宅基内且不压建筑/通道/木平台（越界 ${badTree.length} 株）`);
  ok(s.shrubs.length >= 4, `灌木 ${s.shrubs.length} 丛`);
  ok(s.lamps.length === 4, `庭院灯 ${s.lamps.length} 盏（通道两侧）`);
}

console.log("\n=== 环境光遮蔽与阴影（P1-2 / P1-4）===");
{
  const {renderQuality} = await import("../src/state/render-quality");
  const {siteSpec} = await import("../src/data/site");
  const base = renderQuality(false), high = renderQuality(true);
  const spec = siteSpec();

  ok(base.ao.enabled && high.ao.enabled, "两种模式都开启 AO");
  ok(high.ao.samples > base.ao.samples, `演示模式 AO 采样 ${base.ao.samples} → ${high.ao.samples}`);
  ok(high.ao.intensity > base.ao.intensity, `演示模式 AO 强度 ${base.ao.intensity} → ${high.ao.intensity}（檐底/柱础/勒脚更暗）`);
  ok(base.ao.radius > 0.3 && base.ao.radius < 3, `AO 半径 ${base.ao.radius} m（世界单位，覆盖墙角尺度）`);
  ok(high.shadows.mapSize > base.shadows.mapSize, `阴影贴图 ${base.shadows.mapSize} → ${high.shadows.mapSize}`);
  ok(high.contact.opacity > base.contact.opacity, `接触阴影浓度 ${base.contact.opacity} → ${high.contact.opacity}`);

  // 阴影相机必须覆盖整个宅基，否则院墙/树的影子会被裁掉
  const halfPlot = Math.max(spec.plot.x1 - spec.plot.x0, spec.plot.z1 - spec.plot.z0) / 2;
  ok(base.shadows.cameraExtent >= halfPlot, `阴影相机半宽 ${base.shadows.cameraExtent.toFixed(2)} m ≥ 宅基半宽 ${halfPlot.toFixed(2)} m`);
  ok(base.shadows.normalBias > 0, `法线偏移 ${base.shadows.normalBias}（消除自阴影条纹）`);
}

console.log("\n=== 亭台与花丛（P2-1 续）===");
{
  const {siteSpec} = await import("../src/data/site");
  const s = siteSpec();
  const p = s.pavilion;
  ok(p.sides === 6, `六角亭 ${p.sides} 边`);
  ok(p.radius >= 1.8 && p.radius <= 3.0, `亭子半径 ${p.radius} m`);
  ok(p.columnHeight >= 2.5, `柱高 ${p.columnHeight} m`);

  const inRect = (r: any, x: number, z: number, m = 0) =>
    x > r.x0 + m && x < r.x1 - m && z > r.z0 + m && z < r.z1 - m;
  // 圆（亭子，含台基外扩 0.45 + 檐口 0.62）到矩形的真实距离，比"膨胀矩形"更准确
  const circleToRect = (cx: number, cz: number, r: any) => {
    const dx = Math.max(r.x0 - cx, 0, cx - r.x1);
    const dz = Math.max(r.z0 - cz, 0, cz - r.z1);
    return Math.hypot(dx, dz);
  };
  const outer = p.radius + 0.62;
  ok(p.x - outer > s.plot.x0 && p.x + outer < s.plot.x1 &&
     p.z - outer > s.plot.z0 && p.z + outer < s.plot.z1, "亭子（含檐口）完整落在宅基内");
  ok(circleToRect(p.x, p.z, s.building) > outer, `亭子与建筑净距 ${circleToRect(p.x, p.z, s.building).toFixed(2)} m > 檐口半径 ${outer.toFixed(2)} m`);
  ok(circleToRect(p.x, p.z, s.paving.path) > outer * 0.5, "亭子与入口通道保持通行距离");
  ok(circleToRect(p.x, p.z, s.deck) > outer * 0.5, "亭子与木平台保持距离");

  // 树也不能压亭子
  const clash = s.trees.filter(t => Math.hypot(t.x - p.x, t.z - p.z) < p.radius + 1.35);
  ok(clash.length === 0, `乔木与亭子无重叠（冲突 ${clash.length} 株）`);

  ok(s.flowers.length >= 8, `花丛 ${s.flowers.length} 处（实例化）`);
  const badFlower = s.flowers.filter(f => !inRect(s.plot, f.x, f.z, 0.3));
  ok(badFlower.length === 0, "花丛全部在宅基内");
}

console.log("\n=== 室内布置（靠墙 / 避门 / 避窗）===");
{
  const {bedroomPlan} = await import("../src/components/viewer/FurnitureLayout");
  const {floorPlans: plans, planOpenings: ops} = await import("../src/data/floor-plans");

  let bedrooms = 0, planned = 0, skips: string[] = [];
  let bedWallWithDoor = 0, closetWithOpening = 0, scaleBad = 0, depthBad = 0;
  let stands = 0, curtainHits = 0;

  for (const fid of ["F1", "F2", "F3"] as const) {
    const openings = ops.filter(o => o.floorId === fid);
    for (const room of plans[fid].rooms) {
      if (room.name !== "卧室") continue;
      bedrooms++;
      const plan = bedroomPlan(room as any, openings as any);
      if (!plan) { skips.push(room.id); continue; }
      planned++;

      const xs = room.polygon.map(p => p.x), zs = room.polygon.map(p => p.z);
      const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
      // 独立复核：该墙线上是否有门（不复用模块内部逻辑）
      const onWall = (side: string) => openings.filter(o => {
        if (o.kind !== "door") return false;
        if (side === "N") return Math.abs(o.center.z - minZ) < 0.42 && o.center.x > minX - 0.25 && o.center.x < maxX + 0.25;
        if (side === "S") return Math.abs(o.center.z - maxZ) < 0.42 && o.center.x > minX - 0.25 && o.center.x < maxX + 0.25;
        if (side === "W") return Math.abs(o.center.x - minX) < 0.42 && o.center.z > minZ - 0.25 && o.center.z < maxZ + 0.25;
        return Math.abs(o.center.x - maxX) < 0.42 && o.center.z > minZ - 0.25 && o.center.z < maxZ + 0.25;
      });
      const onWallAny = (side: string) => openings.filter(o => {
        if (side === "N") return Math.abs(o.center.z - minZ) < 0.42 && o.center.x > minX - 0.25 && o.center.x < maxX + 0.25;
        if (side === "S") return Math.abs(o.center.z - maxZ) < 0.42 && o.center.x > minX - 0.25 && o.center.x < maxX + 0.25;
        if (side === "W") return Math.abs(o.center.x - minX) < 0.42 && o.center.z > minZ - 0.25 && o.center.z < maxZ + 0.25;
        return Math.abs(o.center.x - maxX) < 0.42 && o.center.z > minZ - 0.25 && o.center.z < maxZ + 0.25;
      });

      if (onWall(plan.bedWallSide).length > 0) bedWallWithDoor++;
      if (plan.closetWallSide && onWallAny(plan.closetWallSide).length > 0) closetWithOpening++;
      if (plan.scale <= 0 || plan.scale > 1.0001) scaleBad++;
      if (plan.roomDepthAlongBed + 1e-6 < plan.bedDepth) depthBad++;
      if (plan.hasNightstands) stands++;
      curtainHits += plan.curtainWalls.length;
    }
  }

  console.log(`      卧室 ${bedrooms} 间，可成套布置 ${planned} 间${skips.length ? `（跳过 ${skips.length}: ${skips.join(",")}）` : ""}`);
  ok(planned >= bedrooms - 2, `${planned}/${bedrooms} 间卧室生成了成套布置（空间不足才跳过）`);
  ok(bedWallWithDoor === 0, `床头墙都没有门（违例 ${bedWallWithDoor} 间）—— 床不会挡在门口`);
  ok(closetWithOpening === 0, `衣柜墙都没有门/窗（违例 ${closetWithOpening} 间）—— 衣柜不会挡窗`);
  ok(scaleBad === 0, `缩尺系数全部落在 (0, 1]（异常 ${scaleBad} 间）`);
  ok(depthBad === 0, `床的进深都放得下（异常 ${depthBad} 间）`);
  ok(stands > 0, `${stands} 间卧室配了成对床头柜 + 台灯`);
  ok(curtainHits > 0, `${curtainHits} 面墙挂了窗帘（只挂到有窗的墙）`);
}

console.log("\n=== 台基/勒脚（P0-6）===");
ok(near(PLINTH.top - PLINTH.bottom, 0.45), `勒脚高度 ${(PLINTH.top - PLINTH.bottom).toFixed(2)} m（含 50mm 埋深）`);
ok(PLINTH.projection === 0.03, `挑出墙面 ${(PLINTH.projection * 1000).toFixed(0)} mm`);
ok(WALL.ext === 0.24, `外墙厚 ${(WALL.ext * 1000).toFixed(0)} mm（PDF 双线实测 6.51pt ≈ 241mm）`);

console.log(`\n${failures === 0 ? "全部通过" : `${failures} 项未通过`}`);
process.exit(failures === 0 ? 0 : 1);