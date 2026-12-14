import {useMemo} from "react";
import * as THREE from "three";

interface Props { visible:boolean; exploded:boolean }
type Point3=[number,number,number];

function RoofFacet({vertices,name,color="#66514b"}:{vertices:[Point3,Point3,Point3];name:string;color?:string}) {
  const geometry=useMemo(()=>{
    const values=vertices.flatMap(v=>v);
    const g=new THREE.BufferGeometry();
    g.setAttribute("position",new THREE.Float32BufferAttribute(values,3));
    g.computeVertexNormals();
    return g;
  },[vertices]);
  return <mesh geometry={geometry} castShadow receiveShadow name={name}>
    <meshStandardMaterial color={color} roughness={0.88} side={THREE.DoubleSide}/>
  </mesh>;
}

function RoofRidge({start,end,radius=0.055,name="ESTIMATED_ROOF_EDGE"}:{start:Point3;end:Point3;radius?:number;name?:string}) {
  const a=new THREE.Vector3(...start),b=new THREE.Vector3(...end);
  const direction=b.clone().sub(a);
  const length=direction.length();
  const quaternion=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),direction.clone().normalize());
  return <mesh position={a.add(b).multiplyScalar(0.5)} quaternion={quaternion} castShadow name={name}>
    <cylinderGeometry args={[radius,radius,length,8]}/>
    <meshStandardMaterial color="#4d3c36" roughness={0.82}/>
  </mesh>;
}

/**
 * Roof planes are separated into named visual zones using the roof-plan/elevation envelope.
 * Their junctions are provisional tracing geometry (ESTIMATED), not a surveyed roof layout.
 */
export default function RoofAssembly({visible,exploded}:Props) {
  const yOffset=exploded?1.4:0;
  if(!visible) return null;
  const eave=9.5;
  const mainPeak=12.5;
  const secondaryPeak=12.0;
  const xWest=-4.35,xRidge=1.55,xEast=7.45;
  const zFront=-0.42,zRear=14.02,zWingStart=9.15;
  const frontWest:Point3=[xWest,eave,zFront],frontRidge:Point3=[xRidge,mainPeak,zFront],frontEast:Point3=[xEast,eave,zFront];
  const rearWest:Point3=[xWest,eave,zRear],rearRidge:Point3=[xRidge,mainPeak,zRear],rearEast:Point3=[xEast,eave,zRear];
  const wingRidgeFront:Point3=[xRidge,secondaryPeak,zWingStart],wingRidgeRear:Point3=[xRidge,secondaryPeak,zRear];
  const wingWest:Point3=[xWest,eave,zWingStart],wingEast:Point3=[xEast,eave,zWingStart];
  return <group position={[0,yOffset,0]} name="ROOF_ASSEMBLY_ESTIMATED">
    <group name="ROOF_ZONE_MAIN_GABLE">
      <RoofFacet name="ROOF_MAIN_WEST_SLOPE" vertices={[frontWest,rearWest,rearRidge]}/>
      <RoofFacet name="ROOF_MAIN_WEST_SLOPE_FRONT" vertices={[frontWest,rearRidge,frontRidge]}/>
      <RoofFacet name="ROOF_MAIN_EAST_SLOPE" vertices={[frontEast,rearEast,rearRidge]}/>
      <RoofFacet name="ROOF_MAIN_EAST_SLOPE_FRONT" vertices={[frontEast,rearRidge,frontRidge]}/>
      <RoofRidge start={frontRidge} end={rearRidge} radius={0.07} name="ROOF_MAIN_RIDGE_12_5M"/>
    </group>
    <group name="ROOF_ZONE_SECONDARY_REAR">
      <RoofFacet color="#705a52" name="ROOF_SECONDARY_WEST" vertices={[wingWest,rearWest,wingRidgeRear]}/>
      <RoofFacet color="#705a52" name="ROOF_SECONDARY_WEST_FRONT" vertices={[wingWest,wingRidgeRear,wingRidgeFront]}/>
      <RoofFacet color="#705a52" name="ROOF_SECONDARY_EAST" vertices={[wingEast,rearEast,wingRidgeRear]}/>
      <RoofFacet color="#705a52" name="ROOF_SECONDARY_EAST_FRONT" vertices={[wingEast,wingRidgeRear,wingRidgeFront]}/>
      <RoofRidge start={wingRidgeFront} end={wingRidgeRear} radius={0.055} name="ROOF_SECONDARY_RIDGE_12M"/>
    </group>
    <group name="ROOF_EAVES_AND_VALLEYS">
      {[[xWest,eave,zFront],[xEast,eave,zFront],[xWest,eave,zRear],[xEast,eave,zRear]] .map((p,i)=>{
        const q=i%2===0?[xWest,eave,zRear] as Point3:[xEast,eave,zRear] as Point3;
        return <RoofRidge key={i} start={p as Point3} end={q} radius={0.045} name="ROOF_EAVE_EDGE"/>;
      })}
      <RoofRidge start={[xWest,eave,zWingStart]} end={[xRidge,secondaryPeak,zWingStart]} radius={0.045} name="ROOF_VALLEY_ESTIMATED"/>
      <RoofRidge start={[xEast,eave,zWingStart]} end={[xRidge,secondaryPeak,zWingStart]} radius={0.045} name="ROOF_VALLEY_ESTIMATED"/>
      <RoofRidge start={[xRidge,mainPeak,zRear]} end={[xRidge,secondaryPeak,zWingStart]} radius={0.04} name="ROOF_RIDGE_TRANSITION_ESTIMATED"/>
    </group>
  </group>;
}
