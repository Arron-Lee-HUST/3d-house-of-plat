import {useMemo} from "react";
import {CLEAR_HEIGHT} from "../../data/grid";
import {interiorCards} from "../../data/facade";
import {floorPlans} from "../../data/floor-plans";
import type {FloorId} from "../../state/viewer-store";

interface Props { floorId: FloorId; cutaway?: boolean }

/**
 * 室内采光（P1-3）
 *
 * 原状：全场景 0 个室内光源，从室外看每一扇窗都是黑洞 —— 这是外立面真实感
 * 最伤的一处，比任何材质参数都明显。
 *
 * 做法分两层：
 *   1. 每个窗洞内侧一张暖色自发光"内景卡"（MeshBasicMaterial，不受光照影响，
 *      成本≈0）。这是让窗户"有内容"的主力。
 *   2. 每层 2 盏低强度点光源做整体补光。不做每间一盏 —— 点光源数量直接影响
 *      着色器开销，34 盏会把帧率打穿（项目目标 ≥45 FPS）。
 */
export default function InteriorLighting({floorId, cutaway = false}: Props) {
  const cards = useMemo(() => interiorCards(floorId), [floorId]);

  // 每层取两个补光点：房间包围盒沿进深三等分的两个位置
  const lights = useMemo(() => {
    const rooms = floorPlans[floorId]?.rooms ?? [];
    if (!rooms.length) return [];
    const xs = rooms.flatMap(r => r.polygon.map(p => p.x));
    const zs = rooms.flatMap(r => r.polygon.map(p => p.z));
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const z0 = Math.min(...zs), z1 = Math.max(...zs);
    const y = CLEAR_HEIGHT[floorId as keyof typeof CLEAR_HEIGHT] ?? CLEAR_HEIGHT.F1;
    return [z0 + (z1 - z0) / 3, z0 + (2 * (z1 - z0)) / 3].map((z, i) => ({id: i, x: cx, y, z}));
  }, [floorId]);

  return <group name={`${floorId}_INTERIOR_LIGHTING`}>
    {/* 内景卡：让窗洞不再是黑洞 */}
    {cards.map(card => (
      <mesh key={card.id} position={card.pos} rotation={[0, card.rotY, 0]}
        name={card.id} visible={!cutaway}>
        <planeGeometry args={card.size}/>
        <meshBasicMaterial color="#cbb491" opacity={0.92} transparent toneMapped={false}/>
      </mesh>
    ))}

    {/* 每层 2 盏低强度补光，不投影（阴影仍由主方向光负责） */}
    {!cutaway && lights.map(l => (
      <pointLight key={l.id} position={[l.x, l.y - 0.35, l.z]}
        intensity={6} distance={9} decay={2} color="#ffe8c8" castShadow={false}/>
    ))}
  </group>;
}