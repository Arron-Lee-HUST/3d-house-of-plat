import {useMemo} from "react";
import * as THREE from "three";
import {modelSpec, getFloorSpec} from "../../data/model-spec";
import type {FloorId} from "../../state/viewer-store";

interface Props {
  floorId: FloorId;
  visible: boolean;
  exploded: boolean;
  cutaway: boolean;
}

const EXPLODE_OFFSET: Record<FloorId, number> = { B1: -1.6, F1: -0.45, F2: 0.45, F3: 1.4 };

export default function ArchitecturalShell({floorId, visible, exploded, cutaway}: Props) {
  const floor = getFloorSpec(floorId);
  const width = modelSpec.axisSpans.x.value;
  const depth = modelSpec.axisSpans.z.value;
  const wall = modelSpec.provisionalGeometry.exteriorWallThickness.value;
  const slab = modelSpec.provisionalGeometry.slabThickness.value;
  const wallHeight = floor.topElevation - floor.baseElevation;
  const yOffset = exploded ? EXPLODE_OFFSET[floorId] : 0;

  const wallMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: floorId === "B1" ? "#a6a9a7" : "#e7e2d8",
    roughness: 0.84,
    transparent: cutaway,
    opacity: cutaway ? 0.2 : 1,
    depthWrite: !cutaway,
  }), [floorId, cutaway]);

  const slabMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: floorId === "B1" ? "#858d90" : "#c9c4ba",
    roughness: 0.9,
    transparent: cutaway,
    opacity: cutaway ? 0.3 : 1,
    depthWrite: !cutaway,
  }), [floorId, cutaway]);

  if (!visible) return null;

  return (
    <group position={[0, floor.baseElevation + yOffset, 0]} name={`${floorId}_SHELL`}>
      <mesh position={[0, slab / 2, 0]} receiveShadow castShadow name={`${floorId}_SLAB`}>
        <boxGeometry args={[width, slab, depth]} />
        <primitive object={slabMaterial} attach="material" />
      </mesh>

      <mesh position={[0, wallHeight / 2, -depth / 2 + wall / 2]} castShadow receiveShadow name={`${floorId}_WALL_BACK`}>
        <boxGeometry args={[width, wallHeight, wall]} />
        <primitive object={wallMaterial} attach="material" />
      </mesh>
      <mesh position={[-width / 2 + wall / 2, wallHeight / 2, 0]} castShadow receiveShadow name={`${floorId}_WALL_LEFT`}>
        <boxGeometry args={[wall, wallHeight, depth]} />
        <primitive object={wallMaterial} attach="material" />
      </mesh>
      <mesh position={[width / 2 - wall / 2, wallHeight / 2, 0]} castShadow receiveShadow name={`${floorId}_WALL_RIGHT`}>
        <boxGeometry args={[wall, wallHeight, depth]} />
        <primitive object={wallMaterial} attach="material" />
      </mesh>
      <mesh position={[0, wallHeight / 2, depth / 2 - wall / 2]} castShadow receiveShadow name={`${floorId}_WALL_FRONT`}>
        <boxGeometry args={[width, wallHeight, wall]} />
        <primitive object={wallMaterial} attach="material" />
      </mesh>
      <mesh position={[0, wallHeight + slab / 2, 0]} receiveShadow name={`${floorId}_TOP_REFERENCE`}>
        <boxGeometry args={[width, 0.035, depth]} />
        <meshStandardMaterial color="#8f9899" transparent opacity={0.18} />
      </mesh>
    </group>
  );
}
