import {useEffect, useMemo, useRef, type ComponentRef} from "react";
import {useFrame, useThree} from "@react-three/fiber";
import {ContactShadows, Environment, Grid, OrbitControls, PointerLockControls} from "@react-three/drei";
import * as THREE from "three";
import {useLoader} from "@react-three/fiber";
import {HDRLoader} from "three/examples/jsm/loaders/HDRLoader.js";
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
import {fitDistance} from "../../state/camera-fit";
import {siteSpec} from "../../data/site";
import PostFX from "./PostFX";
import {useViewerStore} from "../../state/viewer-store";
// 环境贴图：压到 512px 并**内联成 data URL**，这样 build 出来的 index.html
// 双击（file://）也能直接跑 —— file:// 下 fetch 本地 .hdr 会被浏览器拦截。
import envHdrUrl from "../../assets/env.hdr?url";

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
  const {camera, size} = useThree();
  const spec = useMemo(() => siteSpec(), []);

  useEffect(() => {
    if (!controls.current) return;
    const room = allRooms.find((item) => item.id === selectedRoomId);
    const floor = room ? getFloorSpec(room.floorId) : null;
    const target = room && floor
          ? new THREE.Vector3(room.center.x, floor.baseElevation + 1.55, room.center.z)
          : new THREE.Vector3(
              (spec.plot.x0 + spec.plot.x1) / 2,
              2.4,
              (spec.plot.z0 + spec.plot.z1) / 2,
            );
    if (firstPerson) {
      camera.position.copy(target);
      camera.lookAt(target.x, target.y, target.z - 1);
      camera.updateProjectionMatrix();
      return;
    }
    const dirs = {
          // 单位方向：按宅基尺寸反算距离，保证整个院落入镜（见 state/camera-fit.ts）
          default: new THREE.Vector3(0.52, 0.40, 0.76),
          front: new THREE.Vector3(0, 0.26, 1),
          side: new THREE.Vector3(1, 0.26, 0),
          top: new THREE.Vector3(0, 1, 0.002),
        };
        const dir = dirs[preset].clone().normalize();
        const fovDeg = (camera as THREE.PerspectiveCamera).fov ?? 42;
        const aspect = size.width / Math.max(size.height, 1);
        const dist = preset === "top"
          ? fitDistance(spec.plot.x1 - spec.plot.x0, spec.plot.z1 - spec.plot.z0, fovDeg, aspect, 1.1)
          : fitDistance(spec.plot.x1 - spec.plot.x0, spec.plot.z1 - spec.plot.z0, fovDeg, aspect, 1.05);
        camera.position.copy(target.clone().add(dir.multiplyScalar(dist)));
        controls.current.target.copy(target);
        controls.current.update();
      }, [camera, preset, selectedRoomId, firstPerson, size]);

  return firstPerson ? <PointerLockControls selector=".canvas-wrap" /> : <OrbitControls ref={controls} makeDefault autoRotate={autoRotate} autoRotateSpeed={0.65} enableDamping dampingFactor={0.08} minDistance={3} maxDistance={70} maxPolarAngle={Math.PI * 0.49} />;
}

/**
 * 环境光贴图
 *
 * 直接用 `<Environment files="...">` 时 drei 会**按扩展名**挑加载器，
 * 而内联之后的 data URL 没有 `.hdr` 后缀 → 报 "Unrecognized file extension"。
 * 所以这里自己用 HDRLoader 加载，再把纹理交给 Environment 的 map。
 * 顺带满足：data URL 不需要任何网络请求，file:// 双击打开也能跑。
 */
function EnvironmentMap() {
  const hdr = useLoader(HDRLoader, envHdrUrl);
  useMemo(() => {
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    hdr.needsUpdate = true;
  }, [hdr]);
  return <Environment map={hdr} environmentIntensity={0.9} background={false} />;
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
      <EnvironmentMap />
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
                                    {!location.search.includes("nofx") && <PostFX/>}
    </>
  );
}
