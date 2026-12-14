import type {FloorId} from "../state/viewer-store";

export type EvidenceLevel = "DRAWING" | "DERIVED" | "ESTIMATED";
export interface ModelDimension {
  value: number;
  unit: "m";
  evidence: EvidenceLevel;
  source: string;
  note?: string;
}
export interface FloorModelSpec {
  id: FloorId;
  label: string;
  baseElevation: number;
  topElevation: number;
  areaM2: number;
  sourcePage: number;
}

export const modelSpec = {
  units: "m" as const,
  coordinateSystem: {
    x: "建筑横向轴线方向",
    y: "建筑标高方向",
    z: "建筑纵向轴线方向",
    origin: "轴线交点及±0.000标高，具体交点待图纸定位",
  },
  axisSpans: {
    x: { value: 11.7, unit: "m", evidence: "DRAWING", source: "PDF 第4–8页，1–6轴尺寸链合计11700mm" } satisfies ModelDimension,
    z: { value: 13.6, unit: "m", evidence: "DRAWING", source: "PDF 第13页剖面A–F尺寸链，用户确认采用较大的13600mm作为可视化基准", note: "第4–7页平面图尺寸链为13500mm；两者端点关系仍待设计方确认，模型采用较大值仅为可视化决策" } satisfies ModelDimension,
  },
  provisionalGeometry: {
    exteriorWallThickness: { value: 0.2, unit: "m", evidence: "ESTIMATED", source: "结构占位参数", note: "非施工图确认值，收到墙厚标注核验后替换" } satisfies ModelDimension,
    slabThickness: { value: 0.18, unit: "m", evidence: "ESTIMATED", source: "结构占位参数", note: "非施工图确认值，收到结构说明后替换" } satisfies ModelDimension,
  },
  floors: [
    { id: "B1", label: "地下室", baseElevation: -2.8, topElevation: 0, areaM2: 137.93, sourcePage: 4 },
    { id: "F1", label: "一层", baseElevation: 0, topElevation: 3.3, areaM2: 137.93, sourcePage: 5 },
    { id: "F2", label: "二层", baseElevation: 3.3, topElevation: 6.3, areaM2: 137.93, sourcePage: 6 },
    { id: "F3", label: "三层", baseElevation: 6.3, topElevation: 9.5, areaM2: 108.06, sourcePage: 7 },
  ] satisfies FloorModelSpec[],
  unresolved: [
    "平面图13500mm与剖面A–F 13600mm尺寸链的端点关系（模型暂采用13600mm）",
    "屋顶最高点标高12.000m与12.500m的对应位置",
    "外墙、内墙、楼板厚度及结构面/完成面定义",
    "各层实际外轮廓和退台关系，不能用轴网包络代替施工轮廓",
  ],
};

export function getFloorSpec(id: FloorId): FloorModelSpec {
  const floor = modelSpec.floors.find((item) => item.id === id);
  if (!floor) throw new Error(`Missing floor model specification: ${id}`);
  return floor;
}
