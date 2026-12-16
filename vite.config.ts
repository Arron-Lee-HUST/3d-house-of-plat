import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

/**
 * 单文件构建：把 JS / CSS 全部内联进 index.html
 *
 * 为什么必须内联（而不是只把 base 改成 "./"）：
 *   · `file://` 下浏览器会拦掉 `<script type="module" src="...">` 的外链 —— 模块脚本受 CORS 限制；
 *   · **内联**的 `<script type="module">` 不产生任何网络请求，所以在 file:// 下可以正常执行。
 * 所以 build 后 dist/index.html 双击即可打开，不需要起服务器。
 *
 * 配套的 build 设置：
 *   · `inlineDynamicImports` —— 保证只产出一个 JS chunk，否则动态 import 会再发请求；
 *   · `cssCodeSplit: false` + 较高的 `assetsInlineLimit` —— CSS 与贴图也一并内联。
 */
function singleFile(): Plugin {
  return {
    name: "hermes-single-file",
    enforce: "post",
    apply: "build",
    generateBundle(_options, bundle) {
      const htmlKey = Object.keys(bundle).find(k => k.endsWith(".html"));
      if (!htmlKey) return;
      const htmlAsset = bundle[htmlKey];
      if (htmlAsset.type !== "asset") return;
      let html = String(htmlAsset.source);

      const norm = (p: string) => p.replace(/^\.?\//, "");
      const used: string[] = [];

      // ① 内联 JS
      html = html.replace(
        /<script\b[^>]*\bsrc="([^"]+\.js)"[^>]*><\/script>/g,
        (m, src: string) => {
          const key = Object.keys(bundle).find(k => k === norm(src));
          if (!key) return m;
          const chunk = bundle[key];
          if (chunk.type !== "chunk") return m;
          used.push(key);
          // 内联时去掉 crossorigin，避免个别浏览器对 file:// 的额外校验
          return `<script type="module">\n${chunk.code}\n</script>`;
        },
      );

      // ② 内联 CSS
      html = html.replace(
        /<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+\.css)"[^>]*>/g,
        (m, href: string) => {
          const key = Object.keys(bundle).find(k => k === norm(href));
          if (!key) return m;
          const asset = bundle[key];
          if (asset.type !== "asset") return m;
          used.push(key);
          return `<style>\n${String(asset.source)}\n</style>`;
        },
      );

      // ③ 去掉 modulepreload（已无意义，且 file:// 下可能报错）
      html = html.replace(/<link\b[^>]*rel="modulepreload"[^>]*>/g, "");

      used.forEach(k => { delete bundle[k]; });
      htmlAsset.source = html;
    },
  };
}

export default defineConfig({
  plugins: [react(), singleFile()],
  // 相对路径：任何仍然外链的资源都能按相对位置找到
  base: "./",
  server: { host: "0.0.0.0", port: 3000 },
  build: {
    cssCodeSplit: false,                 // CSS 合成一个文件，便于内联
    assetsInlineLimit: 4 * 1024 * 1024,  // ≤4MB 的资源（含 512px env.hdr）内联成 data URL
    chunkSizeWarningLimit: 6000,
    rollupOptions: {
      output: {
        inlineDynamicImports: true,        // 只产出一个 JS chunk
        manualChunks: undefined,           // 不拆 vendor，避免多一个请求
      },
    },
  },
});