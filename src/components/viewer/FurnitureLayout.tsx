import * as THREE from "three";
import {floorPlans, planOpenings} from "../../data/floor-plans";
import type {FloorId} from "../../state/viewer-store";
import {surfaceTexture} from "./surface-textures";

interface Props { floorId:FloorId; visible:boolean }
interface Point {x:number;z:number}
interface RoomShape {center:Point;polygon:Point[]}

function roomMetrics(room:RoomShape) {
  const xs=room.polygon.map(p=>p.x),zs=room.polygon.map(p=>p.z);
  const minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs);
  return {x:room.center.x,z:room.center.z,width:maxX-minX,depth:maxZ-minZ,minX,maxX,minZ,maxZ};
}

/* ───────────────────────── 墙面识别 ───────────────────────── */

interface Opening {id:string;center:Point;width:number;kind:string}
interface RoomWall {
  side:"N"|"S"|"W"|"E";
  /** 局部坐标系旋转：局部 +z 指向室内，墙在 z=0 */
  rotY:number;
  /** 墙内侧中点（世界坐标） */
  mid:Point;
  length:number;
  doors:number;
    windows:number;
    /** 通高幕墙/落地玻璃（curtain）：同样不能被衣柜挡住 */
    glazed:number;
  /** 该墙上的洞口（含世界坐标，用于挂窗帘/避开门口） */
  items:{kind:string;width:number;along:number}[];
}

/**
 * 把房间识别成四面墙，并统计每面墙上的门/窗。
 *
 * 这是家具不再"飘在屋子中间"的基础：床要靠一面没有门的墙，
 * 衣柜要避开有窗的墙（挡光不真实），窗帘要挂到有窗的那面墙上。
 */
function wallsOf(room:RoomShape, openings:Opening[]) {
  const m=roomMetrics(room);
  const mk=(side:RoomWall["side"],axis:"x"|"z",value:number,from:number,to:number,rotY:number):RoomWall=>{
    const items=openings
          .filter(o=>{
            // axis 表示"墙沿哪个轴延伸"：
            //   axis==="x"（墙在 z=value，沿 x 延伸）→ 法向是 z，沿墙是 x
            //   axis==="z"（墙在 x=value，沿 z 延伸）→ 法向是 x，沿墙是 z
            const perp = axis==="x" ? o.center.z : o.center.x;
            const along= axis==="x" ? o.center.x : o.center.z;
            return Math.abs(perp-value)<0.42 && along>from-0.25 && along<to+0.25;
          })
          .map(o=>({kind:o.kind,width:o.width,along:(axis==="x"?o.center.x:o.center.z)-(from+to)/2}));
    return {
      side, rotY, length:Math.abs(to-from),
      mid: axis==="x"?{x:(from+to)/2,z:value}:{x:value,z:(from+to)/2},
      doors:items.filter(i=>i.kind==="door").length,
            windows:items.filter(i=>i.kind==="window").length,
            glazed:items.filter(i=>i.kind!=="door"&&i.kind!=="window").length,
      items,
    };
  };
  return {
    m,
    walls:[
      mk("N","x",m.minZ,m.minX,m.maxX,0),
      mk("S","x",m.maxZ,m.minX,m.maxX,Math.PI),
      mk("W","z",m.minX,m.minZ,m.maxZ,Math.PI/2),
      mk("E","z",m.maxX,m.minZ,m.maxZ,-Math.PI/2),
    ],
  };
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
/**
 * 衣帽间：三面通高柜 + 中岛 + 立镜（U 形布置）
 * 靠墙排柜，中间留过道，这才是步入式衣帽间该有的样子。
 */
function ClosetLayout({room,openings}:{room:RoomShape;openings:Opening[]}) {
  const {m,walls}=wallsOf(room,openings);
  // 有门的墙不排柜；其余三面尽量排满
  const useWalls=walls.filter(w=>w.doors===0 && w.length>=1.0);
  const islandW=Math.min(1.6,Math.max(0.9,m.width-2.0));
  const islandD=Math.min(0.9,Math.max(0.7,m.depth-2.0));

  return <group name="WALK_IN_CLOSET">
    {useWalls.map(w=>{
      const len=Math.min(w.length-0.18,3.4);
      return <group key={w.side} position={[w.mid.x,0,w.mid.z]} rotation={[0,w.rotY,0]}>
        <WardrobeRun length={len} depth={0.56} height={2.24} doors={len>2.2?3:2}/>
      </group>;
    })}
    {/* 中岛：台面 + 抽屉 + 首饰盘 */}
    {islandW>0.8&&islandD>0.6&&<group position={[m.x,0,m.z]} name="CLOSET_ISLAND">
      <mesh position={[0,0.46,0]} castShadow receiveShadow>
        <boxGeometry args={[islandW,0.06,islandD]}/>
        <meshStandardMaterial color="#e6e1d6" map={surfaceTexture("marble")} roughness={0.34}/>
      </mesh>
      <mesh position={[0,0.22,0]} castShadow>
        <boxGeometry args={[islandW-0.16,0.42,islandD-0.16]}/>
        <meshStandardMaterial color="#9b8267" map={surfaceTexture("timber")} roughness={0.66}/>
      </mesh>
      <mesh position={[0,0.50,-islandD*0.2]}><boxGeometry args={[0.34,0.03,0.24]}/><meshStandardMaterial color="#cbb08a" metalness={0.5} roughness={0.35}/></mesh>
      <mesh position={[0.28,0.52,islandD*0.18]}><cylinderGeometry args={[0.03,0.03,0.16,10]}/><meshStandardMaterial color="#8fa08c" roughness={0.5}/></mesh>
    </group>}
    {/* 立镜 */}
    <mesh position={[m.x+Math.max(0,m.width/2-0.5),1.05,m.z-Math.max(0,m.depth/2-0.35)]} rotation={[0.06,Math.PI*0.5,0]} castShadow>
      <boxGeometry args={[0.55,1.9,0.04]}/>
      <meshStandardMaterial color="#c3ccce" metalness={0.85} roughness={0.12}/>
    </mesh>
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

/* ─────────────────── 卧室（按墙面布置，2026-12-15 重做） ─────────────────── */

/** 床头柜：两抽 + 踢脚内缩 */
function Nightstand({x,z}:{x:number;z:number}) {
  return <group position={[x,0,z]} name="NIGHTSTAND">
    <mesh position={[0,0.28,0]} castShadow receiveShadow>
      <boxGeometry args={[0.46,0.50,0.42]}/>
      <meshStandardMaterial color="#8a7057" map={surfaceTexture("wood")} bumpMap={surfaceTexture("wood")} bumpScale={0.01} roughness={0.68}/>
    </mesh>
    <mesh position={[0,0.545,0]}>
      <boxGeometry args={[0.50,0.035,0.46]}/>
      <meshStandardMaterial color="#9c8368" map={surfaceTexture("timber")} roughness={0.6}/>
    </mesh>
    {[0.39,0.17].map((y,i)=><group key={i}>
      <mesh position={[0,y,0.212]}><boxGeometry args={[0.40,0.19,0.014]}/><meshStandardMaterial color="#a68a6c" roughness={0.62}/></mesh>
      <mesh position={[0,y,0.223]}><boxGeometry args={[0.12,0.018,0.018]}/><meshStandardMaterial color="#cbb08a" metalness={0.62} roughness={0.3}/></mesh>
    </group>)}
    <mesh position={[0,0.02,0]}><boxGeometry args={[0.38,0.04,0.34]}/><meshStandardMaterial color="#6a5643" roughness={0.8}/></mesh>
  </group>;
}

/** 台灯：陶土灯座 + 布艺灯罩（暖光自发光） */
function TableLamp({x,z}:{x:number;z:number}) {
  return <group position={[x,0.563,z]} name="BEDSIDE_LAMP">
    <mesh position={[0,0.14,0]} castShadow>
      <cylinderGeometry args={[0.052,0.075,0.28,16]}/>
      <meshStandardMaterial color="#c9b9a0" roughness={0.55}/>
    </mesh>
    <mesh position={[0,0.29,0]}><cylinderGeometry args={[0.012,0.012,0.06,10]}/><meshStandardMaterial color="#8e8e88" metalness={0.7} roughness={0.4}/></mesh>
    <mesh position={[0,0.42,0]} castShadow>
      <cylinderGeometry args={[0.115,0.15,0.2,22,1,true]}/>
      <meshStandardMaterial color="#f0e6d2" emissive="#ffd9a0" emissiveIntensity={0.55} roughness={0.9} side={THREE.DoubleSide}/>
    </mesh>
    <mesh position={[0,0.42,0]}><cylinderGeometry args={[0.112,0.112,0.195,22,1,true]}/><meshStandardMaterial color="#ffe9c4" emissive="#ffcf8a" emissiveIntensity={0.85} roughness={1} side={THREE.DoubleSide} transparent opacity={0.55}/></mesh>
    <pointLight position={[0,0.42,0]} intensity={0.55} distance={2.8} color="#ffd9a8"/>
  </group>;
}

/**
 * 双人床（1.8 床垫）：木框 + 靠背软包 + 两只枕头 + 被子 + 床头搭毯
 * 局部坐标：床头贴 z=0 的墙，床向 +z 伸出。
 */
function DoubleBed({width=1.86}:{width?:number}) {
  const bark="#8a7057";
  return <group name="DOUBLE_BED">
    {/* 靠背软包 */}
    <mesh position={[0,0.62,0.07]} castShadow receiveShadow>
      <boxGeometry args={[width+0.10,1.16,0.14]}/>
      <meshStandardMaterial color="#b3a495" map={surfaceTexture("fabric")} bumpMap={surfaceTexture("fabric")} bumpScale={0.012} roughness={0.96}/>
    </mesh>
    {/* 床框 + 床腿 */}
    <mesh position={[0,0.20,1.10]} castShadow receiveShadow>
      <boxGeometry args={[width,0.26,2.06]}/>
      <meshStandardMaterial color={bark} map={surfaceTexture("wood")} bumpMap={surfaceTexture("wood")} bumpScale={0.012} roughness={0.7}/>
    </mesh>
    {[-1,1].flatMap(sx=>[-1,1].map(sz=><mesh key={sx+"_"+sz} position={[sx*(width/2-0.09),0.045,1.10+sz*0.94]}>
      <boxGeometry args={[0.09,0.09,0.09]}/><meshStandardMaterial color="#6a5643" roughness={0.8}/>
    </mesh>))}
    {/* 床垫 */}
    <mesh position={[0,0.42,1.10]} castShadow>
      <boxGeometry args={[width-0.06,0.26,1.98]}/>
      <meshStandardMaterial color="#efeae0" map={surfaceTexture("fabric")} roughness={1}/>
    </mesh>
    {/* 被子（略窄，露出床垫边） */}
    <mesh position={[0,0.575,1.36]} castShadow>
      <boxGeometry args={[width-0.02,0.10,1.44]}/>
      <meshStandardMaterial color="#cfc6b6" map={surfaceTexture("fabric")} bumpMap={surfaceTexture("fabric")} bumpScale={0.014} roughness={0.98}/>
    </mesh>
    {/* 被子上翻边 */}
    <mesh position={[0,0.615,0.68]} castShadow>
      <boxGeometry args={[width-0.04,0.09,0.30]}/>
      <meshStandardMaterial color="#e2d9c8" map={surfaceTexture("fabric")} roughness={0.98}/>
    </mesh>
    {/* 床尾搭毯 */}
    <mesh position={[0,0.635,1.86]} rotation={[0,0,0]} castShadow>
      <boxGeometry args={[width-0.04,0.045,0.44]}/>
      <meshStandardMaterial color="#8d7f6c" map={surfaceTexture("fabric")} roughness={0.98}/>
    </mesh>
    {/* 两只枕头（微倾） */}
    {[-1,1].map(s=> <mesh key={s} position={[s*width*0.22,0.60,0.35]} rotation={[-0.16,0,s*0.04]} castShadow>
      <boxGeometry args={[0.62,0.15,0.40]}/>
      <meshStandardMaterial color="#f7f3ea" map={surfaceTexture("fabric")} roughness={1}/>
    </mesh>)}
    {/* 靠垫 */}
    {[-1,1].map(s=> <mesh key={"c"+s} position={[s*width*0.28,0.70,0.56]} rotation={[0.12,0,s*0.12]}>
      <boxGeometry args={[0.40,0.13,0.24]}/>
      <meshStandardMaterial color="#a99c8b" map={surfaceTexture("fabric")} roughness={0.98}/>
    </mesh>)}
  </group>;
}

/** 衣柜：整面柜体 + 柜门分缝 + 长拉手 + 顶部线条 + 踢脚 */
function WardrobeRun({length=2.0,depth=0.58,height=2.16,doors=3}:{length?:number;depth?:number;height?:number;doors?:number}) {
  const leaf=length/doors;
  return <group name="WARDROBE_RUN">
    <mesh position={[0,height/2+0.06,depth/2]} castShadow receiveShadow>
      <boxGeometry args={[length,height,depth]}/>
      <meshStandardMaterial color="#9b8267" map={surfaceTexture("timber")} bumpMap={surfaceTexture("timber")} bumpScale={0.01} roughness={0.66}/>
    </mesh>
    {/* 踢脚内缩 */}
    <mesh position={[0,0.03,depth/2-0.03]}>
      <boxGeometry args={[length-0.06,0.06,depth-0.06]}/>
      <meshStandardMaterial color="#6b5744" roughness={0.85}/>
    </mesh>
    {/* 顶线条 */}
    <mesh position={[0,height+0.09,depth/2]}>
      <boxGeometry args={[length+0.05,0.06,depth+0.04]}/>
      <meshStandardMaterial color="#a98f72" roughness={0.6}/>
    </mesh>
    {/* 柜门 + 拉手 */}
    {Array.from({length:doors},(_,i)=>{
      const cx=-length/2+leaf*(i+0.5);
      return <group key={i}>
        <mesh position={[cx,height/2+0.06,depth+0.008]}>
          <boxGeometry args={[leaf-0.014,height-0.05,0.016]}/>
          <meshStandardMaterial color="#b09678" map={surfaceTexture("timber")} roughness={0.58}/>
        </mesh>
        <mesh position={[cx+(i%2? -1:1)*(leaf/2-0.07),height*0.52,depth+0.03]}>
          <boxGeometry args={[0.022,0.30,0.022]}/>
          <meshStandardMaterial color="#c9ab80" metalness={0.72} roughness={0.28}/>
        </mesh>
      </group>;
    })}
  </group>;
}

/** 地毯 */
function Rug({width,depth,z=1.5}:{width:number;depth:number;z?:number}) {
  return <mesh position={[0,0.012,z]} rotation={[-Math.PI/2,0,0]} receiveShadow>
    <planeGeometry args={[width,depth]}/>
    <meshStandardMaterial color="#a2977f" map={surfaceTexture("rug")} bumpMap={surfaceTexture("rug")} bumpScale={0.008} roughness={1}/>
  </mesh>;
}

/** 床头挂画（两联） */
function WallArt({y=1.62,width=0.42,gap=0.10}) {
  return <group name="BEDROOM_WALL_ART">
    {[-1,1].map(s=><group key={s} position={[s*(gap/2+width/2),y,0.055]}>
      <mesh castShadow><boxGeometry args={[width,0.52,0.035]}/><meshStandardMaterial color="#5c4a3a" roughness={0.7}/></mesh>
      <mesh position={[0,0,0.021]}><planeGeometry args={[width-0.06,0.46]}/>
        <meshStandardMaterial color={s<0?"#8f9b8a":"#b9a894"} roughness={0.85}/>
      </mesh>
    </group>)}
  </group>;
}

/** 窗帘（两片，挂到有窗的墙上） */
function Curtains({width,along=0}:{width:number;along?:number}) {
  const half=width/2;
  return <group position={[along,0,0.10]} name="CURTAINS">
    {[-1,1].map(s=><mesh key={s} position={[s*(half+0.13),1.35,0.06]} castShadow>
      <boxGeometry args={[0.30,2.5,0.07]}/>
      <meshStandardMaterial color="#ded4c2" map={surfaceTexture("fabric")} bumpMap={surfaceTexture("fabric")} bumpScale={0.02} roughness={0.98} side={THREE.DoubleSide}/>
    </mesh>)}
    <mesh position={[0,2.62,0.06]}><boxGeometry args={[width+0.62,0.035,0.035]}/><meshStandardMaterial color="#8a7c67" metalness={0.4} roughness={0.5}/></mesh>
  </group>;
}

/** 床尾长凳 */
function BedBench({width=1.3}:{width?:number}) {
  return <group position={[0,0,0]} name="BED_BENCH">
    <mesh position={[0,0.42,0]} castShadow><boxGeometry args={[width,0.12,0.42]}/><meshStandardMaterial color="#b0a190" map={surfaceTexture("fabric")} roughness={0.96}/></mesh>
    {[-1,1].flatMap(sx=>[-1,1].map(sz=><mesh key={sx+"_"+sz} position={[sx*(width/2-0.08),0.19,sz*0.15]}>
      <boxGeometry args={[0.05,0.38,0.05]}/><meshStandardMaterial color="#7a6553" roughness={0.6}/>
    </mesh>))}
  </group>;
}

/**
 * 卧室成套布置
 *
 * 规则（这才是"贴合真实世界"的关键，而不是多加几个摆件）：
 *   · 床头靠**没有门**的墙，优先最长的一面；床垫 1.8m，两侧留 6cm 空隙给床头柜
 *   · 床头柜成对布置在床两侧，各配一盏台灯
 *   · 挂画居中挂在床头正上方
 *   · 衣柜放在**没有门也没有窗**的墙上（挡窗不真实），长度按墙长收边
 *   · 窗帘挂到**有窗**的墙上，对准窗洞位置
 *   · 床尾加长凳、床下铺地毯
 *   · 房间放不下时整体缩尺（不硬塞）
 */
/**
 * 卧室布置决策（纯函数，可被 verify-geometry 断言）
 *
 * 家具"看起来真"的核心不是多加模型，而是**靠墙、避门、避窗**：
 *   · 床头墙：必须没有门，且墙长能放下床 + 两侧床头柜
 *   · 衣柜墙：必须没有门、没有窗（挡窗不真实）
 *   · 窗帘墙：有窗的墙
 */
export interface BedroomPlan {
  bedWallSide: RoomWall["side"];
  closetWallSide: RoomWall["side"] | null;
  scale: number;
  roomDepthAlongBed: number;
  bedDepth: number;
  hasNightstands: boolean;
  curtainWalls: RoomWall["side"][];
}

const BED_W = 1.86, BED_L = 2.20, NS_W = 0.46, CLEAR = 0.70;

export function bedroomPlan(room: RoomShape, openings: Opening[]): BedroomPlan | null {
  const {m, walls} = wallsOf(room, openings);

  const bedside = walls
    .filter(w => w.doors === 0 && w.length >= BED_W + 0.5)
    .sort((a, b) => b.length - a.length);
  if (!bedside.length) return null;
  const bedWall = bedside[0];

  const roomDepthAlongBed = (bedWall.side === "N" || bedWall.side === "S") ? m.depth : m.width;
  const scale = Math.min(1, bedWall.length / (BED_W + 1.05), roomDepthAlongBed / (BED_L + CLEAR));
  if (scale < 0.55) return null;

  const closetWall = walls
      .filter(w => w !== bedWall && w.doors === 0 && w.windows === 0 && w.glazed === 0 && w.length >= 0.95)
      .sort((a, b) => b.length - a.length)[0];

  return {
    bedWallSide: bedWall.side,
    closetWallSide: closetWall ? closetWall.side : null,
    scale,
    roomDepthAlongBed,
    bedDepth: BED_L,
    hasNightstands: bedWall.length >= BED_W + 2 * NS_W + 0.20,
    curtainWalls: walls.filter(w => w.windows > 0).map(w => w.side),
  };
}

function BedroomScene({room,openings}:{room:RoomShape;openings:Opening[]}) {
  const {walls}=wallsOf(room,openings);
  const plan=bedroomPlan(room,openings);
  if(!plan) return null;
  const bedWall=walls.find(w=>w.side===plan.bedWallSide)!;
  const closetWall=walls.find(w=>w.side===plan.closetWallSide);
  const scale=plan.scale;
  const hasRoomForStands=plan.hasNightstands;

  return <group name="BEDROOM_SCENE">
    {/* —— 床头墙一侧 —— */}
    <group position={[bedWall.mid.x,0,bedWall.mid.z]} rotation={[0,bedWall.rotY,0]} scale={scale}>
      <DoubleBed width={BED_W}/>
      <WallArt/>
      {hasRoomForStands&&[-1,1].map(s=><group key={s}>
        <Nightstand x={s*(BED_W/2+NS_W/2+0.06)} z={0.26}/>
        <TableLamp x={s*(BED_W/2+NS_W/2+0.06)} z={0.26}/>
      </group>)}
      <Rug width={Math.min(bedWall.length-0.3,2.6)} depth={1.5} z={BED_L-0.35}/>
      <group position={[0,0,BED_L+0.30]}><BedBench width={Math.min(1.4,bedWall.length-0.6)}/></group>
    </group>

    {/* —— 衣柜墙一侧 —— */}
    {closetWall&&<group position={[closetWall.mid.x,0,closetWall.mid.z]} rotation={[0,closetWall.rotY,0]}>
      <WardrobeRun length={Math.min(closetWall.length-0.30,2.8)} doors={closetWall.length>2.0?3:2}/>
    </group>}

    {/* —— 窗帘：只挂到有窗的墙 —— */}
    {walls.filter(w=>w.windows>0).map(w=>
      <group key={"cur"+w.side} position={[w.mid.x,0,w.mid.z]} rotation={[0,w.rotY,0]}>
        {w.items.filter(i=>i.kind==="window").map((it,i)=>
          <Curtains key={i} width={it.width} along={it.along}/>)}
      </group>
    )}
  </group>;
}

export default function FurnitureLayout({floorId,visible}:Props) {
  if(!visible) return null;
  const rooms=floorPlans[floorId].rooms;
  const openings=planOpenings.filter(o=>o.floorId===floorId) as unknown as Opening[];
  return <group name={floorId+"_INTERIOR_SCENES"}>
    {rooms.map(room=>{
      const {x,z,width,depth}=roomMetrics(room);
      if(room.name==="卧室") return <BedroomScene key={room.id} room={room} openings={openings}/>;
      if(room.name==="客厅") return <LivingRoom key={room.id} x={x} z={z} width={width} depth={depth}/>;
      if(room.name==="餐厅") return <Table key={room.id} x={x} z={z} width={Math.min(3.8,width)} depth={Math.min(3.0,depth)}/>;
      if(room.name==="茶室") return <TeaRoom key={room.id} x={x} z={z}/>;
      if(room.name==="厨房") {
        const kitchenScale=Math.min(1,(width-0.2)/3.43,(depth-0.2)/1.59);
        return <group key={room.id} position={[x,0,z]} scale={kitchenScale}><KitchenLayout x={0} z={0}/></group>;
      }
      if(room.name==="书房") return <Desk key={room.id} x={x} z={z}/>;
      if(room.name==="衣帽间") return <ClosetLayout key={room.id} room={room} openings={openings}/>;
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
