import { create } from "zustand";
export type FloorId = "B1"|"F1"|"F2"|"F3";
export type CameraPreset = "default"|"front"|"side"|"top";
interface ViewerState {
 visibleFloors:Record<FloorId,boolean>;
 roofVisible:boolean;
 exploded:boolean;
 autoRotate:boolean;
 cutaway:boolean;
 cameraPreset:CameraPreset;
 selectedRoomId:string|null;
  firstPerson:boolean;
  presentation:boolean;
 setFloorVisible:(floor:FloorId,visible:boolean)=>void;
 setRoofVisible:(visible:boolean)=>void;
 toggleExploded:()=>void;
 toggleAutoRotate:()=>void;
 toggleCutaway:()=>void;
 setCameraPreset:(preset:CameraPreset)=>void;
 showAllFloors:()=>void;
 selectRoom:(roomId:string|null,floor?:FloorId)=>void;
 toggleFirstPerson:()=>void;
  togglePresentation:()=>void;
 }
const allVisible=():Record<FloorId,boolean>=>({B1:false,F1:true,F2:true,F3:true});
export const useViewerStore=create<ViewerState>((set)=>({
 visibleFloors:allVisible(),roofVisible:true,exploded:false,autoRotate:false,cutaway:false,cameraPreset:"default",selectedRoomId:null,firstPerson:false,presentation:false,
 setFloorVisible:(floor,visible)=>set(s=>({visibleFloors:{...s.visibleFloors,[floor]:visible},...(floor==="F3"&&visible?{roofVisible:false}:{})})),
 setRoofVisible:(roofVisible)=>set({roofVisible}),
 toggleExploded:()=>set(s=>({exploded:!s.exploded})),
 toggleAutoRotate:()=>set(s=>({autoRotate:!s.autoRotate})),
 toggleCutaway:()=>set(s=>({cutaway:!s.cutaway})),
 setCameraPreset:(cameraPreset)=>set({cameraPreset}),
 showAllFloors:()=>set({visibleFloors:allVisible(),roofVisible:true,exploded:false}),
 selectRoom:(selectedRoomId,floor)=>set(s=>({selectedRoomId,visibleFloors:floor?{...s.visibleFloors,[floor]:true}:s.visibleFloors,...(floor==="F3"?{roofVisible:false}:{})})),
 toggleFirstPerson:()=>set(s=>({firstPerson:!s.firstPerson})),
  togglePresentation:()=>set(s=>({presentation:!s.presentation})),
 }));
