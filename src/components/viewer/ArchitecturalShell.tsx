import {useMemo} from "react";
import {Text} from "@react-three/drei";
import * as THREE from "three";
import {floorPlans, interiorWallSegments, planOpenings} from "../../data/floor-plans";
import WallSegment from "./WallSegment";
import Staircase from "./Staircase";
import FurnitureLayout from "./FurnitureLayout";
import TerraceRailing from "./TerraceRailing";
import TerraceLaundry from "./TerraceLaundry";
import InteriorLighting from "./InteriorLighting";
import {getFloorSpec, modelSpec} from "../../data/model-spec";
import {PLINTH, STAIR_VOID, WALL} from "../../data/grid";
import {surfaceTexture} from "./surface-textures";
import type {FloorId} from "../../state/viewer-store";
import {useViewerStore} from "../../state/viewer-store";
import {sceneChrome} from "../../state/scene-chrome";

interface Props {
  floorId: FloorId;
  visible: boolean;
  exploded: boolean;
  cutaway: boolean;
  selectedRoomId: string|null;
  onSelectRoom: (roomId: string) => void;
}

const EXPLODE_OFFSET: Record<FloorId, number> = { B1: -1.6, F1: -0.45, F2: 0.45, F3: 1.4 };

export default function ArchitecturalShell({floorId, visible, exploded, cutaway, selectedRoomId, onSelectRoom}: Props) {
  const floor = getFloorSpec(floorId);
  const plan = floorPlans[floorId];
  const wall = modelSpec.provisionalGeometry.exteriorWallThickness.value;
  const slab = modelSpec.provisionalGeometry.slabThickness.value;
  const wallHeight = floor.topElevation - floor.baseElevation;
  const yOffset = exploded ? EXPLODE_OFFSET[floorId] : 0;
  const chrome = sceneChrome(useViewerStore((state) => state.presentation));

  const shapeGeometry = useMemo(() => {
      const shape = new THREE.Shape();
      plan.outline.forEach((point, index) => {
        if (index === 0) shape.moveTo(point.x, -point.z);
        else shape.lineTo(point.x, -point.z);
      });
      shape.closePath();
      // 楼梯洞口：梯段穿过楼板，各层洞口必须对齐（P0-7）。
      // Shape 用 (x, -z) 建面，所以洞口坐标同样取 -z；绕向与外轮廓相反。
      const hole = new THREE.Path();
      hole.moveTo(STAIR_VOID.x0, -STAIR_VOID.z1);
      hole.lineTo(STAIR_VOID.x1, -STAIR_VOID.z1);
      hole.lineTo(STAIR_VOID.x1, -STAIR_VOID.z0);
      hole.lineTo(STAIR_VOID.x0, -STAIR_VOID.z0);
      hole.closePath();
      shape.holes.push(hole);
      return new THREE.ShapeGeometry(shape);
    }, [plan]);

  const roomGeometries = useMemo(() => plan.rooms.map((room) => {
    const shape = new THREE.Shape();
    room.polygon.forEach((point, index) => {
      if (index === 0) shape.moveTo(point.x, -point.z);
      else shape.lineTo(point.x, -point.z);
    });
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
  }), [plan]);

  const slabMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: floorId === "B1" ? "#858d90" : "#c9c4ba", map: surfaceTexture("concrete"), bumpMap: surfaceTexture("concrete"), bumpScale: 0.018,
    roughness: 0.9, transparent: cutaway, opacity: cutaway ? 0.28 : 1,
    depthWrite: !cutaway, side: THREE.DoubleSide,
  }), [floorId, cutaway]);

  if (!visible) return null;

  return (
    <group position={[0, floor.baseElevation + yOffset, 0]} name={`${floorId}_TRACED_FOOTPRINT`}>
      <mesh geometry={shapeGeometry} position={[0, slab, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow name={`${floorId}_FLOOR_PLATE`}>
              <primitive object={slabMaterial} attach="material" />
            </mesh>
            {/* 台基/勒脚（P0-6）：一层沿外轮廓一圈深灰花岗岩勒脚，自室外地坪 -0.400 做到 ±0.000，
                挑出外墙皮 30mm。墙体本身从 ±0.000 起，之前是悬空 220mm 无收头。 */}
            {floorId === "F1" && plan.outline.map((point, index) => {
              const next = plan.outline[(index + 1) % plan.outline.length];
              const dx = next.x - point.x, dz = next.z - point.z;
              const length = Math.hypot(dx, dz);
              if (length < 0.05) return null;
              const height = PLINTH.top - PLINTH.bottom;                 // 0.45
              return (
                <mesh
                  key={`${floorId}_PLINTH_${index}`}
                  position={[(point.x + next.x) / 2, PLINTH.bottom + height / 2, (point.z + next.z) / 2]}
                  rotation={[0, -Math.atan2(dz, dx), 0]}
                  castShadow
                  receiveShadow
                  name={`${floorId}_PLINTH_BAND_${index}`}
                >
                  <boxGeometry args={[length + WALL.ext, height, WALL.ext + PLINTH.projection * 2]} />
                  <meshStandardMaterial
                    color="#6e6e6a"
                    map={surfaceTexture("stone")}
                    bumpMap={surfaceTexture("stone")}
                    bumpScale={0.02}
                    roughness={0.7}
                    metalness={0.02}
                  />
                </mesh>
              );
            })}
      {floorId === "F3" && (() => {
        const terraceIndex = plan.rooms.findIndex((room) => room.id === "F3-balcony");
        return terraceIndex >= 0 ? (
          <mesh geometry={roomGeometries[terraceIndex]} position={[0, slab + 0.006, 0]}
            rotation={[-Math.PI / 2, 0, 0]} receiveShadow name="F3_OPEN_AIR_TERRACE_PAVING">
            <meshStandardMaterial color="#b8b5ad" roughness={0.88} metalness={0.02} />
          </mesh>
        ) : null;
      })()}
      <Staircase floorId={floorId} baseElevation={0} topElevation={wallHeight} visible={visible} cutaway={cutaway} />
            <InteriorLighting floorId={floorId} cutaway={cutaway} />
            <FurnitureLayout floorId={floorId} visible={visible} />
      {floorId === "F3" && <><TerraceRailing visible={visible} cutaway={cutaway} /><TerraceLaundry visible={visible} /></>}
      {chrome.roomLabels && plan.rooms.map((room) => (<Text key={room.id + "-label"} position={[room.center.x, slab + 0.055, room.center.z]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.22} maxWidth={2.1} anchorX="center" anchorY="middle" textAlign="center" color="#34434a" outlineWidth={0.012} outlineColor="#f7f4ed" depthOffset={-2}>{room.name}</Text>))}
            {plan.rooms.map((room, index) => {
              const selected = selectedRoomId === room.id;
              // 演示模式：色块不可见，但保留点击热区（否则无法从画面上选房间）
              const opacity = chrome.roomOverlays ? (selected ? 0.58 : 0.14) : (selected ? 0.42 : 0);
              if (!chrome.roomOverlays && !selected) {
                return <mesh key={room.id} geometry={roomGeometries[index]}
                  position={[0, slab + 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]}
                  onClick={(event) => { event.stopPropagation(); onSelectRoom(room.id); }}
                  name={room.id}>
                  <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} colorWrite={false}/>
                </mesh>;
              }
              return (
                <mesh
                  key={room.id}
                  geometry={roomGeometries[index]}
                  position={[0, slab + 0.014, 0]}
                  rotation={[-Math.PI / 2, 0, 0]}
                  onClick={(event) => { event.stopPropagation(); onSelectRoom(room.id); }}
                  name={room.id}
                >
                  <meshBasicMaterial color={selected ? "#e3a84d" : "#79a9b8"} transparent opacity={opacity} side={THREE.DoubleSide} depthWrite={false} />
                </mesh>
              );
            })}
      {interiorWallSegments.filter((segment) => segment.floorId === floorId).map((segment) => (
        <WallSegment key={segment.id} id={segment.id} start={segment.start} end={segment.end}
          height={segment.height} thickness={segment.thickness}
          openings={planOpenings.filter((opening) => opening.floorId === floorId)}
          color="#d8d1c4" cutaway={cutaway} />
      ))}
      {plan.outline.map((point, index) => {
        const next = plan.outline[(index + 1) % plan.outline.length];
        return <WallSegment key={floorId + "_PERIMETER_" + index}
          id={floorId + "_PERIMETER_WALL_" + index} start={point} end={next}
          height={wallHeight} thickness={wall}
          openings={planOpenings.filter((opening) => opening.floorId === floorId)}
          color={floorId === "B1" ? "#a6a9a7" : "#e7e2d8"} cutaway={cutaway} />;
      })}
      {chrome.topReferences && <mesh geometry={shapeGeometry} position={[0, wallHeight + slab * 0.5, 0]} rotation={[-Math.PI / 2, 0, 0]} name={`${floorId}_TOP_REFERENCE`}>
              <meshBasicMaterial color="#8f9899" transparent opacity={cutaway ? 0.08 : 0.035} side={THREE.DoubleSide} />
            </mesh>}
    </group>
  );
}
