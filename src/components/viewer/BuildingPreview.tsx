import {useEffect, useRef} from "react";
import {useThree} from "@react-three/fiber";
import {ContactShadows, Environment, Grid, Lightformer, OrbitControls, PointerLockControls} from "@react-three/drei";
import * as THREE from "three";
import type {OrbitControls as OrbitControlsImpl} from "three-stdlib";
import ArchitecturalShell from "./ArchitecturalShell";
import RoofAssembly from "./RoofAssembly";
import FacadeDetails from "./FacadeDetails";
import {floors} from "../../data/building";
import {allRooms} from "../../data/floor-plans";
import {getFloorSpec} from "../../data/model-spec";
import {useViewerStore} from "../../state/viewer-store";

function CameraController() {
  const controls = useRef<OrbitControlsImpl>(null);
  const preset = useViewerStore((state) => state.cameraPreset);
  const autoRotate = useViewerStore((state) => state.autoRotate);
  const selectedRoomId = useViewerStore((state) => state.selectedRoomId);
  const firstPerson = useViewerStore((state) => state.firstPerson);
  const {camera} = useThree();

  useEffect(() => {
    if (!controls.current) return;
    const room = allRooms.find((item) => item.id === selectedRoomId);
    const floor = room ? getFloorSpec(room.floorId) : null;
    const target = room && floor
      ? new THREE.Vector3(room.center.x, floor.baseElevation + 1.55, room.center.z)
      : new THREE.Vector3(0, 3.4, 0);
    if (firstPerson) {
      camera.position.copy(target);
      camera.lookAt(target.x, target.y, target.z - 1);
      camera.updateProjectionMatrix();
      return;
    }
    const offsets = {
      default: new THREE.Vector3(13, 9, 14),
      front: new THREE.Vector3(0, 5.5, 18),
      side: new THREE.Vector3(18, 5.5, 0),
      top: new THREE.Vector3(0, 22, 0.01),
    };
    camera.position.copy(target.clone().add(offsets[preset]));
    controls.current.target.copy(target);
    controls.current.update();
  }, [camera, preset, selectedRoomId, firstPerson]);

  return firstPerson ? <PointerLockControls selector=".canvas-wrap" /> : <OrbitControls ref={controls} makeDefault autoRotate={autoRotate} autoRotateSpeed={0.65} enableDamping dampingFactor={0.08} minDistance={3} maxDistance={48} maxPolarAngle={Math.PI * 0.49} />;
}

export default function BuildingPreview() {
  const visible = useViewerStore((state) => state.visibleFloors);
  const exploded = useViewerStore((state) => state.exploded);
  const cutaway = useViewerStore((state) => state.cutaway);
  const selectedRoomId = useViewerStore((state) => state.selectedRoomId);
  const selectRoom = useViewerStore((state) => state.selectRoom);

  return (
    <>
      <color attach="background" args={["#e9edf0"]} />
      <fog attach="fog" args={["#e9edf0", 30, 75]} />
      <ambientLight intensity={0.48} />
      <hemisphereLight args={["#dce9f5", "#8c8174", 0.82]} />
      <directionalLight position={[12, 20, 14]} intensity={2.0} castShadow shadow-mapSize={[2048, 2048]} />
      {/* Procedural environment: no remote HDRI/CDN request, safe for offline and restricted networks. */}
      <Environment resolution={256} frames={1} background={false}>
        <Lightformer form="rect" intensity={2.2} color="#fff1d8" position={[-8, 8, 4]} scale={[10, 8]} />
        <Lightformer form="rect" intensity={1.6} color="#d8e8ff" position={[8, 5, -5]} scale={[8, 6]} />
        <Lightformer form="rect" intensity={1.0} color="#ffffff" position={[0, 10, 10]} scale={[12, 5]} />
        <Lightformer form="circle" intensity={0.8} color="#ffe2bd" position={[0, 3, -10]} scale={4} />
      </Environment>
      <group>
        {floors.map((floor) => (
          <ArchitecturalShell key={floor.id} floorId={floor.id}
            visible={visible[floor.id]} exploded={exploded} cutaway={cutaway}
            selectedRoomId={selectedRoomId}
            onSelectRoom={(roomId) => selectRoom(roomId, floor.id)} />
        ))}
        <RoofAssembly visible={visible.F3} exploded={exploded} />
        <FacadeDetails visible={visible.F1 && visible.F2 && visible.F3} exploded={exploded} />
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.02, 0]} receiveShadow>
        <planeGeometry args={[100, 100]} />
        <meshStandardMaterial color="#dce2df" roughness={1} />
      </mesh>
      <Grid position={[0, -3.005, 0]} args={[50, 50]} cellSize={1} cellThickness={0.5} cellColor="#aeb8c0" sectionSize={5} sectionColor="#87949f" fadeDistance={55} infiniteGrid />
      <ContactShadows position={[0, -3, 0]} opacity={0.22} scale={32} blur={2.5} far={14} />
      <CameraController />
    </>
  );
}
