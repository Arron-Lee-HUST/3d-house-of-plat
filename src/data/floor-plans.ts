import type {FloorId} from "../state/viewer-store";

export type GeometryEvidence = "DRAWING" | "DERIVED" | "ESTIMATED";
export interface PlanPoint { x: number; z: number }
export interface FloorPlanGeometry {
  id: FloorId;
  sourcePage: number;
  /** Outer footprint traced from the raster plan. Coordinates are metres in the viewer X/Z plane. */
  outline: PlanPoint[];
  outlineEvidence: GeometryEvidence;
  note: string;
}

/**
 * Raster calibration:
 * - X: 3–4 grid spacing = 3000 mm, read from plan dimension chain.
 * - Z: A–F section dimension chain = 13600 mm.
 * - Origin: grid 3 / F-axis intersection.
 *
 * The page scans have slight line-weight and raster distortion. These are first-pass
 * traced outlines, not survey/CAD coordinates. Keep evidence=ESTIMATED until manually
 * checked against the original dimension strings and elevations.
 */
const fromPlanPixel = (px: number, py: number): PlanPoint => ({
  x: Number(((px - 654) / 32.86).toFixed(3)),
  z: Number(((py - 241) / 33.24).toFixed(3)),
});

const polygon = (points: [number, number][]) => points.map(([x, y]) => fromPlanPixel(x, y));

export const floorPlans: Record<FloorId, FloorPlanGeometry> = {
  B1: {
    id: "B1",
    sourcePage: 4,
    outline: polygon([
      [539, 241], [878, 241], [878, 393], [899, 393],
      [899, 469], [878, 469], [878, 630], [768, 630],
      [768, 693], [641, 693], [641, 630], [539, 630],
      [539, 469], [510, 469], [510, 378], [539, 378],
    ]),
    outlineEvidence: "ESTIMATED",
    note: "按 PDF 第4页地下室外墙粗线描摹；入口突出段和左右错台需与结构/剖面图复核。",
  },
  F1: {
    id: "F1",
    sourcePage: 5,
    outline: polygon([
      [539, 241], [878, 241], [878, 393], [899, 393],
      [899, 469], [878, 469], [878, 630], [768, 630],
      [768, 675], [641, 675], [641, 630], [539, 630],
      [539, 469], [510, 469], [510, 378], [539, 378],
    ]),
    outlineEvidence: "ESTIMATED",
    note: "按 PDF 第5页一层外墙轮廓描摹；南侧门廊、台阶和柱位未独立建模。",
  },
  F2: {
    id: "F2",
    sourcePage: 6,
    outline: polygon([
      [539, 231], [878, 231], [878, 388], [902, 388],
      [902, 458], [878, 458], [878, 626], [539, 626],
      [539, 458], [507, 458], [507, 369], [539, 369],
    ]),
    outlineEvidence: "ESTIMATED",
    note: "按 PDF 第6页二层外墙粗线描摹；楼梯间侧向突出轮廓需核验。",
  },
  F3: {
    id: "F3",
    sourcePage: 7,
    outline: polygon([
      [539, 241], [878, 241], [878, 393], [899, 393],
      [899, 469], [878, 469], [878, 469], [878, 469],
      [768, 469], [768, 590], [654, 590], [654, 630],
      [539, 630], [539, 469], [510, 469], [510, 378], [539, 378],
    ]),
    outlineEvidence: "ESTIMATED",
    note: "三层按围护空间初步描摹，右侧露台未计入封闭楼板轮廓；露台边界、挑檐和悬挑结构待核验。",
  },
};
