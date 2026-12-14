import {useMemo} from "react";
import * as THREE from "three";
import {floorPlans, interiorWallSegments} from "../../data/floor-plans";
import {getFloorSpec, modelSpec} from "../../data/model-spec";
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

  const wallMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: floorId === "B1" ? "#a6a9a7" : "#e7e2d8",
    roughness: 0.84, transparent: cutaway, opacity: cutaway ? 0.22 : 1,
    depthWrite: !cutaway, side: THREE.DoubleSide,
  }), [floorId, cutaway]);
  const slabMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: floorId === "B1" ? "#858d90" : "#c9c4ba",
    roughness: 0.9, transparent: cutaway, opacity: cutaway ? 0.28 : 1,
    depthWrite: !cutaway, side: THREE.DoubleSide,
  }), [floorId, cutaway]);

  if (!visible) return null;

  return (
    <group position={[0, floor.baseElevation + yOffset, 0]} name={`${floorId}_TRACED_FOOTPRINT`}>
      <mesh geometry={shapeGeometry} position={[0, slab, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow name={`${floorId}_FLOOR_PLATE`}>
        <primitive object={slabMaterial} attach="material" />
      </mesh>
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
      {interiorWallSegments.filter((segment) => segment.floorId === floorId).map((segment) => {
        const dx = segment.end.x - segment.start.x;
        const dz = segment.end.z - segment.start.z;
        const length = Math.hypot(dx, dz);
        return (
          <mesh key={segment.id}
            position={[(segment.start.x + segment.end.x) / 2, segment.height / 2, (segment.start.z + segment.end.z) / 2]}
            rotation={[0, -Math.atan2(dz, dx), 0]}
            castShadow receiveShadow name={segment.id}>
            <boxGeometry args={[length, segment.height, segment.thickness]} />
            <meshStandardMaterial color="#d8d1c4" roughness={0.88} transparent={cutaway} opacity={cutaway ? 0.3 : 1} depthWrite={!cutaway} />
          </mesh>
        );
      })}
      {plan.outline.map((point, index) => {
        const next = plan.outline[(index + 1) % plan.outline.length];
        const dx = next.x - point.x;
        const dz = next.z - point.z;
        const length = Math.hypot(dx, dz);
        const angle = -Math.atan2(dz, dx);
        return (
          <mesh key={`${floorId}_PERIMETER_${index}`}
            position={[(point.x + next.x) / 2, wallHeight / 2, (point.z + next.z) / 2]}
            rotation={[0, angle, 0]} castShadow receiveShadow name={`${floorId}_PERIMETER_WALL_${index}`}>
            <boxGeometry args={[length + 0.006, wallHeight, wall]} />
            <primitive object={wallMaterial} attach="material" />
          </mesh>
        );
      })}
      <mesh geometry={shapeGeometry} position={[0, wallHeight + slab * 0.5, 0]} rotation={[-Math.PI / 2, 0, 0]} name={`${floorId}_TOP_REFERENCE`}>
        <meshBasicMaterial color="#8f9899" transparent opacity={cutaway ? 0.08 : 0.035} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}
