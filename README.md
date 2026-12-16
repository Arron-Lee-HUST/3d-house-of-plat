# 3D House

基于 PDF 建筑施工图的 Web 3D 住宅可视化项目。

## 当前状态

项目处于 V1.2 修订版需求基线与第一阶段开发。建筑尺寸必须以 `docs/DRAWING_DIMENSIONS.md` 中的图纸核验记录为准；尚未核验的尺寸不得作为施工级模型数据。

## 文档

- [需求与验收标准](docs/REQUIREMENTS.md)
- [外立面与室内写实度优化方案](docs/REALISM_UPGRADE_PLAN.md)
- [技术架构](docs/ARCHITECTURE.md)
- [建模指南](docs/MODELING_GUIDE.md)
- [交互设计](docs/INTERACTION_DESIGN.md)
- [图纸尺寸与核验记录](docs/DRAWING_DIMENSIONS.md)
- [性能策略与验收](docs/PERFORMANCE.md)

## 本地开发

```bash
npm install
npm run dev
```

## 技术栈

React、TypeScript、Vite、Three.js、React Three Fiber、Drei、Zustand、GLB/glTF。

> 目前 Web 场景中的程序化体块仅用于验证交互和坐标系统，不代表已完成的精确建筑模型。