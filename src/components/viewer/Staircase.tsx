import * as THREE from "three";
import type {FloorId} from "../../state/viewer-store";
import {surfaceTexture} from "./surface-textures";

interface Props { floorId:FloorId; baseElevation:number; topElevation:number; visible:boolean; cutaway:boolean }

/**
 * 哪些楼层需要画"从本层往上走"的那一跑楼梯
 *
 * 注意：楼梯画在**本层分组**里、baseElevation=0 从本层地面起算，所以
 *   F1 的这一跑 = 一层→二层
 *   F2 的这一跑 = 二层→三层     ← 需要，保留
 *   F3 的这一跑 = 三层→屋面     ← 不需要：屋面从檐口 9.500 直接起坡，上面没有阁楼/楼板。
 *      之前 F3 也是 true，最后一跑从 6.300 冲到 9.500（含扶手 0.92 再高 10.4），
 *      于是楼梯端头直接穿出屋面。见 verify-geometry 的"楼梯不穿屋面"校验。
 */
const FLOOR_STAIR:Record<FloorId,boolean>={B1:true,F1:true,F2:true,F3:false};
/** 供 verify-geometry 校验（顶层无上行楼梯 / 楼梯顶不高于檐口） */
export const floorStairFlags = FLOOR_STAIR;
/** 扶手比踏步顶面高出约 0.92m，校验"不穿屋面"时要把这段算进去 */
export const STAIR_HANDRAIL_RISE = 0.92;

/** 踏步参数：踏面 270mm，踢面 = 层高 / 级数（3.3m → 165mm，共 20 级两跑） */
const TREAD = 0.27;
const RISERS_PER_FLIGHT = 10;
const FLIGHT_W = 1.15;
const WELL_GAP = 0.15;      // 梯井宽

function Handrail({start,end,cutaway}:{start:THREE.Vector3;end:THREE.Vector3;cutaway:boolean}) {
  const delta=end.clone().sub(start);
  const quaternion=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.clone().normalize());
  return <group>
    <mesh position={start.clone().add(end).multiplyScalar(0.5)} quaternion={quaternion} castShadow>
      <cylinderGeometry args={[0.035,0.035,delta.length(),8]}/>
      <meshStandardMaterial color="#927d67" metalness={0.02} roughness={0.82} transparent={cutaway} opacity={cutaway?0.4:1}/>
    </mesh>
    {[0,1/4,1/2,3/4,1].map(t=>{
      const point=start.clone().lerp(end,t);
      return <mesh key={t} position={[point.x,point.y-0.46,point.z]}>
        <cylinderGeometry args={[0.02,0.02,0.92,6]}/>
        <meshStandardMaterial color="#b9ad9b" roughness={0.88} transparent={cutaway} opacity={cutaway?0.4:1}/>
      </mesh>;
    })}
  </group>;
}

/**
 * U 形双跑楼梯（P0-7）
 *
 * 原实现：7+7 级、踏面 180mm，在 3.30m 层高下踢面达 236mm（规范应 150–175mm），
 * 且梯段沿进深方向排布，2.77m 深的楼梯间放不下。
 * 现改为 10+10 级、踏面 270mm、踢面 165mm，梯段沿楼梯间长向（x）布置：
 *   第一跑 x −4.25 → −1.55（z 4.25..5.40），中间平台，第二跑折回（z 5.55..6.70）
 * 平面占用 3.85 × 2.45m，落在楼梯间 4.32 × 2.77m 内。
 */
export default function Staircase({floorId,baseElevation,topElevation,visible,cutaway}:Props) {
  if(!visible || !FLOOR_STAIR[floorId]) return null;

  const totalRise=topElevation-baseElevation;
  const riser=totalRise/(RISERS_PER_FLIGHT*2);
  const run=TREAD*RISERS_PER_FLIGHT;

  const x0=-4.25;                            // 梯段起点（西）
  const x1=x0+run;                           // 平台前缘
  const zA0=4.25, zA1=zA0+FLIGHT_W;          // 第一跑
  const zB0=zA1+WELL_GAP, zB1=zB0+FLIGHT_W;  // 第二跑
  const landingX1=x1+FLIGHT_W;               // 平台后缘
  const midY=baseElevation+RISERS_PER_FLIGHT*riser;

  const matColor=floorId==="B1"?"#b8b9b3":"#e0d7ca";
  const mat=(key:string)=>(
    <meshStandardMaterial key={key} color={matColor}
      map={surfaceTexture("stair")} bumpMap={surfaceTexture("stair")} bumpScale={0.006}
      roughness={0.94} transparent={cutaway} opacity={cutaway?0.35:1}/>
  );

  return <group name={floorId+"_STAIRCASE_U_TURN"}>
    {/* 第一跑：向 +x 上行 */}
    {Array.from({length:RISERS_PER_FLIGHT},(_,i)=>{
      const top=baseElevation+(i+1)*riser;
      const xc=x0+(i+0.5)*TREAD;
      return <mesh key={"a"+i} position={[xc,(top+baseElevation)/2,(zA0+zA1)/2]} castShadow receiveShadow>
        <boxGeometry args={[TREAD,top-baseElevation,FLIGHT_W]}/>{mat("a"+i)}
      </mesh>;
    })}

    {/* 中间平台（半层高，跨两跑宽度） */}
    <mesh position={[(x1+landingX1)/2,midY-0.08,(zA0+zB1)/2]} castShadow receiveShadow>
      <boxGeometry args={[landingX1-x1,0.16,zB1-zA0]}/>{mat("landing")}
    </mesh>

    {/* 第二跑：折回 −x 上到上层楼面 */}
    {Array.from({length:RISERS_PER_FLIGHT},(_,i)=>{
      const top=baseElevation+(RISERS_PER_FLIGHT+i+1)*riser;
      const xc=x1-(i+0.5)*TREAD;
      return <mesh key={"b"+i} position={[xc,(top+midY)/2,(zB0+zB1)/2]} castShadow receiveShadow>
        <boxGeometry args={[TREAD,top-midY,FLIGHT_W]}/>{mat("b"+i)}
      </mesh>;
    })}

    {/* 栏杆：两跑靠梯井一侧各一道，扶手高 900（室内） */}
    <Handrail cutaway={cutaway}
      start={new THREE.Vector3(x0,baseElevation+riser+0.9,zA1)}
      end={new THREE.Vector3(x1,midY+0.9,zA1)}/>
    <Handrail cutaway={cutaway}
      start={new THREE.Vector3(x1,midY+0.9,zB0)}
      end={new THREE.Vector3(x0,baseElevation+totalRise+0.9,zB0)}/>

    {/* 楼板洞口侧壁：让洞口有厚度，不再是一张无厚度的面 */}
    {[zA0-0.03,zB1+0.03].map(zz=>(
      <mesh key={"edge"+zz} position={[(x0+landingX1)/2,baseElevation+0.09,zz]}>
        <boxGeometry args={[landingX1-x0,0.18,0.05]}/>
        <meshStandardMaterial color="#b5aea2" roughness={0.9}/>
      </mesh>
    ))}
  </group>;
}