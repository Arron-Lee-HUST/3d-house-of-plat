import * as THREE from "three";

interface Props { visible:boolean }
const laundryColors=["#e8e4dc","#b8c9d2","#d6b7a8","#f0eee8","#9eabb2"];

function Bar({start,end,radius=0.025,color="#687477"}:{start:[number,number,number];end:[number,number,number];radius?:number;color?:string}) {
  const a=new THREE.Vector3(...start),b=new THREE.Vector3(...end),d=b.clone().sub(a);
  return <mesh position={a.clone().add(b).multiplyScalar(0.5)}
    quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize())}>
    <cylinderGeometry args={[radius,radius,d.length(),8]}/>
    <meshStandardMaterial color={color} metalness={0.42} roughness={0.48}/>
  </mesh>;
}

export default function TerraceLaundry({visible}:Props) {
  if(!visible) return null;
  const x0=4.05,x1=6.25,z=9.45,top=1.92;
  return <group name="F3_OPEN_TERRACE_LAUNDRY_DRYING_RACK">
    {/* Freestanding outdoor drying frame; the terrace remains fully open above. */}
    {[x0,x1].map((x,i)=><group key={i}>
      <mesh position={[x,0.92,z]}><cylinderGeometry args={[0.035,0.045,1.84,10]}/><meshStandardMaterial color="#687477" metalness={0.48} roughness={0.42}/></mesh>
      <mesh position={[x,0.06,z]}><boxGeometry args={[0.58,0.07,0.12]}/><meshStandardMaterial color="#687477" metalness={0.42} roughness={0.48}/></mesh>
    </group>)}
    <Bar start={[x0,top,z]} end={[x1,top,z]} radius={0.032}/>
    <Bar start={[x0,top-0.12,z-0.12]} end={[x1,top-0.12,z-0.12]} radius={0.018}/>
    {laundryColors.map((color,i)=>{
      const x=4.32+i*0.39;
      const y=1.48-(i%2)*0.025;
      return <group key={i} position={[x,y,z+0.015]}>
        <mesh><boxGeometry args={[0.31,0.76,0.035]}/><meshStandardMaterial color={color} roughness={0.94} side={THREE.DoubleSide}/></mesh>
        <Bar start={[-0.13,0.39,0]} end={[0.13,0.39,0]} radius={0.012} color="#aeb5b4"/>
        <mesh position={[0,0.405,0]}><torusGeometry args={[0.045,0.009,6,12,Math.PI]}/><meshStandardMaterial color="#aeb5b4" metalness={0.45}/></mesh>
      </group>;
    })}
    {/* A secondary low folding rack for sheets and small garments. */}
    <group position={[5.15,0.42,10.55]}>
      <Bar start={[-0.82,0.5,-0.32]} end={[0.82,0.5,-0.32]} radius={0.018}/>
      <Bar start={[-0.82,0.5,0.32]} end={[0.82,0.5,0.32]} radius={0.018}/>
      <Bar start={[-0.82,0.5,-0.32]} end={[-0.82,0.5,0.32]} radius={0.018}/>
      <Bar start={[0.82,0.5,-0.32]} end={[0.82,0.5,0.32]} radius={0.018}/>
      <Bar start={[-0.62,0,-0.25]} end={[0.62,0,0.25]} radius={0.018}/>
      <Bar start={[0.62,0,-0.25]} end={[-0.62,0,0.25]} radius={0.018}/>
    </group>
  </group>;
}
