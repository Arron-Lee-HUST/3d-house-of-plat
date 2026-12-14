import {floorPlans} from "../../data/floor-plans";
import type {FloorId} from "../../state/viewer-store";

interface Props { floorId:FloorId; visible:boolean; cutaway:boolean }

function Bed({x,z}:{x:number;z:number}) {
  return <group position={[x,0,z]}>
    <mesh position={[0,0.18,0]} castShadow><boxGeometry args={[1.65,0.28,2.05]}/><meshStandardMaterial color="#8b7869" roughness={0.9}/></mesh>
    <mesh position={[0,0.39,0.05]}><boxGeometry args={[1.58,0.16,1.9]}/><meshStandardMaterial color="#e8e2d8" roughness={1}/></mesh>
    <mesh position={[-0.42,0.51,-0.62]}><boxGeometry args={[0.58,0.12,0.42]}/><meshStandardMaterial color="#f6f2eb" roughness={1}/></mesh>
    <mesh position={[0.42,0.51,-0.62]}><boxGeometry args={[0.58,0.12,0.42]}/><meshStandardMaterial color="#f6f2eb" roughness={1}/></mesh>
    <mesh position={[0,0.55,-1.02]}><boxGeometry args={[1.72,0.95,0.12]}/><meshStandardMaterial color="#6c5d52" roughness={0.9}/></mesh>
  </group>;
}
function Sofa({x,z}:{x:number;z:number}) {
  return <group position={[x,0,z]}>
    <mesh position={[0,0.28,0]}><boxGeometry args={[2.15,0.42,0.82]}/><meshStandardMaterial color="#9b9b91" roughness={0.95}/></mesh>
    <mesh position={[0,0.62,-0.31]}><boxGeometry args={[2.15,0.62,0.2]}/><meshStandardMaterial color="#aaa99f" roughness={0.95}/></mesh>
    <mesh position={[-0.98,0.53,0]}><boxGeometry args={[0.2,0.68,0.86]}/><meshStandardMaterial color="#8c918b" roughness={0.95}/></mesh>
    <mesh position={[0.98,0.53,0]}><boxGeometry args={[0.2,0.68,0.86]}/><meshStandardMaterial color="#8c918b" roughness={0.95}/></mesh>
  </group>;
}
function Table({x,z,width=1.35,depth=0.78}:{x:number;z:number;width?:number;depth?:number}) {
  return <group position={[x,0,z]}>
    <mesh position={[0,0.72,0]}><boxGeometry args={[width,0.1,depth]}/><meshStandardMaterial color="#8b6d50" roughness={0.75}/></mesh>
    {[-1,1].flatMap(a=>[-1,1].map(b=><mesh key={a+"-"+b} position={[a*(width/2-0.08),0.35,b*(depth/2-0.08)]}><boxGeometry args={[0.09,0.7,0.09]}/><meshStandardMaterial color="#654f3d"/></mesh>))}
  </group>;
}
function Counter({x,z}:{x:number;z:number}) {
  return <group position={[x,0,z]}>
    <mesh position={[0,0.48,0]}><boxGeometry args={[2.2,0.92,0.62]}/><meshStandardMaterial color="#b9b7af" roughness={0.82}/></mesh>
    <mesh position={[0,0.97,0]}><boxGeometry args={[2.24,0.08,0.66]}/><meshStandardMaterial color="#777f80" roughness={0.55}/></mesh>
  </group>;
}
function Desk({x,z}:{x:number;z:number}) {
  return <group position={[x,0,z]}>
    <mesh position={[0,0.76,0]}><boxGeometry args={[1.35,0.1,0.68]}/><meshStandardMaterial color="#866b50" roughness={0.8}/></mesh>
    <mesh position={[0,0.37,0]}><boxGeometry args={[1.18,0.68,0.5]}/><meshStandardMaterial color="#8b7258" roughness={0.85}/></mesh>
    <mesh position={[0,0.45,0.78]}><boxGeometry args={[0.46,0.86,0.12]}/><meshStandardMaterial color="#6d7375" roughness={0.9}/></mesh>
  </group>;
}
function BathFixtures({x,z}:{x:number;z:number}) {
  return <group position={[x,0,z]}>
    <mesh position={[-0.38,0.42,0]}><boxGeometry args={[0.58,0.82,0.48]}/><meshStandardMaterial color="#f0efeb" roughness={0.28}/></mesh>
    <mesh position={[0.42,0.23,0.12]}><cylinderGeometry args={[0.24,0.28,0.42,20]}/><meshStandardMaterial color="#f4f2ed" roughness={0.3}/></mesh>
    <mesh position={[0.42,0.46,0.12]}><cylinderGeometry args={[0.24,0.24,0.08,20]}/><meshStandardMaterial color="#e7e6e0" roughness={0.3}/></mesh>
  </group>;
}
export default function FurnitureLayout({floorId,visible,cutaway}:Props) {
  if(!visible) return null;
  const rooms=floorPlans[floorId].rooms;
  return <group name={floorId+"_FURNITURE"}>
    {rooms.map(room=>{
      const {x,z}=room.center;
      if(room.name==="卧室") return <Bed key={room.id} x={x} z={z}/>;
      if(room.name==="客厅") return <Sofa key={room.id} x={x} z={z}/>;
      if(room.name==="餐厅") return <Table key={room.id} x={x} z={z} width={1.7} depth={0.88}/>;
      if(room.name==="茶室") return <Table key={room.id} x={x} z={z} width={0.9} depth={0.9}/>;
      if(room.name==="厨房") return <Counter key={room.id} x={x} z={z}/>;
      if(room.name==="书房") return <Desk key={room.id} x={x} z={z}/>;
      if(room.name==="衣帽间") return <mesh key={room.id} position={[x,0.95,z]}><boxGeometry args={[1.45,1.9,0.48]}/><meshStandardMaterial color="#9b8873" roughness={0.9}/></mesh>;
      if(room.name==="卫生间"||room.name==="公卫") return <BathFixtures key={room.id} x={x} z={z}/>;
      return null;
    })}
  </group>;
}
