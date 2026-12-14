import * as THREE from "three";

type SurfaceKind = "plaster" | "roof" | "concrete" | "wood" | "stone" | "fabric" | "rug" | "marble" | "stair";

const cache = new Map<SurfaceKind, THREE.CanvasTexture>();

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
  const base:Record<SurfaceKind,string>={plaster:"#d8d2c7",roof:"#68534b",concrete:"#aaa9a2",wood:"#80634a",stone:"#bdb5a8",fabric:"#b7aa99",rug:"#817568",marble:"#d8d3c9",stair:"#d9d1c4"};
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
