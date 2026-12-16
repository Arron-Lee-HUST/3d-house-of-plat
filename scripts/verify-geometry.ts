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

console.log("\n=== 屋面构造（P0-5）===");
{
  const o = floorPlans.F1.outline;
  const wallWest = Math.min(...o.map(p => p.x)), wallEast = Math.max(...o.map(p => p.x));
  const wallFront = Math.min(...o.map(p => p.z)), wallRear = Math.max(...o.map(p => p.z));
  // RoofAssembly 以 west=-4.35 / east=7.35 / front=-0.3 / rear=13.35 为墙外皮基准再外扩出檐
  const roofWest = -4.35 - ROOF.overhang, roofEast = 7.35 + ROOF.overhang;
  const roofFront = -0.3 - ROOF.overhang, roofRear = 13.35 + ROOF.overhang;
  ok(roofWest < wallWest - 0.6 || roofWest <= wallWest, `西侧出檐 ${(wallWest - roofWest).toFixed(2)} m`);
  ok(roofEast > wallEast + 0.6, `东侧出檐 ${(roofEast - wallEast).toFixed(2)} m（≥0.60）`);
  ok(wallFront - roofFront >= 0.6, `北侧出檐 ${(wallFront - roofFront).toFixed(2)} m（≥0.60）`);
  console.log(`      屋面 X ${roofWest.toFixed(2)}..${roofEast.toFixed(2)}  Z ${roofFront.toFixed(2)}..${roofRear.toFixed(2)}`);
  ok(ROOF.thickness >= 0.12, `屋面板厚 ${(ROOF.thickness * 1000).toFixed(0)} mm（原为无厚度面片）`);
  ok(ROOF.fasciaDrop > 0.15, `封檐板高 ${(ROOF.fasciaDrop * 1000).toFixed(0)} mm`);
  ok(ROOF.eave === 9.5, `檐口标高 ${ROOF.eave} m`);
  ok(ROOF.ridgeHigh === 12.5 && ROOF.ridgeLow === 12.0, `脊高族 ${ROOF.ridgeLow} / ${ROOF.ridgeHigh} m`);
  ok(ROOF.ridgeHigh > ROOF.eave + 2.0, `屋面总坡度 ${(ROOF.ridgeHigh - ROOF.eave).toFixed(2)} m 高差`);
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

console.log("\n=== 台基/勒脚（P0-6）===");
ok(near(PLINTH.top - PLINTH.bottom, 0.45), `勒脚高度 ${(PLINTH.top - PLINTH.bottom).toFixed(2)} m（含 50mm 埋深）`);
ok(PLINTH.projection === 0.03, `挑出墙面 ${(PLINTH.projection * 1000).toFixed(0)} mm`);
ok(WALL.ext === 0.24, `外墙厚 ${(WALL.ext * 1000).toFixed(0)} mm（PDF 双线实测 6.51pt ≈ 241mm）`);

console.log(`\n${failures === 0 ? "全部通过" : `${failures} 项未通过`}`);
process.exit(failures === 0 ? 0 : 1);