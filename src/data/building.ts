import type {FloorId} from "../state/viewer-store";
export interface FloorDefinition {id:FloorId;label:string;elevationM:number;sourcePage:number;areaM2:number;verification:"drawing-transcribed"|"needs-model-review";}
export const floors:FloorDefinition[]=[
 {id:"B1",label:"地下室",elevationM:-2.8,sourcePage:4,areaM2:137.93,verification:"needs-model-review"},
 {id:"F1",label:"一层",elevationM:0,sourcePage:5,areaM2:137.93,verification:"needs-model-review"},
 {id:"F2",label:"二层",elevationM:3.3,sourcePage:6,areaM2:137.93,verification:"needs-model-review"},
 {id:"F3",label:"三层",elevationM:6.3,sourcePage:7,areaM2:108.06,verification:"needs-model-review"}
];
export const drawingNotes={gridWidthMm:11700,sectionDepthMm:13600,planDepthReferenceMm:13500,selectedDepthBaselineMm:13500,eavesElevationM:9.5,roofPeakCandidatesM:[12,12.5] as const,selectedRoofPeakM:12.5,totalAreaM2:383.92,basementAreaM2:137.93};