import type {FloorId} from "../../state/viewer-store";

interface Props { floorId:FloorId; baseElevation:number; topElevation:number; visible:boolean; cutaway:boolean }
const FLOOR_STAIR:Record<FloorId,boolean>={B1:true,F1:true,F2:true,F3:true};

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
  const materialColor=floorId==="B1"?"#9da5a5":"#c7c2b8";
  return (
    <group name={floorId+"_STAIRCASE"}>
      {Array.from({length:stepsPerFlight},(_,i)=>{
        const stepHeight=(i+1)*rise;
        return <mesh key={"lower-"+i} position={[firstX,baseElevation+stepHeight/2,startZ+(i+0.5)*tread]} castShadow receiveShadow>
          <boxGeometry args={[width,stepHeight,tread]}/>
          <meshStandardMaterial color={materialColor} roughness={0.9} transparent={cutaway} opacity={cutaway?0.35:1}/>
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
    </group>
  );
}
