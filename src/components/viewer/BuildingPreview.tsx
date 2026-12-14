import {useEffect, useRef} from "react";
import {useThree} from "@react-three/fiber";
import {ContactShadows, Environment, Grid, OrbitControls} from "@react-three/drei";
import * as THREE from "three";
import type {OrbitControls as OrbitControlsImpl} from "three-stdlib";
import ArchitecturalShell from "./ArchitecturalShell";
import {floors} from "../../data/building";
import {useViewerStore} from "../../state/viewer-store";

function CameraController() {
  const controls = useRef<OrbitControlsImpl>(null);
  const preset = useViewerStore((state) => state.cameraPreset);
  const autoRotate = useViewerStore((state) => state.autoRotate);
  const {camera} = useThree();

  useEffect(() => {
    if (!controls.current) return;
    const target = new THREE.Vector3(0, 3.4, 0);
    const positions = {
      default: new THREE.Vector3(17, 12, 20),
      front: new THREE.Vector3(0, 5.5, 23),
      side: new THREE.Vector3(23, 5.5, 0),
      top: new THREE.Vector3(0, 27, 0.01),
    };
    camera.position.copy(positions[preset]);
    controls.current.target.copy(target);
    controls.current.update();
  }, [camera, preset]);

  return <OrbitControls ref={controls} makeDefault autoRotate={autoRotate} autoRotateSpeed={0.65} enableDamping dampingFactor={0.08} minDistance={7} maxDistance={48} maxPolarAngle={Math.PI * 0.49} />;
}

export default function BuildingPreview() {
  const visible = useViewerStore((state) => state.visibleFloors);
  const exploded = useViewerStore((state) => state.exploded);
  const cutaway = useViewerStore((state) => state.cutaway);

  return (
    <>
      <color attach="background" args={["#e9edf0"]} />
      <fog attach="fog" args={["#e9edf0", 30, 75]} />
      <ambientLight intensity={0.72} />
      <directionalLight position={[12, 20, 14]} intensity={2.0} castShadow shadow-mapSize={[2048, 2048]} />
      <Environment preset="city" />
      <group>
        {floors.map((floor) => (
          <ArchitecturalShell
            key={floor.id}
            floorId={floor.id}
            visible={visible[floor.id]}
            exploded={exploded}
            cutaway={cutaway}
          />
        ))}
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
