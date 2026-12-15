import * as THREE from "three";
import {surfaceTexture} from "./surface-textures";

interface Props { visible:boolean; exploded?:boolean }

const stone="#d9d0c2";
const shadow="#b7aa98";
const glass="#9fb7bf";

function Pilaster({x,z,side=false}:{x:number;z:number;side?:boolean}) {
  const shaft=[0.28,8.95,0.34] as const;
  const base=[0.48,0.28,0.5] as const;
  const cap=[0.48,0.24,0.5] as const;
  return <group position={[x,0,z]} rotation={[0,side?Math.PI/2:0,0]} name="ESTIMATED_PILASTER">
    <mesh position={[0,shaft[1]/2+0.28,0]} castShadow receiveShadow><boxGeometry args={shaft}/><meshStandardMaterial color={stone} map={surfaceTexture("stone")} bumpMap={surfaceTexture("stone")} bumpScale={0.018} roughness={0.88}/></mesh>
    <mesh position={[0,0.16,0]} castShadow><boxGeometry args={base}/><meshStandardMaterial color={shadow} map={surfaceTexture("stone")} bumpMap={surfaceTexture("stone")} bumpScale={0.016} roughness={0.9}/></mesh>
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
    <mesh position={[0,0,0]}><boxGeometry args={[width-rail*2,height-rail*2,0.035]}/><meshPhysicalMaterial color={glass} roughness={0.12} metalness={0.08} transparent opacity={0.3} transmission={0.72} thickness={0.025} clearcoat={1}/></mesh>
    <mesh position={[0,height/2-rail/2,0]}><boxGeometry args={[width,rail,depth]}/><meshStandardMaterial color={stone} map={surfaceTexture("stone")} roughness={0.84}/></mesh>
    <mesh position={[0,-height/2+rail/2,0]}><boxGeometry args={[width,rail,depth]}/><meshStandardMaterial color={stone}/></mesh>
    {[-width/2+rail/2,width/2-rail/2].map(x=><mesh key={x} position={[x,0,0]}><boxGeometry args={[rail,height,depth]}/><meshStandardMaterial color={stone}/></mesh>)}
    <mesh position={[0,0,depth/2]}><boxGeometry args={[0.055,height-rail*2,depth*0.65]}/><meshStandardMaterial color={shadow}/></mesh>
    <mesh position={[0,0,depth/2]}><boxGeometry args={[width-rail*2,0.055,depth*0.65]}/><meshStandardMaterial color={shadow}/></mesh>
  </group>;
}

const levels=[1.85,5.0,7.85];

function EntranceDoor({x=1.0,z=-0.16}:{x?:number;z?:number}) {
  return <group position={[x,0,z]} name="FRONT_MAIN_ENTRANCE_SOLID_METAL_DOOR">
    {/* Solid double-leaf metal security door; no glazing in either leaf. */}
    {[-0.405,0.405].map((xi,i)=><group key={xi} position={[xi,1.16,0.075]}>
      <mesh castShadow receiveShadow><boxGeometry args={[0.78,2.12,0.075]}/><meshPhysicalMaterial color="#343b40" metalness={0.88} roughness={0.32} clearcoat={0.42}/></mesh>
      <mesh position={[0,0.38,0.041]}><boxGeometry args={[0.62,0.82,0.012]}/><meshStandardMaterial color="#454e53" metalness={0.82} roughness={0.38}/></mesh>
      <mesh position={[0,-0.48,0.041]}><boxGeometry args={[0.62,0.46,0.012]}/><meshStandardMaterial color="#454e53" metalness={0.82} roughness={0.38}/></mesh>
      <mesh position={[i===0?0.31:-0.31,0,0.065]}><boxGeometry args={[0.025,1.98,0.018]}/><meshStandardMaterial color="#9a8058" metalness={0.92} roughness={0.24}/></mesh>
    </group>)}
    {[-0.86,0,0.86].map(xi=><mesh key={"frame"+xi} position={[xi,1.16,0.12]}><boxGeometry args={[0.065,2.38,0.13]}/><meshStandardMaterial color="#777f82" metalness={0.82} roughness={0.3}/></mesh>)}
    <mesh position={[0,2.36,0.12]}><boxGeometry args={[1.84,0.12,0.16]}/><meshStandardMaterial color="#777f82" metalness={0.82} roughness={0.3}/></mesh>
    {[-0.12,0.12].map(xi=><mesh key={"handle"+xi} position={[xi,1.12,0.16]}><boxGeometry args={[0.035,0.32,0.045]}/><meshStandardMaterial color="#c6a66d" metalness={0.94} roughness={0.2}/></mesh>)}
    <mesh position={[0,0.025,0.18]}><boxGeometry args={[1.95,0.05,0.42]}/><meshStandardMaterial color="#a99b88" roughness={0.8}/></mesh>
  </group>;
}

function EntranceStairs({x=1.35,z=13.15}:{x?:number;z?:number}) {
  const steps = [
    {depth:0.42, height:0.09, offset:0.22},
    {depth:0.42, height:0.16, offset:0.64},
    {depth:0.42, height:0.23, offset:1.06},
  ];
  return <group position={[x,0,z+0.08]} name="FRONT_ENTRANCE_STEPS_ESTIMATED">
    <mesh position={[0,-0.025,0.02]} receiveShadow><boxGeometry args={[2.35,0.05,0.5]}/><meshStandardMaterial color="#b7afa2" map={surfaceTexture("stone")} roughness={0.9}/></mesh>
    {steps.map((step,index)=><mesh key={index} position={[0,-step.height/2,step.offset]} castShadow receiveShadow>
      <boxGeometry args={[2.15,step.height,step.depth]}/>
      <meshStandardMaterial color="#c9c1b4" map={surfaceTexture("stone")} bumpMap={surfaceTexture("stone")} bumpScale={0.012} roughness={0.92}/>
    </mesh>)}
  </group>;
}
function EntranceRightFullHeightTemperedGlazing({x=4.66,z=13.545}:{x?:number;z?:number}) {
  // Glass begins flush with the right edge of the entrance door and runs to the east corner pier.
  const width=4.78,height=6.3,rail=0.065,depth=0.075;
  return <group position={[x,height/2,z]} name="ENTRANCE_RIGHT_F1_F2_FULL_HEIGHT_TEMPERED_GLASS">
    <mesh><boxGeometry args={[width-rail*2,height-rail*2,0.035]}/><meshPhysicalMaterial color="#8fb8c5" roughness={0.1} metalness={0.08} transparent opacity={0.28} transmission={0.78} thickness={0.03} clearcoat={1}/></mesh>
    {[-width/2+rail/2,width/2-rail/2].map(xi=><mesh key={"v"+xi} position={[xi,0,0]}><boxGeometry args={[rail,height,depth]}/><meshStandardMaterial color="#68777d" metalness={0.82} roughness={0.28}/></mesh>)}
    {[-height/2+rail/2,height/2-rail/2].map(yi=><mesh key={"h"+yi} position={[0,yi,0]}><boxGeometry args={[width,rail,depth]}/><meshStandardMaterial color="#68777d" metalness={0.82} roughness={0.28}/></mesh>)}
    <mesh position={[0,0,0.018]}><boxGeometry args={[0.035,height-rail*2,0.045]}/><meshStandardMaterial color="#68777d" metalness={0.82} roughness={0.28}/></mesh>
  </group>;
}

function FrontGlazing({y=0.82}:{y?:number}) {
  const width=5.7,height=2.05;
  return <group position={[0,y,0.025]} name="FRONT_GLAZING_FINE_GRAINED_ESTIMATED">
    <mesh position={[0,height/2,0]}><boxGeometry args={[width,height,0.045]}/><meshPhysicalMaterial color="#8eb8c5" roughness={0.12} metalness={0.08} transparent opacity={0.3} transmission={0.74} thickness={0.025} clearcoat={1}/></mesh>
    {Array.from({length:7},(_,i)=>-width/2+i*width/6).map(x=><mesh key={x} position={[x,height/2,0.045]}><boxGeometry args={[0.055,height,0.09]}/><meshStandardMaterial color="#e0ded7" metalness={0.3} roughness={0.42}/></mesh>)}
    {[0.05,height/2,height-0.05].map(y0=><mesh key={y0} position={[0,y0,0.045]}><boxGeometry args={[width,0.055,0.09]}/><meshStandardMaterial color="#e0ded7" metalness={0.25} roughness={0.45}/></mesh>)}
    {[-1.9,-0.65,0.65,1.9].map(x=><mesh key={"reflection"+x} position={[x,height/2,0.078]} rotation={[0,0,-0.24]}><boxGeometry args={[0.22,height*0.78,0.008]}/><meshBasicMaterial color="#e7f3f5" transparent opacity={0.24}/></mesh>)}
  </group>;
}

/**
 * Facade relief and window divisions are visual estimates based on PDF elevations pp.9-12.
 * Four sides are represented; bay positions and dimensions require raster overlay verification.
 */
export default function FacadeDetails({visible,exploded=false}:Props) {
  if(!visible) return null;
  const yOffset=exploded?0.45:0;
  // Keep the facade frame visually restrained. The south/rear entrance is centered
  // near x=1.35, so no pilaster is placed in or directly opposite its clear opening.
  const frontX=[-4.05,4.55,7.05];
  const rearX=[-4.05,7.05];
  const sideZ=[0.45,6.65,13.05];
  const windowX=[-2.8,0.0,3.0,5.8];
  const windowZ=[2.0,5.0,8.0,11.2];
  return <group position={[0,yOffset,0]} name="FACADE_DETAILS_ESTIMATED">
    {frontX.map(x=><Pilaster key={"front-"+x} x={x} z={0.06}/>)}
    {rearX.map(x=><Pilaster key={"rear-"+x} x={x} z={13.58}/>)}
    {sideZ.map(z=><Pilaster key={"left-"+z} x={-4.28} z={z} side/>)}
    {sideZ.map(z=><Pilaster key={"right-"+z} x={7.38} z={z} side/>)}
    {[3.28,6.28,9.42].map(y=><group key={"front-course-"+y}>
      <BeltCourse start={new THREE.Vector3(-4.35,0,0.02)} end={new THREE.Vector3(7.45,0,0.02)} y={y}/>
      <BeltCourse start={new THREE.Vector3(-4.35,0,13.58)} end={new THREE.Vector3(7.45,0,13.58)} y={y}/>
      <BeltCourse start={new THREE.Vector3(-4.32,0,0.02)} end={new THREE.Vector3(-4.32,0,13.58)} y={y}/>
      <BeltCourse start={new THREE.Vector3(7.42,0,0.02)} end={new THREE.Vector3(7.42,0,13.58)} y={y}/>
    </group>)}
    {levels.map(y=>windowX.map(x=><WindowBay key={"front-"+x+"-"+y} position={[x,y,0.055]}/>))}
    <FrontGlazing y={0.82}/>
    <EntranceDoor x={1.35} z={13.15}/>
    <EntranceStairs x={1.35} z={13.15}/>
    {/* Ground-floor entrance is solid: remove the two adjacent rear-facade window bays. */}
    {levels.map(y=>windowX.filter(x=>!(x===0 && y===1.85) && !(x>=3 && y<6.3)).map(x=><WindowBay key={"rear-"+x+"-"+y} position={[x,y,13.545]}/>))}
    {/* Full-height tempered glazing is on the entrance facade, immediately to the right of the metal door. */}
    <EntranceRightFullHeightTemperedGlazing />
    {levels.map(y=>windowZ.map(z=><WindowBay key={"left-"+z+"-"+y} position={[-4.305,y,z]} rotation={Math.PI/2}/>))}
    {levels.map(y=>windowZ.filter(z=>!(z===8.0 && y>=6.3)).map(z=><WindowBay key={"right-"+z+"-"+y} position={[7.405,y,z]} rotation={Math.PI/2}/>))}
  </group>;
}
