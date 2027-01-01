// A pose is always evaluated from the file's transforms, never from the last frame.
function axisTurn(axis,degrees){
 const half=degrees*Math.PI/360,rotation=[0,0,0,Math.cos(half)]
 rotation[axis]=Math.sin(half)
 return trs({rotation})
}
function localTurn(angles){
 return angles.reduce((m,a,i)=>a?mul(m,axisTurn(i,a)):m,ident())
}
// Rotate about a joint's world pivot without rotating its translation.
function pivotTurn(m,axis,angle){
 const turned=mul(axisTurn(axis,angle),m)
 for(let i=12;i<15;i++)turned[i]=m[i]
 return turned
}
function stepPreview(o){
 // Recognize common Mixamo, GTA and biped limb names. Require both leg chains.
 const limbs=new Map()
 for(const j of o.joints){
  const label=j.name.toLowerCase().replace(/^.*:|^mixamorig|^bip\d+|^skel_/g,'')
   .replace(/_0\d+$/,'').replace(/[\s_.-]/g,'').replace(/^left/,'l').replace(/^right/,'r')
  const side=label[0],part=label.slice(1)
  if(!['l','r'].includes(side))continue
  const kind=({thigh:'hip',upleg:'hip',upperleg:'hip',calf:'knee',leg:'knee',lowerleg:'knee',foot:'foot',
   arm:'arm',upperarm:'arm',forearm:'elbow',lowerarm:'elbow'})[part]
  if(kind)limbs.set(side+kind,j)
 }
 const actions=new Map()
 for(const side of ['l','r']){
  const limb=kind=>limbs.get(side+kind)
  const hip=limb('hip'),knee=limb('knee'),foot=limb('foot')
  if(!hip||!knee||knee.parent!==hip.id||o.world[hip.id][13]<=o.world[knee.id][13])return null
  const sign=side==='l'?1:-1
  // Bend only the raised leg. Keep the supporting foot in its rest pose.
  const lift=s=>Math.max(0,sign*s)**2
  actions.set(hip.id,(m,s)=>pivotTurn(m,0,-31*lift(s)))
  actions.set(knee.id,(m,s)=>pivotTurn(m,0,52*lift(s)))
  if(foot?.parent===knee.id)actions.set(foot.id,(m,s)=>pivotTurn(m,0,-17*lift(s)))
  const arm=limb('arm'),elbow=limb('elbow')
  if(arm&&elbow?.parent===arm.id){
   const a=o.world[arm.id],b=o.world[elbow.id]
   const spread=Math.atan2(b[12]-a[12],a[13]-b[13])*180/Math.PI
   const down=-Math.sign(spread)*Math.min(82,Math.max(0,Math.abs(spread)-13))
   actions.set(arm.id,(m,s)=>pivotTurn(pivotTurn(m,2,down),0,sign*19*s))
   actions.set(elbow.id,(m,s)=>pivotTurn(m,0,-12+sign*7*s))
  }
 }
 return {name:'原地踏步',duration:1.25,preview(id,m,t){
  const fn=actions.get(id)
  if(!fn)return m
  const phase=t*2*Math.PI/1.25
  return fn(m,Math.sin(phase))
 }}
}
function initMotion(o){
 const selected=o.joints.find(j=>/^(skel_|mixamorig:)?(head|neck)(_[0-9]+)?$/i.test(j.name))||o.joints[0]
 const motion=o.motion={selected:selected?.id,angles:new Map(),offsets:new Map(),visible:null,
  resting:true,speed:1,loop:true,points:[],axis:0,filter:'',source:o.clips.length?'clip':'rest'}
 motion.step=stepPreview(o)
 if(!o.clips.length&&o.joints.length)motion.source=motion.step?'step':'sweep'
 motion.sweep={name:'单关节试动',duration:2,preview:(id,m,t)=>id===motion.selected?mul(m,axisTurn(motion.axis,24*Math.sin(Math.PI*t))):m}
}
function activeMotion(o){
 const r=o.motion
 return r.source==='clip'?o.clips[o.clipIndex]:r.source==='rest'?null:r[r.source]
}
function poseAt(o,time,resting=false){
 o.motion.resting=resting
 const a=resting?null:activeMotion(o)
 o.time=time
 o.update(a?.tracks?a:null,time,o.motion.offsets,a?.preview)
 o.syncMesh=dirty=true
}
function advanceMotion(o,dt){
 const a=activeMotion(o)
 if(!a?.duration){o.playing=false;return}
 let t=o.time+dt*o.motion.speed
 if(t>=a.duration){
  if(o.motion.loop)t%=a.duration
  else{t=a.duration;o.playing=false}
 }
 poseAt(o,t)
 if(o===scene)syncTransport()
}
function syncTransport(){
 const a=activeMotion(scene),end=a?.duration||0
 const seek=el('motionTime'),on=scene.playing
 seek.max=end||1;seek.value=scene.time
 seek.style.setProperty('--fill',(end?100*scene.time/end:0)+'%')
 el('timeCode').textContent=scene.time.toFixed(2)+' / '+end.toFixed(2)+' s'
 for(const id of ['motionPlay','play']){
  const b=el(id),label=on?'暂停':'播放'
  if(b.title!==label){
   b.title=label;b.setAttribute('aria-label',label)
   b.innerHTML=icon(on?'pause':'play')+(id==='motionPlay'?label:'')
  }
  b.disabled=!end
 }
 for(const id of ['motionTime','prevFrame','nextFrame'])el(id).disabled=!end
}
function togglePlay(){
 const a=activeMotion(scene)
 if(!a?.duration)return
 if(!scene.playing&&scene.time>=a.duration)poseAt(scene,0)
 scene.playing=!scene.playing
 syncTransport()
}
function selectMotion(value,start=false){
 const r=scene.motion
 if(value.startsWith('file:')){
  scene.clipIndex=Number(value.slice(5));r.source='clip'
 }else r.source=value
 poseAt(scene,0)
 scene.playing=!!(start&&activeMotion(scene)?.duration)
 syncMotion()
}
function jointOptions(){
 const r=scene.motion,term=r.filter.trim().toLowerCase()
 const list=scene.joints.filter(j=>j.name.toLowerCase().includes(term)||String(j.id)===term)
 const select=el('jointList')
 select.replaceChildren(...list.map(j=>new Option(j.name+'  ·  '+j.id,j.id)))
 select.disabled=!list.length
 if(!list.length)select.append(new Option('无匹配关节',''))
 else if(list.some(j=>j.id===r.selected))select.value=r.selected
 else{
  select.prepend(new Option('选择匹配关节 ('+list.length+')',''))
  select.value=''
 }
}
function syncJoint(){
 const r=scene.motion,j=scene.joints.find(b=>b.id===r.selected)
 if(!j)return
 const parent=scene.joints.find(b=>b.id===j.parent)
 el('jointLabel').textContent=j.name
 el('jointParent').textContent=parent?'↑ '+parent.name:'根关节'
 el('jointParent').disabled=!parent
 const angles=r.angles.get(j.id)||[0,0,0]
 for(const [i,k] of ['X','Y','Z'].entries()){
  const slider=el('rotate'+k)
  slider.value=angles[i]
  slider.style.setProperty('--fill',(50+angles[i]/3.6)+'%')
  el('degrees'+k).textContent=angles[i]+'°'
 }
 el('clearJoint').disabled=!r.offsets.has(j.id)
 el('poseCount').textContent=r.offsets.size?'已调 '+r.offsets.size+' 个':'局部旋转'
}
function chooseJoint(id){
 const r=scene.motion
 r.selected=id;r.filter='';el('jointSearch').value=''
 jointOptions();syncJoint()
 if(r.source==='sweep'&&!r.resting)poseAt(scene,scene.time)
 dirty=true
}
function syncMotion(){
 if(!scene.motion)initMotion(scene)
 const r=scene.motion,n=scene.joints.length,clips=scene.clips.length
 if(!el('motionPanel').hidden&&r.visible===null)r.visible=!!n
 el('jointTotal').textContent=n
 el('skinTotal').textContent=scene.parts.filter(q=>q.skin).length
 el('clipTotal').textContent=clips
 el('motionStatus').textContent=n?'显示骨骼':clips?'节点或形变动画':'无蒙皮骨骼'
 el('showRig').disabled=!n
 el('showRig').setAttribute('aria-checked',!!r.visible)
 el('jointControls').hidden=!n
 el('transport').hidden=!n&&!clips
 el('noMotion').hidden=!!n
 el('noMotion').textContent=clips?'模型有动画片段，但没有可调的蒙皮关节。':'未发现蒙皮关节或动画。可打开带骨骼的 GLB，或在帮助中打开机器人示例。'
 el('clipHint').hidden=!n||!!clips
 el('motionSpeed').value=r.speed;el('motionLoop').setAttribute('aria-checked',r.loop)
 const choices=scene.clips.map((a,i)=>['文件 · '+a.name,'file:'+i])
 if(r.step)choices.push(['测试 · 原地踏步','step'])
 if(n)choices.push(['测试 · 单关节试动','sweep'])
 const key=r.source==='clip'?'file:'+scene.clipIndex:r.source
 for(const list of [clip,el('motionSource')]){
  list.replaceChildren(...choices.map(([text,value])=>new Option(text,value)))
  list.value=key
 }
 el('clips').hidden=!choices.length
 el('motionTab').classList.toggle('hasRig',!!n)
 el('sweepAxis').hidden=r.source!=='sweep'
 el('testAxis').value=r.axis
 el('clipHint').textContent='文件未带动作。选择测试动作后点击播放，或直接调整关节。'
 el('jointSearch').value=r.filter
 jointOptions();syncJoint();syncTransport()
}
el('play').onclick=el('motionPlay').onclick=togglePlay
clip.onchange=el('motionSource').onchange=e=>selectMotion(e.target.value,scene.playing)
el('motionSpeed').onchange=e=>{scene.motion.speed=Number(e.target.value)}
el('motionLoop').onclick=()=>{
 const r=scene.motion;r.loop=!r.loop;el('motionLoop').setAttribute('aria-checked',r.loop)
}
function seekMotion(time){
 scene.playing=false
 poseAt(scene,Math.max(0,Math.min(activeMotion(scene)?.duration||0,time)))
 syncTransport()
}
el('motionTime').oninput=e=>seekMotion(Number(e.target.value))
el('prevFrame').onclick=()=>seekMotion(scene.time-1/30)
el('nextFrame').onclick=()=>seekMotion(scene.time+1/30)
el('testAxis').onchange=e=>{scene.motion.axis=Number(e.target.value);poseAt(scene,scene.time)}
el('showRig').onclick=()=>{
 const r=scene.motion;r.visible=!r.visible
 el('showRig').setAttribute('aria-checked',r.visible);dirty=true
}
el('jointSearch').oninput=e=>{scene.motion.filter=e.target.value;jointOptions()}
el('jointSearch').onkeydown=e=>{
 if(e.key==='Enter'&&!el('jointList').disabled)chooseJoint(Number([...el('jointList').options].find(o=>o.value!=='').value))
}
el('jointList').onchange=e=>{if(e.target.value!=='')chooseJoint(Number(e.target.value))}
el('jointParent').onclick=()=>chooseJoint(scene.joints.find(j=>j.id===scene.motion.selected).parent)
function setAngles(angles){
 const r=scene.motion,id=r.selected
 if(angles.some(Boolean)){r.angles.set(id,angles);r.offsets.set(id,localTurn(angles))}
 else{r.angles.delete(id);r.offsets.delete(id)}
 scene.playing=false;poseAt(scene,scene.time,r.resting);syncTransport();syncJoint()
}
for(const [i,k] of ['X','Y','Z'].entries()){
 el('rotate'+k).oninput=e=>{
  const r=scene.motion,angles=(r.angles.get(r.selected)||[0,0,0]).slice()
  angles[i]=Number(e.target.value);setAngles(angles)
 }
}
el('clearJoint').onclick=()=>setAngles([0,0,0])
el('clearPose').onclick=()=>{
 const r=scene.motion
 r.offsets.clear();r.angles.clear();scene.playing=false
 poseAt(scene,0,true);syncMotion()
}
// The 2D guide uses the same perspective and split viewports as WebGL.
// It is intentionally excluded from model screenshots and AI subject exports.
function drawRig(eye){
 const overlay=el('rigOverlay')
 overlay.hidden=!models.some(o=>o.motion?.visible)
 if(overlay.hidden)return
 const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(2,devicePixelRatio||1)
 if(!w||!h)return
 const ctx=overlay.getContext('2d')
 if(overlay.width!==Math.round(w*dpr))overlay.width=Math.round(w*dpr)
 if(overlay.height!==Math.round(h*dpr))overlay.height=Math.round(h*dpr)
 ctx.setTransform(1,0,0,1,0,0)
 ctx.clearRect(0,0,overlay.width,overlay.height)
 ctx.scale(dpr,dpr)
 for(const [i,o] of models.entries()){
  const r=o.motion
  if(!r?.visible)continue
  const box=displayBox(o),pane=w/models.length,points=new Map()
  ctx.save();ctx.beginPath();ctx.rect(i*pane,0,pane,h);ctx.clip()
  for(const {id,parent} of o.joints){
   const m=o.world[id],p=box.center.map((c,k)=>(m[k+12]-c)/box.size-eye[k])
   const depth=-dot(p,basis.slice(6))
   if(depth<=.001)continue
   const scale=h/(2*fov*depth),x=(i+.5)*pane+scale*dot(p,basis.slice(0,3)),y=h/2-scale*dot(p,basis.slice(3,6))
   points.set(id,{id,parent,x,y,depth})
  }
  r.points=Array.from(points.values())
  const lines=selected=>{
   ctx.beginPath()
   for(const p of r.points){
    const q=points.get(p.parent)
    if(!q||selected!==(r.selected===p.id||r.selected===p.parent))continue
    ctx.moveTo(q.x,q.y);ctx.lineTo(p.x,p.y)
   }
   ctx.lineCap='round';ctx.strokeStyle='#151427bb';ctx.lineWidth=selected?5:3.5;ctx.stroke()
   ctx.strokeStyle=selected?'#ffc16e':'#61e7d8';ctx.lineWidth=selected?3:1.6;ctx.stroke()
  }
  lines(false);lines(true)
  function mark(p,selected){
   ctx.beginPath();ctx.arc(p.x,p.y,selected?5:2.8,0,Math.PI*2)
   ctx.fillStyle=selected?'#ffb14a':'#d4fff9';ctx.fill()
   ctx.strokeStyle=selected?'#fff':'#134340';ctx.lineWidth=1.3;ctx.stroke()
  }
  for(const p of r.points)mark(p,false)
  if(points.has(r.selected))mark(points.get(r.selected),true)
  ctx.restore()
 }
}
function pickJoint(e){
 const r=scene.motion
 if(!r?.visible||e.button!==0||e.shiftKey)return
 const rect=canvas.getBoundingClientRect()
 let best=e.pointerType==='touch'?16:10,hit
 for(const p of r.points){
  const distance=Math.hypot(e.clientX-rect.left-p.x,e.clientY-rect.top-p.y)
  if(distance<best||(distance===best&&p.depth<hit?.depth)){hit=p;best=distance}
 }
 if(hit){chooseJoint(hit.id);el('motionTab').click()}
}
