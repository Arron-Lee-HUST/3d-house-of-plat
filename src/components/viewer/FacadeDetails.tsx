import * as THREE from "three";

interface Props { visible:boolean; exploded?:boolean }

const stone="#d9d0c2";
const shadow="#b7aa98";
const glass="#9fb7bf";

function Pilaster({x,z,side=false}:{x:number;z:number;side?:boolean}) {
  const shaft=[0.28,8.95,0.34] as const;
  const base=[0.48,0.28,0.5] as const;
  const cap=[0.48,0.24,0.5] as const;
  return <group position={[x,0,z]} rotation={[0,side?Math.PI/2:0,0]} name="ESTIMATED_PILASTER">
    <mesh position={[0,shaft[1]/2+0.28,0]} castShadow receiveShadow><boxGeometry args={shaft}/><meshStandardMaterial color={stone} roughness={0.86}/></mesh>
    <mesh position={[0,0.16,0]} castShadow><boxGeometry args={base}/><meshStandardMaterial color={shadow} roughness={0.88}/></mesh>
    {[3.3,6.3,9.35].map((y)=><group key={y} position={[0,y,0]}>
      <mesh castShadow><boxGeometry args={cap}/><meshStandardMaterial color={shadow} roughness={0.86}/></mesh>
      <mesh position={[0,0.16,0]}><boxGeometry args={[0.38,0.08,0.4]}/><meshStandardMaterial color={stone} roughness={0.86}/></mesh>
    </group>)}
  </group>;
}

function BeltCourse({start,end,y}:{start:THREE.Vector3;end:THREE.Vector3;y:number}) {
  const delta=end.clone().sub(start);
  return <mesh position={start.clone().add(end).multiplyScalar(0.5).setY(y)} rotation={[0,-Math.atan2(delta.z,delta.x),0]} castShadow>
    <boxGeometry args={[delta.length(),0.14,0.32]}/><meshStandardMaterial color={shadow} roughness={0.86}/>
  </mesh>;
}

function WindowBay({position,rotation=0,width=1.42,height=1.38}:{position:[number,number,number];rotation?:number;width?:number;height?:number}) {
  const rail=0.075,depth=0.1;
  return <group position={position} rotation={[0,rotation,0]} name="ESTIMATED_FACADE_WINDOW_BAY">
    <mesh position={[0,0,0]}><boxGeometry args={[width-rail*2,height-rail*2,0.035]}/><meshStandardMaterial color={glass} roughness={0.28} metalness={0.08} transparent opacity={0.72}/></mesh>
    <mesh position={[0,height/2-rail/2,0]}><boxGeometry args={[width,rail,depth]}/><meshStandardMaterial color={stone}/></mesh>
    <mesh position={[0,-height/2+rail/2,0]}><boxGeometry args={[width,rail,depth]}/><meshStandardMaterial color={stone}/></mesh>
    {[-width/2+rail/2,width/2-rail/2].map(x=><mesh key={x} position={[x,0,0]}><boxGeometry args={[rail,height,depth]}/><meshStandardMaterial color={stone}/></mesh>)}
    <mesh position={[0,0,depth/2]}><boxGeometry args={[0.055,height-rail*2,depth*0.65]}/><meshStandardMaterial color={shadow}/></mesh>
    <mesh position={[0,0,depth/2]}><boxGeometry args={[width-rail*2,0.055,depth*0.65]}/><meshStandardMaterial color={shadow}/></mesh>
  </group>;
}

const levels=[1.85,5.0,7.85];
/**
 * Facade relief and window divisions are visual estimates based on PDF elevations pp.9-12.
 * Four sides are represented; bay positions and dimensions require raster overlay verification.
 */
export default function FacadeDetails({visible,exploded=false}:Props) {
  if(!visible) return null;
  const yOffset=exploded?0.45:0;
  const frontX=[-4.05,-1.65,1.25,4.55,7.05];
  const sideZ=[0.45,3.45,6.65,10.0,13.05];
  const windowX=[-2.8,0.0,3.0,5.8];
  const windowZ=[2.0,5.0,8.0,11.2];
  return <group position={[0,yOffset,0]} name="FACADE_DETAILS_ESTIMATED">
    {frontX.map(x=><Pilaster key={"front-"+x} x={x} z={0.06}/>)}
    {frontX.map(x=><Pilaster key={"rear-"+x} x={x} z={13.58}/>)}
    {sideZ.map(z=><Pilaster key={"left-"+z} x={-4.28} z={z} side/>)}
    {sideZ.map(z=><Pilaster key={"right-"+z} x={7.38} z={z} side/>)}
    {[3.28,6.28,9.42].map(y=><group key={"front-course-"+y}>
      <BeltCourse start={new THREE.Vector3(-4.35,0,0.02)} end={new THREE.Vector3(7.45,0,0.02)} y={y}/>
      <BeltCourse start={new THREE.Vector3(-4.35,0,13.58)} end={new THREE.Vector3(7.45,0,13.58)} y={y}/>
      <BeltCourse start={new THREE.Vector3(-4.32,0,0.02)} end={new THREE.Vector3(-4.32,0,13.58)} y={y}/>
      <BeltCourse start={new THREE.Vector3(7.42,0,0.02)} end={new THREE.Vector3(7.42,0,13.58)} y={y}/>
    </group>)}
    {levels.map(y=>windowX.map(x=><WindowBay key={"front-"+x+"-"+y} position={[x,y,0.055]}/>))}
    {levels.map(y=>windowX.map(x=><WindowBay key={"rear-"+x+"-"+y} position={[x,y,13.545]}/>))}
    {levels.map(y=>windowZ.map(z=><WindowBay key={"left-"+z+"-"+y} position={[-4.305,y,z]} rotation={Math.PI/2}/>))}
    {levels.map(y=>windowZ.map(z=><WindowBay key={"right-"+z+"-"+y} position={[7.405,y,z]} rotation={Math.PI/2}/>))}
  </group>;
}
