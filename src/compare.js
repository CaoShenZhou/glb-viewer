// models is in screen order. scene is the active model for the sidebar and AI export.
const fileInput=el('file'),drop=el('drop'),busy=el('busy')
let targetSide=null,startingPair=false
function selectModel(model,force=false){
 if(!model||(!force&&scene===model))return
 scene=model
 el('name').textContent=scene.name;el('name').title=scene.name
 el('sample').hidden=!scene.example
 el('makeAsset').title='导出 AI 主体 · '+scene.name
 el('leavePair').title='退出对比并保留 '+scene.name
 if(models.length===2){
  models.forEach((o,i)=>{
   const id=i?'B':'A'
   el('name'+id).textContent=o.name
   el('select'+id).title='选中模型 '+id+' · '+o.name
   el('select'+id).setAttribute('aria-pressed',o===scene)
  })
 }
 el('clips').hidden=!scene.clips.length
 clip.replaceChildren(...scene.clips.map((a,i)=>new Option(a.name,i)))
 if(scene.clips.length)clip.selectedIndex=scene.clipIndex
 play(scene.playing)
 info()
}
function displayModels(next,active,resetView){
 const paired=next.length===2
 const previous=models
 models=next
 if(!paired)actualSize=false
 document.body.classList.remove('empty','panel')
 document.body.classList.toggle('paired',paired)
 el('realSize').setAttribute('aria-pressed',actualSize)
 el('compare').title='选择第二个 GLB 与当前模型对比'
 el('capture').title=paired?'保存左右对比截图':'保存截图'
 selectModel(active,true)
 if(resetView)setView(0)
 else fit()
 for(const old of previous)if(!models.includes(old))release(old)
 render()
}
function sideAt(x){
 const bounds=stage.getBoundingClientRect()
 return x<bounds.left+bounds.width/2?0:1
}
async function loadModels(files,side=null){
 if(el('assets').open||!busy.hidden||!files.length)return
 if(files.length>2)return toast('一次最多打开两个 GLB 文件')
 if(files.some(f=>f&&!/\.glb$/i.test(f.name)))return toast('请选择 .glb 格式的模型文件')
 const pending=[]
 busy.hidden=false;el('toast').hidden=true
 busy.textContent=files.length===2?'正在加载两个模型…':'正在加载模型…'
 try{
  await new Promise(r=>setTimeout(r,20))
  for(const file of files){
   const o=await prepare(readGLB(file?await file.arrayBuffer():rover()))
   Object.assign(o,{example:!file,name:file?.name||'Rover.glb',time:0,clipIndex:0,playing:false})
   pending.push(o)
  }
 }catch(e){
  // Commit a pair only after both files have been decoded and uploaded to WebGL.
  pending.forEach(release)
  const name=files[pending.length]?.name||'模型'
  toast(name+' 加载失败，'+(e.constructor===Error?e.message:'请检查 GLB 文件是否完整'))
  return
 }finally{busy.hidden=true}
 const first=pending[0]
 if(pending.length===2||!scene||!files[0]){
  displayModels(pending,first,true)
 }else if(side===1||models.length===2){
  const next=models.slice()
  next[side??models.indexOf(scene)]=first
  displayModels(next,first,false)
 }else displayModels([first],first,true)
}
function pickModels(side=null,compare=false){
 if(!busy.hidden)return
 startingPair=compare&&!scene
 targetSide=side
 fileInput.multiple=side===null
 fileInput.click()
}
fileInput.onchange=async()=>{
 const files=Array.from(fileInput.files)
 fileInput.value=''
 const remind=startingPair&&files.length===1
 await loadModels(files,targetSide)
 if(remind&&models.length===1)toast('已载入左侧模型，点击「左右对比」选择右侧模型')
}
el('open').onclick=el('choose').onclick=()=>pickModels()
el('compare').onclick=()=>pickModels(scene?1:null,true)
el('example').onclick=el('demo').onclick=()=>loadModels([null])
for(const [i,id] of ['A','B'].entries()){
 el('select'+id).onclick=()=>selectModel(models[i])
 el('replace'+id).onclick=()=>pickModels(i)
}
el('swap').onclick=()=>{
 if(!busy.hidden||models.length!==2)return
 models.reverse();selectModel(scene,true);dirty=true
}
el('realSize').onclick=()=>{
 actualSize=!actualSize
 el('realSize').setAttribute('aria-pressed',actualSize);fit()
}
el('leavePair').onclick=()=>{
 if(busy.hidden&&models.length===2)displayModels([scene],scene,false)
}
window.ondragover=e=>{
 e.preventDefault()
 if(el('assets').open||el('dialog').open||!busy.hidden)return
 const count=e.dataTransfer.items?.length
 drop.hidden=false
 if(models.length===2&&count!==2){
  const side=sideAt(e.clientX)
  drop.dataset.side=side
  drop.textContent=side?'替换右侧模型':'替换左侧模型'
 }else{
  delete drop.dataset.side
  drop.textContent=count===2?'松开以左右对比两个模型':'松开以打开 GLB 模型'
 }
}
window.ondragleave=e=>{if(!e.relatedTarget)drop.hidden=true}
window.ondrop=e=>{
 e.preventDefault();drop.hidden=true
 if(el('dialog').open)return
 return loadModels(Array.from(e.dataTransfer.files),models.length===2?sideAt(e.clientX):null)
}
