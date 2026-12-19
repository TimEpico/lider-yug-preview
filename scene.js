import * as T from './three.module.min.js'
const hero=document.querySelector('.hero'), stage=hero.querySelector('.stage')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const canvas=document.createElement('canvas')
if(canvas.getContext('webgl2',{alpha:true,antialias:true})) start()
function start(){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
 stage.append(canvas)
 const world=new T.Scene(), camera=new T.PerspectiveCamera(36,1,.1,40)
 const steel=new T.MeshStandardMaterial({color:0x9b9790,metalness:.55,roughness:.36})
 const stone=new T.MeshStandardMaterial({color:0x70685c,flatShading:true})
 const light=new T.DirectionalLight(0xffefd7,4),rim=new T.DirectionalLight(0xff9538,6)
 light.position.set(-4,6,3);rim.position.set(3,2,-3)
 world.add(light,rim,new T.HemisphereLight(0xfffaff,0x76513a,1.2))
 function bolt(){
  const group=new T.Group()
  for(const [geo,y] of [[new T.CylinderGeometry(.13,.13,1,24),0],[new T.CylinderGeometry(.26,.26,.18,6),.58],[new T.CylinderGeometry(.28,.28,.045,32),.47]]){
   const part=new T.Mesh(geo,steel);part.position.y=y;group.add(part)
  }
  const points=Array.from({length:220},(_,i)=>new T.Vector3(.13*Math.sin(i*.32),i*.003-.47,.13*Math.cos(i*.32)))
  group.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),220,.02,6),steel))
  return group
 }
 const screw=bolt()
 const pieces=[[.53,.22,.33],[.93,.64,.31],[.82,.12,.19],[.48,.67,.22],[.96,.29,.12],[.62,.76,.14]].map(([x,y,size],i)=>{
  const mesh=i<2?screw.clone():new T.Mesh(new T.DodecahedronGeometry(.66),stone)
  mesh.scale.setScalar(size);world.add(mesh);return {mesh,x,y}
 })
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:510},()=>Math.random()*10-5),3))
 const dust=new T.Points(geo,new T.PointsMaterial({color:0xffbd66,size:.014,transparent:true,opacity:.65}))
 world.add(dust)
 new ResizeObserver(()=>{
  camera.aspect=stage.clientWidth/stage.clientHeight;camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(stage.clientWidth,stage.clientHeight,false)
  draw()
 }).observe(stage)
 let t=0,last=0,burst=0,slide=0
 function draw(){
  const small=innerWidth<=780,progress=reduced.matches?0:Math.min(1,scrollY/stage.clientHeight)
  hero.style.setProperty('--zoom',1+progress*.45)
  camera.position.z=10-progress*4-burst*.6
  pieces.forEach(({mesh,x,y},i)=>{
   const u=small?(i%2?.91:.09):x
   mesh.position.set((u-.5)*6.5*camera.aspect+burst*Math.sin(i+1),(.5-(small?.33+i*.047:y))*6.5+Math.sin(t+i)*.09,0)
   mesh.rotation.set(t*.4+i,t*.7+i,Math.sin(t*.6+i)+slide+burst*3)
   mesh.visible=!small||i<4
  })
  dust.rotation.z=t*.025;renderer.render(world,camera)
 }
 function frame(now){
  if(!hero.classList.contains('is-paused')&&!reduced.matches){
   const dt=Math.min(.05,(now-last)/1000);t+=dt;burst*=Math.exp(-dt*4);draw()
  }
  last=now;requestAnimationFrame(frame)
 }
 new MutationObserver(()=>{slide++;burst=reduced.matches||hero.classList.contains("is-paused")?0:1;draw()}).observe(document.querySelector('#slide-number'),{childList:true})
 new MutationObserver(()=>{if(hero.classList.contains('is-paused')){burst=0;draw()}}).observe(hero,{attributes:true,attributeFilter:['class']})
 requestAnimationFrame(frame)
}
