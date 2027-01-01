// Run with node tests/compare.cjs after building. Exercise the bundled viewer with
// real GLB decoding and an instrumented WebGL context, without browser dependencies.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const html=fs.readFileSync(__dirname+'/../dist/index.html','utf8')
const script=html.split('<script>')[1].split('</script>')[0]
const noop=()=>{}
const calls=[],elements=new Map()
class Element{
 constructor(){
  this.dataset={};this.children=[];this.value='';this.open=false;this.hidden=true
  this.clientWidth=1101;this.clientHeight=720
  this.classList={remove:noop,toggle:noop,contains:()=>false}
  this.style={setProperty:noop,getPropertyValue:()=>''}
 }
 getBoundingClientRect(){return {left:0,top:0,width:this.clientWidth}}
 append(...children){this.children.push(...children);this.lastChild=children.at(-1)}
 prepend(child){this.children.unshift(child)}
 replaceChildren(...children){this.children=children}
 getContext(type){return type==='2d'?new Proxy({},{get:()=>noop}):gpu}
 setAttribute(k,v){this[k]=String(v)}
 getAttribute(k){return this[k]}
 setPointerCapture(){}
 click(){return this.onclick?.()}
 showModal(){this.open=true}
 close(){this.open=false;this.onclose?.()}
}
for(const [,id] of html.matchAll(/\bid="([\w-]+)"/g))elements.set(id,new Element())
const surface=new Element()
const gpu=new Proxy({
 SCISSOR_TEST:1,getShaderParameter:()=>true,getProgramParameter:(_,param)=>param===2?0:true,ACTIVE_UNIFORMS:2,
 createVertexArray:()=>({id:Symbol()}),isContextLost:()=>false,
 get drawingBufferWidth(){return surface.width}, get drawingBufferHeight(){return surface.height},
 viewport:(...args)=>calls.push(['viewport',...args]),scissor:(...args)=>calls.push(['scissor',...args]),
 bindVertexArray(vao){this.vao=vao},drawElements(){calls.push(['mesh',this.vao])},
 disable:flag=>{if(flag===1)calls.push(['end'])}
},{get:(obj,k)=>obj[k]??noop})
const byId=id=>{assert(elements.has(id),'Missing element '+id);return elements.get(id)}
const document={
 body:new Element(),createElement:()=>new Element(),getElementById:byId,
 querySelector:()=>surface,querySelectorAll:()=>[]
}
byId('count').value='4';byId('paperColor').value='#ebedf0'
const run=new Function('document','window','requestAnimationFrame','cancelAnimationFrame','ResizeObserver','devicePixelRatio','Option','assert','calls',
 script+'\nreturn ('+test.toString()+')()')
async function test(){
 const sample=rover()
 const file=name=>({name,arrayBuffer:async()=>sample.slice(0)})
 const bad={name:'bad.glb',arrayBuffer:async()=>new ArrayBuffer(8)}
 await loadModels([file('one.glb')])
 // Verify both the CPU-skinned mesh and the interactive pose controls in the bundle.
 {
 const rig=scene
 assert.equal(rig.joints.length,14)
 assert.equal(rig.clips.length,2)
 assert.ok(rig.motion.step)
 const head=rig.joints.find(j=>j.name==='Head')
 const mesh=rig.parts.find(p=>p.mat.name==='glass')
 const initial=mesh.p.slice()
 el('motionTab').click()
 assert.equal(el('motionPanel').hidden,false)
 assert.equal(el('showRig')['aria-checked'],'true')
 render()
 assert.equal(rig.motion.points.length,14)
 assert.equal(el('jointTotal').textContent,14)
 el('motionSpeed').onchange({target:{value:'2'}})
 el('motionPlay').click();advanceMotion(rig,.3)
 assert.equal(rig.time,.6)
 assert.notDeepEqual(mesh.p,initial)
 el('motionLoop').click();advanceMotion(rig,2)
 assert.equal(rig.playing,false)
 assert.equal(rig.time,rig.clips[0].duration)
 el('clearPose').click()
 assert.deepEqual(mesh.p,initial)
 el('rotateY').oninput({target:{value:34}})
 assert.notDeepEqual(mesh.p,initial)
 el('clearJoint').click()
 assert.deepEqual(mesh.p,initial)
 const arm=rig.joints.find(j=>j.name==='LeftArm')
 const pt=rig.motion.points.find(j=>j.id===arm.id)
 pickJoint({clientX:pt.x,clientY:pt.y,button:0})
 assert.equal(rig.motion.selected,arm.id)
 selectMotion('sweep')
 const m0=rig.world[arm.id].slice()
 el('motionTime').oninput({target:{value:.5}})
 assert.notDeepEqual(rig.world[arm.id],m0)
 el('nextFrame').click()
 assert.equal(rig.time,.5+1/30)
 el('prevFrame').click()
 assert.equal(rig.time,.5)
 selectMotion('step')
 const leg=rig.joints.find(j=>j.name==='LeftFoot')
 const restY=rig.world[leg.id][13]
 seekMotion(rig.motion.step.duration/4)
 assert.ok(rig.world[leg.id][13]>restY)
 el('clearPose').click()
 assert.deepEqual(mesh.p,initial)
 el('showRig').click()
 assert.equal(rig.motion.visible,false)
 const noRig=readGLB(sample)
 noRig.joints=[];noRig.clips=[];noRig.parts.forEach(p=>delete p.skin)
 noRig.time=0;noRig.name='static.glb'
 selectModel(noRig)
 assert.equal(el('noMotion').hidden,false)
 assert.equal(el('jointControls').hidden,true)
 assert.equal(el('transport').hidden,true)
 assert.equal(el('clips').hidden,true)
 selectModel(rig)
 el('displayTab').click()
 console.log('Rig overlay, picking, playback, posing, reset and static fallback passed')
 }
 const left=scene
 el('compare').click()
 assert.equal(fileInput.multiple,false)
 calls.length=0
 fileInput.files=[file('two.glb')]
 await fileInput.onchange()
 const right=scene
 assert.deepEqual(models,[left,right])
 const layout=calls.filter(c=>c[0]!=='mesh')
 assert.deepEqual(layout,[['scissor',0,0,550,720],['viewport',0,0,550,720],
  ['scissor',550,0,551,720],['viewport',550,0,551,720],['end']])
 assert.deepEqual(calls.filter(c=>c[0]==='mesh').map(c=>c[1]),models.flatMap(o=>o.parts.map(q=>q.vao)))
 right.box.size*=2
 assert.notEqual(displayBox(left).size,displayBox(right).size)
 el('realSize').click()
 assert.equal(displayBox(left).size,displayBox(right).size)
 assert(Number.isFinite(dist)&&dist>0)
 canvas.onpointerdown({pointerId:1,clientX:20,clientY:120})
 assert.equal(scene,left)
 canvas.onpointerup({pointerId:1})
 el('swap').click()
 assert.equal(models[1],left);assert.equal(scene,left)
 assert.equal(el('nameB').textContent,'one.glb')
 await loadModels([file('x.glb'),bad])
 assert.deepEqual(models,[right,left]);assert.equal(scene,left)
 assert.ok(left.clean.length&&right.clean.length)
 assert.match(el('toast').textContent,/bad.glb/)
 clearTimeout(timer)
 const dropEvent={clientX:50,preventDefault(){},dataTransfer:{files:[file('three.glb')],items:[{}]}}
 window.ondragover(dropEvent)
 assert.equal(Number(drop.dataset.side),0)
 await window.ondrop(dropEvent)
 assert.equal(right.clean.length,0)
 assert.equal(models[1],left)
 assert.equal(models[0].name,'three.glb')
 const third=scene
 el('selectB').click()
 calls.length=0
 el('makeAsset').click()
 assert.equal(el('angle').value,0)
 assert(calls.some(c=>c[0]==='mesh'))
 assert(calls.filter(c=>c[0]==='mesh').every(c=>left.parts.some(p=>p.vao===c[1])))
 assert(!calls.some(c=>c[0]==='scissor'))
 el('assetClose').click()
 el('leavePair').click()
 assert.equal(scene,left);assert.equal(third.clean.length,0)
 assert.deepEqual(models,[left]);assert.equal(actualSize,false)
 assert.deepEqual(calls.filter(c=>c[0]==='viewport').at(-1),['viewport',0,0,1101,720])
 dropEvent.dataTransfer.files=[file('a.glb'),file('b.glb')]
 await window.ondrop(dropEvent)
 assert.equal(left.clean.length,0)
 assert.deepEqual(models.map(x=>x.name),['a.glb','b.glb'])
 assert.equal(scene,models[0])
 console.log('Compare tests passed')
}
run(document,{},noop,noop,class{observe(){}},1,Element,assert,calls).catch(e=>{console.error(e);process.exitCode=1})
