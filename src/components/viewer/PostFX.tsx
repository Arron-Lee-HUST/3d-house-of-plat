import {useEffect, useMemo} from "react";
import {useFrame, useThree} from "@react-three/fiber";
import {EffectComposer} from "three/examples/jsm/postprocessing/EffectComposer.js";
import {RenderPass} from "three/examples/jsm/postprocessing/RenderPass.js";
import {GTAOPass} from "three/examples/jsm/postprocessing/GTAOPass.js";
import {OutputPass} from "three/examples/jsm/postprocessing/OutputPass.js";
import {renderQuality} from "../../state/render-quality";
import {useViewerStore} from "../../state/viewer-store";

/**
 * 环境光遮蔽 + 输出色域（P1-2）
 *
 * 现状问题：檐底、柱础、阳台板底、勒脚与地面交接处完全没有暗部，画面"平"——
 * 这是最后一个让它不像照片的原因。
 *
 * 用 three 自带的 GTAOPass（Ground Truth AO），不引入新依赖：
 *   RenderPass → GTAOPass（含 Poisson 去噪）→ OutputPass（负责 ACES 与 sRGB）
 *
 * 注意：一旦走 EffectComposer，最终色彩转换必须由 OutputPass 接管，
 * 否则色调映射会被绕过去（画面会发灰/过曝）。
 */
export default function PostFX() {
  const gl = useThree(s => s.gl);
  const scene = useThree(s => s.scene);
  const camera = useThree(s => s.camera);
  const size = useThree(s => s.size);
  const presentation = useViewerStore(s => s.presentation);
  const quality = renderQuality(presentation);

  const composer = useMemo(() => {
    const c = new EffectComposer(gl);
    c.addPass(new RenderPass(scene, camera));

    if (quality.ao.enabled) {
      const gtao = new GTAOPass(scene, camera, size.width, size.height);
      gtao.output = GTAOPass.OUTPUT.Default;
      gtao.blendIntensity = quality.ao.intensity;
      gtao.updateGtaoMaterial({
        radius: quality.ao.radius,
        distanceExponent: quality.ao.distanceExponent,
        thickness: quality.ao.thickness,
        samples: quality.ao.samples,
      });
      // 去噪：AO 采样数不高时靠它把噪点压掉，代价远低于堆高 samples
      gtao.updatePdMaterial({
        lumaPhi: 10, depthPhi: 2, normalPhi: 3,
        radius: 4, radiusExponent: 1, rings: 2, samples: 8,
      });
      c.addPass(gtao);
    }

    c.addPass(new OutputPass());
    return c;
  }, [gl, scene, camera, quality, size.width, size.height]);

  useEffect(() => {
    composer.setSize(size.width, size.height);
  }, [composer, size.width, size.height]);

  useEffect(() => () => composer.dispose(), [composer]);

  // priority > 0 表示接管渲染，R3F 不再自动 render
  useFrame(({gl}, delta) => {
    // EffectComposer 会重写 gl.info.render，若不关掉 autoReset，
    // 统计只会剩下最后一个 OutputPass 的全屏四边形（HUD 显示 Draw 1 / Tri 1）。
    gl.info.autoReset = false;
    gl.info.reset();
    composer.render(delta);
  }, 1);

  return null;
}