import {useMemo} from "react";
import * as THREE from "three";
import {surfaceTexture} from "./surface-textures";

interface Props { visible:boolean; exploded:boolean }
type Point3=[number,number,number];

function RoofFacet({vertices,name,color="#66514b"}:{vertices:[Point3,Point3,Point3];name:string;color?:string}) {
  const geometry=useMemo(()=>{
    const g=new THREE.BufferGeometry();
    g.setAttribute("position",new THREE.Float32BufferAttribute(vertices.flatMap(v=>v),3));
    g.setAttribute("uv",new THREE.Float32BufferAttribute(vertices.flatMap(v=>[v[0]*0.72,v[2]*0.72]),2));
    g.computeVertexNormals();
    return g;
  },[vertices]);
  return <mesh geometry={geometry} castShadow receiveShadow name={name}>
    <meshStandardMaterial color={color} map={surfaceTexture("roof")} bumpMap={surfaceTexture("roof")} bumpScale={0.045} roughness={0.9} side={THREE.DoubleSide}/>
  </mesh>;
}
function RoofEdge({start,end,radius=0.045,name}:{start:Point3;end:Point3;radius?:number;name:string}) {
  const a=new THREE.Vector3(...start),b=new THREE.Vector3(...end),d=b.clone().sub(a);
  return <mesh position={a.clone().add(b).multiplyScalar(0.5)} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize())} castShadow name={name}>
    <cylinderGeometry args={[radius,radius,d.length(),8]}/>
    <meshStandardMaterial color="#4d3c36" roughness={0.82} metalness={0.12}/>
  </mesh>;
}
/**
 * Roof plan (PDF p.8) is registered to axes 1-6 / A-F.
 * Elevations p.9-10 identify the 12.000m ridge family; elevations p.11-12
 * identify the orthogonal 12.500m ridge family. Eaves are 9.500m (p.13).
 * Individual junction vertices are traced from the raster and remain ESTIMATED.
 */
export default function RoofAssembly({visible,exploded}:Props) {
  if(!visible) return null;
  const lift=exploded?1.4:0;
  // Plan coordinates are in the same building frame as the floor-plan model:
  // x: 11.7m axis chain; z: 13.6m section baseline.
  const e=9.5, lowRidge=12.0, highRidge=12.5;
  const west=-4.35,east=7.35;
  const front=-0.3,rear=13.35;
  const midX=1.5,midZ=6.75;
  const northRidge:Point3=[midX,lowRidge,front];
  const northRidgeEnd:Point3=[midX,lowRidge,midZ];
  const crossRidgeA:Point3=[-0.75,highRidge,midZ];
  const crossRidgeB:Point3=[4.1,highRidge,midZ];
  const westFront:Point3=[west,e,front],eastFront:Point3=[east,e,front];
  const westRear:Point3=[west,e,rear],eastRear:Point3=[east,e,rear];
  const westMid:Point3=[west,e,midZ],eastMid:Point3=[east,e,midZ];
  const northWest:Point3=[west,e,front],northEast:Point3=[east,e,front];
  const highWest:Point3=[west,highRidge,midZ],highEast:Point3=[east,highRidge,midZ];
  return <group position={[0,lift,0]} name="ROOF_ASSEMBLY_DRAWING_REGISTERED_ESTIMATED">
    <group name="ROOF_UNDERLAY_AND_EAVE_SHADOW"><RoofEdge start={[west,e-0.12,front]} end={[east,e-0.12,front]} radius={0.11} name="FRONT_FASCIA_BOARD"/><RoofEdge start={[west,e-0.12,rear]} end={[east,e-0.12,rear]} radius={0.11} name="REAR_FASCIA_BOARD"/><RoofEdge start={[west,e-0.12,front]} end={[west,e-0.12,rear]} radius={0.11} name="WEST_FASCIA_BOARD"/><RoofEdge start={[east,e-0.12,front]} end={[east,e-0.12,rear]} radius={0.11} name="EAST_FASCIA_BOARD"/></group>
    <group name="ROOF_ZONE_NORTH_12M">
      <RoofFacet name="ROOF_NORTH_WEST_PLANE" vertices={[northWest,westMid,northRidgeEnd]}/>
      <RoofFacet name="ROOF_NORTH_WEST_FRONT_PLANE" vertices={[northWest,northRidgeEnd,northRidge]}/>
      <RoofFacet name="ROOF_NORTH_EAST_PLANE" vertices={[northEast,eastMid,northRidgeEnd]}/>
      <RoofFacet name="ROOF_NORTH_EAST_FRONT_PLANE" vertices={[northEast,northRidgeEnd,northRidge]}/>
      <RoofEdge start={northRidge} end={northRidgeEnd} radius={0.095} name="RIDGE_CAP_FAMILY_12_000M_ELEVATIONS_9_10"/><RoofEdge start={westMid} end={northRidgeEnd} radius={0.035} name="NORTH_WEST_ROOF_RIDGE_TRIM"/><RoofEdge start={eastMid} end={northRidgeEnd} radius={0.035} name="NORTH_EAST_ROOF_RIDGE_TRIM"/>
    </group>
    <group name="ROOF_ZONE_CROSS_12_5M">
      <RoofFacet color="#705a52" name="ROOF_CROSS_WEST_PLANE" vertices={[westMid,westRear,highWest]}/>
      <RoofFacet color="#705a52" name="ROOF_CROSS_WEST_RETURN" vertices={[westMid,highWest,crossRidgeA]}/>
      <RoofFacet color="#705a52" name="ROOF_CROSS_EAST_PLANE" vertices={[eastMid,eastRear,highEast]}/>
      <RoofFacet color="#705a52" name="ROOF_CROSS_EAST_RETURN" vertices={[eastMid,highEast,crossRidgeB]}/>
      <RoofEdge start={crossRidgeA} end={crossRidgeB} radius={0.095} name="RIDGE_CAP_FAMILY_12_500M_ELEVATIONS_11_12"/><RoofEdge start={westMid} end={highWest} radius={0.04} name="CROSS_ROOF_WEST_TILE_RIDGE"/><RoofEdge start={eastMid} end={highEast} radius={0.04} name="CROSS_ROOF_EAST_TILE_RIDGE"/>
    </group>
    <group name="ROOF_CLOSURE_WITH_OPEN_TERRACE_VOID">
      {/* The underside is a ceiling plane with a true cut-out above the southeast open-air drying terrace. */}
      <mesh position={[0,e-0.055,0]} rotation={[-Math.PI/2,0,0]} name="ROOF_UNDERSIDE_EXCLUDING_F3_OPEN_TERRACE">
        <shapeGeometry args={[(() => {
          const shape = new THREE.Shape();
          shape.moveTo(west,-front); shape.lineTo(east,-front); shape.lineTo(east,-rear); shape.lineTo(west,-rear); shape.closePath();
          const terraceVoid = new THREE.Path();
          const tx0=(768-655)/(100/3), tx1=(878-655)/(100/3);
          const tz0=(469-243)/(447/13.6), tz1=(630-243)/(447/13.6);
          terraceVoid.moveTo(tx0,-tz0); terraceVoid.lineTo(tx0,-tz1); terraceVoid.lineTo(tx1,-tz1); terraceVoid.lineTo(tx1,-tz0); terraceVoid.closePath();
          shape.holes.push(terraceVoid);
          return shape;
        })()]}/>
        <meshStandardMaterial color="#554842" map={surfaceTexture("roof")} roughness={0.9} side={THREE.DoubleSide}/>
      </mesh>
      {/* End gables close the exposed triangular roof ends beneath the ridge lines. */}
      <RoofFacet color="#75645b" name="ROOF_FRONT_GABLE_CLOSURE" vertices={[[west,e-0.055,front],[east,e-0.055,front],[midX,lowRidge,front]]}/>
      <RoofFacet color="#75645b" name="ROOF_REAR_GABLE_WEST_CLOSURE" vertices={[[west,e-0.055,rear],[midX,e-0.055,rear],[crossRidgeA[0],highRidge,rear]]}/>
      <RoofFacet color="#75645b" name="ROOF_REAR_GABLE_EAST_CLOSURE" vertices={[[midX,e-0.055,rear],[east,e-0.055,rear],[crossRidgeB[0],highRidge,rear]]}/>
    </group>
    <group name="ROOF_EAVES_AND_INTERSECTIONS">
      <RoofEdge start={westFront} end={westRear} radius={0.075} name="EAVE_WEST_9_500M"/>
      <RoofEdge start={eastFront} end={eastRear} name="EAVE_EAST_9_500M"/>
      <RoofEdge start={westFront} end={eastFront} name="EAVE_FRONT_9_500M"/>
      <RoofEdge start={westRear} end={eastRear} name="EAVE_REAR_9_500M"/>
      <RoofEdge start={westMid} end={crossRidgeA} name="HIP_OR_VALLEY_WEST_ESTIMATED"/>
      <RoofEdge start={eastMid} end={crossRidgeB} name="HIP_OR_VALLEY_EAST_ESTIMATED"/>
      <RoofEdge start={northRidgeEnd} end={crossRidgeA} name="RIDGE_JUNCTION_WEST_ESTIMATED"/>
      <RoofEdge start={northRidgeEnd} end={crossRidgeB} name="RIDGE_JUNCTION_EAST_ESTIMATED"/>
    </group>
  </group>;
}
