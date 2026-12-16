/**
 * 建筑轴网与竖向控制线 —— 唯一真源
 *
 * 数据来源：
 *  - 尺寸链取自 docs/DRAWING_DIMENSIONS.md（已确认）
 *  - 并由 scripts/extract_plan.py 从 PDF 矢量逐段复核：
 *    B1 层 1–6 方向实测 800/3499/3002/3798/600（最大偏差 2mm）
 *    A–F 方向实测 1801/4998/2103/596/4100（最大偏差 4mm）
 *
 * 证据等级：DERIVED（图纸矢量实测）
 */

/** 1–6 轴（开间方向），累计米。1–2 800、2–3 3500、3–4 3000、4–5 3800、5–6 600 */
export const AXIS_X = [0, 0.8, 4.3, 7.3, 11.1, 11.7] as const;

/**
 * A–F 轴（进深方向），累计米。A–B 1800、B–C 5000、C–D 2100、D–E 600、E–F 4100
 * 注意 D 轴外 600 处有一道**补充轴线 E**，A–F 总跨 13,600 由五段组成。
 */
export const AXIS_Z = [0, 1.8, 6.8, 8.9, 9.5, 13.6] as const;

/** 墙厚（m）。240 外墙由 PDF 双线间距实测 6.5pt ≈ 241mm 验证 */
export const WALL = { ext: 0.24, int: 0.12, parapet: 0.24 } as const;

/** 板厚（m）——占位值，结构说明核验后替换 */
export const SLAB = 0.18;

/** 标高（m） */
export const LEVEL = {
  grade: -0.4,   // 室外地坪（图纸 -0.400）
  b1: -2.8,
  f1: 0,
  f2: 3.3,
  f3: 6.3,
  eave: 9.5,
  ridge: 12.5,   // 已确认：屋顶最高点采用 12,500
} as const;

/** 台基/勒脚：建筑从 ±0.000 向下延伸，外包深灰花岗岩勒脚 */
export const PLINTH = {
  top: 0.0,        // 与一层地面齐平
  bottom: -0.45,   // 落到地坪以下，形成台基
  height: 0.6,     // 可见高度（自地坪 -0.400 起算 600mm 高，含 50mm 埋深）
  projection: 0.03, // 挑出外墙皮 30mm
} as const;

/** 各层层高（结构面到结构面） */
export const STOREY_HEIGHT = {
  F1: LEVEL.f2 - LEVEL.f1,
  F2: LEVEL.f3 - LEVEL.f2,
  F3: LEVEL.eave - LEVEL.f3,
} as const;

/**
 * 室内净高 = 层高 − 板厚。
 * 内隔墙必须做到这个高度（与上层楼板底齐平），否则墙顶与楼板之间会留缝漏光。
 */
export const CLEAR_HEIGHT = {
  F1: STOREY_HEIGHT.F1 - SLAB,  // 3.12
  F2: STOREY_HEIGHT.F2 - SLAB,  // 2.82
  F3: STOREY_HEIGHT.F3 - SLAB,  // 3.02
} as const;

/** 楼梯洞口（模型坐标，米）：梯段实际占用范围，供楼板挖洞，各层必须对齐。
 *  梯段 x −4.25..−0.40、z 4.25..6.70（见 Staircase.tsx），留 50mm 余量但不出楼梯间。 */
export const STAIR_VOID = {
  x0: -4.3, x1: -0.35,
  z0: 4.2, z1: 6.75,
} as const;

/** 屋面构造（P0-5）：出檐、板厚、封檐板 */
export const ROOF = {
  eave: LEVEL.eave,        // 檐口 9.500（图纸）
  /**
   * 最高点 12.500（用户 2026-12-15 确认）。
   * 旧版分 ridgeLow(12.0) / ridgeHigh(12.5) 两个脊高族，导致两条脊互相垂直交叉、
   * 屋面看起来错乱；顶层已确认不是阁楼层，屋顶就是单一屋盖 → 收敛为单一脊高。
   */
  ridge: 12.5,
  thickness: 0.15,         // 屋面板厚（原实现是无厚度三角面片）
  overhang: 0.75,          // 出檐（原实现 ≈0，屋面与墙外皮齐平）
  fasciaDrop: 0.28,        // 封檐板高度
  fasciaThickness: 0.06,
} as const;

export const BUILDING = {
  width: AXIS_X[AXIS_X.length - 1],   // 11.7
  depth: AXIS_Z[AXIS_Z.length - 1],   // 13.6
} as const;

export type FloorKey = keyof typeof STOREY_HEIGHT;