/// <reference types="vite/client" />

// 显式声明 HDR 的 ?url 导入（vite/client 的通配规则覆盖不到 .hdr 时会用到）
declare module "*.hdr?url" {
  const src: string;
  export default src;
}

declare module "*.hdr" {
  const src: string;
  export default src;
}