import {floorPlans} from "../../data/floor-plans";
import type {FloorId} from "../../state/viewer-store";

interface Props { floorId:FloorId; visible:boolean }
interface Point {x:number;z:number}

function roomAnchor(room:{center:Point;polygon:Point[]},margin=0.45):Point {
  const xs=room.polygon.map(p=>p.x),zs=room.polygon.map(p=>p.z);
  const minX=Math.min(...xs)+margin,maxX=Math.max(...xs)-margin;
  const minZ=Math.min(...zs)+margin,maxZ=Math.max(...zs)-margin;
  return {x:Math.max(minX,Math.min(maxX,room.center.x)),z:Math.max(minZ,Math.min(maxZ,room.center.z))};
}
function Bed({x,z}:{x:number;z:number}) {
  return <group position={[x,0,z]}>
    <mesh position={[0,0.18,0]} castShadow><boxGeometry args={[1.65,0.28,2.05]}/><meshStandardMaterial color="#8b7869" roughness={0.9}/></mesh>
    <mesh position={[0,0.39,0.05]}><boxGeometry args={[1.58,0.16,1.9]}/><meshStandardMaterial color="#e8e2d8" roughness={1}/></mesh>
    <mesh position={[-0.42,0.51,-0.62]}><boxGeometry args={[0.58,0.12,0.42]}/><meshStandardMaterial color="#f6f2eb" roughness={1}/></mesh>
    <mesh position={[0.42,0.51,-0.62]}><boxGeometry args={[0.58,0.12,0.42]}/><meshStandardMaterial color="#f6f2eb" roughness={1}/></mesh>
    <mesh position={[0,0.55,-1.02]}><boxGeometry args={[1.72,0.95,0.12]}/><meshStandardMaterial color="#6c5d52" roughness={0.9}/></mesh>
    {[-1,1].map(side=><group key={side} position={[side*1.02,0, -0.62]}>
      <mesh position={[0,0.28,0]}><boxGeometry args={[0.34,0.56,0.42]}/><meshStandardMaterial color="#8a735e" roughness={0.85}/></mesh>
      <mesh position={[0,0.62,0]}><cylinderGeometry args={[0.055,0.07,0.18,10]}/><meshStandardMaterial color="#d4bd91" roughness={0.6}/></mesh>
    </group>)}
  </group>;
}
function Sofa({x,z}:{x:number;z:number}) {
  return <group position={[x,0,z]}>
    <mesh position={[0,0.28,0]}><boxGeometry args={[2.05,0.42,0.82]}/><meshStandardMaterial color="#9b9b91" roughness={0.95}/></mesh>
    <mesh position={[0,0.62,-0.31]}><boxGeometry args={[2.05,0.62,0.2]}/><meshStandardMaterial color="#aaa99f" roughness={0.95}/></mesh>
    {[-0.94,0.94].map(side=><mesh key={side} position={[side,0.53,0]}><boxGeometry args={[0.2,0.68,0.86]}/><meshStandardMaterial color="#8c918b" roughness={0.95}/></mesh>)}
    <mesh position={[0,0.28,1.0]}><boxGeometry args={[1.05,0.12,0.58]}/><meshStandardMaterial color="#8b6d50" roughness={0.78}/></mesh>
  </group>;
}
function Table({x,z,width=1.35,depth=0.78}:{x:number;z:number;width?:number;depth?:number}) {
  return <group position={[x,0,z]}>
    <mesh position={[0,0.72,0]}><boxGeometry args={[width,0.1,depth]}/><meshStandardMaterial color="#8b6d50" roughness={0.75}/></mesh>
    {[-1,1].flatMap(a=>[-1,1].map(b=><mesh key={a+"-"+b} position={[a*(width/2-0.08),0.35,b*(depth/2-0.08)]}><boxGeometry args={[0.09,0.7,0.09]}/><meshStandardMaterial color="#654f3d"/></mesh>))}
    {[-1,1].map(side=><group key={side} position={[side*(width/2+0.24),0,0]}>
      <mesh position={[0,0.42,0]}><boxGeometry args={[0.38,0.08,0.42]}/><meshStandardMaterial color="#9b8873"/></mesh>
      <mesh position={[0,0.2,-0.16]}><boxGeometry args={[0.34,0.4,0.07]}/><meshStandardMaterial color="#8b7869"/></mesh>
    </group>)}
  </group>;
}
function Counter({x,z}:{x:number;z:number}) {
  return <group position={[x,0,z]}>
    <mesh position={[0,0.48,0]}><boxGeometry args={[2.0,0.92,0.58]}/><meshStandardMaterial color="#b9b7af" roughness={0.82}/></mesh>
    <mesh position={[0,0.97,0]}><boxGeometry args={[2.05,0.08,0.62]}/><meshStandardMaterial color="#777f80" roughness={0.55}/></mesh>
    <mesh position={[-0.48,1.025,0]}><boxGeometry args={[0.48,0.025,0.36]}/><meshStandardMaterial color="#aeb8b8" metalness={0.35} roughness={0.3}/></mesh>
    <mesh position={[0.52,1.035,0]}><cylinderGeometry args={[0.13,0.13,0.025,20]}/><meshStandardMaterial color="#454b4d" metalness={0.25}/></mesh>
  </group>;
}
function Desk({x,z}:{x:number;z:number}) {
  return <group position={[x,0,z]}>
    <mesh position={[0,0.76,0]}><boxGeometry args={[1.25,0.1,0.62]}/><meshStandardMaterial color="#866b50" roughness={0.8}/></mesh>
    <mesh position={[0,0.37,0]}><boxGeometry args={[1.1,0.68,0.48]}/><meshStandardMaterial color="#8b7258" roughness={0.85}/></mesh>
    <mesh position={[0,0.45,0.72]}><boxGeometry args={[0.44,0.82,0.1]}/><meshStandardMaterial color="#6d7375" roughness={0.9}/></mesh>
    <mesh position={[0,0.38,-0.68]}><boxGeometry args={[0.48,0.08,0.48]}/><meshStandardMaterial color="#777f80" roughness={0.8}/></mesh>
  </group>;
}
function BathFixtures({x,z}:{x:number;z:number}) {
  return <group position={[x,0,z]}>
    <mesh position={[-0.38,0.42,0]}><boxGeometry args={[0.58,0.82,0.48]}/><meshStandardMaterial color="#f0efeb" roughness={0.28}/></mesh>
    <mesh position={[0.42,0.23,0.12]}><cylinderGeometry args={[0.24,0.28,0.42,20]}/><meshStandardMaterial color="#f4f2ed" roughness={0.3}/></mesh>
    <mesh position={[0.42,0.46,0.12]}><cylinderGeometry args={[0.24,0.24,0.08,20]}/><meshStandardMaterial color="#e7e6e0" roughness={0.3}/></mesh>
  </group>;
}

function KitchenLayout({x,z}:{x:number;z:number}) {
  // Compact fitted kitchen sized for the traced ~3.7m x 1.6m room.
  return <group position={[x,0,z]} name="F1_KITCHEN_FITTED_FIXTURES">
    {/* Continuous lower cabinets and stone worktop along the north wall. */}
    <mesh position={[-0.08,0.46,-0.43]} castShadow><boxGeometry args={[3.15,0.88,0.56]}/><meshStandardMaterial color="#b7a58d" roughness={0.78}/></mesh>
    <mesh position={[-0.08,0.93,-0.43]}><boxGeometry args={[3.2,0.08,0.62]}/><meshStandardMaterial color="#d8d5cd" roughness={0.32}/></mesh>
    {[-1.42,-0.78,-0.14,0.5,1.14].map((cx)=><group key={cx} position={[cx,0.45,-0.135]}>
      <mesh><boxGeometry args={[0.6,0.78,0.018]}/><meshStandardMaterial color="#d5c8b5" roughness={0.72}/></mesh>
      <mesh position={[0,0.12,0.018]}><boxGeometry args={[0.08,0.025,0.025]}/><meshStandardMaterial color="#77736d" metalness={0.55}/></mesh>
    </group>)}
    {/* Stainless sink and curved mixer tap. */}
    <mesh position={[-0.98,0.985,-0.43]}><boxGeometry args={[0.62,0.025,0.38]}/><meshStandardMaterial color="#737d80" metalness={0.72} roughness={0.24}/></mesh>
    <mesh position={[-0.98,0.998,-0.43]}><boxGeometry args={[0.48,0.018,0.27]}/><meshStandardMaterial color="#343d40" metalness={0.55} roughness={0.3}/></mesh>
    <mesh position={[-0.98,1.12,-0.62]}><cylinderGeometry args={[0.025,0.025,0.22,12]}/><meshStandardMaterial color="#aeb8b9" metalness={0.8} roughness={0.2}/></mesh>
    <mesh position={[-0.98,1.23,-0.51]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[0.1,0.022,8,16,Math.PI]}/><meshStandardMaterial color="#aeb8b9" metalness={0.8} roughness={0.2}/></mesh>
    {/* Four-zone gas hob, burner rings, and control knobs. */}
    <mesh position={[0.18,0.99,-0.43]}><boxGeometry args={[0.76,0.025,0.48]}/><meshStandardMaterial color="#25292b" metalness={0.45} roughness={0.24}/></mesh>
    {[-0.14,0.14].flatMap(dx=>[-0.13,0.13].map(dz=><group key={dx+"-"+dz} position={[0.18+dx,1.012,-0.43+dz]}>
      <mesh><cylinderGeometry args={[0.095,0.095,0.012,24]}/><meshStandardMaterial color="#111416" metalness={0.55} roughness={0.28}/></mesh>
      <mesh position={[0,0.009,0]}><torusGeometry args={[0.06,0.012,6,20]}/><meshStandardMaterial color="#a9adae" metalness={0.72}/></mesh>
    </group>))}
    {/* Built-in oven front below the hob. */}
    <mesh position={[0.18,0.42,-0.135]}><boxGeometry args={[0.62,0.48,0.035]}/><meshStandardMaterial color="#30383b" metalness={0.42} roughness={0.3}/></mesh>
    <mesh position={[0.18,0.42,-0.112]}><boxGeometry args={[0.48,0.28,0.012]}/><meshStandardMaterial color="#171c1f" metalness={0.35} roughness={0.25}/></mesh>
    <mesh position={[0.18,0.68,-0.105]}><boxGeometry args={[0.42,0.025,0.025]}/><meshStandardMaterial color="#b9bec0" metalness={0.8}/></mesh>
    {[-0.02,0.18,0.38].map(cx=><mesh key={cx} position={[cx,0.72,-0.105]}><cylinderGeometry args={[0.035,0.035,0.025,12]}/><meshStandardMaterial color="#c4c8c8" metalness={0.75}/></mesh>)}
    {/* Wall-mounted extractor hood directly above the cooktop. */}
    <mesh position={[0.18,1.82,-0.55]}><boxGeometry args={[0.95,0.12,0.5]}/><meshStandardMaterial color="#c4c9c9" metalness={0.58} roughness={0.34}/></mesh>
    <mesh position={[0.18,1.52,-0.68]}><boxGeometry args={[0.42,0.52,0.16]}/><meshStandardMaterial color="#aeb5b6" metalness={0.48} roughness={0.38}/></mesh>
    {/* Upper cabinets and a tall refrigerator at the room end. */}
    <mesh position={[-0.92,1.72,-0.57]}><boxGeometry args={[1.25,0.62,0.36]}/><meshStandardMaterial color="#d2c6b4" roughness={0.75}/></mesh>
    <mesh position={[-0.92,1.72,-0.37]}><boxGeometry args={[1.18,0.54,0.018]}/><meshStandardMaterial color="#e0d7ca" roughness={0.7}/></mesh>
    <mesh position={[1.42,1.02,0.22]} castShadow><boxGeometry args={[0.62,2.02,0.62]}/><meshStandardMaterial color="#bfc6c6" metalness={0.22} roughness={0.36}/></mesh>
    <mesh position={[1.42,1.05,0.54]}><boxGeometry args={[0.48,0.82,0.018]}/><meshStandardMaterial color="#dce0df" metalness={0.18} roughness={0.3}/></mesh>
    <mesh position={[1.42,1.95,0.54]}><boxGeometry args={[0.48,0.72,0.018]}/><meshStandardMaterial color="#dce0df" metalness={0.18} roughness={0.3}/></mesh>
    <mesh position={[1.62,1.05,0.56]}><boxGeometry args={[0.018,0.38,0.035]}/><meshStandardMaterial color="#747d80" metalness={0.75}/></mesh>
  </group>;
}
\nexport default function FurnitureLayout({floorId,visible}:Props) {
  if(!visible) return null;
  const rooms=floorPlans[floorId].rooms;
  return <group name={floorId+"_FURNITURE_ESTIMATED"}>
    {rooms.map(room=>{
      const {x,z}=roomAnchor(room);
      if(room.name==="卧室") return <Bed key={room.id} x={x} z={z}/>;
      if(room.name==="客厅") return <Sofa key={room.id} x={x} z={z}/>;
      if(room.name==="餐厅") return <Table key={room.id} x={x} z={z} width={1.55} depth={0.82}/>;
      if(room.name==="茶室") return <Table key={room.id} x={x} z={z} width={0.86} depth={0.86}/>;
      if(room.name==="厨房") return <KitchenLayout key={room.id} x={x} z={z}/>;
      if(room.name==="书房") return <Desk key={room.id} x={x} z={z}/>;
      if(room.name==="衣帽间") return <mesh key={room.id} position={[x,0.95,z]}><boxGeometry args={[1.25,1.9,0.42]}/><meshStandardMaterial color="#9b8873" roughness={0.9}/></mesh>;
      if(room.name==="卫生间"||room.name==="公卫") return <BathFixtures key={room.id} x={x} z={z}/>;
      return null;
    })}
  </group>;
}
