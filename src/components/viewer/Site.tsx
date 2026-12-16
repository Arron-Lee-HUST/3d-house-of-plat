import {useEffect, useMemo, useRef} from "react";
import * as THREE from "three";
import {surfaceTexture} from "./surface-textures";
import {cachedWorldUVBox} from "./geometry";
import {siteSpec, GRADE, YARD_WALL, type Rect, type WallRun} from "../../data/site";

const GRASS = "#7f9668";
const GROUND_FAR = "#8d9c86";
const PAVING = "#b9b4a9";
const DECK_WOOD = "#8b6a49";
const WALL_FACE = "#e2dbcd";

/** 天空：渐变穹顶（替代纯色 + 浓雾，雾会吃掉檐口阴影） */
function SkyDome() {
  const uniforms = useMemo(() => ({
    top: {value: new THREE.Color("#7ea6cc")},
    bottom: {value: new THREE.Color("#dfe7ea")},
  }), []);
  return <mesh name="SKY_DOME" renderOrder={-1000}>
    <sphereGeometry args={[180, 24, 16]}/>
    <shaderMaterial
      side={THREE.BackSide}
      depthWrite={false}
      uniforms={uniforms}
      vertexShader={"varying float vY; void main(){ vY = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }"}
      fragmentShader={"uniform vec3 top; uniform vec3 bottom; varying float vY; void main(){ float t = clamp(vY*1.4+0.15, 0.0, 1.0); gl_FragColor = vec4(mix(bottom, top, t), 1.0); }"}
    />
  </mesh>;
}

/** 水平铺装/草地：给一个矩形铺面，贴世界空间 UV */
function Slab({rect, y, color, texture, roughness = 0.95, name}: {
  rect: Rect; y: number; color: string;
  texture?: "grass" | "stone" | "wood" | "plaster" | "concrete";
  roughness?: number; name: string;
}) {
  const w = rect.x1 - rect.x0, d = rect.z1 - rect.z0;
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(w, d);
    // 平面 UV 按米缩放，保证纹理密度一致
    const uv = g.getAttribute("uv") as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * d);
    uv.needsUpdate = true;
    return g;
  }, [w, d]);
  const tex = texture ? surfaceTexture(texture) : null;
  return <mesh geometry={geo} position={[(rect.x0 + rect.x1) / 2, y, (rect.z0 + rect.z1) / 2]}
    rotation={[-Math.PI / 2, 0, 0]} receiveShadow name={name}>
    <meshStandardMaterial color={color} map={tex} bumpMap={tex} bumpScale={0.012} roughness={roughness}/>
  </mesh>;
}

/** 围墙：墙身 + 压顶，按墙段生成 */
function WallRunMesh({run}: {run: WallRun}) {
  const dx = run.b.x - run.a.x, dz = run.b.z - run.a.z;
  const len = Math.hypot(dx, dz);
  if (len < 0.1) return null;
  const angle = -Math.atan2(dz, dx);
  const cx = (run.a.x + run.b.x) / 2, cz = (run.a.z + run.b.z) / 2;
  const copingH = YARD_WALL.coping;
  return <group name={run.id}>
    <mesh position={[cx, GRADE + run.height / 2, cz]} rotation={[0, angle, 0]} castShadow receiveShadow
      geometry={cachedWorldUVBox(len, run.height, run.thickness)}>
      <meshStandardMaterial color={WALL_FACE} map={surfaceTexture("plaster")}
        bumpMap={surfaceTexture("plaster")} bumpScale={0.01} roughness={0.94}/>
    </mesh>
    {/* 压顶：比墙身宽 60mm，挑出一道阴影 */}
    <mesh position={[cx, GRADE + run.height + copingH / 2, cz]} rotation={[0, angle, 0]} castShadow
      geometry={cachedWorldUVBox(len + 0.04, copingH, run.thickness + 0.06)}>
      <meshStandardMaterial color="#b6ac9c" roughness={0.9}/>
    </mesh>
  </group>;
}

/** 大门门柱（两根方柱 + 柱帽） */
function GatePiers({x, z, width, pier}: {x: number; z: number; width: number; pier: number}) {
  const h = YARD_WALL.height + 0.35;
  return <group name="GATE_PIERS">
    {[-1, 1].map(side => {
      const px = x + side * (width / 2 + pier / 2);
      return <group key={side}>
        <mesh position={[px, GRADE + h / 2, z]} castShadow receiveShadow
          geometry={cachedWorldUVBox(pier, h, pier)}>
          <meshStandardMaterial color="#d8d0c0" map={surfaceTexture("stone")}
            bumpMap={surfaceTexture("stone")} bumpScale={0.015} roughness={0.88}/>
        </mesh>
        <mesh position={[px, GRADE + h + 0.06, z]} castShadow
          geometry={cachedWorldUVBox(pier + 0.16, 0.12, pier + 0.16)}>
          <meshStandardMaterial color="#b6ac9c" roughness={0.9}/>
        </mesh>
        {/* 门柱灯 */}
        <mesh position={[px, GRADE + h - 0.55, z + 0.24]}>
          <boxGeometry args={[0.16, 0.24, 0.06]}/>
          <meshBasicMaterial color="#ffe6bd"/>
        </mesh>
      </group>;
    })}
  </group>;
}

/**
 * 树木 / 灌木：全部实例化。
 * 树干一个 InstancedMesh、树冠一个 InstancedMesh、灌木一个 —— 几十棵树也只有 3 个 draw call。
 */
function Vegetation() {
  const spec = useMemo(() => siteSpec(), []);
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const canopyRef = useRef<THREE.InstancedMesh>(null);
  const shrubRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const set = (mesh: THREE.InstancedMesh | null, items: {x: number; z: number; scale: [number, number, number]; y: number}[]) => {
      if (!mesh) return;
      items.forEach((it, i) => {
        dummy.position.set(it.x, it.y, it.z);
        dummy.rotation.set(0, (i * 2.399) % Math.PI, 0);
        dummy.scale.set(...it.scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.count = items.length;
      mesh.computeBoundingSphere();
    };

    set(trunkRef.current, spec.trees.map(t => ({
      x: t.x, z: t.z, y: GRADE + t.h * 0.18,
      scale: [0.10, t.h * 0.36, 0.10] as [number, number, number],
    })));
    set(canopyRef.current, spec.trees.map(t => ({
      x: t.x, z: t.z, y: GRADE + t.h * 0.62,
      scale: [t.r, t.h * 0.34, t.r] as [number, number, number],
    })));
    set(shrubRef.current, spec.shrubs.map(s => ({
      x: s.x, z: s.z, y: GRADE + s.r * 0.85,
      scale: [s.r, s.r * 0.95, s.r] as [number, number, number],
    })));
  }, [spec]);

  return <group name="SITE_VEGETATION">
    <instancedMesh ref={trunkRef} args={[undefined, undefined, Math.max(1, spec.trees.length)]}
      castShadow name="TREE_TRUNKS">
      <cylinderGeometry args={[1, 1.35, 1, 6]}/>
      <meshStandardMaterial color="#5b4632" roughness={0.95}/>
    </instancedMesh>
    <instancedMesh ref={canopyRef} args={[undefined, undefined, Math.max(1, spec.trees.length)]}
      castShadow receiveShadow name="TREE_CANOPIES">
      <icosahedronGeometry args={[1, 1]}/>
      <meshStandardMaterial color="#5f7d4c" roughness={0.92} flatShading/>
    </instancedMesh>
    <instancedMesh ref={shrubRef} args={[undefined, undefined, Math.max(1, spec.shrubs.length)]}
      castShadow receiveShadow name="SHRUBS">
      <icosahedronGeometry args={[1, 1]}/>
      <meshStandardMaterial color="#6d8a55" roughness={0.9} flatShading/>
    </instancedMesh>
  </group>;
}

/** 庭院灯：灯柱 + 自发光灯罩 */
function Lamps({positions}: {positions: {x: number; z: number}[]}) {
  return <group name="YARD_LAMPS">
    {positions.map((p, i) => <group key={i} position={[p.x, GRADE, p.z]}>
      <mesh position={[0, 1.05, 0]} castShadow><cylinderGeometry args={[0.045, 0.06, 2.1, 8]}/>
        <meshStandardMaterial color="#3c4145" metalness={0.6} roughness={0.5}/></mesh>
      <mesh position={[0, 2.18, 0]}><boxGeometry args={[0.20, 0.20, 0.20]}/>
        <meshBasicMaterial color="#ffe9c4"/></mesh>
    </group>)}
  </group>;
}

/**
 * 场地与院落（P2-1）
 *
 * 原状：一栋房子悬在 100×100 的纯色平面上，配一个建模网格 —— 完全没有"场地"。
 * 现在按 第 2 页总平面 的关系生成：宅基范围、围墙 + 大门、入口通道与台阶前场、
 * 木平台、成排绿化、庭院灯，外加渐变天空。
 *
 * 所有位置来自 siteSpec()（由建筑轮廓派生），组件里没有硬编码的建筑坐标。
 */
export default function Site({visible = true}: {visible?: boolean}) {
  const spec = useMemo(() => siteSpec(), []);
  if (!visible) return null;

  return <group name="SITE">
    <SkyDome/>

    {/* 远景地面：比宅基大一圈，负责接收场地外的阴影与接触感 */}
    <Slab rect={{x0: -70, x1: 85, z0: -60, z1: 95}} y={GRADE - 0.02}
      color={GROUND_FAR} texture="grass" name="SITE_FAR_GROUND"/>

    {/* 宅基草地 */}
    <Slab rect={spec.plot} y={GRADE + 0.005} color={GRASS} texture="grass" name="SITE_PLOT_GRASS"/>

    {/* 入口通道与台阶前场 */}
    <Slab rect={spec.paving.path} y={GRADE + 0.03} color={PAVING} texture="stone" name="SITE_ENTRY_PATH"/>
    <Slab rect={spec.paving.apron} y={GRADE + 0.035} color={PAVING} texture="stone" name="SITE_ENTRY_APRON"/>

    {/* 木平台 */}
    <Slab rect={spec.deck} y={GRADE + 0.16} color={DECK_WOOD} texture="wood" name="SITE_TIMBER_DECK"/>
    {/* 平台侧板：让 160mm 的高差看得出来 */}
    {([[spec.deck.x0, spec.deck.z0, spec.deck.x1, spec.deck.z0],
       [spec.deck.x0, spec.deck.z1, spec.deck.x1, spec.deck.z1],
       [spec.deck.x0, spec.deck.z0, spec.deck.x0, spec.deck.z1],
       [spec.deck.x1, spec.deck.z0, spec.deck.x1, spec.deck.z1]] as const).slice(2).map(([x1, z1, x2, z2], i) => {
      const len = Math.hypot(x2 - x1, z2 - z1);
      return <mesh key={"deckedge" + i}
        position={[(x1 + x2) / 2, GRADE + 0.08, (z1 + z2) / 2]}
        rotation={[0, -Math.atan2(z2 - z1, x2 - x1), 0]} castShadow>
        <boxGeometry args={[len, 0.16, 0.03]}/>
        <meshStandardMaterial color="#6f5539" roughness={0.9}/>
      </mesh>;
    })}

    {/* 围墙 + 大门 */}
    {spec.wallRuns.map(run => <WallRunMesh key={run.id} run={run}/>)}
    <GatePiers x={spec.gate.x} z={spec.gate.z} width={spec.gate.width} pier={spec.gate.pier}/>

    <Vegetation/>
    <Lamps positions={spec.lamps}/>
  </group>;
}