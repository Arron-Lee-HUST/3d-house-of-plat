import {useMemo} from "react";
import {Text} from "@react-three/drei";
import * as THREE from "three";
import {floorPlans, interiorWallSegments, planOpenings} from "../../data/floor-plans";
import WallSegment from "./WallSegment";
import Staircase from "./Staircase";
import FurnitureLayout from "./FurnitureLayout";
import TerraceRailing from "./TerraceRailing";
import TerraceLaundry from "./TerraceLaundry";
import {getFloorSpec, modelSpec} from "../../data/model-spec";
import {surfaceTexture} from "./surface-textures";
import type {FloorId} from "../../state/viewer-store";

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

  const shapeGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    plan.outline.forEach((point, index) => {
      if (index === 0) shape.moveTo(point.x, -point.z);
      else shape.lineTo(point.x, -point.z);
    });
    shape.closePath();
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
      <FurnitureLayout floorId={floorId} visible={visible} />
      {floorId === "F3" && <><TerraceRailing visible={visible} cutaway={cutaway} /><TerraceLaundry visible={visible} /></>}
      {plan.rooms.map((room) => (<Text key={room.id + "-label"} position={[room.center.x, slab + 0.055, room.center.z]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.22} maxWidth={2.1} anchorX="center" anchorY="middle" textAlign="center" color="#34434a" outlineWidth={0.012} outlineColor="#f7f4ed" depthOffset={-2}>{room.name}</Text>))}
      {plan.rooms.map((room, index) => {
        const selected = selectedRoomId === room.id;
        return (
          <mesh
            key={room.id}
            geometry={roomGeometries[index]}
            position={[0, slab + 0.014, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            onClick={(event) => { event.stopPropagation(); onSelectRoom(room.id); }}
            name={room.id}
          >
            <meshBasicMaterial color={selected ? "#e3a84d" : "#79a9b8"} transparent opacity={selected ? 0.58 : 0.14} side={THREE.DoubleSide} depthWrite={false} />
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
      <mesh geometry={shapeGeometry} position={[0, wallHeight + slab * 0.5, 0]} rotation={[-Math.PI / 2, 0, 0]} name={`${floorId}_TOP_REFERENCE`}>
        <meshBasicMaterial color="#8f9899" transparent opacity={cutaway ? 0.08 : 0.035} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}
