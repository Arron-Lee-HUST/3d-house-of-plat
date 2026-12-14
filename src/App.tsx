import {Canvas} from "@react-three/fiber";
import {Box,Camera,Eye,EyeOff,Home,Layers3,Maximize2,RotateCcw,Scan,Sun,View} from "lucide-react";
import BuildingPreview from "./components/viewer/BuildingPreview";
import {floors} from "./data/building";
import {useViewerStore,type CameraPreset,type FloorId} from "./state/viewer-store";

const presets:{id:CameraPreset;label:string}[]=[{id:"default",label:"默认"},{id:"front",label:"正面"},{id:"side",label:"侧面"},{id:"top",label:"俯视"}];

export default function App(){
 const visibleFloors=useViewerStore(s=>s.visibleFloors);
 const setFloorVisible=useViewerStore(s=>s.setFloorVisible);
 const exploded=useViewerStore(s=>s.exploded);
 const toggleExploded=useViewerStore(s=>s.toggleExploded);
 const autoRotate=useViewerStore(s=>s.autoRotate);
 const toggleAutoRotate=useViewerStore(s=>s.toggleAutoRotate);
 const cutaway=useViewerStore(s=>s.cutaway);
 const toggleCutaway=useViewerStore(s=>s.toggleCutaway);
 const setCameraPreset=useViewerStore(s=>s.setCameraPreset);
 const showAllFloors=useViewerStore(s=>s.showAllFloors);
 return <main className="app-shell">
  <header className="topbar"><div className="brand"><div className="brand-mark"><Home size={19}/></div><div><strong>3D HOUSE</strong><span>ARCHITECTURE VISUALIZER</span></div></div><div className="topbar-meta"><span className="status-dot"/> V1.3 · 平面轮廓首轮描摹</div></header>
  <div className="workspace">
   <aside className="sidebar">
    <section className="panel-section"><div className="section-heading"><Layers3 size={16}/><span>楼层管理</span></div><p className="muted-copy">选择要展示的楼层</p>
     <div className="floor-list">{floors.map(f=><button className={"floor-row "+(visibleFloors[f.id]?"selected":"")} key={f.id} onClick={()=>setFloorVisible(f.id as FloorId,!visibleFloors[f.id])}><span className="floor-code">{f.id}</span><span className="floor-name">{f.label}</span><span className="floor-toggle">{visibleFloors[f.id]?<Eye size={15}/>:<EyeOff size={15}/>}</span></button>)}</div>
     <button className="text-button" onClick={showAllFloors}><RotateCcw size={13}/>显示全部并合并</button>
    </section>
    <section className="panel-section"><div className="section-heading"><Home size={16}/><span>房间导航</span></div><div className="empty-state"><Scan size={22}/><strong>房间数据待建模核验</strong><span>完成 PDF 平面图解析后，将在此展示房间列表、名称和面积。</span></div></section>
    <section className="panel-section"><div className="section-heading"><Box size={16}/><span>模型说明</span></div><div className="note-card">当前画布已按 PDF 第4–7页分别描摹 B1/F1/F2/F3 外轮廓，并按楼层标高生成分层墙体。轮廓坐标仍属首轮人工描摹，墙厚为估算值；房间隔墙、门窗洞口、门廊/露台构造和坡屋顶尚未建模，不可作为施工级模型。</div></section>
   </aside>
   <section className="viewer-area">
    <div className="viewer-toolbar"><div className="toolbar-group">{presets.map(p=><button key={p.id} className="tool-button" onClick={()=>setCameraPreset(p.id)}>{p.id==="default"?<View size={15}/>:<Camera size={15} />}{p.label}</button>)}</div>
     <div className="toolbar-group"><button className={"tool-button "+(autoRotate?"active":"")} onClick={toggleAutoRotate}><RotateCcw size={15}/>自动环绕</button><button className={"tool-button "+(exploded?"active":"")} onClick={toggleExploded}><Layers3 size={15}/>楼层拆解</button><button className={"tool-button "+(cutaway?"active":"")} onClick={toggleCutaway}><Maximize2 size={15}/>剖切观察</button></div>
    </div>
    <div className="canvas-wrap"><Canvas shadows camera={{position:[13,11,15],fov:42}} dpr={[1,1.75]}><BuildingPreview/></Canvas><div className="canvas-label"><span className="live-dot"/>3D 场景预览</div><div className="canvas-hint">左键旋转 · 滚轮缩放 · 右键平移</div><div className="model-warning">TRACED FOOTPRINT · 首轮描摹</div></div>
    <div className="viewer-footer"><span><Sun size={14}/>Balanced 渲染策略</span><span>单位：m</span><span>楼层：B1 / F1 / F2 / F3</span></div>
   </section>
   <aside className="details-panel">
    <section className="panel-section"><div className="section-heading"><Scan size={16}/><span>项目参数</span></div><div className="metric"><span>楼层数量</span><strong>4</strong></div><div className="metric"><span>地上层数</span><strong>3</strong></div><div className="metric"><span>地下层数</span><strong>1</strong></div><div className="metric"><span>建筑总面积</span><strong>383.92 ㎡*</strong></div><p className="footnote">* 图纸总建筑面积口径待核实，地下室面积是否计入尚未确认。</p></section>
    <section className="panel-section"><div className="section-heading"><Layers3 size={16}/><span>图纸核验状态</span></div><div className="verification-row"><span>轴线横向尺寸</span><b>11,700 mm · 图纸转录</b></div><div className="verification-row"><span>纵向尺寸</span><b className="warning-text">13,500 / 13,600 mm</b></div><div className="verification-row"><span>屋顶最高标高</span><b className="warning-text">12.000 / 12.500 m</b></div><div className="verification-row"><span>楼层标高</span><b>已转录，待模型复核</b></div></section>
    <section className="panel-section"><div className="section-heading"><Eye size={16}/><span>当前功能状态</span></div><div className="feature-status"><span>外部旋转 / 缩放 / 平移</span><b>已接入</b></div><div className="feature-status"><span>楼层独立显示</span><b>已接入</b></div><div className="feature-status"><span>房间定位</span><b>待模型</b></div><div className="feature-status"><span>第一人称观察</span><b>待模型</b></div></section>
   </aside>
  </div>
  <footer className="app-footer">基于 PDF 建筑图纸 · 模型尺寸以图纸核验记录为准</footer>
 </main>;
}