import * as THREE from "three";

interface Props { visible:boolean; exploded?:boolean }

const stone="#d9d0c2";
const shadow="#b7aa98";

function Pilaster({x,z,side=false}:{x:number;z:number;side?:boolean}) {
  const shaft=[0.28,8.95,0.34] as const;
  const base=[0.48,0.28,0.5] as const;
  const cap=[0.48,0.24,0.5] as const;
  return <group position={[x,0,z]} rotation={[0,side?Math.PI/2:0,0]} name="ESTIMATED_PILASTER">
    <mesh position={[0,shaft[1]/2+0.28,0]} castShadow receiveShadow>
      <boxGeometry args={shaft}/><meshStandardMaterial color={stone} roughness={0.86}/>
    </mesh>
    <mesh position={[0,0.16,0]} castShadow>
      <boxGeometry args={base}/><meshStandardMaterial color={shadow} roughness={0.88}/>
    </mesh>
    {[3.3,6.3,9.35].map((y)=> <group key={y} position={[0,y,0]}>
      <mesh castShadow><boxGeometry args={cap}/><meshStandardMaterial color={shadow} roughness={0.86}/></mesh>
      <mesh position={[0,0.16,0]}><boxGeometry args={[0.38,0.08,0.4]}/><meshStandardMaterial color={stone} roughness={0.86}/></mesh>
    </group>)}
  </group>;
}

function BeltCourse({start,end,y}:{start:THREE.Vector3;end:THREE.Vector3;y:number}) {
  const delta=end.clone().sub(start);
  const length=delta.length();
  return <mesh position={start.clone().add(end).multiplyScalar(0.5).setY(y)} rotation={[0,-Math.atan2(delta.z,delta.x),0]} castShadow>
    <boxGeometry args={[length,0.14,0.32]}/><meshStandardMaterial color={shadow} roughness={0.86}/>
  </mesh>;
}

/**
 * Low-detail facade relief based on the front (PDF p.9) and side elevation (PDF p.11).
 * Column spacing and section sizes are visual estimates, not dimensioned construction data.
 */
export default function FacadeDetails({visible,exploded=false}:Props) {
  if(!visible) return null;
  const yOffset=exploded?0.45:0;
  const frontX=[-4.05,-1.65,1.25,4.55,7.05];
  const sideZ=[0.45,3.45,6.65,10.0,13.05];
  return <group position={[0,yOffset,0]} name="FACADE_DETAILS_ESTIMATED">
    {frontX.map((x)=><Pilaster key={"front-"+x} x={x} z={0.06}/>)}
    {sideZ.map((z)=><Pilaster key={"side-"+z} x={-4.28} z={z} side/>)}
    <BeltCourse start={new THREE.Vector3(-4.35,0,0.02)} end={new THREE.Vector3(7.45,0,0.02)} y={3.28}/>
    <BeltCourse start={new THREE.Vector3(-4.35,0,0.02)} end={new THREE.Vector3(7.45,0,0.02)} y={6.28}/>
    <BeltCourse start={new THREE.Vector3(-4.35,0,0.02)} end={new THREE.Vector3(7.45,0,0.02)} y={9.42}/>
    <BeltCourse start={new THREE.Vector3(-4.32,0,0.02)} end={new THREE.Vector3(-4.32,0,13.5)} y={3.28}/>
    <BeltCourse start={new THREE.Vector3(-4.32,0,0.02)} end={new THREE.Vector3(-4.32,0,13.5)} y={6.28}/>
    <BeltCourse start={new THREE.Vector3(-4.32,0,0.02)} end={new THREE.Vector3(-4.32,0,13.5)} y={9.42}/>
  </group>;
}
