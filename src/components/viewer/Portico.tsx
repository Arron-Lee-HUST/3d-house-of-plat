import {useEffect, useMemo, useRef} from "react";
import * as THREE from "three";
import {surfaceTexture} from "./surface-textures";
import {PLINTH} from "../../data/grid";
import {porticoLayout, BALUSTER_HEIGHT, COLUMN_SIZE} from "../../data/facade";

interface Props { visible: boolean }

const STONE = "#ded6c8";
const STONE_SHADOW = "#b9ad9b";

/** 瓶式栏杆的旋转断面（古典 baluster）：一个 profile 复用到所有实例 */
function useBalusterGeometry() {
  return useMemo(() => {
    const pts: [number, number][] = [
      [0.052, 0.00], [0.050, 0.02], [0.062, 0.05], [0.068, 0.08],
      [0.052, 0.13], [0.040, 0.20], [0.038, 0.26], [0.052, 0.31],
      [0.066, 0.37], [0.062, 0.43], [0.044, 0.49], [0.034, 0.54],
      [0.036, 0.60], [0.048, 0.64], [0.056, 0.68], [0.056, BALUSTER_HEIGHT],
    ];
    const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 12);
    g.computeVertexNormals();
    return g;
  }, []);
}

/** 方柱：柱础 + 柱身 + 柱帽 */
function Column({x, z, height}: {x: number; z: number; height: number}) {
  const s = COLUMN_SIZE;
  return <group position={[x, 0, z]} name="PORCH_COLUMN">
    <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
      <boxGeometry args={[s, height, s]}/>
      <meshStandardMaterial color={STONE} map={surfaceTexture("stone")}
        bumpMap={surfaceTexture("stone")} bumpScale={0.016} roughness={0.84}/>
    </mesh>
    <mesh position={[0, 0.14, 0]} castShadow>
      <boxGeometry args={[s + 0.18, 0.28, s + 0.18]}/>
      <meshStandardMaterial color={STONE_SHADOW} roughness={0.86}/>
    </mesh>
    <mesh position={[0, height - 0.16, 0]} castShadow>
      <boxGeometry args={[s + 0.14, 0.24, s + 0.14]}/>
      <meshStandardMaterial color={STONE_SHADOW} roughness={0.86}/>
    </mesh>
  </group>;
}

/**
 * 入口柱廊 + 二层阳台 + 古典瓶式栏板（P0-4）
 *
 * 全部尺寸来自 porticoLayout()（由门廊前沿那条墙边派生），组件内无绝对建筑坐标。
 * 瓶式栏杆用 InstancedMesh：上百个瓶子只占 1 个 draw call。
 */
export default function Portico({visible}: Props) {
  const layout = useMemo(() => porticoLayout("F1"), []);
  const balusterGeo = useBalusterGeometry();
  const instRef = useRef<THREE.InstancedMesh>(null);

  const balusters = layout?.balusters ?? [];
  const balusterBase = (layout?.level ?? 0) + 0.06;

  useEffect(() => {
    const mesh = instRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    balusters.forEach((p, i) => {
      dummy.position.set(p.x, balusterBase, p.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = balusters.length;
    mesh.computeBoundingSphere();
  }, [balusters, balusterBase]);

  if (!visible || !layout) return null;

  const {porchZ, innerZ, x0, x1, level, slabThickness, columns, rails, handrailTop} = layout;
  const slabDepth = porchZ - innerZ;
  const slabWidth = x1 - x0;

  const railBars = rails.map(r => {
    const dx = r.to.x - r.from.x, dz = r.to.z - r.from.z;
    return {
      id: r.id,
      cx: (r.from.x + r.to.x) / 2,
      cz: (r.from.z + r.to.z) / 2,
      len: Math.hypot(dx, dz),
      angle: -Math.atan2(dz, dx),
    };
  });

  return <group name="ENTRANCE_PORTICO">
    {/* 柱廊：台基顶 → 二层楼面 */}
    {columns.map(c => <Column key={c.id} x={c.x} z={c.z} height={level}/>)}

    {/* 阳台板 */}
    <mesh position={[(x0 + x1) / 2, level - slabThickness / 2, innerZ + slabDepth / 2]}
      castShadow receiveShadow name="BALCONY_SLAB">
      <boxGeometry args={[slabWidth, slabThickness, slabDepth]}/>
      <meshStandardMaterial color={STONE} map={surfaceTexture("stone")}
        bumpMap={surfaceTexture("stone")} bumpScale={0.014} roughness={0.86}/>
    </mesh>
    {/* 板底线脚：挑出 60mm，形成阳台底阴影 */}
    <mesh position={[(x0 + x1) / 2, level - slabThickness - 0.05, innerZ + slabDepth / 2]}
      castShadow name="BALCONY_SOFFIT_MOULDING">
      <boxGeometry args={[slabWidth + 0.12, 0.10, slabDepth + 0.12]}/>
      <meshStandardMaterial color={STONE_SHADOW} roughness={0.88}/>
    </mesh>

    {/* 下枋 + 扶手 */}
    {railBars.map(b => <group key={b.id}>
      <mesh position={[b.cx, balusterBase - 0.03, b.cz]} rotation={[0, b.angle, 0]} castShadow>
        <boxGeometry args={[b.len, 0.10, 0.16]}/>
        <meshStandardMaterial color={STONE} roughness={0.8}/>
      </mesh>
      <mesh position={[b.cx, handrailTop - 0.05, b.cz]} rotation={[0, b.angle, 0]} castShadow>
        <boxGeometry args={[b.len + 0.06, 0.10, 0.20]}/>
        <meshStandardMaterial color={STONE} roughness={0.72}/>
      </mesh>
    </group>)}

    {/* 瓶式栏杆（实例化） */}
    <instancedMesh ref={instRef} args={[balusterGeo, undefined, balusters.length]}
      name="BALUSTER_INSTANCES" castShadow receiveShadow>
      <meshStandardMaterial color="#efece5" roughness={0.66}/>
    </instancedMesh>

    {/* 四角望柱 */}
    {[[x0, porchZ], [x1, porchZ], [x0, innerZ], [x1, innerZ]].map(([px, pz], i) => (
      <mesh key={"newel" + i} position={[px, balusterBase + 0.42, pz]} castShadow>
        <boxGeometry args={[0.20, 0.92, 0.20]}/>
        <meshStandardMaterial color={STONE} roughness={0.8}/>
      </mesh>
    ))}

    {/* 柱脚散水 */}
    {columns.map(c => <mesh key={c.id + "-plinth"} position={[c.x, PLINTH.bottom + 0.05, c.z]} receiveShadow>
      <boxGeometry args={[COLUMN_SIZE + 0.30, 0.10, COLUMN_SIZE + 0.30]}/>
      <meshStandardMaterial color="#b3aa9c" map={surfaceTexture("stone")} roughness={0.92}/>
    </mesh>)}
  </group>;
}