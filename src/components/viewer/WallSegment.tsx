import type {PlanOpening, PlanPoint} from "../../data/floor-plans";
import {surfaceTexture} from "./surface-textures";

interface Props {
  id: string;
  start: PlanPoint;
  end: PlanPoint;
  height: number;
  thickness: number;
  openings: PlanOpening[];
  color: string;
  cutaway: boolean;
}

export default function WallSegment({id,start,end,height,thickness,openings,color,cutaway}:Props) {
  const dx=end.x-start.x;
  const dz=end.z-start.z;
  const length=Math.hypot(dx,dz);
  if(length<0.05) return null;
  const angle=-Math.atan2(dz,dx);
  const midpoint=[(start.x+end.x)/2,0,(start.z+end.z)/2] as [number,number,number];
  const attached=openings.map((opening)=>{
    const ox=opening.center.x-start.x;
    const oz=opening.center.z-start.z;
    const t=(ox*dx+oz*dz)/(length*length);
    const distance=Math.abs(ox*dz-oz*dx)/length;
    return {...opening,t:t*length,distance};
  }).filter((opening)=>opening.distance<0.2 && opening.t>=0 && opening.t<=length && opening.width<length*0.92)
    .sort((a,b)=>a.t-b.t);
  const pieces:{key:string;from:number;to:number;bottom:number;top:number}[]=[];
  let cursor=0;
  attached.forEach((opening)=>{
    const left=Math.max(cursor,opening.t-opening.width/2);
    const right=Math.min(length,opening.t+opening.width/2);
    if(left>cursor+0.01) pieces.push({key:id+"-side-"+pieces.length,from:cursor,to:left,bottom:0,top:height});
    if(opening.sillHeight>0.02) pieces.push({key:opening.id+"-sill",from:left,to:right,bottom:0,top:opening.sillHeight});
    const lintelBottom=opening.sillHeight+opening.height;
    if(lintelBottom<height-0.02) pieces.push({key:opening.id+"-lintel",from:left,to:right,bottom:lintelBottom,top:height});
    cursor=Math.max(cursor,right);
  });
  if(cursor<length-0.01) pieces.push({key:id+"-end",from:cursor,to:length,bottom:0,top:height});
  return (
    <group position={midpoint} rotation={[0,angle,0]} name={id}>
      {pieces.map((piece)=><mesh key={piece.key} position={[(piece.from+piece.to)/2-length/2,(piece.bottom+piece.top)/2,0]} castShadow receiveShadow>
        <boxGeometry args={[piece.to-piece.from,piece.top-piece.bottom,thickness]}/>
        <meshStandardMaterial color={color} map={surfaceTexture("plaster")} bumpMap={surfaceTexture("plaster")} bumpScale={0.012} roughness={0.92} transparent={cutaway} opacity={cutaway?0.3:1} depthWrite={!cutaway}/>
      </mesh>)}
      {attached.filter((opening)=>opening.kind==="window").map((opening)=>(
        <group key={opening.id} position={[opening.t-length/2,opening.sillHeight+opening.height/2,0]}>
          <mesh><boxGeometry args={[opening.width*0.94,opening.height*0.92,0.035]}/><meshPhysicalMaterial color="#8db9c5" roughness={0.22} metalness={0.08} transparent opacity={cutaway?0.16:0.48}/></mesh>
          <mesh position={[0,opening.height/2-0.025,0]}><boxGeometry args={[opening.width,0.05,thickness+0.025]}/><meshStandardMaterial color="#f0eee8"/></mesh>
          <mesh position={[0,-opening.height/2+0.025,0]}><boxGeometry args={[opening.width,0.05,thickness+0.025]}/><meshStandardMaterial color="#f0eee8"/></mesh>
          <mesh position={[-opening.width/2+0.025,0,0]}><boxGeometry args={[0.05,opening.height,thickness+0.025]}/><meshStandardMaterial color="#f0eee8"/></mesh>
          <mesh position={[opening.width/2-0.025,0,0]}><boxGeometry args={[0.05,opening.height,thickness+0.025]}/><meshStandardMaterial color="#f0eee8"/></mesh>
        </group>
      ))}
      {attached.filter((opening)=>opening.kind==="door").map((opening)=>(
        <group key={opening.id+"-leaf"} position={[opening.t-length/2,0,0.025]} name={opening.id+"_DOOR"}>
          <mesh position={[0,opening.height*0.49,0]} castShadow>
            <boxGeometry args={[opening.width*0.94,opening.height*0.96,0.055]}/>
            <meshStandardMaterial color="#76513a" roughness={0.48}/>
          </mesh>
          <mesh position={[opening.width*0.34,1.02,0.04]}>
            <sphereGeometry args={[0.045,12,12]}/>
            <meshStandardMaterial color="#c4a36b" metalness={0.78} roughness={0.2}/>
          </mesh>
          <mesh position={[0,opening.height-0.07,0]}>
            <boxGeometry args={[opening.width,0.07,thickness+0.035]}/>
            <meshStandardMaterial color="#e5ded2" roughness={0.62}/>
          </mesh>
          <mesh position={[-opening.width/2+0.035,opening.height/2,0]}>
            <boxGeometry args={[0.07,opening.height,thickness+0.035]}/>
            <meshStandardMaterial color="#e5ded2" roughness={0.62}/>
          </mesh>
          <mesh position={[opening.width/2-0.035,opening.height/2,0]}>
            <boxGeometry args={[0.07,opening.height,thickness+0.035]}/>
            <meshStandardMaterial color="#e5ded2" roughness={0.62}/>
          </mesh>
        </group>
      ))}
    </group>
  );
}
