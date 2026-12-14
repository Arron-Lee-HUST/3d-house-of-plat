import {floorPlans} from "../../data/floor-plans";
import type {FloorId} from "../../state/viewer-store";
import {surfaceTexture} from "./surface-textures";

interface Props { floorId:FloorId; visible:boolean }
interface Point {x:number;z:number}
interface RoomShape {center:Point;polygon:Point[]}

function roomMetrics(room:RoomShape) {
  const xs=room.polygon.map(p=>p.x),zs=room.polygon.map(p=>p.z);
  const minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs);
  return {x:room.center.x,z:room.center.z,width:maxX-minX,depth:maxZ-minZ};
}
function Bed({x,z}:{x:number;z:number}) {
  return <group position={[x,0,z]} name="BED_WITH_BEDSIDE_TABLES">
    <mesh position={[0,0.18,0]} castShadow><boxGeometry args={[1.65,0.28,2.05]}/><meshStandardMaterial color="#8b7869" roughness={0.9}/></mesh>
    <mesh position={[0,0.39,0.05]}><boxGeometry args={[1.58,0.16,1.9]}/><meshStandardMaterial color="#e8e2d8" roughness={1}/></mesh>
    <mesh position={[-0.42,0.51,-0.62]}><boxGeometry args={[0.58,0.12,0.42]}/><meshStandardMaterial color="#f6f2eb" roughness={1}/></mesh>
    <mesh position={[0.42,0.51,-0.62]}><boxGeometry args={[0.58,0.12,0.42]}/><meshStandardMaterial color="#f6f2eb" roughness={1}/></mesh>
    <mesh position={[0,0.55,-1.02]}><boxGeometry args={[1.72,0.95,0.12]}/><meshStandardMaterial color="#6c5d52" roughness={0.9}/></mesh>
    {[-1,1].map(side=><group key={side} position={[side*1.02,0,-0.62]}>
      <mesh position={[0,0.28,0]} castShadow><boxGeometry args={[0.34,0.56,0.42]}/><meshStandardMaterial color="#8a735e" roughness={0.85}/></mesh>
      <mesh position={[0,0.62,0]}><cylinderGeometry args={[0.055,0.07,0.18,10]}/><meshStandardMaterial color="#d4bd91" roughness={0.6}/></mesh>
    </group>)}
  </group>;
}
function Wardrobe({x,z,width=1.45}:{x:number;z:number;width?:number}) {
  return <group position={[x,0,z]} name="WARDROBE">
    <mesh position={[0,1.05,0]} castShadow><boxGeometry args={[width,2.1,0.58]}/><meshStandardMaterial color="#9a8066" roughness={0.82}/></mesh>
    {[-1,1].map(side=><group key={side} position={[side*width*0.25,1.05,0.3]}>
      <mesh><boxGeometry args={[width*0.48,1.98,0.025]}/><meshStandardMaterial color="#b49a7c" roughness={0.76}/></mesh>
      <mesh position={[side*width*0.15,0,0.025]}><boxGeometry args={[0.025,0.42,0.035]}/><meshStandardMaterial color="#c6b38f" metalness={0.55} roughness={0.35}/></mesh>
    </group>)}
    <mesh position={[0,1.05,-0.305]}><boxGeometry args={[width*0.92,0.035,0.025]}/><meshStandardMaterial color="#6f5b49"/></mesh>
  </group>;
}
function Sofa({x,z}:{x:number;z:number}) {
  return <group position={[x,0,z]} name="SOFA_SET">
    <mesh position={[0,0.28,0]} castShadow><boxGeometry args={[2.05,0.42,0.82]}/><meshStandardMaterial color="#b2a493" map={surfaceTexture("fabric")} bumpMap={surfaceTexture("fabric")} bumpScale={0.012} roughness={0.98}/></mesh>
    <mesh position={[0,0.62,-0.31]}><boxGeometry args={[2.05,0.62,0.2]}/><meshStandardMaterial color="#b8aa99" map={surfaceTexture("fabric")} roughness={0.98}/></mesh>
    {[-0.94,0.94].map(side=><mesh key={side} position={[side,0.53,0]}><boxGeometry args={[0.2,0.68,0.86]}/><meshStandardMaterial color="#a99a89" map={surfaceTexture("fabric")} roughness={0.98}/></mesh>)}
    {[-0.55,0.55].map(side=><mesh key={side} position={[side,0.55,-0.08]} rotation={[0,0,side*0.08]}><boxGeometry args={[0.48,0.38,0.12]}/><meshStandardMaterial color="#d0c9bb" roughness={0.98}/></mesh>)}
  </group>;
}
function CoffeeTable({x,z}:{x:number;z:number}) {
  return <group position={[x,0,z]} name="COFFEE_TABLE">
    <mesh position={[0,0.43,0]} castShadow><boxGeometry args={[1.05,0.09,0.62]}/><meshStandardMaterial color="#e0d9cd" map={surfaceTexture("marble")} roughness={0.32}/></mesh>
    {[-1,1].flatMap(a=>[-1,1].map(b=><mesh key={a+"_"+b} position={[a*0.43,0.21,b*0.23]}><boxGeometry args={[0.07,0.42,0.07]}/><meshStandardMaterial color="#654f3d"/></mesh>))}
    <mesh position={[0,0.49,0]}><cylinderGeometry args={[0.12,0.12,0.025,20]}/><meshStandardMaterial color="#d8c6a4" roughness={0.45}/></mesh>
  </group>;
}
function LivingRoom({x,z,width,depth}:{x:number;z:number;width:number;depth:number}) {
  const scale=Math.min(1,width/4.1,depth/3.6);
  const mediaWallZ = -depth/(2*scale) + 0.07;
  return <group position={[x,0,z]} scale={scale} name="LIVING_ROOM_SCENE">
    <mesh position={[0,0.018,0.12]} rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[3.35,2.55]}/><meshStandardMaterial color="#8b7968" map={surfaceTexture("rug")} roughness={0.98}/></mesh>
    {/* Media wall, low console and flat-screen television. */}
    <mesh position={[0,1.45,mediaWallZ]}><boxGeometry args={[2.75,2.65,0.12]}/><meshStandardMaterial color="#80634a" map={surfaceTexture("wood")} bumpMap={surfaceTexture("wood")} bumpScale={0.018} roughness={0.72}/></mesh>
    <mesh position={[0,0.42,mediaWallZ+0.27]} castShadow><boxGeometry args={[2.35,0.72,0.42]}/><meshStandardMaterial color="#82694f" map={surfaceTexture("wood")} bumpMap={surfaceTexture("wood")} bumpScale={0.012} roughness={0.68}/></mesh>
    {[-0.72,0,0.72].map(px=><mesh key={px} position={[px,0.43,mediaWallZ+0.48]}><boxGeometry args={[0.018,0.48,0.018]}/><meshStandardMaterial color="#d0b58b" metalness={0.45}/></mesh>)}
    <mesh position={[0,1.58,mediaWallZ+0.11]} castShadow><boxGeometry args={[1.72,0.98,0.075]}/><meshStandardMaterial color="#15191b" metalness={0.18} roughness={0.2}/></mesh>
    <mesh position={[0,1.58,mediaWallZ+0.155]}><boxGeometry args={[1.62,0.88,0.012]}/><meshStandardMaterial color="#29343a" emissive="#111d25" emissiveIntensity={0.12} roughness={0.18}/></mesh>
    <Sofa x={0} z={0.55}/>
    <CoffeeTable x={0} z={-0.48}/>
    <mesh position={[-1.55,0.82,0.5]}><cylinderGeometry args={[0.28,0.32,1.64,18]}/><meshStandardMaterial color="#6f8066" roughness={0.95}/></mesh>
    <mesh position={[-1.55,1.72,0.5]}><sphereGeometry args={[0.34,16,12]}/><meshStandardMaterial color="#71866b" roughness={0.95}/></mesh>
  </group>;
}
function Table({x,z,width=4.8,depth=3.8}:{x:number;z:number;width?:number;depth?:number}) {
  const scale=Math.min(1,width/4.5,depth/3.65);
  const chairs=Array.from({length:6},(_,i)=>i*Math.PI/3);
  return <group position={[x,0,z]} scale={scale} name="LUXURY_ROUND_DINING_SET">
    {/* Sculptural round dining table: walnut apron, stone top and brass detailing. */}
    <mesh position={[0,0.755,0]} castShadow><cylinderGeometry args={[1.15,1.15,0.12,64]}/><meshStandardMaterial color="#eee8dc" roughness={0.26} metalness={0.04}/></mesh>
    <mesh position={[0,0.685,0]}><cylinderGeometry args={[1.105,1.105,0.04,64]}/><meshStandardMaterial color="#76513a" roughness={0.4}/></mesh>
    <mesh position={[0,0.824,0]}><cylinderGeometry args={[1.12,1.12,0.014,64]}/><meshStandardMaterial color="#c4a36b" metalness={0.72} roughness={0.22}/></mesh>
    <mesh position={[0,0.365,0]} castShadow><cylinderGeometry args={[0.22,0.38,0.62,32]}/><meshStandardMaterial color="#76513a" roughness={0.36}/></mesh>
    <mesh position={[0,0.075,0]}><cylinderGeometry args={[0.52,0.52,0.09,48]}/><meshStandardMaterial color="#60432f" roughness={0.4}/></mesh>
    <mesh position={[0,0.79,0]}><cylinderGeometry args={[0.22,0.22,0.018,48]}/><meshStandardMaterial color="#c4a36b" metalness={0.72} roughness={0.22}/></mesh>
    {/* Six upholstered dining chairs arranged evenly around the circular table. */}
    {chairs.map((angle,i)=><group key={i} position={[Math.cos(angle)*1.55,0,Math.sin(angle)*1.55]} rotation={[0,-angle-Math.PI/2,0]}>
      <mesh position={[0,0.47,0]} castShadow><boxGeometry args={[0.49,0.13,0.48]}/><meshStandardMaterial color="#b6a18b" roughness={0.82}/></mesh>
      <mesh position={[0,0.79,-0.19]} castShadow><boxGeometry args={[0.49,0.66,0.13]}/><meshStandardMaterial color="#9d8974" roughness={0.88}/></mesh>
      <mesh position={[0,0.555,0.025]}><boxGeometry args={[0.43,0.055,0.4]}/><meshStandardMaterial color="#d0c1ad" roughness={0.92}/></mesh>
      {[-1,1].flatMap(side=>[-1,1].map(front=><mesh key={side+"-"+front} position={[side*0.19,0.23,front*0.18]}><boxGeometry args={[0.045,0.46,0.045]}/><meshStandardMaterial color="#76513a" roughness={0.48}/></mesh>))}
    </group>)}
    {/* Refined centerpiece with a low floral arrangement and brass bowl. */}
    <mesh position={[0,0.865,0]}><cylinderGeometry args={[0.2,0.23,0.055,32]}/><meshStandardMaterial color="#c4a36b" metalness={0.68} roughness={0.25}/></mesh>
    <mesh position={[0,0.94,0]}><sphereGeometry args={[0.13,20,12]}/><meshStandardMaterial color="#71806a" roughness={0.8}/></mesh>
    {[0,1,2,3,4].map(i=><mesh key={i} position={[Math.cos(i*1.256)*0.16,0.94,Math.sin(i*1.256)*0.16]}><sphereGeometry args={[0.075,16,12]}/><meshStandardMaterial color={i%2?"#a7ad8c":"#d8c7a8"} roughness={0.85}/></mesh>)}
  </group>;
}
function Desk({x,z}:{x:number;z:number}) {
  return <group position={[x,0,z]} name="STUDY_WORKSTATION">
    <mesh position={[0,0.76,0]} castShadow><boxGeometry args={[1.35,0.1,0.66]}/><meshStandardMaterial color="#866b50" roughness={0.8}/></mesh>
    <mesh position={[-0.48,0.37,0]}><boxGeometry args={[0.28,0.68,0.56]}/><meshStandardMaterial color="#8b7258" roughness={0.85}/></mesh>
    <mesh position={[0.12,0.37,0]}><boxGeometry args={[0.28,0.68,0.56]}/><meshStandardMaterial color="#8b7258" roughness={0.85}/></mesh>
    <mesh position={[0,0.45,0.72]}><boxGeometry args={[0.52,0.78,0.08]}/><meshStandardMaterial color="#262e32" metalness={0.25} roughness={0.35}/></mesh>
    <mesh position={[0,0.47,0.675]}><boxGeometry args={[0.46,0.68,0.012]}/><meshStandardMaterial color="#42515a" emissive="#18242a" emissiveIntensity={0.18}/></mesh>
    <mesh position={[0,0.38,-0.72]}><boxGeometry args={[0.48,0.08,0.48]}/><meshStandardMaterial color="#777f80" roughness={0.8}/></mesh>
    <mesh position={[0,1.28,-0.48]}><boxGeometry args={[1.42,0.88,0.28]}/><meshStandardMaterial color="#8d765e" roughness={0.85}/></mesh>
    {[0,1,2].map(i=><mesh key={i} position={[-0.42+i*0.42,1.35,-0.31]}><boxGeometry args={[0.28,0.045,0.18]}/><meshStandardMaterial color={["#8b5749","#b69b69","#627c79"][i]}/></mesh>)}
  </group>;
}
function BathLayout({x,z,width,depth,entrySide}:{x:number;z:number;width:number;depth:number;entrySide?:"west"|"none"}) {
  const compact=depth<2.15;
  // Fit the fixture envelope inside the traced room with a 12cm perimeter clearance.
  const s=Math.min(1,(width-0.24)/2.84,(depth-0.24)/1.75);
  // The F1 public-bath door is on the west wall. Shift the fixtures east to keep
  // a clear approach zone immediately inside the doorway.
  const entryOffset=entrySide==="west"?Math.min(0.28,Math.max(0,(width-3.0)*0.22)):0;
  return <group position={[x+entryOffset,0,z]} scale={s} name="BATHROOM_FIXTURES">
    {/* Glazed shower enclosure with tray, glass panels and overhead shower. */}
    <mesh position={[-0.88,0.09,-0.42]}><boxGeometry args={[1.12,0.16,1.22]}/><meshStandardMaterial color="#e7e5df" roughness={0.28}/></mesh>
    <mesh position={[-1.39,1.08,-0.42]}><boxGeometry args={[0.035,2.0,1.2]}/><meshStandardMaterial color="#b8d0d2" transparent opacity={0.32} roughness={0.12}/></mesh>
    <mesh position={[-0.88,1.08,-1.02]}><boxGeometry args={[1.0,2.0,0.025]}/><meshStandardMaterial color="#b8d0d2" transparent opacity={0.28} roughness={0.12}/></mesh>
    <mesh position={[-0.88,2.08,-0.42]}><cylinderGeometry args={[0.12,0.12,0.035,20]}/><meshStandardMaterial color="#aeb8b9" metalness={0.8}/></mesh>
    <mesh position={[-0.88,1.93,-0.42]}><cylinderGeometry args={[0.025,0.025,0.28,12]}/><meshStandardMaterial color="#aeb8b9" metalness={0.8}/></mesh>
    <mesh position={[-0.88,1.78,-0.42]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[0.16,0.018,8,20,Math.PI]}/><meshStandardMaterial color="#aeb8b9" metalness={0.8}/></mesh>
    {/* Wall-hung vanity, basin and mixer. */}
    <mesh position={[0.92,0.48,0.42]} castShadow><boxGeometry args={[0.92,0.82,0.54]}/><meshStandardMaterial color="#a78f76" roughness={0.75}/></mesh>
    <mesh position={[0.92,0.92,0.42]}><boxGeometry args={[1.0,0.08,0.62]}/><meshStandardMaterial color="#e8e5de" roughness={0.3}/></mesh>
    <mesh position={[0.92,0.99,0.42]}><cylinderGeometry args={[0.25,0.2,0.09,24]}/><meshStandardMaterial color="#f4f2ed" roughness={0.22}/></mesh>
    <mesh position={[0.92,1.08,0.2]}><cylinderGeometry args={[0.025,0.025,0.2,12]}/><meshStandardMaterial color="#aeb8b9" metalness={0.8}/></mesh>
    <mesh position={[0.92,1.18,0.3]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[0.09,0.018,8,16,Math.PI]}/><meshStandardMaterial color="#aeb8b9" metalness={0.8}/></mesh>
    <mesh position={[0.92,1.62,0.12]}><boxGeometry args={[0.9,0.88,0.035]}/><meshStandardMaterial color="#9eb2b4" metalness={0.25} roughness={0.2}/></mesh>
    {/* Toilet pan, cistern and flush button. */}
    <mesh position={[0.55,0.42,-0.78]}><boxGeometry args={[0.46,0.76,0.22]}/><meshStandardMaterial color="#f0efeb" roughness={0.25}/></mesh>
    <mesh position={[0.55,0.17,-0.42]}><cylinderGeometry args={[0.23,0.28,0.34,24]}/><meshStandardMaterial color="#f4f2ed" roughness={0.25}/></mesh>
    <mesh position={[0.55,0.36,-0.42]}><torusGeometry args={[0.2,0.045,8,24]}/><meshStandardMaterial color="#deded8" roughness={0.28}/></mesh>
    <mesh position={[0.55,0.78,-0.64]}><cylinderGeometry args={[0.055,0.055,0.025,16]}/><meshStandardMaterial color="#b7b9b7" metalness={0.7}/></mesh>
    {compact&&<mesh position={[0,0.025,0.45]}><boxGeometry args={[0.65,0.05,0.32]}/><meshStandardMaterial color="#d5d1c8" roughness={0.8}/></mesh>}
  </group>;
}
function KitchenLayout({x,z}:{x:number;z:number}) {
  return <group position={[x,0,z]} name="FITTED_KITCHEN_SCENE">
    <mesh position={[-0.08,0.46,-0.43]} castShadow><boxGeometry args={[3.15,0.88,0.56]}/><meshStandardMaterial color="#b7a58d" roughness={0.78}/></mesh>
    <mesh position={[-0.08,0.93,-0.43]}><boxGeometry args={[3.2,0.08,0.62]}/><meshStandardMaterial color="#d8d5cd" roughness={0.32}/></mesh>
    {[-1.42,-0.78,-0.14,0.5,1.14].map((cx)=><group key={cx} position={[cx,0.45,-0.135]}><mesh><boxGeometry args={[0.6,0.78,0.018]}/><meshStandardMaterial color="#d5c8b5" roughness={0.72}/></mesh><mesh position={[0,0.12,0.018]}><boxGeometry args={[0.08,0.025,0.025]}/><meshStandardMaterial color="#77736d" metalness={0.55}/></mesh></group>)}
    <mesh position={[-0.98,0.985,-0.43]}><boxGeometry args={[0.62,0.025,0.38]}/><meshStandardMaterial color="#737d80" metalness={0.72} roughness={0.24}/></mesh>
    <mesh position={[-0.98,0.998,-0.43]}><boxGeometry args={[0.48,0.018,0.27]}/><meshStandardMaterial color="#343d40" metalness={0.55} roughness={0.3}/></mesh>
    <mesh position={[-0.98,1.12,-0.62]}><cylinderGeometry args={[0.025,0.025,0.22,12]}/><meshStandardMaterial color="#aeb8b9" metalness={0.8}/></mesh>
    <mesh position={[-0.98,1.23,-0.51]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[0.1,0.022,8,16,Math.PI]}/><meshStandardMaterial color="#aeb8b9" metalness={0.8}/></mesh>
    <mesh position={[0.18,0.99,-0.43]}><boxGeometry args={[0.76,0.025,0.48]}/><meshStandardMaterial color="#25292b" metalness={0.45} roughness={0.24}/></mesh>
    {[-0.14,0.14].flatMap(dx=>[-0.13,0.13].map(dz=><group key={dx+"-"+dz} position={[0.18+dx,1.012,-0.43+dz]}><mesh><cylinderGeometry args={[0.095,0.095,0.012,24]}/><meshStandardMaterial color="#111416" metalness={0.55} roughness={0.28}/></mesh><mesh position={[0,0.009,0]}><torusGeometry args={[0.06,0.012,6,20]}/><meshStandardMaterial color="#a9adae" metalness={0.72}/></mesh></group>))}
    <mesh position={[0.18,0.42,-0.135]}><boxGeometry args={[0.62,0.48,0.035]}/><meshStandardMaterial color="#30383b" metalness={0.42} roughness={0.3}/></mesh>
    <mesh position={[0.18,0.42,-0.112]}><boxGeometry args={[0.48,0.28,0.012]}/><meshStandardMaterial color="#171c1f" metalness={0.35} roughness={0.25}/></mesh>
    <mesh position={[0.18,0.68,-0.105]}><boxGeometry args={[0.42,0.025,0.025]}/><meshStandardMaterial color="#b9bec0" metalness={0.8}/></mesh>
    {[-0.02,0.18,0.38].map(cx=><mesh key={cx} position={[cx,0.72,-0.105]}><cylinderGeometry args={[0.035,0.035,0.025,12]}/><meshStandardMaterial color="#c4c8c8" metalness={0.75}/></mesh>)}
    <mesh position={[0.18,1.82,-0.55]}><boxGeometry args={[0.95,0.12,0.5]}/><meshStandardMaterial color="#c4c9c9" metalness={0.58} roughness={0.34}/></mesh>
    <mesh position={[0.18,1.52,-0.68]}><boxGeometry args={[0.42,0.52,0.16]}/><meshStandardMaterial color="#aeb5b6" metalness={0.48} roughness={0.38}/></mesh>
    <mesh position={[-0.92,1.72,-0.57]}><boxGeometry args={[1.25,0.62,0.36]}/><meshStandardMaterial color="#d2c6b4" roughness={0.75}/></mesh>
    <mesh position={[-0.92,1.72,-0.37]}><boxGeometry args={[1.18,0.54,0.018]}/><meshStandardMaterial color="#e0d7ca" roughness={0.7}/></mesh>
    <mesh position={[1.42,1.02,0.22]} castShadow><boxGeometry args={[0.62,2.02,0.62]}/><meshStandardMaterial color="#bfc6c6" metalness={0.22} roughness={0.36}/></mesh>
    <mesh position={[1.42,1.05,0.54]}><boxGeometry args={[0.48,0.82,0.018]}/><meshStandardMaterial color="#dce0df" metalness={0.18} roughness={0.3}/></mesh>
    <mesh position={[1.42,1.95,0.54]}><boxGeometry args={[0.48,0.72,0.018]}/><meshStandardMaterial color="#dce0df" metalness={0.18} roughness={0.3}/></mesh>
    <mesh position={[1.62,1.05,0.56]}><boxGeometry args={[0.018,0.38,0.035]}/><meshStandardMaterial color="#747d80" metalness={0.75}/></mesh>
  </group>;
}
function ClosetLayout({x,z,width}:{x:number;z:number;width:number}) {
  return <group position={[x,0,z]} name="WALK_IN_CLOSET">
    <Wardrobe x={-Math.min(0.55,width*0.2)} z={0} width={Math.min(1.35,width*0.48)}/>
    <mesh position={[0.72,0.48,0.18]}><boxGeometry args={[0.55,0.9,0.48]}/><meshStandardMaterial color="#9a8066" roughness={0.8}/></mesh>
    <mesh position={[0.72,0.97,0.18]}><boxGeometry args={[0.58,0.06,0.52]}/><meshStandardMaterial color="#c6b49a" roughness={0.7}/></mesh>
  </group>;
}

function TeaRoom({x,z}:{x:number;z:number}) {
  return <group position={[x,0,z]} name="TEA_ROOM_SCENE">
    <mesh position={[0,0.018,0]} rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[2.75,2.35]}/><meshStandardMaterial color="#b7a17e" map={surfaceTexture("rug")} roughness={0.98}/></mesh>
    <mesh position={[0,0.42,0]} castShadow><boxGeometry args={[0.95,0.12,0.78]}/><meshStandardMaterial color="#76583f" map={surfaceTexture("wood")} bumpMap={surfaceTexture("wood")} bumpScale={0.016} roughness={0.58}/></mesh>
    {[-1,1].flatMap(a=>[-1,1].map(b=><mesh key={a+"_"+b} position={[a*0.38,0.2,b*0.29]}><boxGeometry args={[0.07,0.4,0.07]}/><meshStandardMaterial color="#594332" map={surfaceTexture("wood")} roughness={0.62}/></mesh>))}
    {[-0.78,0.78].map(px=><mesh key={px} position={[px,0.22,0.62]}><boxGeometry args={[0.52,0.28,0.48]}/><meshStandardMaterial color="#b5a48f" map={surfaceTexture("fabric")} bumpMap={surfaceTexture("fabric")} roughness={0.98}/></mesh>)}
    <mesh position={[0,0.51,0]}><cylinderGeometry args={[0.11,0.11,0.04,20]}/><meshStandardMaterial color="#b58b56" roughness={0.45}/></mesh>
    <mesh position={[0,0.61,0]}><cylinderGeometry args={[0.055,0.06,0.12,16]}/><meshStandardMaterial color="#d4c5a6" roughness={0.35}/></mesh>
  </group>;
}
function BalconyLayout({x,z}:{x:number;z:number}) {
  return <group position={[x,0,z]} name="BALCONY_SEATING">
    <mesh position={[0,0.42,0]}><boxGeometry args={[0.82,0.08,0.82]}/><meshStandardMaterial color="#8b6d50" roughness={0.8}/></mesh>
    {[-0.7,0.7].map(px=><group key={px} position={[px,0,0]}>
      <mesh position={[0,0.25,0]}><boxGeometry args={[0.52,0.1,0.5]}/><meshStandardMaterial color="#8b7869" roughness={0.9}/></mesh>
      <mesh position={[0,0.55,-0.2]}><boxGeometry args={[0.52,0.58,0.1]}/><meshStandardMaterial color="#8b7869" roughness={0.9}/></mesh>
    </group>)}
  </group>;
}

export default function FurnitureLayout({floorId,visible}:Props) {
  if(!visible) return null;
  const rooms=floorPlans[floorId].rooms;
  return <group name={floorId+"_INTERIOR_SCENES"}>
    {rooms.map(room=>{
      const {x,z,width,depth}=roomMetrics(room);
      if(room.name==="卧室") {
        const scale=Math.min(1,width/3.5,depth/4.0);
        return <group key={room.id} position={[x,0,z]} scale={scale} name={room.id+"_BEDROOM"}>
          <Bed x={0} z={-0.25}/>
          <Wardrobe x={0} z={1.55} width={1.45}/>
        </group>;
      }
      if(room.name==="客厅") return <LivingRoom key={room.id} x={x} z={z} width={width} depth={depth}/>;
      if(room.name==="餐厅") return <Table key={room.id} x={x} z={z} width={Math.min(3.8,width)} depth={Math.min(3.0,depth)}/>;
      if(room.name==="茶室") return <TeaRoom key={room.id} x={x} z={z}/>;
      if(room.name==="厨房") {
        const kitchenScale=Math.min(1,(width-0.2)/3.43,(depth-0.2)/1.59);
        return <group key={room.id} position={[x,0,z]} scale={kitchenScale}><KitchenLayout x={0} z={0}/></group>;
      }
      if(room.name==="书房") return <Desk key={room.id} x={x} z={z}/>;
      if(room.name==="衣帽间") return <ClosetLayout key={room.id} x={x} z={z} width={width}/>;
      if(room.name==="卫生间"||room.name==="公卫") return <BathLayout key={room.id} x={x} z={z} width={width} depth={depth} entrySide={room.id==="F1-bath"?"west":"none"}/>;
      if(room.name==="露台") return <BalconyLayout key={room.id} x={x} z={z}/>;
      if(room.name==="地下室") return <group key={room.id} position={[x,0,z]} name="BASEMENT_STORAGE_SCENE">
        <mesh position={[-2,0.65,-1.2]}><boxGeometry args={[1.5,1.3,0.55]}/><meshStandardMaterial color="#8b7869" roughness={0.9}/></mesh>
        <mesh position={[1.7,0.42,1.1]}><boxGeometry args={[1.8,0.84,0.72]}/><meshStandardMaterial color="#88745f" roughness={0.85}/></mesh>
        <mesh position={[1.7,0.88,1.1]}><boxGeometry args={[1.85,0.08,0.76]}/><meshStandardMaterial color="#b5a48d" roughness={0.7}/></mesh>
      </group>;
      return null;
    })}
  </group>;
}
