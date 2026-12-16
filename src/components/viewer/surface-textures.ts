import * as THREE from "three";

type SurfaceKind = "plaster" | "roof" | "concrete" | "wood" | "stone" | "fabric" | "rug" | "marble" | "stair" | "grass" | "bark" | "foliage" | "flower" | "timber";

const cache = new Map<SurfaceKind, THREE.CanvasTexture>();
const normalCache = new Map<string, THREE.CanvasTexture>();

/**
 * 由高度（亮度）图生成法线贴图：sobel 求梯度 → 单位法线。
 * 这是"贴图层"里 normal 通道的来源 —— 只有 albedo 会显得平，加了 normal 才有凹凸。
 * 注意法线贴图必须留在线性空间（不设 SRGBColorSpace），否则凹凸方向会失真。
 */
function normalFromCanvas(src: HTMLCanvasElement, strength: number): THREE.CanvasTexture {
  const size = src.width;
  const sctx = src.getContext("2d");
  const out = document.createElement("canvas");
  out.width = out.height = size;
  const octx = out.getContext("2d");
  if (!sctx || !octx) throw new Error("Canvas 2D context unavailable for normal map");
  const img = sctx.getImageData(0, 0, size, size).data;
  const dst = octx.createImageData(size, size);
  const lum = (x: number, y: number) => {
    const xx = (x + size) % size, yy = (y + size) % size;
    const i = (yy * size + xx) * 4;
    return (img[i] * 0.299 + img[i + 1] * 0.587 + img[i + 2] * 0.114) / 255;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (lum(x + 1, y) - lum(x - 1, y)) * strength;
      const dy = (lum(x, y + 1) - lum(x, y - 1)) * strength;
      let nx = -dx, ny = -dy, nz = 1;
      const len = Math.hypot(nx, ny, nz);
      nx /= len; ny /= len; nz /= len;
      const i = (y * size + x) * 4;
      dst.data[i] = (nx * 0.5 + 0.5) * 255;
      dst.data[i + 1] = (ny * 0.5 + 0.5) * 255;
      dst.data[i + 2] = (nz * 0.5 + 0.5) * 255;
      dst.data[i + 3] = 255;
    }
  }
  octx.putImageData(dst, 0, 0);
  const t = new THREE.CanvasTexture(out);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

/** 取某材质的法线贴图（按种类与强度缓存） */
export function surfaceNormal(kind: SurfaceKind, strength = 2.2): THREE.CanvasTexture {
  const key = `${kind}|${strength}`;
  const hit = normalCache.get(key);
  if (hit) return hit;
  const tex = normalFromCanvas(surfaceTexture(kind).image as HTMLCanvasElement, strength);
  normalCache.set(key, tex);
  return tex;
}

function seededNoise(seed:number) {
  let value=seed>>>0;
  return () => { value=(value*1664525+1013904223)>>>0; return value/4294967296; };
}

function createSurface(kind:SurfaceKind) {
  const size=512;
  const canvas=document.createElement("canvas");
  canvas.width=size; canvas.height=size;
  const ctx=canvas.getContext("2d");
  if(!ctx) throw new Error("Canvas 2D context unavailable for procedural material");
  const random=seededNoise(kind.length*9127+41);
  const base:Record<SurfaceKind,string>={plaster:"#d8d2c7",roof:"#68534b",concrete:"#aaa9a2",wood:"#80634a",stone:"#bdb5a8",fabric:"#b7aa99",rug:"#817568",marble:"#d8d3c9",stair:"#d9d1c4",grass:"#7f9668",bark:"#6b5541",foliage:"#4e6d3c",flower:"#c25b6a",timber:"#8a6a45"};
  ctx.fillStyle=base[kind]; ctx.fillRect(0,0,size,size);

  if(kind==="roof") {
    const tileW=64,tileH=42;
    for(let row=0;row<Math.ceil(size/tileH)+1;row++) {
      const offset=row%2?tileW/2:0;
      for(let col=-1;col<Math.ceil(size/tileW)+1;col++) {
        const x=col*tileW+offset,y=row*tileH;
        const shade= Math.round(82+random()*28);
        ctx.fillStyle="rgba(22,14,12,0.24)";
        ctx.beginPath();ctx.roundRect(x+2,y+3,tileW-4,tileH-5,8);ctx.fill();
        ctx.fillStyle="rgba("+shade+","+Math.round(shade*.78)+","+Math.round(shade*.7)+",0.95)";
        ctx.beginPath();ctx.roundRect(x+1,y+1,tileW-4,tileH-7,8);ctx.fill();
        ctx.strokeStyle="rgba(238,220,204,0.18)";ctx.lineWidth=2;
        ctx.beginPath();ctx.moveTo(x+8,y+5);ctx.quadraticCurveTo(x+tileW/2,y-2,x+tileW-8,y+5);ctx.stroke();
      }
    }
  } else if(kind==="wood") {
    for(let i=0;i<38;i++) {
      ctx.strokeStyle="rgba(39,24,14,"+(0.04+random()*0.12)+")";
      ctx.lineWidth=1+random()*3;ctx.beginPath();
      const y=random()*size;ctx.moveTo(0,y);
      ctx.bezierCurveTo(140,y-12,360,y+14,size,y+(random()-.5)*20);ctx.stroke();
    }
    for(let i=0;i<8;i++){ctx.strokeStyle="rgba(38,24,14,0.12)";ctx.beginPath();ctx.ellipse(random()*size,random()*size,8+random()*22,3+random()*8,0,0,Math.PI*2);ctx.stroke();}
  } else if(kind==="fabric" || kind==="rug") {
    for(let i=0;i<9000;i++) {
      const x=random()*size,y=random()*size,a=0.025+random()*0.075;
      ctx.strokeStyle=random()>0.5?"rgba(255,255,255,"+a+")":"rgba(38,31,25,"+a+")";
      ctx.lineWidth=0.45+random()*0.7;ctx.beginPath();
      if(random()>0.5){ctx.moveTo(x,y);ctx.lineTo(x+2+random()*3,y+0.25);}
      else {ctx.moveTo(x,y);ctx.lineTo(x+0.25,y+2+random()*3);}
      ctx.stroke();
    }
    if(kind==="rug") {
      ctx.strokeStyle="rgba(220,205,180,0.32)";ctx.lineWidth=5;ctx.strokeRect(12,12,size-24,size-24);
      ctx.strokeStyle="rgba(45,35,28,0.18)";ctx.lineWidth=2;ctx.strokeRect(22,22,size-44,size-44);
    }
  } else if(kind==="stair") {
    // Fine, low-contrast mineral grain for a warm limestone stair finish.
    for(let i=0;i<11000;i++) {
      const v=random(),alpha=0.018+v*0.045;
      ctx.fillStyle=v>0.52?"rgba(255,252,245,"+alpha+")":"rgba(92,82,68,"+alpha+")";
      const x=random()*size,y=random()*size,r=0.35+random()*1.1;
      ctx.fillRect(x,y,r,r);
    }
    for(let i=0;i<24;i++) {
      const y=random()*size;
      ctx.strokeStyle="rgba(120,108,91,0.025)";ctx.lineWidth=0.6;
      ctx.beginPath();ctx.moveTo(0,y);ctx.bezierCurveTo(160,y-4,350,y+5,size,y+(random()-.5)*8);ctx.stroke();
    }
  } else if(kind==="grass") {
    // 草地：绿色底 + 深浅斑块 + 细碎草叶，外加减淡的修剪条纹
    for(let i=0;i<26;i++) {
      const r=40+random()*120, g=110+random()*40, b=60+random()*30;
      ctx.fillStyle="rgba("+Math.round(r)+","+Math.round(g)+","+Math.round(b)+",0.16)";
      ctx.beginPath();
      ctx.ellipse(random()*size,random()*size,30+random()*90,20+random()*70,random()*Math.PI,0,Math.PI*2);
      ctx.fill();
    }
    for(let i=0;i<5200;i++) {
      const x=random()*size,y=random()*size;
      const v=random();
      ctx.strokeStyle=v>0.55?"rgba(168,192,132,0.20)":"rgba(58,78,42,0.20)";
      ctx.lineWidth=0.6+random()*0.7;
      ctx.beginPath();ctx.moveTo(x,y);
      ctx.lineTo(x+(random()-0.5)*2.2,y-1.6-random()*2.6);ctx.stroke();
    }
    for(let x=0;x<size;x+=64) {
      ctx.fillStyle="rgba(255,255,255,0.028)";
      ctx.fillRect(x,0,32,size);
    }
  } else if(kind==="bark") {
    // 树皮：纵向裂纹 + 横向皮孔，深浅交错
    for(let i=0;i<150;i++) {
      const x=random()*size, w=1.5+random()*7;
      ctx.strokeStyle=random()>0.45?"rgba(28,18,12,"+(0.20+random()*0.35)+")":"rgba(196,176,150,"+(0.07+random()*0.16)+")";
      ctx.lineWidth=w*0.55;
      ctx.beginPath();
      ctx.moveTo(x,0);
      for(let y=0;y<=size;y+=28) ctx.lineTo(x+(random()-0.5)*9, y);
      ctx.stroke();
    }
    for(let i=0;i<420;i++) {
      const x=random()*size,y=random()*size;
      ctx.strokeStyle="rgba(30,20,14,"+(0.10+random()*0.22)+")";
      ctx.lineWidth=0.6+random()*1.1;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+2+random()*7,y+(random()-0.5)*2);ctx.stroke();
    }
    for(let i=0;i<900;i++) {
      ctx.fillStyle=random()>0.5?"rgba(210,190,166,0.07)":"rgba(24,16,10,0.09)";
      ctx.fillRect(random()*size,random()*size,1+random()*2.4,1+random()*2.4);
    }
  } else if(kind==="foliage") {
    // 树叶：大量小叶片按簇分布，叶间留暗缝 → 远看是蓬松树冠
    for(let c=0;c<70;c++) {
      const cx=random()*size, cy=random()*size;
      const n=14+Math.floor(random()*22);
      for(let i=0;i<n;i++) {
        const a=random()*Math.PI*2, r=random()*34;
        const x=cx+Math.cos(a)*r, y=cy+Math.sin(a)*r;
        const shade=58+Math.floor(random()*58);
        ctx.fillStyle="rgba("+Math.round(shade*0.55)+","+shade+","+Math.round(shade*0.52)+","+(0.55+random()*0.35)+")";
        ctx.beginPath();
        ctx.ellipse(x,y,2.2+random()*5.2,1.3+random()*3.0,random()*Math.PI,0,Math.PI*2);
        ctx.fill();
      }
    }
    for(let i=0;i<2600;i++) {
      const x=random()*size,y=random()*size;
      ctx.fillStyle=random()>0.5?"rgba(150,180,110,0.18)":"rgba(22,34,18,0.22)";
      ctx.fillRect(x,y,1+random()*2,1+random()*2);
    }
  } else if(kind==="flower") {
    // 花丛：深绿叶底 + 花瓣簇（粉/红/白）+ 花心
    ctx.fillStyle="#3d5830"; ctx.fillRect(0,0,size,size);
    for(let i=0;i<1400;i++) {
      ctx.fillStyle=random()>0.5?"rgba(120,160,90,0.20)":"rgba(20,32,16,0.26)";
      ctx.fillRect(random()*size,random()*size,1+random()*2.2,1+random()*3.4);
    }
    const petals=["#e08fa0","#cf5f73","#f2e6d8","#d98a55","#b8495f"];
    for(let c=0;c<46;c++) {
      const cx=random()*size, cy=random()*size, pr=4+random()*9;
      const col=petals[Math.floor(random()*petals.length)];
      for(let p=0;p<5+Math.floor(random()*3);p++) {
        const a=(p/(5+Math.floor(random()*3)))*Math.PI*2+random();
        ctx.fillStyle=col; ctx.globalAlpha=0.72+random()*0.28;
        ctx.beginPath();
        ctx.ellipse(cx+Math.cos(a)*pr*0.62, cy+Math.sin(a)*pr*0.62, pr*0.52, pr*0.34, a, 0, Math.PI*2);
        ctx.fill();
      }
      ctx.globalAlpha=1;
      ctx.fillStyle="#e8c457";
      ctx.beginPath();ctx.arc(cx,cy,pr*0.26,0,Math.PI*2);ctx.fill();
    }
  } else if(kind==="timber") {
    // 木铺板：横向板缝 + 木纹 + 钉眼
    const boardH=size/8;
    for(let b=0;b<8;b++) {
      const y=b*boardH;
      const v=0.86+random()*0.26;
      ctx.fillStyle="rgba("+Math.round(150*v)+","+Math.round(112*v)+","+Math.round(74*v)+",0.55)";
      ctx.fillRect(0,y,size,boardH-2);
      ctx.fillStyle="rgba(30,20,12,0.55)";
      ctx.fillRect(0,y+boardH-2,size,2);
      for(let i=0;i<26;i++) {
        const yy=y+random()*(boardH-3);
        ctx.strokeStyle="rgba(58,38,22,"+(0.05+random()*0.14)+")";
        ctx.lineWidth=0.5+random()*1.6;
        ctx.beginPath();ctx.moveTo(0,yy);ctx.bezierCurveTo(150,yy-3,340,yy+3,size,yy+(random()-0.5)*8);ctx.stroke();
      }
      ctx.fillStyle="rgba(40,40,44,0.5)";
      for(const px of [18,size-18]) { ctx.beginPath();ctx.arc(px+random()*6,y+boardH*0.32,1.7,0,Math.PI*2);ctx.fill(); }
    }
  } else if(kind==="marble") {
    for(let i=0;i<24;i++) {
      let x=random()*size,y=random()*size;ctx.beginPath();ctx.moveTo(x,y);
      for(let j=0;j<7;j++){x+=12+random()*28;y+=(random()-.5)*18;ctx.lineTo(x,y);}
      ctx.strokeStyle="rgba(105,99,89,"+(0.035+random()*0.09)+")";ctx.lineWidth=0.6+random()*1.5;ctx.stroke();
    }
  } else {
    const count=kind==="plaster"?13000:9000;
    for(let i=0;i<count;i++) {
      const v=random(),alpha=kind==="plaster"?0.025+v*0.08:0.035+v*0.1;
      ctx.fillStyle=v>0.5?"rgba(255,255,255,"+alpha+")":"rgba(35,31,27,"+alpha+")";
      const x=random()*size,y=random()*size,r=kind==="plaster"?0.35+random()*1.2:0.5+random()*2;
      ctx.fillRect(x,y,r,r);
    }
    if(kind==="stone") {
      ctx.strokeStyle="rgba(70,61,51,0.13)";ctx.lineWidth=1;
      for(let y=0;y<size;y+=128){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(size,y+(random()-.5)*8);ctx.stroke();}
    }
  }

  const texture=new THREE.CanvasTexture(canvas);
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=8;
  texture.needsUpdate=true;
  cache.set(kind,texture);
  return texture;
}

export function surfaceTexture(kind:SurfaceKind) {
  return cache.get(kind) ?? createSurface(kind);
}

export function surfaceMaterial(kind:SurfaceKind, color:string, roughness:number, extra:Partial<THREE.MeshStandardMaterialParameters>={}) {
  const map=surfaceTexture(kind);
  return new THREE.MeshStandardMaterial({
    color, map, bumpMap:map, bumpScale:kind==="roof"?0.035:kind==="plaster"?0.012:0.02,
    roughness, metalness:kind==="wood"?0.02:0, ...extra
  });
}
