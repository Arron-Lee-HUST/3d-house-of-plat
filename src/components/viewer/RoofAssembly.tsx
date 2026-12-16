import {useMemo} from "react";
import * as THREE from "three";
import {surfaceTexture} from "./surface-textures";
import {ROOF} from "../../data/grid";

interface Props { visible:boolean; exploded:boolean }
type P = [number, number, number];

/**
 * 把单个坡面做成**有厚度**的实体板（P0-5）。
 * 原实现是 3 顶点单层面片，从下方仰视必然是一张纸；出檐后需要看到檩下口和封檐板。
 */
export function prismGeometry(top: [P, P, P], thickness: number) {
  const pos: number[] = [];
  const uv: number[] = [];
  const push = (a: P, u: number, v: number) => { pos.push(a[0], a[1], a[2]); uv.push(u, v); };
  const bot = top.map(v => [v[0], v[1] - thickness, v[2]] as P) as [P, P, P];
  const S = 0.72;                               // 瓦片贴图尺度：1 tile ≈ 1.4m

  // 上表面
  for (const v of top) push(v, v[0] * S, v[2] * S);
  // 下表面（檐底/天花侧，绕向相反）
  for (const v of [bot[0], bot[2], bot[1]]) push(v, v[0] * S, v[2] * S);
  // 三个侧面（板厚断面）
  for (let i = 0; i < 3; i++) {
    const a = top[i], b = top[(i + 1) % 3];
    const a2 = bot[i], b2 = bot[(i + 1) % 3];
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

function RoofFacet({vertices, name, color = "#5f4c46"}: {vertices:[P,P,P]; name:string; color?:string}) {
  const geometry = useMemo(() => prismGeometry(vertices, ROOF.thickness), [vertices]);
  return <mesh geometry={geometry} castShadow receiveShadow name={name}>
    <meshStandardMaterial color={color} map={surfaceTexture("roof")}
      bumpMap={surfaceTexture("roof")} bumpScale={0.04}
      roughness={0.9} metalness={0.02} side={THREE.DoubleSide}/>
  </mesh>;
}

/** 封檐板：檐口外侧的白色立板，形成真实檐口阴影线 */
function Fascia({start, end, name}: {start:[number,number]; end:[number,number]; name:string}) {
  const dx = end[0] - start[0], dz = end[1] - start[1];
  const len = Math.hypot(dx, dz);
  if (len < 0.05) return null;
  return <mesh
    position={[(start[0] + end[0]) / 2, ROOF.eave - ROOF.thickness - ROOF.fasciaDrop / 2, (start[1] + end[1]) / 2]}
    rotation={[0, -Math.atan2(dz, dx), 0]}
    castShadow receiveShadow name={name}>
    <boxGeometry args={[len + ROOF.fasciaThickness, ROOF.fasciaDrop, ROOF.fasciaThickness]}/>
    <meshStandardMaterial color="#efece4" roughness={0.62} metalness={0.02}/>
  </mesh>;
}

/** 脊瓦：沿脊线挤出的梯形断面（原来是圆柱） */
function RidgeCap({start, end, name, width = 0.26, height = 0.14}: {start:P; end:P; name:string; width?:number; height?:number}) {
  const a = new THREE.Vector3(...start), b = new THREE.Vector3(...end);
  const d = b.clone().sub(a);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.clone().normalize());
  return <mesh position={a.clone().add(b).multiplyScalar(0.5)} quaternion={q} castShadow name={name}>
    <boxGeometry args={[width, height, d.length()]}/>
    <meshStandardMaterial color="#47372f" roughness={0.8} metalness={0.05}/>
  </mesh>;
}

function TrimLine({start, end, radius = 0.04, name}: {start:P; end:P; radius?:number; name:string}) {
  const a = new THREE.Vector3(...start), b = new THREE.Vector3(...end), d = b.clone().sub(a);
  return <mesh position={a.clone().add(b).multiplyScalar(0.5)}
    quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0), d.clone().normalize())}
    castShadow name={name}>
    <cylinderGeometry args={[radius, radius, d.length(), 8]}/>
    <meshStandardMaterial color="#4d3c36" roughness={0.82} metalness={0.12}/>
  </mesh>;
}

/**
 * 屋面（P0-5）
 *
 * 图纸依据：第 8 页屋面平面 + 第 9~12 页立面 + 第 13 页剖面。
 *   檐口 9.500；①~⑥ 轴立面脊高 12.000；A–F 轴立面脊高 12.500（已确认为最高点）。
 *
 * 与原实现的差别：
 *   1. 屋面外扩 ROOF.overhang(0.75m) —— 原来屋面与墙外皮齐平，出檐≈0，体量感像一摞盒子。
 *   2. 每个坡面做成 150mm 厚的实体板 —— 原来是无厚度三角面片。
 *   3. 檐口加白色封檐板 —— 形成真实檐口阴影线。
 *   4. 屋脊改用梯形断面脊瓦 —— 原来是一根圆柱。
 *
 * 待做（本轮未含）：东南露台的"无顶"需要在坡面上真开洞（当前屋面几何仍覆盖露台，
 * 只有檐底板开了洞），需按露台轮廓裁剪坡面多边形。
 */
export default function RoofAssembly({visible, exploded}: Props) {
  if (!visible) return null;

  const lift = exploded ? 1.4 : 0;
  const e = ROOF.eave;
  const O = ROOF.overhang;

  // 墙面外皮（含 240 墙），再外扩出檐
  const west = -4.35 - O;
  const east = 7.35 + O;
  const front = -0.3 - O;
  const rear = 13.35 + O;
  const midX = 1.5, midZ = 6.75;
  const lowRidge = ROOF.ridgeLow, highRidge = ROOF.ridgeHigh;

  const northRidge: P = [midX, lowRidge, front];
  const northRidgeEnd: P = [midX, lowRidge, midZ];
  const crossRidgeA: P = [-0.75, highRidge, midZ];
  const crossRidgeB: P = [4.1, highRidge, midZ];

  const westFront: P = [west, e, front], eastFront: P = [east, e, front];
  const westRear: P = [west, e, rear], eastRear: P = [east, e, rear];
  const westMid: P = [west, e, midZ], eastMid: P = [east, e, midZ];
  const northWest: P = [west, e, front], northEast: P = [east, e, front];
  const highWest: P = [west, highRidge, midZ], highEast: P = [east, highRidge, midZ];

  return <group position={[0, lift, 0]} name="ROOF_ASSEMBLY">
    {/* 檐口封檐板：四面一圈，白色 */}
    <Fascia start={[west, front]} end={[east, front]} name="FASCIA_FRONT"/>
    <Fascia start={[west, rear]} end={[east, rear]} name="FASCIA_REAR"/>
    <Fascia start={[west, front]} end={[west, rear]} name="FASCIA_WEST"/>
    <Fascia start={[east, front]} end={[east, rear]} name="FASCIA_EAST"/>

    {/* 低脊族：前段（脊高 12.000） */}
    <group name="ROOF_ZONE_NORTH_12M">
      <RoofFacet name="ROOF_NORTH_WEST_PLANE" vertices={[northWest, westMid, northRidgeEnd]}/>
      <RoofFacet name="ROOF_NORTH_WEST_FRONT_PLANE" vertices={[northWest, northRidgeEnd, northRidge]}/>
      <RoofFacet name="ROOF_NORTH_EAST_PLANE" vertices={[northEast, eastMid, northRidgeEnd]}/>
      <RoofFacet name="ROOF_NORTH_EAST_FRONT_PLANE" vertices={[northEast, northRidgeEnd, northRidge]}/>
      <RidgeCap start={northRidge} end={northRidgeEnd} name="RIDGE_CAP_12_000"/>
      <TrimLine start={westMid} end={northRidgeEnd} name="NORTH_WEST_ROOF_HIP"/>
      <TrimLine start={eastMid} end={northRidgeEnd} name="NORTH_EAST_ROOF_HIP"/>
    </group>

    {/* 高脊族：后段（脊高 12.500） */}
    <group name="ROOF_ZONE_CROSS_12_5M">
      <RoofFacet color="#69544c" name="ROOF_CROSS_WEST_PLANE" vertices={[westMid, westRear, highWest]}/>
      <RoofFacet color="#69544c" name="ROOF_CROSS_WEST_RETURN" vertices={[westMid, highWest, crossRidgeA]}/>
      <RoofFacet color="#69544c" name="ROOF_CROSS_EAST_PLANE" vertices={[eastMid, eastRear, highEast]}/>
      <RoofFacet color="#69544c" name="ROOF_CROSS_EAST_RETURN" vertices={[eastMid, highEast, crossRidgeB]}/>
      <RidgeCap start={crossRidgeA} end={crossRidgeB} name="RIDGE_CAP_12_500"/>
      <TrimLine start={westMid} end={highWest} name="CROSS_ROOF_WEST_RIDGE"/>
      <TrimLine start={eastMid} end={highEast} name="CROSS_ROOF_EAST_RIDGE"/>
    </group>

    {/* 檐底与三层露台洞口（露台的"无顶"目前只体现在这张檐底板上） */}
    <group name="ROOF_CLOSURE_WITH_OPEN_TERRACE_VOID">
      <mesh position={[0, e - ROOF.thickness - 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}
        name="ROOF_UNDERSIDE_EXCLUDING_F3_OPEN_TERRACE">
        <shapeGeometry args={[(() => {
          const shape = new THREE.Shape();
          shape.moveTo(west, -front); shape.lineTo(east, -front);
          shape.lineTo(east, -rear); shape.lineTo(west, -rear); shape.closePath();
          const terraceVoid = new THREE.Path();
          const tx0 = (768 - 655) / (100 / 3), tx1 = (878 - 655) / (100 / 3);
          const tz0 = (469 - 243) / (447 / 13.6), tz1 = (630 - 243) / (447 / 13.6);
          terraceVoid.moveTo(tx0, -tz0); terraceVoid.lineTo(tx0, -tz1);
          terraceVoid.lineTo(tx1, -tz1); terraceVoid.lineTo(tx1, -tz0); terraceVoid.closePath();
          shape.holes.push(terraceVoid);
          return shape;
        })()]}/>
        <meshStandardMaterial color="#554842" map={surfaceTexture("roof")} roughness={0.9} side={THREE.DoubleSide}/>
      </mesh>

      {/* 山墙收头：用实体三角封板，替代原来的面片补洞 */}
      <RoofFacet color="#7a6960" name="ROOF_FRONT_GABLE_CLOSURE"
        vertices={[[west, e - ROOF.thickness, front], [east, e - ROOF.thickness, front], [midX, lowRidge, front]]}/>
      <RoofFacet color="#7a6960" name="ROOF_REAR_GABLE_WEST_CLOSURE"
        vertices={[[west, e - ROOF.thickness, rear], [midX, e - ROOF.thickness, rear], [crossRidgeA[0], highRidge, rear]]}/>
      <RoofFacet color="#7a6960" name="ROOF_REAR_GABLE_EAST_CLOSURE"
        vertices={[[midX, e - ROOF.thickness, rear], [east, e - ROOF.thickness, rear], [crossRidgeB[0], highRidge, rear]]}/>
    </group>

    {/* 檐口与斜脊交接 */}
    <group name="ROOF_EAVES_AND_INTERSECTIONS">
      <TrimLine start={westFront} end={westRear} name="EAVE_WEST_9_500M"/>
      <TrimLine start={eastFront} end={eastRear} name="EAVE_EAST_9_500M"/>
      <TrimLine start={westFront} end={eastFront} name="EAVE_FRONT_9_500M"/>
      <TrimLine start={westRear} end={eastRear} name="EAVE_REAR_9_500M"/>
      <TrimLine start={westMid} end={crossRidgeA} name="VALLEY_WEST"/>
      <TrimLine start={eastMid} end={crossRidgeB} name="VALLEY_EAST"/>
    </group>
  </group>;
}