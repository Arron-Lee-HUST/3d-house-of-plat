import {useEffect, useRef, type ComponentRef} from "react";
import {useFrame, useThree} from "@react-three/fiber";
import {ContactShadows, Environment, Grid, OrbitControls, PointerLockControls} from "@react-three/drei";
import * as THREE from "three";
import ArchitecturalShell from "./ArchitecturalShell";
import RoofAssembly from "./RoofAssembly";
import FacadeDetails from "./FacadeDetails";
import Site from "./Site";
import {floors} from "../../data/building";
import {allRooms} from "../../data/floor-plans";
import {getFloorSpec} from "../../data/model-spec";
import {LEVEL} from "../../data/grid";
import {sceneChrome} from "../../state/scene-chrome";
import {renderQuality} from "../../state/render-quality";
import PostFX from "./PostFX";
import {useViewerStore} from "../../state/viewer-store";

export interface PerformanceSnapshot { fps:number; calls:number; triangles:number; geometries:number; textures:number; pixelRatio:number; maxTextureSize:number; webgl2:boolean; }
interface PreviewProps { onPerformance?:(snapshot:PerformanceSnapshot)=>void }

function PerformanceProbe({onPerformance}:{onPerformance?:(snapshot:PerformanceSnapshot)=>void}) {
  const frames=useRef(0);
  const elapsed=useRef(0);
  useFrame(({gl},delta)=>{
    if(!onPerformance) return;
    frames.current+=1; elapsed.current+=delta;
    if(elapsed.current>=1){
      onPerformance({fps:Math.round(frames.current/elapsed.current),calls:gl.info.render.calls,triangles:gl.info.render.triangles,geometries:gl.info.memory.geometries,textures:gl.info.memory.textures,pixelRatio:gl.getPixelRatio(),maxTextureSize:gl.capabilities.maxTextureSize,webgl2:gl.capabilities.isWebGL2});
      frames.current=0; elapsed.current=0;
    }
  });
  return null;
}

function CameraController() {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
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

export default function BuildingPreview({onPerformance}:PreviewProps) {
  const visible = useViewerStore((state) => state.visibleFloors);
  const roofVisible = useViewerStore((state) => state.roofVisible);
  const exploded = useViewerStore((state) => state.exploded);
  const cutaway = useViewerStore((state) => state.cutaway);
  const selectedRoomId = useViewerStore((state) => state.selectedRoomId);
  const selectRoom = useViewerStore((state) => state.selectRoom);
    const chrome = sceneChrome(useViewerStore((state) => state.presentation));
    const quality = renderQuality(useViewerStore((state) => state.presentation));

    return (
      <>
        <color attach="background" args={["#e9edf0"]} />
              <fog attach="fog" args={["#dfe7ea", 60, 150]} />
              <hemisphereLight args={["#dce9f2", "#786b5e", 0.72]} />
        <PerformanceProbe onPerformance={chrome.perfSampling ? onPerformance : () => {}}/>
      <directionalLight position={[12, 20, 14]} intensity={1.25} castShadow
        shadow-mapSize={[quality.shadows.mapSize, quality.shadows.mapSize]}
        shadow-bias={quality.shadows.bias}
        shadow-normalBias={quality.shadows.normalBias}
        shadow-radius={quality.shadows.radius}
        shadow-camera-left={-quality.shadows.cameraExtent}
        shadow-camera-right={quality.shadows.cameraExtent}
        shadow-camera-top={quality.shadows.cameraExtent}
        shadow-camera-bottom={-quality.shadows.cameraExtent}
        shadow-camera-near={1}
        shadow-camera-far={quality.shadows.cameraExtent * 3} />
      <Environment files="/hdri/potsdamer_platz_2k.hdr" environmentIntensity={0.9} background={false} />
      <Site/>
            <group>
              {floors.filter((floor) => floor.id !== "B1").map((floor) => (
          <ArchitecturalShell key={floor.id} floorId={floor.id}
            visible={visible[floor.id]} exploded={exploded} cutaway={cutaway}
            selectedRoomId={selectedRoomId}
            onSelectRoom={(roomId) => selectRoom(roomId, floor.id)} />
        ))}
        <RoofAssembly visible={roofVisible} exploded={exploded} />
        <FacadeDetails visible={visible.F1 && visible.F2 && visible.F3} exploded={exploded} />
      </group>
      {/* 地面由 Site 组件生成（草地 + 铺装），此处不再画纯色平面 */}
            {chrome.grid && <Grid position={[0, LEVEL.grade + 0.06, 0]} args={[50, 50]} cellSize={1} cellThickness={0.5} cellColor="#aeb8c0" sectionSize={5} sectionColor="#87949f" fadeDistance={55} infiniteGrid />}
                        <ContactShadows position={[0, LEVEL.grade + 0.02, 0]} opacity={quality.contact.opacity} scale={quality.shadows.cameraExtent * 2} blur={quality.contact.blur} far={quality.contact.far} />
                              <CameraController />
                              <PostFX/>
    </>
  );
}
