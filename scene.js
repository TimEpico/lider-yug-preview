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
 const timber=new T.Group(), paint=new T.Group(), brush=new T.Group()
 const matte=color=>new T.MeshStandardMaterial({color})
 const amber=matte(0xf47712), cream=matte(0xffeed5), dark=matte(0x653419)
 const grain=document.createElement('canvas')
 grain.width=512;grain.height=128
 const ctx=grain.getContext('2d')
 ctx.fillStyle='#edbd84';ctx.fillRect(0,0,512,128)
 ctx.strokeStyle='#9f51284d'
 for(let y=-6;y<136;y+=2){
  ctx.beginPath();ctx.moveTo(0,y)
  ctx.bezierCurveTo(180,y+8*Math.sin(y*.1),310,y-12,512,y+4*Math.cos(y*.25));ctx.stroke()
 }
 const texture=new T.CanvasTexture(grain);texture.colorSpace=T.SRGBColorSpace
 const pine=new T.MeshStandardMaterial({map:texture})
 function part(parent,shape,material,x,y,z){
  const mesh=new T.Mesh(shape,material)
  mesh.position.set(x,y,z);parent.add(mesh);return mesh
 }
 for(let i=0;i<5;i++)part(timber,new T.BoxGeometry(1.38,.03,.87),i%2?dark:pine,0,-.23+i*.03,0)
 part(timber,new T.BoxGeometry(1.63,.25,.25),pine,-.04,.037,.19)
 part(timber,new T.BoxGeometry(1.55,.09,.43),pine,.1,.24,.1).rotation.y=.14
 part(paint,new T.CylinderGeometry(.41,.39,.84,48),cream,0,0,0)
 part(paint,new T.CylinderGeometry(.413,.41,.34,48),amber,0,-.06,0)
 for(const y of [-.42,.42])part(paint,new T.TorusGeometry(.41,.032,10,48),steel,0,y,0).rotation.x=Math.PI/2
 part(paint,new T.CylinderGeometry(.38,.38,.02,48),amber,0,.425,0)
 part(paint,new T.TorusGeometry(.48,.017,8,36,Math.PI),steel,0,.12,0).rotation.x=.6
 part(brush,new T.CapsuleGeometry(.095,.68,6,16),amber,0,-.34,0)
 part(brush,new T.BoxGeometry(.49,.32,.19),steel,0,.14,0)
 for(let i=0;i<22;i++){
  const x=(i-10.5)*.021
  part(brush,new T.BoxGeometry(.022,.49,.15),i%3?cream:pine,x,.53,0)
  part(brush,new T.BoxGeometry(.022,.15+.04*Math.sin(i),.16),amber,x,.75,0)
 }
 const pieces=[[bolt(),.51,.21,.33,.1,.32,-.7],[timber,.9,.16,.78,.82,.265,.45],[paint,.92,.72,.68,.89,.55,-.26],[brush,.52,.76,.59,.12,.566,.72]]
 for(const [mesh] of pieces)world.add(mesh)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:510},()=>Math.random()*10-5),3))
 const dust=new T.Points(geo,new T.PointsMaterial({color:0xffbd66,size:.014,transparent:true,opacity:.65}))
 world.add(dust)
 new ResizeObserver(()=>{
  camera.aspect=stage.clientWidth/stage.clientHeight;camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(stage.clientWidth,stage.clientHeight,false)
  draw()
 }).observe(stage)
 let t=0,last=0,burst=0
 function draw(){
  const small=innerWidth<=780,progress=reduced.matches?0:Math.min(1,scrollY/stage.clientHeight)
  hero.style.setProperty('--zoom',1+progress*.45)
  camera.position.z=10-progress*4-burst*.6
  const height=2*camera.position.z*Math.tan(Math.PI/10)
  pieces.forEach(([mesh,x,y,size,mx,my,angle],i)=>{
   const u=small?mx:x,v=small?my:y
   const scale=small?Math.min(.57,camera.aspect*.97):Math.min(1,camera.aspect*.76)
   mesh.scale.setScalar(i===0?size:size*1.1*scale*height/6.5)
   mesh.position.set((u-.5)*height*camera.aspect,(.5-v+.009*Math.sin(t+i)+burst*.012)*height,0)
   mesh.rotation.set((i===1?.49:.32)+.12*Math.sin(t+i),.34*Math.sin(t*.65+i)+burst*.46,angle+.14*Math.cos(t+i)+burst*.25,'ZXY')
  })
  dust.rotation.z=t*.025;renderer.render(world,camera)
 }
 function frame(now){
  if(!hero.classList.contains('is-paused')&&!reduced.matches){
   const dt=Math.min(.05,(now-last)/1000);t+=dt;burst*=Math.exp(-dt*4);draw()
  }
  last=now;requestAnimationFrame(frame)
 }
 new MutationObserver(()=>{burst=reduced.matches||hero.classList.contains("is-paused")?0:1;draw()}).observe(document.querySelector('#slide-number'),{childList:true})
 new MutationObserver(()=>{if(hero.classList.contains('is-paused')){burst=0;draw()}}).observe(hero,{attributes:true,attributeFilter:['class']})
 requestAnimationFrame(frame)
}
