/**
 * 渲染质量契约（P1-2 / P1-4）
 *
 * 收敛"环境光遮蔽、阴影、接触阴影"的参数，避免散落在组件里。
 * scripts/verify-geometry.ts 会校验这些数值关系（例如演示模式必须比浏览模式更高质量、
 * 阴影相机范围必须覆盖整个宅基）。
 */
import {siteSpec} from "../data/site";

export interface RenderQuality {
  /** 环境光遮蔽（GTAO） */
  ao: {
    enabled: boolean;
    radius: number;            // 世界单位（m）
    distanceExponent: number;
    thickness: number;
    samples: number;
    intensity: number;
  };
  /** 方向光阴影（接触阴影的主要来源） */
  shadows: {
    mapSize: number;
    bias: number;
    normalBias: number;
    radius: number;            // PCF 柔和半径
    cameraExtent: number;      // 阴影相机正交范围（m，半宽）
  };
  /** drei ContactShadows（近地接触阴影） */
  contact: {opacity: number; blur: number; far: number};
}

const plotExtent = (() => {
  const p = siteSpec().plot;
  return Math.max(p.x1 - p.x0, p.z1 - p.z0) / 2 + 6;   // 覆盖宅基并留出树影余量
})();

const BASE: RenderQuality = {
  ao: {enabled: true, radius: 0.9, distanceExponent: 1.2, thickness: 1.4, samples: 8, intensity: 0.85},
  shadows: {mapSize: 1024, bias: -0.00015, normalBias: 0.02, radius: 2, cameraExtent: plotExtent},
  contact: {opacity: 0.26, blur: 2.4, far: 12},
};

const HIGH: RenderQuality = {
  ao: {enabled: true, radius: 1.1, distanceExponent: 1.1, thickness: 1.6, samples: 16, intensity: 1.0},
  shadows: {mapSize: 2048, bias: -0.00008, normalBias: 0.015, radius: 3, cameraExtent: plotExtent},
  contact: {opacity: 0.34, blur: 3.0, far: 14},
};

export const renderQuality = (presentation: boolean): RenderQuality =>
  presentation ? HIGH : BASE;