/**
 * 相机取景（P2-3）
 *
 * 院子扩到 1.40 倍后（23.5 × 28.5 m），原来写死的偏移量（13/9/14）只能框住房子本身，
 * 前院、围墙、亭台全在画外。改成按宅基尺寸 + FOV + 画面比例反算距离：
 * 任何窗口尺寸下都能把整个院落放进画面。
 */

/** 某方向上要装下 `extent`（米）所需的距离 */
const needByExtent = (extent: number, fovRad: number) => (extent / 2) / Math.tan(fovRad / 2);

/**
 * @param width   宅基 x 向尺寸（m）
 * @param depth   宅基 z 向尺寸（m）
 * @param fovDeg  相机垂直 FOV（度）
 * @param aspect  画面宽高比
 * @param margin  余量系数（1.15 = 四周留 15%）
 */
export function fitDistance(width: number, depth: number, fovDeg: number, aspect: number, margin = 1.15): number {
  const fovRad = (fovDeg * Math.PI) / 180;
  const needV = needByExtent(depth, fovRad);
  const needH = needByExtent(width, fovRad) / Math.max(aspect, 0.2);   // 横向视野 = 纵向 × aspect
  return Math.max(needV, needH) * margin;
}