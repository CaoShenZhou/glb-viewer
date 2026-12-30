let timer,playing=false,time=0,loading=0,syncMesh=false
const stage=el('stage'),view=el('view'),clip=el('clip')
function toast(s){clearTimeout(timer);el('toast').textContent=s;el('toast').hidden=false;timer=setTimeout(()=>el('toast').hidden=true,3500)}
function fit(){
 if(!scene)return
 pan=[0,0,0];camera()
 const {size,dim}=scene.box,ratio=canvas.clientWidth/Math.max(1,canvas.clientHeight)
 dist=.2
 for(let i=0;i<8;i++){
 const q=dim.map((v,j)=>v*((i&(1<<j))?1:-1)*.5/size),x=Math.abs(dot(q,basis.slice(0,3))),y=Math.abs(dot(q,basis.slice(3,6)))
 dist=Math.max(dist,dot(q,basis.slice(6))+Math.max(x/ratio/.83,y/(scene.clips.length?.64:.74))/fov)
 }
 dirty=true
}
const directions=[[0,.13],[0,0],[Math.PI,0],[-Math.PI/2,0],[Math.PI/2,0],[0,Math.PI/2],[0,-Math.PI/2]]
function setView(i){
 view.selectedIndex=i;[az,alt]=directions[i]
 if(i===0&&scene?.example){az=.52;alt=.18}
 if(i!==0)setSwitch('spin',false)
 fit();dirty=true
}
function drawAxes(){
 const colors=['#f57386','#72d999','#69aaff'],letters='XYZ'
 el('axes').innerHTML=[1,-1].flatMap(s=>[0,1,2].map(i=>({i,s,x:basis[i]*29*s,y:-basis[i+3]*29*s,z:basis[i+6]*s}))).sort((a,b)=>a.z-b.z).map(({i,s,x,y})=>{
 const c=colors[i],v=(s===1?[4,5,1]:[3,6,2])[i]
 return '<g data-v="'+v+'"><line x2="'+x+'" y2="'+y+'" stroke="'+c+'" stroke-width="1.7" opacity="'+(s===1?1:.48)+'"/><circle cx="'+x+'" cy="'+y+'" r="'+(s===1?9:4)+'" fill="'+(s===1?c:'#434553')+'" stroke="'+c+'"/>'+(s===1?'<text x="'+x+'" y="'+(y+4)+'" text-anchor="middle" fill="#141620">'+letters[i]+'</text>':'')+'</g>'
 }).join('')
}
el('axes').onclick=e=>{let g=e.target.closest('g');if(g)setView(+g.dataset.v)}
view.onchange=()=>setView(view.selectedIndex)
function info(){
 const o=scene,g=o.g,n=v=>v.toLocaleString('en-US')
 let rows=[['文件名',o.name],['文件大小',(o.bytes/1048576).toFixed(2)+' MB'],['格式','GLB '+g.asset.version],['网格',n(g.meshes.length)],['顶点',n(o.parts.reduce((s,p)=>s+p.p.length/3,0))],['三角面',n(o.parts.reduce((s,p)=>s+(p.mode===4?Math.floor(p.idx.length/3):p.mode>4?p.idx.length-2:0),0))],['材质',g.materials?.length||0],['贴图',g.images?.length||0],['动画',o.clips.length],...o.box.dim.map((v,i)=>['XYZ'[i]+' 轴尺寸',+v.toPrecision(5)+' m'])]
 el('info').replaceChildren()
 for(let [i,row] of rows.entries()){
 if([0,3,9].includes(i))el('info').append(document.createElement('section'))
 const div=document.createElement('div');div.className='row'
 row.forEach((v,i)=>{let e=document.createElement(i?'b':'span');e.textContent=v;div.append(e)})
 el('info').lastChild.append(div)
 }
}
function play(v){playing=v;el('play').innerHTML=icon(v?'pause':'play');el('play').title=v?'暂停动画':'播放动画'}
el('play').onclick=()=>play(!playing)
clip.onchange=()=>{time=0;scene.update(scene.clips[clip.selectedIndex],0);syncMesh=true;dirty=true}
async function loadFile(file){
 if(el('assets').open)return
 if(file&&!/\.glb$/i.test(file.name))return toast('请选择 .glb 格式的模型文件')
 const ticket=++loading;el('busy').hidden=false;el('toast').hidden=true
 try{
 await new Promise(r=>setTimeout(r,30))
 const data=file?await file.arrayBuffer():rover()
 const o=await prepare(readGLB(data))
 if(ticket!==loading){release(o);return}
 release(scene);scene=o;scene.example=!file;scene.name=file?.name||'Rover.glb'
 el('name').textContent=scene.name;el('name').title=scene.name;el('sample').hidden=!!file
 document.body.classList.remove('empty','panel')
 el('clips').hidden=!o.clips.length;clip.replaceChildren(...o.clips.map((a,i)=>new Option(a.name,i)));play(false);time=0
 setView(0);info();render()
 }catch(e){console.error(e);toast(e.constructor===Error?e.message:'无法解析该模型，请检查 GLB 文件是否完整')}
 finally{if(ticket===loading)el('busy').hidden=true}
}
const picker=()=>el('file').click()
el('open').onclick=el('choose').onclick=picker
el('file').onchange=e=>{let f=e.target.files[0];if(f)loadFile(f);e.target.value=''}
el('example').onclick=el('demo').onclick=()=>loadFile(null)
window.ondragover=e=>{e.preventDefault();el('drop').hidden=el('assets').open}
window.ondragleave=e=>{if(!e.relatedTarget)el('drop').hidden=true}
window.ondrop=e=>{e.preventDefault();el('drop').hidden=true;const f=e.dataTransfer.files[0];if(f)loadFile(f)}
el('help').onclick=()=>el('dialog').showModal();el('close').onclick=()=>el('dialog').close()
el('small').onclick=()=>document.body.classList.toggle('panel')
el('shade').onclick=()=>document.body.classList.remove('panel')
for(let tab of ['displayTab','infoTab'])el(tab).onclick=()=>{
 const a=tab==='displayTab'
 el('displayTab').setAttribute('aria-selected',a);el('infoTab').setAttribute('aria-selected',!a)
 el('settings').hidden=!a;el('info').hidden=a
}
function setSwitch(id,val){state[id]=val;el(id).setAttribute('aria-checked',val);dirty=true}
for(let e of all('.switch'))e.onclick=()=>setSwitch(e.id,!state[e.id])
const modes=all('.modes button'),swatches=all('.colors>*')
modes.forEach((e,i)=>e.onclick=()=>{state.mode=i;modes.forEach(b=>b.setAttribute('aria-pressed',b===e));dirty=true})
function background(e,hex){
 state.gradient=e===swatches[0];state.bg=hex.slice(1).match(/../g).map(s=>parseInt(s,16)/255)
 swatches.forEach(b=>b.setAttribute('aria-pressed',b===e))
 stage.classList.toggle('light',dot(state.bg,[.299,.587,.114])>.56);dirty=true
}
swatches.slice(0,-1).forEach(e=>e.onclick=()=>background(e,e.style.getPropertyValue('--clr').trim()))
el('color').oninput=e=>background(e.target.parentNode,e.target.value)
el('power').oninput=()=>{const p=el('power');state.power=+p.value;p.style.setProperty('--fill',state.power*50+'%');el('value').value=state.power.toFixed(2);dirty=true}
el('studio').onchange=()=>{state.studio=el('studio').selectedIndex;dirty=true}
el('reset').onclick=()=>{
 modes[0].click();swatches[0].click();el('studio').selectedIndex=0;el('studio').onchange();el('power').value=1;el('power').oninput()
 for(let id of ['grid','shadow','spin'])setSwitch(id,id!=='spin')
 setView(0)
}
function zoom(f){dist=Math.max(.025,Math.min(90,dist*f));dirty=true}
el('plus').onclick=()=>zoom(.8);el('minus').onclick=()=>zoom(1.25)
el('home').onclick=()=>setView(0);el('fit').onclick=fit
el('capture').onclick=()=>{
 render();const a=document.createElement('a')
 a.download=scene.name.replace(/\.glb$/i,'')+'.png'
 canvas.toBlob(blob=>{if(!blob)return toast('截图失败');a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)})
}
async function fullscreen(){
 let on=document.body.classList.toggle('focus')
 try{if(on)await document.documentElement.requestFullscreen();else if(document.fullscreenElement)await document.exitFullscreen()}catch{}
 dirty=true
}
document.onfullscreenchange=()=>{if(!document.fullscreenElement)document.body.classList.remove('focus');dirty=true}
el('full').onclick=el('exit').onclick=fullscreen
window.onkeydown=e=>{
 if(el('dialog').open||el('assets').open)return
 if(e.key==='Escape'){document.body.classList.remove('focus','panel');return}
 if((e.ctrlKey||e.metaKey)&&e.code==='KeyO'){e.preventDefault();picker();return}
 if(!scene||e.ctrlKey||e.metaKey||e.altKey||/INPUT|SELECT/.test(e.target.tagName))return
 if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();el('spin').click()}
 if(e.code==='KeyR')setView(0)
 if(e.code==='KeyF')fit()
}
const pointers=new Map()
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onwheel=e=>{e.preventDefault();if(scene)zoom(Math.exp(Math.min(1,Math.max(-1,e.deltaY*(e.deltaMode?.04:.0013)))))}
canvas.ondblclick=fit
canvas.onpointerdown=e=>{if(scene){canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY])}}
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>pointers.delete(e.pointerId)
canvas.onpointermove=e=>{
 const a=pointers.get(e.pointerId);if(!a||!scene)return
 const b=[e.clientX,e.clientY],dx=b[0]-a[0],dy=b[1]-a[1]
 pointers.set(e.pointerId,b)
 if(pointers.size===2||e.buttons!==1||e.shiftKey){
 const second=[...pointers.values()].find(v=>v!==b)
 if(second)zoom((Math.hypot(...vsub(a,second))||1)/(Math.hypot(...vsub(b,second))||1))
 const k=dist*fov*(second?1:2)/canvas.clientHeight
 pan=pan.map((v,i)=>v+k*(dy*basis[3+i]-dx*basis[i]))
 }else{
 az-=dx*.008;alt=Math.min(Math.PI/2,Math.max(-Math.PI/2,alt+dy*.008));view.selectedIndex=0
 }
 dirty=true
}
new ResizeObserver(()=>{dirty=true}).observe(canvas)
let then=performance.now()
function frame(now){
 const dt=Math.min(.1,(now-then)/1000);then=now
 if(el('assets').open){requestAnimationFrame(frame);return}
 if(state.spin&&scene&&!pointers.size){az+=dt*.48;view.selectedIndex=0;dirty=true}
 if(playing&&scene){let c=scene.clips[clip.selectedIndex];time=(time+dt)%(c.duration||1);scene.update(c,time);dirty=syncMesh=true}
 if(dirty){if(scene)render(syncMesh);else emptyView();syncMesh=false}
 requestAnimationFrame(frame)
}
function emptyView(){
 const w=canvas.width=Math.max(1,canvas.clientWidth*devicePixelRatio),h=canvas.height=Math.max(1,canvas.clientHeight*devicePixelRatio)
 gl.viewport(0,0,w,h);gl.disable(gl.DEPTH_TEST);gl.useProgram(floor.p)
 az=.48;alt=.23;dist=2.7
 let u=floor.u;gl.uniform3fv(u.eye,camera());gl.uniformMatrix3fv(u.basis,false,basis);gl.uniform1f(u.fov,fov);gl.uniform1f(u.aspect,w/h)
 gl.uniform3fv(u.bg,state.bg);gl.uniform1f(u.ground,-.29);gl.uniform1f(u.spread,.8)
 gl.uniform1i(u.flags,+state.grid+4*state.gradient);gl.drawArrays(gl.TRIANGLES,0,3);dirty=false
}
requestAnimationFrame(frame)
