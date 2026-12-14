import * as THREE from "three";

interface Props { visible:boolean; cutaway:boolean }
const railColor="#6e7778";
function Rail({start,end,y,thickness=0.055}:{start:[number,number];end:[number,number];y:number;thickness?:number}) {
  const dx=end[0]-start[0],dz=end[1]-start[1],length=Math.hypot(dx,dz);
  return <mesh position={[(start[0]+end[0])/2,y,(start[1]+end[1])/2]} rotation={[0,-Math.atan2(dz,dx),0]}>
    <boxGeometry args={[length,thickness,thickness]}/><meshStandardMaterial color={railColor} metalness={0.55} roughness={0.42}/>
  </mesh>;
}
export default function TerraceRailing({visible,cutaway}:Props) {
  if(!visible) return null;
  const x0=3.47,x1=6.82,z0=6.86,z1=11.7;
  const edges:[number,number,number,number][]=[[x1,z0,x1,z1],[x0,z1,x1,z1]];
  const posts:THREE.Vector3[]=[];
  edges.forEach(([ax,az,bx,bz])=>{
    const length=Math.hypot(bx-ax,bz-az);
    const count=Math.max(2,Math.ceil(length/0.55));
    for(let i=0;i<=count;i++){
      const t=i/count;
      posts.push(new THREE.Vector3(ax+(bx-ax)*t,0.62,az+(bz-az)*t));
    }
  });
  return <group name="F3_TERRACE_RAILING">
    {edges.map(([ax,az,bx,bz],i)=><group key={i}>
      <Rail start={[ax,az]} end={[bx,bz]} y={0.22}/>
      <Rail start={[ax,az]} end={[bx,bz]} y={1.12}/>
    </group>)}
    {posts.map((p,i)=><mesh key={i} position={p}>
      <boxGeometry args={[0.055,1.18,0.055]}/>
      <meshStandardMaterial color={railColor} metalness={0.55} roughness={0.42} transparent={cutaway} opacity={cutaway?0.35:1}/>
    </mesh>)}
  </group>;
}
