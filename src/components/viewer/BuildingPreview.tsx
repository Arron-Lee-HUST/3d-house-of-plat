import {useEffect, useMemo, useRef} from "react";
import {useThree} from "@react-three/fiber";
import {ContactShadows, Environment, Grid, OrbitControls} from "@react-three/drei";
import * as THREE from "three";
import type {OrbitControls as OrbitControlsImpl} from "three-stdlib";
import {floors} from "../../data/building";
import {useViewerStore} from "../../state/viewer-store";

const BASE:Record<string,number>={B1:-2.8,F1:0,F2:3.3,F3:6.3};
const SIZE={width:8.2,depth:7.2,height:2.65,wall:0.16};

function FloorMass({id,visible,exploded,cutaway}:{id:string;visible:boolean;exploded:boolean;cutaway:boolean}){
 const y=(BASE[id]??0)+(exploded?(id==="B1"?-2.1:id==="F1"?-0.6:id==="F2"?0.7:2):0);
 const {width,depth,height,wall}=SIZE;
 const material=useMemo(()=>new THREE.MeshStandardMaterial({color:id==="B1"?"#8b929b":"#e7e2d8",roughness:.82,transparent:cutaway,opacity:cutaway ? 0.24 : 1}),[id,cutaway]);
 if(!visible)return null;
 return <group position={[0,y,0]}>
  <mesh position={[0,-.08,0]} receiveShadow><boxGeometry args={[width,.16,depth]}/><meshStandardMaterial color={id==="B1"?"#707985":"#b9b1a4"} roughness={.9}/></mesh>
  <mesh position={[0,height/2,-depth/2+wall/2]} castShadow receiveShadow><boxGeometry args={[width,height,wall]}/><primitive object={material} attach="material"/></mesh>
  <mesh position={[-width/2+wall/2,height/2,0]} castShadow receiveShadow><boxGeometry args={[wall,height,depth]}/><primitive object={material} attach="material"/></mesh>
  <mesh position={[width/2-wall/2,height/2,0]} castShadow receiveShadow><boxGeometry args={[wall,height,depth]}/><primitive object={material} attach="material"/></mesh>
  <mesh position={[0,height/2,depth/2-wall/2]} castShadow receiveShadow><boxGeometry args={[width,height,wall]}/><meshStandardMaterial color={id==="B1"?"#8b929b":"#e7e2d8"} roughness={0.82} transparent={cutaway} opacity={cutaway ? 0.24 : 1}/></mesh>
  <mesh position={[0,height+.03,0]}><boxGeometry args={[width+.08,.08,depth+.08]}/><meshStandardMaterial color="#d4cfc6" roughness={.85}/></mesh>
  {id!=="B1"&&<mesh position={[0,1.25,depth/2+.01]}><boxGeometry args={[1.35,1.35,.06]}/><meshStandardMaterial color="#9bb7c5" metalness={.18} roughness={.2}/></mesh>}
 </group>;
}

function RoofPreview(){
 return <group position={[0,9.5,0]}>
  <mesh rotation={[0,0,Math.PI/4]} position={[0,.95,0]} castShadow><boxGeometry args={[8.7,.12,5.4]}/><meshStandardMaterial color="#554d49" roughness={.78}/></mesh>
  <mesh rotation={[0,0,-Math.PI/4]} position={[0,.95,0]} castShadow><boxGeometry args={[8.7,.12,5.4]}/><meshStandardMaterial color="#66564d" roughness={.78}/></mesh>
 </group>;
}

function CameraController(){
 const controls=useRef<OrbitControlsImpl>(null);
 const preset=useViewerStore(s=>s.cameraPreset);
 const autoRotate=useViewerStore(s=>s.autoRotate);
 const {camera}=useThree();
 useEffect(()=>{
  if(!controls.current)return;
  const target=new THREE.Vector3(0,4.2,0);
  const positions={default:new THREE.Vector3(13,11,15),front:new THREE.Vector3(0,5.2,17),side:new THREE.Vector3(17,5.2,0),top:new THREE.Vector3(0,22,.01)};
  camera.position.copy(positions[preset]);
  controls.current.target.copy(target);
  controls.current.update();
 },[camera,preset]);
 return <OrbitControls ref={controls} makeDefault autoRotate={autoRotate} autoRotateSpeed={.8} enableDamping dampingFactor={.08} minDistance={5} maxDistance={32} maxPolarAngle={Math.PI*.49}/>;
}

export default function BuildingPreview(){
 const visible=useViewerStore(s=>s.visibleFloors);
 const exploded=useViewerStore(s=>s.exploded);
 const cutaway=useViewerStore(s=>s.cutaway);
 return <>
  <color attach="background" args={["#e9edf0"]}/>
  <fog attach="fog" args={["#e9edf0",22,55]}/>
  <ambientLight intensity={.75}/>
  <directionalLight position={[8,15,9]} intensity={2.1} castShadow shadow-mapSize={[2048,2048]}/>
  <Environment preset="city"/>
  <group>{floors.map(f=><FloorMass key={f.id} id={f.id} visible={visible[f.id]} exploded={exploded} cutaway={cutaway}/>)}<RoofPreview/></group>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-3.05,0]} receiveShadow><planeGeometry args={[100,100]}/><meshStandardMaterial color="#dce2df" roughness={1}/></mesh>
  <Grid position={[0,-3.035,0]} args={[40,40]} cellSize={1} cellThickness={.5} cellColor="#aeb8c0" sectionSize={5} sectionColor="#87949f" fadeDistance={45} infiniteGrid/>
  <ContactShadows position={[0,-3.02,0]} opacity={.25} scale={25} blur={2.5} far={12}/>
  <CameraController/>
 </>;
}