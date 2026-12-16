import {useMemo} from "react";
import {surfaceTexture} from "./surface-textures";
import {LEVEL, PLINTH, WALL} from "../../data/grid";
import {facadePieces, outlineEdges, type FacadePiece} from "../../data/facade";
import {ENTRANCE_GLAZING} from "../../data/floor-plans";
import Portico from "./Portico";

interface Props { visible:boolean; exploded?:boolean }

const STONE = "#d9d0c2";
const SHADOW = "#b7aa98";

/* ── 由外轮廓派生入口定位（不再手填坐标） ─────────────────────────── */
/**
 * 入口在"z 最大"的那条墙边上（门廊外沿）。门、台阶、通高玻璃都由这条边算出来，
 * 轮廓一改它们自动跟着走。原来这些构件是写死的绝对坐标，通高玻璃甚至漂在墙外 1.77m。
 */
function entranceAnchor() {
  const edges = outlineEdges("F1");
  const porch = edges.reduce((best, e) =>
    Math.max(e.a.z, e.b.z) > Math.max(best.a.z, best.b.z) ? e : best, edges[0]);
  const porchZ = Math.max(porch.a.z, porch.b.z);
  // 主南墙：除门廊外 z 最大的那条边
  const main = edges
    .filter(e => e.id !== porch.id)
    .reduce((best, e) => (Math.max(e.a.z, e.b.z) > Math.max(best.a.z, best.b.z) ? e : best), edges[0]);
  const mainZ = Math.max(main.a.z, main.b.z);
  return {porch, porchZ, main, mainZ};
}

function EntranceDoor({x, z}:{x:number; z:number}) {
  const y0 = LEVEL.f1;
  return <group position={[x, y0, z]} name="FRONT_MAIN_ENTRANCE_SOLID_METAL_DOOR">
    {[-0.405, 0.405].map((xi,i)=><group key={xi} position={[xi,1.16,0]}>
      <mesh castShadow receiveShadow><boxGeometry args={[0.78,2.12,0.075]}/>
        <meshPhysicalMaterial color="#343b40" metalness={0.88} roughness={0.32} clearcoat={0.42}/></mesh>
      <mesh position={[0,0.38,0.041]}><boxGeometry args={[0.62,0.82,0.012]}/>
        <meshStandardMaterial color="#454e53" metalness={0.82} roughness={0.38}/></mesh>
      <mesh position={[0,-0.48,0.041]}><boxGeometry args={[0.62,0.46,0.012]}/>
        <meshStandardMaterial color="#454e53" metalness={0.82} roughness={0.38}/></mesh>
      <mesh position={[i===0?0.31:-0.31,0,0.065]}><boxGeometry args={[0.025,1.98,0.018]}/>
        <meshStandardMaterial color="#9a8058" metalness={0.92} roughness={0.24}/></mesh>
    </group>)}
    {[-0.86,0,0.86].map(xi=><mesh key={"f"+xi} position={[xi,1.16,0.04]}>
      <boxGeometry args={[0.065,2.38,0.13]}/>
      <meshStandardMaterial color="#777f82" metalness={0.82} roughness={0.3}/></mesh>)}
    <mesh position={[0,2.36,0.04]}><boxGeometry args={[1.84,0.12,0.16]}/>
      <meshStandardMaterial color="#777f82" metalness={0.82} roughness={0.3}/></mesh>
    {[-0.12,0.12].map(xi=><mesh key={"h"+xi} position={[xi,1.12,0.09]}>
      <boxGeometry args={[0.035,0.32,0.045]}/>
      <meshStandardMaterial color="#c6a66d" metalness={0.94} roughness={0.2}/></mesh>)}
  </group>;
}

/** 入口台阶：自室外地坪 −0.400 逐级上到 ±0.000（P0-6） */
function EntranceStairs({x, z}:{x:number; z:number}) {
  const risers = 3;
  const rise = (LEVEL.f1 - LEVEL.grade) / risers;
  const tread = 0.30;
  return <group position={[x, 0, z]} name="FRONT_ENTRANCE_STEPS">
    {Array.from({length: risers}, (_, i) => {
      const top = LEVEL.f1 - i * rise;
      const bottom = PLINTH.bottom;
      return <mesh key={i} position={[0, (top + bottom) / 2, 0.08 + (i + 0.5) * tread]} castShadow receiveShadow>
        <boxGeometry args={[2.15, top - bottom, tread + 0.02]}/>
        <meshStandardMaterial color="#bdb6a9" map={surfaceTexture("stone")}
          bumpMap={surfaceTexture("stone")} bumpScale={0.014} roughness={0.9}/>
      </mesh>;
    })}
  </group>;
}

/** 入口右侧通高钢化玻璃：贴主南墙外抹灰面，宽度取客厅外墙跨度 */
function FullHeightGlazing({x, z, width}:{x:number; z:number; width:number}) {
  const height = LEVEL.f3 - LEVEL.f1;     // 一、二层通高 6.3m
  const rail = 0.065, depth = 0.09;
  return <group position={[x, LEVEL.f1 + height / 2, z]} name="ENTRANCE_RIGHT_F1_F2_FULL_HEIGHT_TEMPERED_GLASS">
    <mesh><boxGeometry args={[width - rail * 2, height - rail * 2, 0.035]}/>
      <meshPhysicalMaterial color="#8fb8c5" roughness={0.1} metalness={0.08} transparent
        opacity={0.28} transmission={0.72} thickness={0.03} clearcoat={1}/></mesh>
    {[-width/2 + rail/2, width/2 - rail/2].map(xi=><mesh key={"v"+xi} position={[xi,0,0]}>
      <boxGeometry args={[rail,height,depth]}/>
      <meshStandardMaterial color="#3a4144" metalness={0.88} roughness={0.3}/></mesh>)}
    {[LEVEL.f2 - LEVEL.f1 - height/2, 0, height/2 - rail/2].map((yi,i)=><mesh key={"h"+i} position={[0,yi,0]}>
      <boxGeometry args={[width,rail,depth]}/>
      <meshStandardMaterial color="#3a4144" metalness={0.88} roughness={0.3}/></mesh>)}
    {/* 竖梃分格 */}
    {Array.from({length:3},(_,i)=>-width/2+(i+1)*width/4).map(xi=><mesh key={"m"+xi} position={[xi,0,0.02]}>
      <boxGeometry args={[0.05,height-rail*2,depth*0.7]}/>
      <meshStandardMaterial color="#3a4144" metalness={0.88} roughness={0.3}/></mesh>)}
  </group>;
}

function PieceMesh({piece}:{piece:FacadePiece}) {
  const [w, h, d] = piece.size;
  const common = {position: piece.pos, rotation: [0, piece.rotY, 0] as [number,number,number], castShadow: true, receiveShadow: true, name: piece.id};
  switch (piece.kind) {
    case "sill":
      return <mesh {...common}>
        <boxGeometry args={[w, h, d]}/>
        <meshStandardMaterial color={STONE} map={surfaceTexture("stone")}
          bumpMap={surfaceTexture("stone")} bumpScale={0.014} roughness={0.8}/>
      </mesh>;
    case "jamb":
    case "head":
      return <mesh {...common}>
        <boxGeometry args={[w, h, d]}/>
        <meshStandardMaterial color="#f0eee8" roughness={0.62}/>
      </mesh>;
    case "pilaster":
      return <group position={piece.pos} rotation={[0, piece.rotY, 0]} name={piece.id}>
        <mesh position={[0, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, h, d]}/>
          <meshStandardMaterial color={STONE} map={surfaceTexture("stone")}
            bumpMap={surfaceTexture("stone")} bumpScale={0.018} roughness={0.86}/>
        </mesh>
        {/* 柱础与柱帽 */}
        <mesh position={[0, -h/2 + 0.16, 0.02]} castShadow>
          <boxGeometry args={[w + 0.20, 0.32, d + 0.06]}/>
          <meshStandardMaterial color={SHADOW} roughness={0.86}/>
        </mesh>
        <mesh position={[0, h/2 - 0.18, 0.02]} castShadow>
          <boxGeometry args={[w + 0.16, 0.26, d + 0.05]}/>
          <meshStandardMaterial color={SHADOW} roughness={0.86}/>
        </mesh>
      </group>;
    case "course":
      return <mesh {...common}>
        <boxGeometry args={[w, h, d]}/>
        <meshStandardMaterial color={SHADOW} roughness={0.84}/>
      </mesh>;
    default:
      return null;
  }
}

/**
 * 立面（P0-2）
 *
 * 改造前后：
 *   之前 —— 48 樘装饰窗 + 11 处壁柱靠手填绝对坐标摆在外墙旁，其中 30 樘悬在建筑外
 *          （最远 1.77m）、18 樘被实心墙挡住；而真实墙洞只有 5 处。腰线是 4 条一圈的方盒。
 *   现在 —— 每个构件由 facadePieces() 从外墙折线派生，带 edgeId + offset，
 *          背面严格贴在外抹灰面上；窗套/窗台/过梁只出现在真实洞口上。
 */
export default function FacadeDetails({visible, exploded = false}: Props) {
  if (!visible) return null;
  const yOffset = exploded ? 0.45 : 0;

  const pieces = useMemo(() => [
    ...facadePieces("F1"),
    ...facadePieces("F2"),
    ...facadePieces("F3"),
  ], []);

  const anchor = useMemo(entranceAnchor, []);
  const entranceX = 1.35;
  const doorZ = anchor.porchZ + WALL.ext / 2 + 0.05;

  // 通高玻璃：与墙洞共用同一份 ENTRANCE_GLAZING 数据，贴主南墙外抹灰面
  const glassZ = ENTRANCE_GLAZING.z + WALL.ext / 2 + 0.04;

  return <group position={[0, yOffset, 0]} name="FACADE_DERIVED">
    {pieces.map(piece => <PieceMesh key={piece.id} piece={piece}/>)}

    <EntranceDoor x={entranceX} z={doorZ}/>
    <EntranceStairs x={entranceX} z={doorZ}/>
    <FullHeightGlazing x={ENTRANCE_GLAZING.x} z={glassZ} width={ENTRANCE_GLAZING.width}/>

    {/* 入口柱廊 + 二层阳台 + 古典瓶式栏板（P0-4） */}
    <Portico visible/>
  </group>;
}