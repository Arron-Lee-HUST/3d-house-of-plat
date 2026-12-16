import type {FloorId} from "../state/viewer-store";
import {CLEAR_HEIGHT} from "./grid";

/** 内隔墙做到上层楼板底，避免墙顶与楼板之间出现漏光缝 */
export const clearHeight = (floorId: FloorId): number =>
  CLEAR_HEIGHT[floorId as keyof typeof CLEAR_HEIGHT] ?? CLEAR_HEIGHT.F1;

export type GeometryEvidence = "DRAWING" | "DERIVED" | "ESTIMATED";
export interface PlanPoint { x: number; z: number }
export interface PlanRoom {
  id: string;
  floorId: FloorId;
  name: string;
  /** Approximate polygon traced from the room enclosure on the source plan. */
  polygon: PlanPoint[];
  center: PlanPoint;
  areaM2: number;
  evidence: GeometryEvidence;
  note?: string;
}
export interface FloorPlanGeometry {
  id: FloorId;
  sourcePage: number;
  outline: PlanPoint[];
  outlineEvidence: GeometryEvidence;
  note: string;
  rooms: PlanRoom[];
}

// User-selected visualization baseline: 13,600mm, using the larger of the plan/section dimensions.
// Registration is calibrated from the rasterized dimensioned plans (PDF pp.4-7):
// 3-4 axes = 3000mm over ~100px; F-A = 13600mm over ~447px.
// This corrects the earlier approximate x scale and vertical reference offset.
// Individual traced wall vertices remain ESTIMATED because the source is scanned raster, not CAD.
const PLAN_DEPTH_PIXELS = 447;
const PLAN_DEPTH_METERS = 13.6;
const PLAN_DEPTH_PIXELS_PER_METER = PLAN_DEPTH_PIXELS / PLAN_DEPTH_METERS;
const PLAN_WIDTH_PIXELS_PER_METER = 100 / 3;
const fromPlanPixel = (px: number, py: number): PlanPoint => ({
  x: Number(((px - 655) / PLAN_WIDTH_PIXELS_PER_METER).toFixed(3)),
  z: Number(((py - 243) / PLAN_DEPTH_PIXELS_PER_METER).toFixed(3)),
});
const polygon = (points: [number, number][]) => points.map(([x, y]) => fromPlanPixel(x, y));
const polygonArea = (points: PlanPoint[]) => Math.abs(points.reduce((sum, point, index) => { const next=points[(index+1)%points.length]; return sum + point.x*next.z-next.x*point.z; }, 0)) / 2;
const makeRoom = (floorId: FloorId, id: string, name: string, points: [number, number][], center: [number, number], _areaM2: number): PlanRoom => {
  const roomPolygon=polygon(points);
  return { id, floorId, name, polygon: roomPolygon, center: fromPlanPixel(...center), areaM2: polygonArea(roomPolygon), evidence: "ESTIMATED" };
};
const basementRooms = [
  makeRoom("B1","B1-basement","地下室",[[539,241],[878,241],[878,630],[768,630],[768,693],[641,693],[641,630],[539,630],[539,469],[510,469],[510,378],[539,378]],[708,440],137.93),
];
const firstFloorRooms = [
  makeRoom("F1","F1-bedroom","卧室",[[539,241],[654,241],[654,378],[539,378]],[596,306],0),
  makeRoom("F1","F1-kitchen","厨房",[[753,241],[878,241],[878,294],[753,294]],[815,266],0),
  makeRoom("F1","F1-dining","餐厅",[[753,294],[878,294],[878,393],[753,393]],[815,343],0),
  makeRoom("F1","F1-bath","公卫",[[753,393],[878,393],[878,469],[753,469]],[815,430],0),
  makeRoom("F1","F1-tea","茶室",[[539,469],[654,469],[654,630],[539,630]],[596,548],0),
  makeRoom("F1","F1-living","客厅",[[753,469],[878,469],[878,630],[753,630]],[815,548],0),
  makeRoom("F1","F1-entry","门厅",[[654,294],[753,294],[753,630],[654,630]],[703,462],0),
  makeRoom("F1","F1-stair","楼梯间",[[510,378],[654,378],[654,469],[510,469]],[580,423],0),
];
const secondFloorRooms = [
  makeRoom("F2","F2-bedroom-nw","卧室",[[539,231],[654,231],[654,369],[539,369]],[596,300],0),
  makeRoom("F2","F2-bath-nw","卫生间",[[654,231],[704,231],[704,322],[654,322]],[679,276],0),
  makeRoom("F2","F2-entry-corridor-nw","卧室前室（进深1400mm）",[[654,322],[704,322],[704,369],[654,369]],[679,345],0),
  makeRoom("F2","F2-bath-ne","卫生间",[[704,231],[753,231],[753,322],[704,322]],[728,276],0),
  makeRoom("F2","F2-entry-corridor-ne","卧室前室（进深1400mm）",[[704,322],[753,322],[753,369],[704,369]],[728,345],0),
  makeRoom("F2","F2-bedroom-ne","卧室",[[753,231],[878,231],[878,369],[753,369]],[815,300],0),
  makeRoom("F2","F2-study","书房",[[800,388],[878,388],[878,458],[800,458]],[839,423],0),
  makeRoom("F2","F2-bath-sw","卫生间",[[539,458],[585.667,458],[585.667,520],[539,520]],[562.333,489],0),
  makeRoom("F2","F2-entry-corridor-sw","卧室前室（净宽1400mm）",[[585.667,458],[654,458],[654,520],[585.667,520]],[620,489],0),
  makeRoom("F2","F2-bedroom-sw","卧室",[[539,520],[585.667,520],[654,520],[654,626],[539,626]],[596,573],0),
  makeRoom("F2","F2-closet","衣帽间",[[654,458],[753,458],[753,626],[654,626]],[703,540],0),
  makeRoom("F2","F2-bath-se","卫生间",[[825.333,458],[878,458],[878,520],[825.333,520]],[851,489],0),
  makeRoom("F2","F2-entry-corridor-se","卧室前室（净宽1400mm）",[[753,458],[825.333,458],[825.333,520],[753,520]],[789.167,489],0),
  makeRoom("F2","F2-bedroom-se","卧室",[[753,520],[878,520],[878,626],[753,626]],[815,573],0),
];
const thirdFloorRooms = [
  makeRoom("F3","F3-bedroom-nw","卧室",[[539,241],[654,241],[654,378],[539,378]],[596,309],0),
  makeRoom("F3","F3-bath-nw","卫生间",[[654,241],[704,241],[704,331.3],[654,331.3]],[679,286],0),
  makeRoom("F3","F3-entry-corridor-nw","卧室前室（进深1400mm）",[[654,331.3],[704,331.3],[704,378],[654,378]],[679,355],0),
  makeRoom("F3","F3-bath-ne","卫生间",[[704,241],[753,241],[753,346.3],[704,346.3]],[728,294],0),
  makeRoom("F3","F3-entry-corridor-ne","卧室前室（进深1400mm）",[[704,346.3],[753,346.3],[753,393],[704,393]],[728,370],0),
  makeRoom("F3","F3-bedroom-ne","卧室",[[753,241],[878,241],[878,393],[753,393]],[815,310],0),
  makeRoom("F3","F3-study","书房",[[800,393],[878,393],[878,469],[800,469]],[839,431],0),
  makeRoom("F3","F3-bath-sw","卫生间",[[585.667,469],[654,469],[654,520],[585.667,520]],[620,494],0),
  makeRoom("F3","F3-entry-corridor-sw","卧室前室（净宽1400mm）",[[539,469],[585.667,469],[585.667,520],[539,520]],[562.333,494],0),
  makeRoom("F3","F3-bedroom-sw","卧室",[[539,520],[585.667,520],[654,520],[654,630],[539,630]],[596,574],0),
  makeRoom("F3","F3-closet","衣帽间",[[654,469],[768,469],[768,590],[654,590]],[710,530],0),
  makeRoom("F3","F3-balcony","露天晾晒露台（无顶）",[[768,469],[878,469],[878,630],[768,630]],[823,550],0),
];

export const floorPlans: Record<FloorId, FloorPlanGeometry> = {
  B1: {
    id: "B1", sourcePage: 4,
    outline: polygon([[539,241],[878,241],[878,393],[899,393],[899,469],[878,469],[878,630],[768,630],[768,693],[641,693],[641,630],[539,630],[539,469],[510,469],[510,378],[539,378]]),
    outlineEvidence: "ESTIMATED",
    note: "PDF第4页地下室外墙粗线描摹；空间按图纸标注作为单一地下室区域，楼梯和局部墙段尚待精确提取。",
    rooms: basementRooms,
  },
  F1: {
    id: "F1", sourcePage: 5,
    outline: polygon([[539,241],[878,241],[878,393],[899,393],[899,469],[878,469],[878,630],[768,630],[768,675],[641,675],[641,630],[539,630],[539,469],[510,469],[510,378],[539,378]]),
    outlineEvidence: "ESTIMATED",
    note: "PDF第5页一层外墙轮廓；房间区域为首轮示意性描摹，门廊、台阶和柱位未独立建模。",
    rooms: firstFloorRooms,
  },
  F2: {
    id: "F2", sourcePage: 6,
    outline: polygon([[539,231],[878,231],[878,388],[902,388],[902,458],[878,458],[878,626],[539,626],[539,458],[507,458],[507,369],[539,369]]),
    outlineEvidence: "ESTIMATED",
    note: "PDF第6页二层；四个红框分别作为独立卧室套间，每套包含卧室、独立卫生间及约1400mm净宽的私密前室。公共楼层通道经独立入口进入前室，卫生间门开向前室，前室敞开进入卧室；卫生间与卧室之间保留实体隔墙。套间内部边界按用户提供的二层平面图重新描摹，扫描图坐标仍属估算。",
    rooms: secondFloorRooms,
  },
  F3: {
    id: "F3", sourcePage: 7,
    outline: polygon([[539,241],[878,241],[878,393],[899,393],[899,469],[878,469],[768,469],[768,590],[654,590],[654,630],[539,630],[539,469],[510,469],[510,378],[539,378]]),
    outlineEvidence: "ESTIMATED",
    note: "PDF第7页三层；三间卧室均采用酒店式独立前室，净宽1400mm：由公共走道进入前室，卫生间门开向前室，前室敞开进入卧室；卫生间与卧室之间保留实体隔墙。东南角为露天晾晒露台，直接敞开至天空、无屋顶和顶棚；设置室外铺装及外围防护栏杆，不计入封闭房间；退台及悬挑结构待核验。",
    rooms: thirdFloorRooms,
  },
};

/**
 * 楼层对齐（P0-1 第一步）
 *
 * 提取复核结论：F1 / F2 / F3 在图纸上**外轮廓完全一致**（矢量提取三层均为
 * x 0.80..11.10、z 1.80..13.60）。但描摹结果是三层各自偏移：
 *   F1 x −4.35..7.32 / z −0.06..13.14（含入口门廊外凸至 13.14，宽 3.81）
 *   F2 x −4.44..7.41 / z −0.37..11.65  → 比 F1/F3 北移 0.31m、西移 0.09m
 *   F3 x −4.35..7.32 / z −0.06..11.77
 * 后果是立面在楼层交接处出现 0.3m 的错台。
 *
 * 这里以 F1/F3 的共同边界为基准，把 F2 整体平移对齐（不改变楼层内部关系，
 * 不臆造尺寸）。绝对尺寸的彻底重建属后续 P0-1 第二步。
 */
export const ALIGN_OFFSET: Partial<Record<FloorId, {x: number; z: number}>> = {
  F2: {x: 0.09, z: 0.31},
};

for (const [floorId, delta] of Object.entries(ALIGN_OFFSET) as [FloorId, {x: number; z: number}][]) {
  const plan = floorPlans[floorId];
  if (!plan || !delta) continue;
  const shift = (p: PlanPoint) => ({x: p.x + delta.x, z: p.z + delta.z});
  plan.outline = plan.outline.map(shift);
  plan.rooms = plan.rooms.map((room) => ({...room, polygon: room.polygon.map(shift), center: shift(room.center)}));
}

export const allRooms = Object.values(floorPlans).flatMap((floor) => floor.rooms);

export interface InteriorWallSegment {
  id: string;
  floorId: FloorId;
  start: PlanPoint;
  end: PlanPoint;
  thickness: number;
  height: number;
  evidence: GeometryEvidence;
}
const pointSegmentDistance = (p: PlanPoint, a: PlanPoint, b: PlanPoint) => {
  const dx=b.x-a.x, dz=b.z-a.z;
  const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)));
  return Math.hypot(p.x-(a.x+t*dx),p.z-(a.z+t*dz));
};
const sameOuterEdge = (a:PlanPoint,b:PlanPoint,outline:PlanPoint[]) => {
  const mid={x:(a.x+b.x)/2,z:(a.z+b.z)/2};
  return outline.some((p,i)=>{
    const q=outline[(i+1)%outline.length];
    return pointSegmentDistance(a,p,q)<0.045 && pointSegmentDistance(b,p,q)<0.045 && pointSegmentDistance(mid,p,q)<0.035;
  });
};
export const interiorWallSegments: InteriorWallSegment[] = Object.values(floorPlans).flatMap((floor)=>{
  const seen=new Set<string>();
  const result:InteriorWallSegment[]=[];
  floor.rooms.forEach((room)=>{
    room.polygon.forEach((start,index)=>{
      const end=room.polygon[(index+1)%room.polygon.length];
      // The foyer remains open to the stair and circulation routes. Its boundaries
      // to the living room and tea room are full-height walls with centered openings
      // occupying half of each wall run. Kitchen and dining remain fully connected.
      const isF1 = floor.id === "F1";
      const foyerBoundary = isF1 && room.id === "F1-entry";
      const openPassageDefinitions = [
        {floor:"F2", rooms:["F2-bedroom-sw","F2-entry-corridor-sw"], axis:"z", value:520, min:585.667, max:654},
        {floor:"F2", rooms:["F2-bedroom-se","F2-entry-corridor-se"], axis:"z", value:520, min:753, max:878},
      ];
      const openPassageToBedroom = openPassageDefinitions.some((edge) => {
        if (edge.floor !== floor.id || !edge.rooms.includes(room.id)) return false;
        if (edge.axis === "x") return Math.abs(start.x-fromPlanPixel(edge.value,0).x)<0.03
          && Math.abs(end.x-fromPlanPixel(edge.value,0).x)<0.03
          && Math.min(start.z,end.z)>=fromPlanPixel(0,edge.min).z-0.03
          && Math.max(start.z,end.z)<=fromPlanPixel(0,edge.max).z+0.03;
        return Math.abs(start.z-fromPlanPixel(0,edge.value).z)<0.03
          && Math.abs(end.z-fromPlanPixel(0,edge.value).z)<0.03
          && Math.min(start.x,end.x)>=fromPlanPixel(edge.min,0).x-0.03
          && Math.max(start.x,end.x)<=fromPlanPixel(edge.max,0).x+0.03;
      });
      // The southeast F3 drying terrace is open-air: remove the solid east and south
      // enclosure walls while keeping the separate perimeter safety railing component.
      const openAirTerraceEastWall = floor.id === "F3" && room.id === "F3-balcony"
        && Math.abs(start.x-fromPlanPixel(878,0).x)<0.03
        && Math.abs(end.x-fromPlanPixel(878,0).x)<0.03;
      const openAirTerraceSouthWall = floor.id === "F3" && room.id === "F3-balcony"
        && Math.abs(start.z-fromPlanPixel(0,630).z)<0.03
        && Math.abs(end.z-fromPlanPixel(0,630).z)<0.03;
      const diningFoyerOpening = isF1 && room.id === "F1-dining"
        && Math.abs(start.x - fromPlanPixel(753,0).x) < 0.03
        && Math.abs(end.x - fromPlanPixel(753,0).x) < 0.03
        && Math.min(start.z,end.z) >= fromPlanPixel(0,294).z - 0.03
        && Math.max(start.z,end.z) <= fromPlanPixel(0,393).z + 0.03;
      const bedroomToStairOpening = isF1 && room.id === "F1-bedroom"
        && Math.abs(start.z - fromPlanPixel(0,378).z) < 0.03
        && Math.abs(end.z - fromPlanPixel(0,378).z) < 0.03;
      const kitchenDiningBoundary = isF1
        && (room.id === "F1-kitchen" || room.id === "F1-dining")
        && Math.abs(start.z - fromPlanPixel(0,294).z) < 0.03
        && Math.abs(end.z - fromPlanPixel(0,294).z) < 0.03;
      // The hotel-style bedroom vestibule must remain completely open into the bedroom.
      // Both the vestibule polygon and bedroom polygon contribute this shared edge,
      // so suppress it from BOTH sides; the adjacent bathroom-bedroom edge remains a wall.
      const foyerToLivingWallRun = isF1 && room.id === "F1-living"
        && Math.abs(start.x - fromPlanPixel(753,0).x) < 0.03
        && Math.abs(end.x - fromPlanPixel(753,0).x) < 0.03
        && Math.min(start.z,end.z) >= fromPlanPixel(0,469).z - 0.03
        && Math.max(start.z,end.z) <= fromPlanPixel(0,630).z + 0.03;
      const foyerToTeaWallRun = isF1 && room.id === "F1-tea"
        && Math.abs(start.x - fromPlanPixel(654,0).x) < 0.03
        && Math.abs(end.x - fromPlanPixel(654,0).x) < 0.03
        && Math.min(start.z,end.z) >= fromPlanPixel(0,469).z - 0.03
        && Math.max(start.z,end.z) <= fromPlanPixel(0,630).z + 0.03;
      const foyerToStairOpening = isF1 && room.id === "F1-stair"
        && Math.abs(start.x - fromPlanPixel(654,0).x) < 0.03
        && Math.abs(end.x - fromPlanPixel(654,0).x) < 0.03
        && Math.max(start.z,end.z) >= fromPlanPixel(0,393).z - 0.03
        && Math.min(start.z,end.z) <= fromPlanPixel(0,469).z + 0.03;
      if(foyerBoundary || openPassageToBedroom || openAirTerraceEastWall || openAirTerraceSouthWall
        || bedroomToStairOpening || kitchenDiningBoundary || diningFoyerOpening
        || foyerToLivingWallRun || foyerToTeaWallRun || foyerToStairOpening
        || Math.hypot(end.x-start.x,end.z-start.z)<0.12
        || sameOuterEdge(start,end,floor.outline)) return;
      const p1=`${start.x.toFixed(2)},${start.z.toFixed(2)}`;
      const p2=`${end.x.toFixed(2)},${end.z.toFixed(2)}`;
      const key=[p1,p2].sort().join("|");
      if(seen.has(key)) return;
      seen.add(key);
      result.push({id:`${floor.id}-partition-${result.length}`,floorId:floor.id,start,end,thickness:0.12,height:clearHeight(floor.id),evidence:"ESTIMATED"});
    });
  });
  if(floor.id==="F1") {
    // Full-height partitions flank a centered opening that occupies half of each
    // foyer-to-room boundary. The opening remains unobstructed (no door leaf).
    const openingStartY = 469 + (630 - 469) * 0.25;
    const openingEndY = 469 + (630 - 469) * 0.75;
    for (const [id, x] of [["living",753],["tea",654]] as const) {
      const wallStart = fromPlanPixel(x,469);
      const openingStart = fromPlanPixel(x,openingStartY);
      const openingEnd = fromPlanPixel(x,openingEndY);
      const wallEnd = fromPlanPixel(x,630);
      result.push(
        {id:`F1-foyer-${id}-wall-a`,floorId:"F1",start:wallStart,end:openingStart,thickness:0.12,height:clearHeight(floor.id),evidence:"ESTIMATED"},
        {id:`F1-foyer-${id}-wall-b`,floorId:"F1",start:openingEnd,end:wallEnd,thickness:0.12,height:clearHeight(floor.id),evidence:"ESTIMATED"},
      );
    }
  }
  return result;
});

export interface PlanOpening {
  id: string;
  floorId: FloorId;
  /**
   * door  : 门（墙洞 + 门套 + 门扇）
   * window: 窗（墙洞 + 窗框/玻璃 + 窗台套线）
   * curtain: 通高幕墙/落地钢化玻璃（只挖墙洞，框料与玻璃由 FacadeDetails 的
   *          FullHeightGlazing 单独生成 —— 否则 WallSegment 会再画一遍窗框，
   *          玻璃上就会"多出两扇窗"）
   */
  kind: "door" | "window" | "curtain";
  center: PlanPoint;
  width: number;
  height: number;
  sillHeight: number;
  evidence: GeometryEvidence;
  note: string;
}
/**
 * First-pass opening locations read from door swings/window symbols on the raster plans.
 * Widths/heights are visual estimates until the door/window schedule or dimensioned details
 * can be cross-checked. The openings are deliberately limited to clearly legible examples.
 */
export const planOpenings: PlanOpening[] = [
  {id:"F1-main-entrance",floorId:"F1",kind:"door",center:{x:1.35,z:13.15},width:1.72,height:2.32,sillHeight:0,evidence:"ESTIMATED",note:"一层最外侧南向入口，门洞位于门厅外墙边界；进门后进入门厅，位置按PDF第5页入口及门廊关系校正，门洞宽度仍需复核"},
  {id:"F1-door-bedroom",floorId:"F1",kind:"door",center:fromPlanPixel(654,350),width:0.82,height:2.1,sillHeight:0,evidence:"ESTIMATED",note:"卧室门，按门扇符号估算"},
  {id:"F1-door-bath",floorId:"F1",kind:"door",center:fromPlanPixel(753,430),width:0.78,height:2.1,sillHeight:0,evidence:"ESTIMATED",note:"公卫门，按门扇符号估算"},
  {id:"F1-door-dining-foyer",floorId:"F1",kind:"door",center:fromPlanPixel(753,343),width:0.9,height:2.1,sillHeight:0,evidence:"ESTIMATED",note:"由餐厅进入门厅的通行门洞；厨房经开放式餐厅进入门厅"},
  {id:"F1-door-tea",floorId:"F1",kind:"door",center:fromPlanPixel(654,585),width:0.82,height:2.1,sillHeight:0,evidence:"ESTIMATED",note:"茶室门，按门扇符号估算"},
  {id:"F2-corridor-entry-nw",floorId:"F2",kind:"door",center:fromPlanPixel(679,369),width:0.82,height:2.1,sillHeight:0,evidence:"ESTIMATED",note:"二层西北套间入口，公共楼层通道进入1400mm进深前室"},
  {id:"F2-corridor-entry-ne",floorId:"F2",kind:"door",center:fromPlanPixel(728,369),width:0.82,height:2.1,sillHeight:0,evidence:"ESTIMATED",note:"二层东北套间入口，公共楼层通道进入1400mm进深前室"},
  {id:"F2-corridor-entry-se",floorId:"F2",kind:"door",center:fromPlanPixel(789.167,458),width:0.82,height:2.1,sillHeight:0,evidence:"ESTIMATED",note:"二层东南卧室前室入口，从中央公共通道进入"},
  {id:"F3-corridor-entry-nw",floorId:"F3",kind:"door",center:fromPlanPixel(679,378),width:0.82,height:2.1,sillHeight:0,evidence:"ESTIMATED",note:"三层西北套间入口，公共通道进入1400mm进深前室"},
  {id:"F3-corridor-entry-ne",floorId:"F3",kind:"door",center:fromPlanPixel(728,393),width:0.82,height:2.1,sillHeight:0,evidence:"ESTIMATED",note:"三层东北套间入口，公共通道进入1400mm进深前室"},
  {id:"F2-bath-entry-nw",floorId:"F2",kind:"door",center:fromPlanPixel(679,322),width:0.82,height:2.1,sillHeight:0,evidence:"ESTIMATED",note:"二层西北卫生间门位于卫生间与前室之间，朝向独立前室"},
  {id:"F2-bath-entry-ne",floorId:"F2",kind:"door",center:fromPlanPixel(728,322),width:0.82,height:2.1,sillHeight:0,evidence:"ESTIMATED",note:"二层东北卫生间门位于卫生间与前室之间，朝向独立前室"},
  {id:"F2-bedroom-entry-nw",floorId:"F2",kind:"door",center:fromPlanPixel(654,345.5),width:0.9,height:2.1,sillHeight:0,evidence:"ESTIMATED",note:"二层西北套间前室进入卧室的门洞，墙体保留并设置通行门洞"},
  {id:"F2-bedroom-entry-ne",floorId:"F2",kind:"door",center:fromPlanPixel(753,345.5),width:0.9,height:2.1,sillHeight:0,evidence:"ESTIMATED",note:"二层东北套间前室进入卧室的门洞，墙体保留并设置通行门洞"},
  {id:"F2-bath-entry-sw",floorId:"F2",kind:"door",center:fromPlanPixel(585.667,489),width:0.82,height:2.1,sillHeight:0,evidence:"ESTIMATED",note:"二层西南套间卫生间门开向独立前室，不直接朝向公共走道"},
  {id:"F2-corridor-entry-sw",floorId:"F2",kind:"door",center:fromPlanPixel(620,458),width:0.82,height:2.1,sillHeight:0,evidence:"ESTIMATED",note:"二层西南套间独立前室入口，从楼层公共通道进入，净宽约1400mm"},
  {id:"F2-bath-entry-se",floorId:"F2",kind:"door",center:fromPlanPixel(825.333,489),width:0.82,height:2.1,sillHeight:0,evidence:"ESTIMATED",note:"二层东南套间卫生间门开向独立前室，不直接朝向公共走道"},
  {id:"F2-door-study",floorId:"F2",kind:"door",center:fromPlanPixel(800,425),width:0.82,height:2.1,sillHeight:0,evidence:"ESTIMATED",note:"书房门，按门扇符号估算"},
  {id:"F2-door-closet",floorId:"F2",kind:"door",center:fromPlanPixel(704,458),width:0.78,height:2.1,sillHeight:0,evidence:"ESTIMATED",note:"衣帽间入口，按门扇符号估算"},
  {id:"F3-bath-entry-nw",floorId:"F3",kind:"door",center:fromPlanPixel(679,331.3),width:0.82,height:2.1,sillHeight:0,evidence:"ESTIMATED",note:"三层西北卫生间门开向独立前室"},
  {id:"F3-bath-entry-ne",floorId:"F3",kind:"door",center:fromPlanPixel(728,346.3),width:0.82,height:2.1,sillHeight:0,evidence:"ESTIMATED",note:"三层东北卫生间门开向独立前室"},
  {id:"F3-bath-entry-sw",floorId:"F3",kind:"door",center:fromPlanPixel(585.667,494.5),width:0.82,height:2.1,sillHeight:0,evidence:"ESTIMATED",note:"三层西南卫生间门开向卧室专用入室通道，位于卫生间与通道之间的侧墙；不朝向楼梯公共走道"},
  {id:"F3-corridor-entry-sw",floorId:"F3",kind:"door",center:fromPlanPixel(562.333,469),width:0.82,height:2.1,sillHeight:0,evidence:"ESTIMATED",note:"三层西南卧室专用入室通道入口，从楼层公共通道进入，通道净宽1400mm"},
  {id:"F3-bedroom-entry-sw",floorId:"F3",kind:"door",center:fromPlanPixel(562.333,520),width:0.9,height:2.1,sillHeight:0,evidence:"ESTIMATED",note:"三层西南前室进入卧室的门洞，保留实体隔墙"},
  {id:"F3-bedroom-entry-nw",floorId:"F3",kind:"door",center:fromPlanPixel(654,354.65),width:0.9,height:2.1,sillHeight:0,evidence:"ESTIMATED",note:"三层西北前室进入卧室的门洞，保留实体隔墙"},
  {id:"F3-bedroom-entry-ne",floorId:"F3",kind:"door",center:fromPlanPixel(753,369.65),width:0.9,height:2.1,sillHeight:0,evidence:"ESTIMATED",note:"三层东北前室进入卧室的门洞，保留实体隔墙"},
  {id:"F3-door-closet",floorId:"F3",kind:"door",center:fromPlanPixel(710,469),width:0.82,height:2.1,sillHeight:0,evidence:"ESTIMATED",note:"三层衣帽间面向楼梯通道的出入口"},
  {id:"F3-door-balcony",floorId:"F3",kind:"door",center:fromPlanPixel(768,530),width:1.0,height:2.1,sillHeight:0,evidence:"ESTIMATED",note:"三层由衣帽间/公共通道进入露台的出入口"},
  {id:"F3-door-study",floorId:"F3",kind:"door",center:fromPlanPixel(800,430),width:0.82,height:2.1,sillHeight:0,evidence:"ESTIMATED",note:"书房门，按门扇符号估算"},
  {id:"F1-window-north",floorId:"F1",kind:"window",center:fromPlanPixel(596,241),width:1.55,height:1.2,sillHeight:0.9,evidence:"ESTIMATED",note:"北侧窗，窗台高度和窗宽待立面核验"},
  {id:"F1-window-entrance-right",floorId:"F1",kind:"curtain",center:fromPlanPixel(760,687),width:4.78,height:3.3,sillHeight:0,evidence:"ESTIMATED",note:"入户门右侧通高钢化玻璃下段，从一层地面延伸至二层楼板底；只挖墙洞，框料与玻璃由 FullHeightGlazing 生成"},
    {id:"F2-window-entrance-right",floorId:"F2",kind:"curtain",center:fromPlanPixel(760,687),width:4.78,height:3.0,sillHeight:0,evidence:"ESTIMATED",note:"入户门右侧通高钢化玻璃上段，与一层玻璃连续至二层楼板底；只挖墙洞，框料与玻璃由 FullHeightGlazing 生成"},
  {id:"F2-window-north",floorId:"F2",kind:"window",center:fromPlanPixel(815,231),width:1.6,height:1.2,sillHeight:0.9,evidence:"ESTIMATED",note:"北侧窗，窗型待立面核验"},
  {id:"F3-window-north",floorId:"F3",kind:"window",center:fromPlanPixel(815,241),width:1.6,height:1.2,sillHeight:0.9,evidence:"ESTIMATED",note:"北侧窗，窗型待立面核验"},
  ];

  export const ENTRANCE_GLAZING: {x: number; z: number; width: number} = (() => {
    const outline = floorPlans.F1.outline;
    const n = outline.length;
    // 只看**水平边**（两端 z 相同）：门廊的侧边也有 z=13.14，若一并参与最大 z 判定，
    // 会把门廊前沿误当成主南墙，玻璃就落到墙外 1.37m 去。
    const horiz = outline.map((a, i) => ({a, b: outline[(i + 1) % n], i}))
      .filter(({a, b}) => Math.abs(a.z - b.z) < 0.02);
    const porchFront = horiz.reduce((m, e) => (e.a.z > m.a.z ? e : m), horiz[0]);
    const mainZ = horiz
      .filter(e => e.i !== porchFront.i)
      .reduce((z, e) => Math.max(z, e.a.z), -Infinity);

    const living = floorPlans.F1.rooms.find(r => r.name === "客厅");
    const lx = living ? (Math.min(...living.polygon.map(p => p.x)) + Math.max(...living.polygon.map(p => p.x))) / 2 : 5.0;

    let best = {x: lx, z: mainZ, width: 2.6};
    for (const {a, b, i} of horiz) {
      if (i === porchFront.i) continue;
      if (Math.abs(a.z - mainZ) > 0.02) continue;
      const x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x);
      const len = x1 - x0;
      if (len < 1.2) continue;
      if (lx < x0 - 0.01 || lx > x1 + 0.01) continue;
      best = {x: (x0 + x1) / 2, z: mainZ, width: Number(Math.min(4.78, len - 0.5).toFixed(2))};
      break;
    }
    return best;
  })();

  /**
   * 入户右侧通高玻璃的洞口：原来这两条记录用的是手填像素坐标，实际落在轮廓外 1.77m
   * （也就是审计里"最远悬空构件"的来历）。现在锚定到**主南墙上与客厅重叠的那一段**，
   * 宽度受该段墙长约束 —— 墙上真挖洞，立面的通高玻璃与它共用同一份数据。
   */
  for (const o of planOpenings) {
    if (!o.id.includes("window-entrance-right")) continue;
    o.center = {x: ENTRANCE_GLAZING.x, z: ENTRANCE_GLAZING.z};
    o.width = ENTRANCE_GLAZING.width;
  }

  // 门窗洞口与所在楼层同步平移（F2 对齐，见 ALIGN_OFFSET）
    for (const opening of planOpenings) {
      const delta = ALIGN_OFFSET[opening.floorId];
      if (!delta) continue;
      opening.center = {x: opening.center.x + delta.x, z: opening.center.z + delta.z};
    }

  /**
   * 由"房间 + 外墙"派生出窗洞（P0-2）
   *
   * 现状问题：立面画了 48 樘装饰窗，而真实墙洞只有 5 处 —— 内外两套系统互不相干，
   * 于是从室外看到的窗全是"贴上去的假窗"，且 30 樘悬在建筑外、18 樘被实心墙挡住。
   *
   * 这里建立**唯一洞口清单**：可居住房间的每一段外墙都开一樘窗，宽度按该段墙长
   * 取 min(1.6, 0.45×墙长) 且不小于 0.9m，窗台 0.9、窗高 1.5。墙上真正挖洞，
   * 立面上的窗套/窗台/玻璃都由同一份清单生成，内外必然一致。
   *
   * 证据等级 DERIVED（依平面关系推导），立面逐跨核定后可逐条替换为 DRAWING。
   */
  const HABITABLE = new Set(["卧室", "客厅", "餐厅", "茶室", "书房", "厨房"]);
  const isOnOutline = (a: PlanPoint, b: PlanPoint, outline: PlanPoint[]) => {
    const mid = {x: (a.x + b.x) / 2, z: (a.z + b.z) / 2};
    return outline.some((p, i) => {
      const q = outline[(i + 1) % outline.length];
      return pointSegmentDistance(a, p, q) < 0.05
        && pointSegmentDistance(b, p, q) < 0.05
        && pointSegmentDistance(mid, p, q) < 0.04;
    });
  };

  for (const floor of Object.values(floorPlans)) {
      for (const room of floor.rooms) {
        if (!HABITABLE.has(room.name)) continue;
        room.polygon.forEach((a, i) => {
          const b = room.polygon[(i + 1) % room.polygon.length];
          if (!isOnOutline(a, b, floor.outline)) return;
          const len = Math.hypot(b.x - a.x, b.z - a.z);
          if (len < 1.2) return;
          const width = Math.min(1.6, Math.max(0.9, len * 0.45));
          const cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2;

          // 通高钢化玻璃已经占据这段墙：不能再往里派生窗（否则玻璃上会"长"出两扇窗）。
          // 用"沿墙投影 + 垂直距离"判断两个洞口是否落在同一段墙的同一条线上。
          const dirLen = len || 1;
          const dx = (b.x - a.x) / dirLen, dz = (b.z - a.z) / dirLen;
          const clash = planOpenings.some(o => {
            if (o.floorId !== floor.id || !o.id.includes("window-entrance-right")) return false;
            const alongA = cx * dx + cz * dz;
            const alongG = o.center.x * dx + o.center.z * dz;
            if (Math.abs(alongA - alongG) >= (width + o.width) / 2 + 0.12) return false;
            // 垂直距离（点到该墙线）
            const perp = Math.abs((o.center.x - a.x) * -dz + (o.center.z - a.z) * dx);
            return perp < 0.2;
          });
          if (clash) return;

          planOpenings.push({
            id: `${room.id}-window-${i}`,
            floorId: floor.id,
            kind: "window",
            center: {x: cx, z: cz},
            width: Number(width.toFixed(2)),
            height: 1.5,
            sillHeight: 0.9,
            evidence: "DERIVED",
            note: `${room.name}外窗，按房间外墙段派生（墙段长 ${len.toFixed(2)}m）`,
          });
        });
      }
    }
