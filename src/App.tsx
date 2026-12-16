import {useState} from "react";
import * as THREE from "three";
import {Canvas} from "@react-three/fiber";
import {Box,Camera,Eye,EyeOff,Home,Layers3,Maximize2,RotateCcw,Scan,Sun,View} from "lucide-react";
import BuildingPreview, {type PerformanceSnapshot} from "./components/viewer/BuildingPreview";
import {floors} from "./data/building";
import {allRooms, floorPlans} from "./data/floor-plans";
import {useViewerStore,type CameraPreset,type FloorId} from "./state/viewer-store";
import {sceneChrome} from "./state/scene-chrome";

const presets:{id:CameraPreset;label:string}[]=[{id:"default",label:"默认"},{id:"front",label:"正面"},{id:"side",label:"侧面"},{id:"top",label:"俯视"}];
const roomArea=(points:{x:number;z:number}[])=>Math.abs(points.reduce((sum,p,i)=>{const n=points[(i+1)%points.length];return sum+p.x*n.z-n.x*p.z;},0))/2;
const footprintAudit=floors.map(f=>{const points=floorPlans[f.id].outline;const traced=roomArea(points);const delta=traced-f.areaM2;return {...f,tracedArea:traced,delta,deltaPct:delta/f.areaM2*100};});
const floorNames:Record<FloorId,string>={B1:"地下室（已移除）",F1:"一层",F2:"二层",F3:"三层"};

export default function App(){
 const [perfStats,setPerfStats]=useState<PerformanceSnapshot|null>(null);
 const visibleFloors=useViewerStore(s=>s.visibleFloors);
 const roofVisible=useViewerStore(s=>s.roofVisible);
 const setRoofVisible=useViewerStore(s=>s.setRoofVisible);
 const setFloorVisible=useViewerStore(s=>s.setFloorVisible);
 const exploded=useViewerStore(s=>s.exploded);
 const toggleExploded=useViewerStore(s=>s.toggleExploded);
 const autoRotate=useViewerStore(s=>s.autoRotate);
 const toggleAutoRotate=useViewerStore(s=>s.toggleAutoRotate);
 const cutaway=useViewerStore(s=>s.cutaway);
 const toggleCutaway=useViewerStore(s=>s.toggleCutaway);
 const setCameraPreset=useViewerStore(s=>s.setCameraPreset);
 const showAllFloors=useViewerStore(s=>s.showAllFloors);
 const selectedRoomId=useViewerStore(s=>s.selectedRoomId);
 const firstPerson=useViewerStore(s=>s.firstPerson);
 const toggleFirstPerson=useViewerStore(s=>s.toggleFirstPerson);
 const togglePresentation=useViewerStore(s=>s.togglePresentation);
 const presentation=useViewerStore(s=>s.presentation);
 const chrome=sceneChrome(presentation);
 const selectRoom=useViewerStore(s=>s.selectRoom);
 const selectedRoom=allRooms.find(r=>r.id===selectedRoomId);
 return <main className="app-shell">
  <header className="topbar"><div className="brand"><div className="brand-mark"><Home size={19}/></div><div><strong>3D HOUSE</strong><span>ARCHITECTURE VISUALIZER</span></div></div><div className="topbar-meta"><span className="status-dot"/> V3.0 · 立面与室内标注</div></header>
  <div className="workspace">
   <aside className="sidebar">
    <section className="panel-section"><div className="section-heading"><Layers3 size={16}/><span>楼层管理</span></div><p className="muted-copy">选择要展示的楼层</p>
     <div className="floor-list">{floors.filter(f=>f.id!=="B1").map(f=><button className={"floor-row "+(visibleFloors[f.id]?"selected":"")} key={f.id} onClick={()=>setFloorVisible(f.id as FloorId,!visibleFloors[f.id])}><span className="floor-code">{f.id}</span><span className="floor-name">{f.label}</span><span className="floor-toggle">{visibleFloors[f.id]?<Eye size={15}/>:<EyeOff size={15}/>}</span></button>)}<button className={"floor-row "+(roofVisible?"selected":"")} onClick={()=>setRoofVisible(!roofVisible)}><span className="floor-code">RF</span><span className="floor-name">屋顶（独立层）</span><span className="floor-toggle">{roofVisible?<Eye size={15}/>:<EyeOff size={15}/>}</span></button></div>
     <button className="text-button" onClick={showAllFloors}><RotateCcw size={13}/>显示全部并合并</button>
    </section>
    <section className="panel-section"><div className="section-heading"><Home size={16}/><span>房间导航</span></div>
     <div className="room-navigation">{(["F1","F2","F3"] as FloorId[]).map(floorId=><div className="room-floor-group" key={floorId}><div className="room-floor-title">{floorId} · {floorNames[floorId]}</div>{allRooms.filter(r=>r.floorId===floorId).map(room=><button key={room.id} className={"room-nav-item "+(selectedRoomId===room.id?"active":"")} onClick={()=>selectRoom(room.id,floorId)}><span>{room.name}</span><span>定位</span></button>)}</div>)}</div>
     {selectedRoom&&<div className="selected-room-card"><strong>{floorNames[selectedRoom.floorId]} · {selectedRoom.name}</strong><span>轮廓面积估算：约 {roomArea(selectedRoom.polygon).toFixed(1)} ㎡</span><small>扫描图首轮描摹值，不是施工图标注面积。</small><button className="text-button" onClick={()=>selectRoom(null)}>取消房间定位</button></div>}
    </section>
    <section className="panel-section"><div className="section-heading"><Box size={16}/><span>模型说明</span></div><div className="note-card">当前已建立各层外轮廓和房间分区多边形，可通过列表或点击平面区域定位。房间轮廓为扫描图首轮估算；室内隔墙、少量门窗洞口和示意楼梯已生成。室内视角支持选房后进入并用鼠标环视，尚无WASD移动、碰撞和门扇交互；已加入简化坡屋面体块和基础家具占位；檐口、屋脊分段、屋面构造和栏杆节点仍待核验。</div></section>
   </aside>
   <section className="viewer-area">
    <div className="viewer-toolbar"><div className="toolbar-group">{presets.map(p=><button key={p.id} className="tool-button" onClick={()=>setCameraPreset(p.id)}>{p.id==="default"?<View size={15}/>:<Camera size={15} />}{p.label}</button>)}</div>
     <div className="toolbar-group"><button className={"tool-button "+(firstPerson?"active":"")} disabled={!selectedRoom} onClick={toggleFirstPerson}><Eye size={15}/>{firstPerson?"退出室内视角":"进入室内视角"}</button><button className={"tool-button "+(autoRotate?"active":"")} onClick={toggleAutoRotate}><RotateCcw size={15}/>自动环绕</button><button className={"tool-button "+(exploded?"active":"")} onClick={toggleExploded}><Layers3 size={15}/>楼层拆解</button><button className={"tool-button "+(cutaway?"active":"")} onClick={toggleCutaway}><Maximize2 size={15}/>剖切观察</button><button className={"tool-button "+(presentation?"active":"")} onClick={togglePresentation} title="隐藏网格/房间色块/3D 标签/参考面，切换到对标效果图的取景"><Eye size={15}/>{presentation?"退出演示":"演示模式"}</button></div>
    </div>
    <div className="canvas-wrap"><Canvas shadows gl={{toneMapping:THREE.ACESFilmicToneMapping,toneMappingExposure:1.0}} fallback={<div className="webgl-fallback">当前浏览器无法创建 WebGL 场景，请启用硬件加速或更换现代浏览器。</div>} camera={{position:[13,11,15],fov:chrome.fov}} dpr={[1,chrome.dpr]}><BuildingPreview onPerformance={setPerfStats}/></Canvas>{chrome.hud&&<><div className="canvas-label"><span className="live-dot"/>3D 场景预览</div>{perfStats&&<div className="perf-monitor">FPS {perfStats.fps} · Draw {perfStats.calls} · Tri {perfStats.triangles.toLocaleString()}<br/>Geo {perfStats.geometries} · Tex {perfStats.textures} · DPR {perfStats.pixelRatio.toFixed(2)} · {perfStats.webgl2?"WebGL2":"WebGL1"}<br/>Max texture {perfStats.maxTextureSize}px</div>}<div className="canvas-hint">左键旋转 · 滚轮缩放 · 右键平移</div><div className="model-warning">ROOM PLAN · 首轮房间分区</div></>}</div>
    <div className="viewer-footer"><span><Sun size={14}/>Balanced 渲染策略</span><span>单位：m</span><span>楼层：F1 / F2 / F3</span></div>
   </section>
   <aside className="details-panel">
    <section className="panel-section"><div className="section-heading"><Scan size={16}/><span>项目参数</span></div><div className="metric"><span>展示楼层</span><strong>3</strong></div><div className="metric"><span>地上层数</span><strong>3</strong></div><div className="metric"><span>地下室</span><strong>已从模型移除</strong></div><div className="metric"><span>地上建筑面积</span><strong>383.92 ㎡*</strong></div><p className="footnote">* 按一至三层图纸标注面积合计；地下室不参与展示和统计。</p></section>
    <section className="panel-section"><div className="section-heading"><Layers3 size={16}/><span>图纸核验状态</span></div><div className="verification-row"><span>轴线横向尺寸</span><b>11,700 mm · 图纸转录</b></div><div className="verification-row"><span>纵向尺寸</span><b>13,600 mm · 当前模型基准</b></div><div className="verification-row"><span>屋顶最高标高</span><b>12.500 m · 当前模型基准</b></div><div className="verification-row"><span>楼层标高</span><b>已转录，待模型复核</b></div></section>
    <section className="panel-section"><div className="section-heading"><Layers3 size={16}/><span>轮廓面积初步核对</span></div>{footprintAudit.map(item=><div className="verification-row" key={item.id}><span>{item.label} · {item.tracedArea.toFixed(1)}㎡</span><b className="warning-text">图纸 {item.areaM2.toFixed(1)}㎡ / 差 {item.deltaPct>0?"+":""}{item.deltaPct.toFixed(1)}%</b></div>)}<p className="footnote">对比的是扫描图描摹外轮廓面积与图纸标注面积，轮廓面积未扣墙体/洞口，统计口径可能不同；差值仅用于发现需复核楼层，不代表测量误差或验收结论。</p></section>
    <section className="panel-section"><div className="section-heading"><Eye size={16}/><span>当前功能状态</span></div><div className="feature-status"><span>外部旋转 / 缩放 / 平移</span><b>已接入</b></div><div className="feature-status"><span>楼层独立显示</span><b>已接入</b></div><div className="feature-status"><span>房间分区定位</span><b>首轮已接入</b></div><div className="feature-status"><span>室内隔墙</span><b>首轮估算</b></div><div className="feature-status"><span>门窗洞口</span><b>示例已接入</b></div><div className="feature-status"><span>楼梯几何</span><b>示意已接入</b></div><div className="feature-status"><span>坡屋面</span><b>分区坡面 / 脊线 / 檐口</b></div><div className="feature-status"><span>立面柱式/腰线</span><b>首轮估算</b></div><div className="feature-status"><span>基础家具</span><b>占位已接入</b></div><div className="feature-status"><span>三层露台栏杆</span><b>首轮占位</b></div><div className="feature-status"><span>第一人称观察</span><b>鼠标环视已接入</b></div></section>
   </aside>
  </div>
  <footer className="app-footer">基于 PDF 建筑图纸 · 模型尺寸以图纸核验记录为准</footer>
 </main>;
}
