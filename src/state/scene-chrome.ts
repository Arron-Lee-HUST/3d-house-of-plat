/**
 * 演示模式（P2-2）
 *
 * 现状：网格、房间色块、每个房间的 3D 中文标签、顶层参考面、ROOM PLAN 角标、
 * 性能面板全部**常显**。这些东西是建模/核验阶段的语法，不是建筑的语言 ——
 * 不管几何做得多准，画面读起来仍然是"软件视口"。
 *
 * 这里把"演示模式下该关什么、该开什么"收敛成一份可测的契约
 * （scripts/verify-geometry.ts 会校验），避免散落在各组件里的零碎判断。
 */

export interface SceneChrome {
  /** 建模网格 */
  grid: boolean;
  /** 房间色块（点击热区保留，仅隐藏可视面） */
  roomOverlays: boolean;
  /** 房间 3D 中文标签 */
  roomLabels: boolean;
  /** 每层顶部的参考面 */
  topReferences: boolean;
  /** 画布角标 / 提示 / 性能面板 */
  hud: boolean;
  /** 性能采样（演示时不必每秒采样，省一点主线程开销） */
  perfSampling: boolean;
  /** 阴影（演示时保留并加强，正常浏览保持轻量） */
  shadows: boolean;
  /** 设备像素比上限 */
  dpr: number;
  /** 相机视场角（长焦更接近效果图，广角更"游戏"） */
  fov: number;
}

const BROWSING: SceneChrome = {
  grid: true,
  roomOverlays: true,
  roomLabels: true,
  topReferences: true,
  hud: true,
  perfSampling: true,
  shadows: true,
  dpr: 1.5,
  fov: 42,
};

const PRESENTATION: SceneChrome = {
  grid: false,
  roomOverlays: false,
  roomLabels: false,
  topReferences: false,
  hud: false,
  perfSampling: false,
  shadows: true,
  dpr: 2,
  fov: 36,
};

export const sceneChrome = (presentation: boolean): SceneChrome =>
  presentation ? PRESENTATION : BROWSING;

/** 演示模式下的相机机位（对标效果图的取景，长焦压缩更像照片） */
export const PRESENTATION_CAMERA = [14.5, 6.2, 17.5] as const;