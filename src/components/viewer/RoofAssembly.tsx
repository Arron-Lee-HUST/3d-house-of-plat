import {useMemo} from "react";
import * as THREE from "three";
import {surfaceTexture} from "./surface-textures";
import {ROOF} from "../../data/grid";
import {roofSpec, type P3} from "../../data/roof";

interface Props { visible: boolean; exploded: boolean }
type P = P3;

/**
 * 把凸多边形坡面挤出成**有厚度**的实体板。
 *
 * 旧版只支持 3 顶点单层面片；四坡顶的长边坡面是梯形，需要 n 边形：
 * 顶面扇形三角化 + 底面反绕 + n 个侧面（板厚断面）。
 */
export function polygonPrism(poly: P[], thickness: number) {
  const pos: number[] = [];
  const uv: number[] = [];
  const S = 0.72;                                     // 瓦片贴图尺度：1 tile ≈ 1.4 m
  const bot = poly.map(v => [v[0], v[1] - thickness, v[2]] as P);
  const push = (a: P, u: number, v: number) => { pos.push(a[0], a[1], a[2]); uv.push(u, v); };

  for (let i = 1; i < poly.length - 1; i++)
    for (const a of [poly[0], poly[i], poly[i + 1]]) push(a, a[0] * S, a[2] * S);
  for (let i = 1; i < poly.length - 1; i++)
    for (const a of [bot[0], bot[i + 1], bot[i]]) push(a, a[0] * S, a[2] * S);

  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const a2 = bot[i], b2 = bot[(i + 1) % poly.length];
    const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
    push(a, 0, 0); push(b, len * S, 0); push(b2, len * S, thickness * S);
    push(a, 0, 0); push(b2, len * S, thickness * S); push(a2, 0, thickness * S);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** 兼容旧的三顶点调用（verify-geometry 仍在用） */
export const prismGeometry = (tri: [P, P, P], thickness: number) => polygonPrism(tri, thickness);

function Facet({poly, name}: {poly: P[]; name: string}) {
  const geometry = useMemo(() => polygonPrism(poly, ROOF.thickness), [poly]);
  return <mesh geometry={geometry} castShadow receiveShadow name={name}>
    <meshStandardMaterial color="#5f4c46" map={surfaceTexture("roof")}
      bumpMap={surfaceTexture("roof")} bumpScale={0.04}
      roughness={0.9} metalness={0.02} side={THREE.DoubleSide}/>
  </mesh>;
}

/** 封檐板：檐口外侧的白色立板，形成真实檐口阴影线 */
function Fascia({a, b, name, elevation}: {a: [number, number]; b: [number, number]; name: string; elevation: number}) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const len = Math.hypot(dx, dz);
  if (len < 0.05) return null;
  return <mesh
    position={[(a[0] + b[0]) / 2, elevation - ROOF.thickness - ROOF.fasciaDrop / 2, (a[1] + b[1]) / 2]}
    rotation={[0, -Math.atan2(dz, dx), 0]}
    castShadow receiveShadow name={name}>
    <boxGeometry args={[len + ROOF.fasciaThickness, ROOF.fasciaDrop, ROOF.fasciaThickness]}/>
    <meshStandardMaterial color="#efece4" roughness={0.62} metalness={0.02}/>
  </mesh>;
}

/** 脊瓦：沿脊线挤出的梯形断面 */
function RidgeCap({start, end, name}: {start: P; end: P; name: string}) {
  const a = new THREE.Vector3(...start), b = new THREE.Vector3(...end);
  const d = b.clone().sub(a);
  if (d.length() < 0.05) return null;
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.clone().normalize());
  return <mesh position={a.clone().add(b).multiplyScalar(0.5)} quaternion={q} castShadow name={name}>
    <boxGeometry args={[0.26, 0.14, d.length()]}/>
    <meshStandardMaterial color="#47372f" roughness={0.8} metalness={0.05}/>
  </mesh>;
}

/** 斜脊压线 */
function TrimLine({start, end, name, radius = 0.045}: {start: P; end: P; name: string; radius?: number}) {
  const a = new THREE.Vector3(...start), b = new THREE.Vector3(...end), d = b.clone().sub(a);
  if (d.length() < 0.05) return null;
  return <mesh position={a.clone().add(b).multiplyScalar(0.5)}
    quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())}
    castShadow name={name}>
    <cylinderGeometry args={[radius, radius, d.length(), 8]}/>
    <meshStandardMaterial color="#4d3c36" roughness={0.82} metalness={0.12}/>
  </mesh>;
}

/**
 * 收边泛水 / 封檐板（缺口边缘）
 *
 * 屋面被露台缺口切开后，断口会露出 150mm 板厚断面。真实做法是在断口边缘包一道
 * 金属泛水：上面一条盖板压住卷材，下面一条滴水裙板把水甩离墙面。
 *
 * 边缘可能是斜的（同一坡面上不同 x 处标高不同），所以用"沿线 + 世界向上"构造正交基，
 * 而不是只绕 Y 旋转 —— 否则盖板两端会翘出屋面。
 */
function VergeFlashing({start, end, name}: {start: P; end: P; name: string}) {
  const a = new THREE.Vector3(...start), b = new THREE.Vector3(...end);
  const dir = b.clone().sub(a);
  const len = dir.length();
  if (len < 0.12) return null;

  const xAxis = dir.clone().normalize();
  const up = new THREE.Vector3(0, 1, 0);
  let zAxis = new THREE.Vector3().crossVectors(xAxis, up);
  if (zAxis.lengthSq() < 1e-8) zAxis.set(1, 0, 0);
  zAxis.normalize();
  const yAxis = new THREE.Vector3().crossVectors(zAxis, xAxis).normalize();
  const quat = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis));

  return <group position={a.clone().add(b).multiplyScalar(0.5)} quaternion={quat} name={name}>
    {/* 盖板：压在断口上，两侧各探出 0.11 */}
    <mesh position={[0, 0.022, 0]} castShadow receiveShadow>
      <boxGeometry args={[len, 0.05, 0.22]}/>
      <meshStandardMaterial color="#c8c5bb" metalness={0.58} roughness={0.42}/>
    </mesh>
    {/* 滴水裙板 */}
    <mesh position={[0, -0.085, 0]}>
      <boxGeometry args={[len, 0.17, 0.035]}/>
      <meshStandardMaterial color="#b8b5ab" metalness={0.55} roughness={0.48}/>
    </mesh>
    {/* 檐口翻边（压条） */}
    <mesh position={[0, 0.052, 0]}>
      <boxGeometry args={[len, 0.018, 0.06]}/>
      <meshStandardMaterial color="#d6d3c9" metalness={0.6} roughness={0.38}/>
    </mesh>
  </group>;
}

/**
 * 屋面（P0-5 重做 · 2026-12-15）
 *
 * 用户明确指令：
 *   1. 顶层是正常楼层，**屋顶就是屋顶，不是阁楼** → 檐口 9.500 直接起坡，无阁楼层
 *   2. **简化**：单一坡度 + 每块一道正脊（旧版两条互相垂直的脊 → "错乱"的来源）
 *   3. **只覆盖房间部分**：轮廓由 F3 房间派生；东南露天晾晒露台在房间之外 → 不覆盖
 *
 * 所有几何来自 data/roof.ts 的 roofSpec()，本组件不含任何建筑绝对坐标。
 */
export default function RoofAssembly({visible, exploded}: Props) {
  if (!visible) return null;

  const spec = useMemo(() => roofSpec(), []);
  const lift = exploded ? 1.4 : 0;

  return <group position={[0, lift, 0]} name="ROOF_ASSEMBLY">
    {spec.blocks.map(block => <group key={block.id} name={`ROOF_BLOCK_${block.id}`}>
      {block.facets.map(f => <Facet key={f.name} poly={f.poly} name={f.name}/>)}

      {block.eaves.map(e => <Fascia key={e.name} a={e.a} b={e.b} name={e.name} elevation={spec.eave}/>)}

      <RidgeCap start={block.ridgeStart} end={block.ridgeEnd} name={`RIDGE_CAP_${block.id}`}/>

      {block.hips.map(h => <TrimLine key={h.name} start={h.a} end={h.b} name={`${h.name}_TRIM`}/>)}

      {/* 缺口边缘收边泛水：断口不再裸露板厚断面 */}
      {block.notchEdges.map(n => <VergeFlashing key={n.name} start={n.a} end={n.b} name={n.name + "_FLASHING"}/>)}
    </group>)}
  </group>;
}