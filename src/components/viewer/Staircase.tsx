import * as THREE from "three";
import type {FloorId} from "../../state/viewer-store";
import {surfaceTexture} from "./surface-textures";

interface Props { floorId:FloorId; baseElevation:number; topElevation:number; visible:boolean; cutaway:boolean }
const FLOOR_STAIR:Record<FloorId,boolean>={B1:true,F1:true,F2:true,F3:true};

function Handrail({start,end,cutaway}:{start:THREE.Vector3;end:THREE.Vector3;cutaway:boolean}) {
  const delta=end.clone().sub(start);
  const quaternion=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.clone().normalize());
  return <group>
    <mesh position={start.clone().add(end).multiplyScalar(0.5)} quaternion={quaternion} castShadow>
      <cylinderGeometry args={[0.035,0.035,delta.length(),8]}/>
      <meshStandardMaterial color="#927d67" metalness={0.02} roughness={0.82} transparent={cutaway} opacity={cutaway?0.4:1}/>
    </mesh>
    {[0,1/3,2/3,1].map(t=>{
      const point=start.clone().lerp(end,t);
      return <mesh key={t} position={[point.x,point.y-0.48,point.z]}>
        <cylinderGeometry args={[0.022,0.022,0.96,6]}/>
        <meshStandardMaterial color="#b9ad9b" roughness={0.88} transparent={cutaway} opacity={cutaway?0.4:1}/>
      </mesh>;
    })}
  </group>;
}

export default function Staircase({floorId,baseElevation,topElevation,visible,cutaway}:Props) {
  if(!visible || !FLOOR_STAIR[floorId]) return null;
  const totalRise=topElevation-baseElevation;
  const stepsPerFlight=7;
  const rise=totalRise/(stepsPerFlight*2);
  const tread=0.18;
  const width=0.92;
  const startZ=4.25;
  const firstX=-3.25;
  const secondX=-2.05;
  const landingZ=startZ+stepsPerFlight*tread;
  const materialColor=floorId==="B1"?"#b8b9b3":"#e0d7ca";
  const railStart=baseElevation+0.18;
  const railTop=baseElevation+stepsPerFlight*rise+0.98;
  return <group name={floorId+"_STAIRCASE_ESTIMATED"}>
    {Array.from({length:stepsPerFlight},(_,i)=>{
      const stepHeight=(i+1)*rise;
      return <mesh key={"lower-"+i} position={[firstX,baseElevation+stepHeight/2,startZ+(i+0.5)*tread]} castShadow receiveShadow>
        <boxGeometry args={[width,stepHeight,tread]}/>
        <meshStandardMaterial color={materialColor} map={surfaceTexture("stair")} bumpMap={surfaceTexture("stair")} bumpScale={0.006} roughness={0.94} transparent={cutaway} opacity={cutaway?0.35:1}/>
      </mesh>;
    })}
    <mesh position={[(firstX+secondX)/2,baseElevation+totalRise/2,landingZ]} castShadow receiveShadow>
      <boxGeometry args={[width*2+0.28,0.16,width]}/>
      <meshStandardMaterial color={materialColor} roughness={0.9} transparent={cutaway} opacity={cutaway?0.35:1}/>
    </mesh>
    {Array.from({length:stepsPerFlight},(_,i)=>{
      const stepHeight=(stepsPerFlight+i+1)*rise;
      return <mesh key={"upper-"+i} position={[secondX,baseElevation+stepHeight/2,landingZ-(i+0.5)*tread]} castShadow receiveShadow>
        <boxGeometry args={[width,stepHeight,tread]}/>
        <meshStandardMaterial color={materialColor} roughness={0.9} transparent={cutaway} opacity={cutaway?0.35:1}/>
      </mesh>;
    })}
    {[-1,1].map(side=><group key={side}>
      <Handrail start={new THREE.Vector3(firstX+side*0.53,railStart,startZ)} end={new THREE.Vector3(firstX+side*0.53,railTop,landingZ)} cutaway={cutaway}/>
      <Handrail start={new THREE.Vector3(secondX+side*0.53,railTop,landingZ)} end={new THREE.Vector3(secondX+side*0.53,baseElevation+totalRise+0.98,landingZ-stepsPerFlight*tread)} cutaway={cutaway}/>
    </group>)}
  </group>;
}
