import {useMemo} from "react";
import * as THREE from "three";

interface Props { visible:boolean; exploded:boolean }

function RoofRidge({start,end,radius=0.055}:{start:[number,number,number];end:[number,number,number];radius?:number}) {
  const a=new THREE.Vector3(...start),b=new THREE.Vector3(...end);
  const direction=b.clone().sub(a);
  const length=direction.length();
  const quaternion=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());
  return <mesh position={a.add(b).multiplyScalar(0.5)} quaternion={quaternion} castShadow name="ESTIMATED_ROOF_RIDGE_CAP">
    <cylinderGeometry args={[radius,radius,length,8]}/>
    <meshStandardMaterial color="#4d3c36" roughness={0.82}/>
  </mesh>;
}

/**
 * Simplified hipped roof mass traced from roof plan (PDF p.8) and elevations (pp.9-12).
 * The overall visualization envelope uses the larger 12.500m roof peak.
 * A local ridge is intentionally retained at 12.000m to express differing roof-zone heights shown across elevations.
 * This is still a simplified provisional mass, not a resolved set of intersecting roof planes.
 */
export default function RoofAssembly({visible,exploded}:Props) {
  const geometry=useMemo(()=>{
    const x0=-4.35,x1=7.45,z0=-0.42,z1=14.02;
    const cx=(x0+x1)/2,cz=(z0+z1)/2;
    const ridgeA=new THREE.Vector3(cx-1.8,12.5,cz);
    const ridgeB=new THREE.Vector3(cx+1.8,12.0,cz);
    const nw=new THREE.Vector3(x0,9.5,z0),ne=new THREE.Vector3(x1,9.5,z0);
    const se=new THREE.Vector3(x1,9.5,z1),sw=new THREE.Vector3(x0,9.5,z1);
    const vertices=[
      nw,ne,ridgeB, nw,ridgeB,ridgeA,
      sw,se,ridgeB, sw,ridgeB,ridgeA,
      nw,sw,ridgeA, ne,se,ridgeB,
    ].flatMap(v=>[v.x,v.y,v.z]);
    const g=new THREE.BufferGeometry();
    g.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
    g.computeVertexNormals();
    return g;
  },[]);
  if(!visible) return null;
  const yOffset=exploded?1.4:0;
  return (
    <group position={[0,yOffset,0]} name="ROOF_ASSEMBLY_ESTIMATED">
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial color="#66514b" roughness={0.88} side={THREE.DoubleSide}/>
      </mesh>
      <mesh position={[1.55,9.36,-0.42]}><boxGeometry args={[11.8,0.24,0.22]}/><meshStandardMaterial color="#4d4541" roughness={0.9}/></mesh>
      <mesh position={[1.55,9.36,14.02]}><boxGeometry args={[11.8,0.24,0.22]}/><meshStandardMaterial color="#4d4541" roughness={0.9}/></mesh>
      <mesh position={[-4.35,9.36,6.8]}><boxGeometry args={[0.22,0.24,14.4]}/><meshStandardMaterial color="#4d4541" roughness={0.9}/></mesh>
      <mesh position={[7.45,9.36,6.8]}><boxGeometry args={[0.22,0.24,14.4]}/><meshStandardMaterial color="#4d4541" roughness={0.9}/></mesh>
      {/* Ridge and hip caps clarify the roof silhouette; their paths remain ESTIMATED. */}
      <RoofRidge start={[-0.25,12.5,6.8]} end={[3.35,12.0,6.8]} radius={0.07}/>
      <RoofRidge start={[-4.35,9.5,-0.42]} end={[-0.25,12.5,6.8]} radius={0.05}/>
      <RoofRidge start={[7.45,9.5,-0.42]} end={[3.35,12.0,6.8]} radius={0.05}/>
      <RoofRidge start={[-4.35,9.5,14.02]} end={[-0.25,12.5,6.8]} radius={0.05}/>
      <RoofRidge start={[7.45,9.5,14.02]} end={[3.35,12.0,6.8]} radius={0.05}/>
    </group>
  );
}
