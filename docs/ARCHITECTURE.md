# 技术架构设计

## 1. 架构目标

以 React + TypeScript + Vite 构建桌面 Web 应用，使用 Three.js / React Three Fiber 渲染建筑。建筑几何、房间元数据、楼层状态和交互状态分离，使图纸模型可替换、可核验、可分层加载。

## 2. 技术栈

| 层 | 技术 | 职责 |
|---|---|---|
| Web 应用 | React + TypeScript + Vite | 页面和 UI |
| 3D 渲染 | Three.js + @react-three/fiber | 场景、相机、灯光、材质 |
| 3D 控件 | @react-three/drei | OrbitControls、环境光、GLTF 加载 |
| 状态 | Zustand | 楼层、模式、选中房间和模型状态 |
| 建模 | Blender | 图纸建模和模型整理 |
| 交换格式 | GLB/glTF | Web 模型交付 |
| 测试 | Vitest（后续接入） | 单元测试 |

## 3. 目录结构

    src/
      app/                 应用入口和布局
      components/
        layout/            顶栏、侧栏、信息面板
        viewer/            3D 画布、相机和灯光
        controls/          楼层、视角、模式控制
      features/
        building/          建筑模型和构件管理
        floors/            楼层状态和拆解
        rooms/             房间元数据和定位
        walkthrough/       第一人称观察
      data/                建筑和房间元数据
      state/               Zustand 状态
      types/               类型定义
      utils/               工具函数
    public/models/          GLB 模型资源

## 4. 场景组织

场景根节点建议划分为 environment、building、floors/B1、floors/F1、floors/F2、floors/F3、roof、furniture、helpers。楼层内部按 structure、walls、doors、windows、stairs、furniture 组织。

家具与建筑结构独立管理。家具/墙体独立显隐功能当前暂不确认，不代表必须在当前迭代提供相应控制 UI。

## 5. 坐标和单位

- Web 场景使用米（m）。
- Three.js 默认 Y 轴向上。
- 建议 X/Z 对应图纸平面方向，Y 对应标高。
- 原点选取明确的轴线交点，具体轴号待建模核验确定。
- 毫米换算米：m = mm / 1000。
- 所有楼层共享同一世界坐标，不得分别使用无关联的局部原点。

## 6. 模型加载

1. 先加载轻量预览，再按需加载楼层模型。
2. GLB 按楼层和构件类别拆分。
3. 提供加载状态和错误状态。
4. 重复几何/材质考虑缓存和实例化。
5. 卸载资源时释放 GPU 几何、材质和纹理。
6. 是否使用 Draco/Meshopt 由真实模型性能测试决定。

## 7. 状态模型

建议状态包括：
- activeMode：building / floor / cutaway / room
- visibleFloors：B1/F1/F2/F3 显示集合
- exploded：是否拆解
- autoRotate：是否自动环绕
- selectedRoomId：选中房间
- cameraPreset：default / front / side / top
- isFirstPerson：是否第一人称观察
- modelStatus：idle / loading / ready / error

状态保存 UI 和交互意图，不重复保存几何数据。

## 8. 房间数据契约

    type FloorId = "B1" | "F1" | "F2" | "F3";

    interface RoomDefinition {
      id: string;
      floorId: FloorId;
      name: string;
      areaM2?: number;
      areaSource?: "DRAWING" | "DERIVED" | "ESTIMATED";
      center: [number, number, number];
      bounds: { min: [number, number, number]; max: [number, number, number] };
      entranceIds?: string[];
      sourcePages: number[];
      verification: "UNVERIFIED" | "IN_REVIEW" | "VERIFIED";
    }

面积和边界未核验前允许为空或标记 UNVERIFIED，不得编造精确值。

## 9. 数据可信度

- DRAWING：图纸明确标注或直接描绘。
- DERIVED：从已知尺寸、轴线或剖面推导。
- ESTIMATED：图纸未给出、为表现补充的估算内容。

每个关键结构参数都保留来源标签和图纸页码。

## 10. 质量属性

可维护性（页面、模型、元数据、状态分离）；可验证性（尺寸台账和验收记录可追踪）；可恢复性（显隐、剖切和楼层状态可恢复）；性能（分层加载、延迟加载和资源释放）；兼容性（桌面 Chromium 优先，其他桌面浏览器逐步验证）。


### 环境照明与 HDRI 资源策略

生产构建不使用 Drei `Environment preset`，避免默认从第三方 raw.githack CDN 下载 HDRI。当前使用 `Environment` 子场景中的 `Lightformer` 生成程序化环境贴图，结合半球光和方向光提供稳定照明。未来如需高质量真实 HDRI，应自托管在 `public/hdri/` 并使用 `Environment files` 加载；加载失败时维持程序化照明，不阻断主场景。
