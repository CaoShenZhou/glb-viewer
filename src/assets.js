// Fit every azimuth of the current pose at the same scale. A point at radius r
// sweeps a circle; the horizontal bound is its tangent, the vertical bound
// occurs when the point is nearest the camera.
function subjectDistance(parts,{center,size},aspect,lens){
 const slope=lens*.90,ratio=Math.hypot(1,1/(slope*aspect))
 let distance=.1
 for(const {p,m} of parts)for(let i=0;i<p.length;i+=3){
  const x=p[i],y=p[i+1],z=p[i+2]
  const X=m[0]*x+m[4]*y+m[8]*z+m[12]-center[0]
  const Y=m[1]*x+m[5]*y+m[9]*z+m[13]-center[1]
  const Z=m[2]*x+m[6]*y+m[10]*z+m[14]-center[2]
  const r=Math.hypot(X,Z)/size
  distance=Math.max(distance,r*ratio,r+Math.abs(Y)/size/slope)
 }
 return distance
}

function subjectStudio(){
 const dialog=el('assets'),movie=el('assetMovie'),strip=el('shots'),slider=el('angle')
 const status=el('assetStatus'),progress=el('assetProgress'),scrub=el('scrub')
 const lens=.2,rad=Math.PI/180
 const views=[[0,'正面'],[45,'斜侧'],[90,'侧面'],[180,'背面']]
 const paperColor=el('paperColor'),paperHex=el('paperHex'),presets=all('#paper button')
 let video=false,ratio=0,selected=0,pose,distance,style,baseName
 let previewId=0,playingPreview=false,busy=false,cancelled=false,movieURL=''
 function shots(){
  const count=+el('count').value
  return count===3?[views[0],views[1],views[3]]:views.slice(0,count)
 }
 const seconds=()=>+el('seconds').value
 const dimensions=()=>video?[[1080,1440],[1080,1920],[1080,1080]][ratio]:
  [[1536,2048],[1152,2048],[2048,2048]][ratio]
 const previewSize=()=>[[648,864],[486,864],[864,864]][ratio]
 function message(text,error=false){
  status.textContent=text;status.classList.toggle('error',error)
 }
 function describe(){
  message(dimensions().join(' × ')+(video?' · MP4 · 24 fps · 360° 环绕':' · PNG · '+shots().length+' 张独立照片'))
 }
 function draw(offset,[w,h]=previewSize()){
  const a=(+slider.value+offset)*rad,s=Math.sin(a),c=Math.cos(a)
  drawScene(w,h,[s*distance,0,c*distance],[c,0,-s,0,1,0,s,0,c],style,pose,lens)
  if(gl.isContextLost()||gl.drawingBufferWidth!==w||gl.drawingBufferHeight!==h)
   throw Error('显卡无法生成此尺寸的画面，请检查硬件加速设置。')
 }
 function preview(){
  if(video){
   draw(+scrub.value);el('turn').textContent=scrub.value+'°'
  }else{
   draw(shots()[selected][0])
   Array.from(strip.children).forEach((b,i)=>b.setAttribute('aria-pressed',i===selected))
  }
 }
 function playPreview(on){
  cancelAnimationFrame(previewId)
  playingPreview=on
  const button=el('motionToggle')
  button.title=on?'暂停预览':'播放预览'
  button.innerHTML=icon(on?'pause':'play')
  if(!on)return
  const t0=performance.now(),offset=+scrub.value
  let last=-Infinity
  function tick(t){
   if(t-last>=1000/30){
    scrub.value=(offset+(t-t0)*.36/seconds())%360
    preview();last=t
   }
   previewId=requestAnimationFrame(tick)
  }
  previewId=requestAnimationFrame(tick)
 }
 function clearMovie(){
  if(movieURL){
   movie.pause();movie.removeAttribute('src');movie.load()
   URL.revokeObjectURL(movieURL);movieURL=''
  }
  movie.hidden=true;canvas.hidden=false
  el('exportText').textContent=video?'生成 MP4':'打包下载 ZIP'
 }
 function refresh(reset=true){
  playPreview(false);clearMovie()
  if(reset){selected=0;scrub.value=0}
  el('photoSettings').hidden=strip.hidden=el('single').hidden=video
  el('videoSettings').hidden=el('motion').hidden=!video
  el('degrees').value=slider.value+'°'
  const hex=paperColor.value
  style={...state,grid:false,shadow:false,gradient:false,mode:0,bg:hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255)}
  strip.style.setProperty('--paper',hex)
  strip.replaceChildren()
  if(!video)shots().forEach(([angle,label],i)=>{
   const b=document.createElement('button'),thumb=document.createElement('canvas')
   const [w,h]=previewSize()
   thumb.width=w/3;thumb.height=h/3
   draw(angle,[thumb.width,thumb.height])
   thumb.getContext('2d').drawImage(canvas,0,0)
   b.append(thumb,label)
   b.onclick=()=>{if(!busy){selected=i;preview();describe()}}
   strip.append(b)
  })
  preview();describe()
 }
 function reframe(){
  const [w,h]=dimensions()
  distance=subjectDistance(scene.parts,pose,w/h,lens)
  refresh(false)
 }
 function segment(id,change){
  const buttons=all('#'+id+' button')
  buttons.forEach((b,i)=>{
   b.onclick=()=>{
    if(b.getAttribute('aria-pressed')==='true')return
    buttons.forEach(elem=>elem.setAttribute('aria-pressed',b===elem))
    change(i)
   }
  })
 }
 segment('assetKind',i=>{video=!!i;refresh()})
 segment('aspect',i=>{ratio=i;reframe()})
 function setPaper(hex){
  paperColor.value=hex
  paperHex.value=hex.toUpperCase()
  const match=presets.find(b=>b.dataset.bg===hex)
  presets.forEach(b=>b.setAttribute('aria-pressed',b===match))
  el('paperPicker').classList.toggle('active',!match)
  if(strip.style.getPropertyValue('--paper')!==hex)refresh(false)
 }
 for(const b of presets){
  b.firstElementChild.style.background=b.dataset.bg
  b.onclick=()=>setPaper(b.dataset.bg)
 }
 paperColor.oninput=paperColor.onchange=()=>setPaper(paperColor.value)
 paperHex.onfocus=()=>paperHex.select()
 paperHex.oninput=()=>{
  const digits=paperHex.value.replace(/^#/,'')
  if(/^[a-f0-9]{6}$/i.test(digits))setPaper('#'+digits.toLowerCase())
 }
 paperHex.onblur=()=>{paperHex.value=paperColor.value.toUpperCase()}
 paperHex.onkeydown=e=>{if(e.key==='Enter')paperHex.blur()}
 el('count').onchange=el('seconds').onchange=()=>refresh()
 slider.oninput=()=>refresh()
 el('align').onclick=()=>{slider.value=0;refresh()}
 el('motionToggle').onclick=()=>playPreview(!playingPreview)
 scrub.oninput=()=>{playPreview(false);preview()}
 el('makeAsset').onclick=()=>{
  if(!scene||!el('busy').hidden)return
  pose=bounds(scene.parts)
  if(syncMesh){render(true);syncMesh=false}
  slider.value=0;selected=0;scrub.value=0
  baseName=scene.name.replace(/\.glb$/i,'').replace(/[\\/:*?"<>|]/g,'_').slice(0,80)||'主体'
  el('assetFrame').prepend(canvas)
  dialog.showModal()
  try{reframe()}catch(e){dialog.close();toast(e.message)}
 }
 dialog.oncancel=e=>{if(busy){e.preventDefault();cancelled=true}}
 el('assetClose').onclick=()=>dialog.close()
 dialog.onclose=()=>{
  playPreview(false);clearMovie();strip.replaceChildren()
  stage.prepend(canvas);dirty=true
 }
 function download(url,name){
  const a=document.createElement('a')
  a.download=name;a.href=url;a.click()
 }
 function save(blob,name){
  const url=URL.createObjectURL(blob)
  download(url,name);setTimeout(()=>URL.revokeObjectURL(url),30000)
 }
 function lock(on){
  busy=on
  el('assetFields').disabled=el('assetClose').disabled=on
  el('single').hidden=video||on
  el('exportAsset').hidden=on
  progress.hidden=el('cancelAsset').hidden=!on
  el('motion').hidden=!video||on||!!movieURL
  strip.inert=on
 }
 function check(){
  if(cancelled)throw new DOMException('已取消导出','AbortError')
 }
 async function photos(single){
  const files=[],list=single?[shots()[selected]]:shots()
  progress.max=list.length
  for(const [angle,label] of list){
   check()
   message('正在生成'+label+'照片…')
   draw(angle,dimensions())
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
   if(!blob)throw Error('照片生成失败，请重试。')
   files.push({name:baseName+'-'+label+'.png',blob})
   progress.value=files.length
  }
  check()
  const output=single?files[0].blob:await photoZip(files)
  check()
  save(output,single?files[0].name:baseName+'-主体照片.zip')
  message(single?'已请求下载当前照片。':'已请求下载 ZIP，解压后上传其中的 '+files.length+' 张 PNG。')
 }
 async function turntable(){
  const [w,h]=dimensions()
  const blob=await encodeTurntable(canvas,w,h,seconds(),(i,n)=>{
   draw(360*i/n,[w,h])
   progress.max=n;progress.value=i+1
   message('正在生成视频 · '+Math.round((i+1)*100/n)+'%')
  },check)
  check()
  movieURL=URL.createObjectURL(blob)
  movie.src=movieURL;movie.hidden=false;canvas.hidden=true
  el('exportText').textContent='下载 MP4'
  message('已生成 '+seconds()+' 秒视频 · '+(blob.size/1048576).toFixed(1)+' MB，可预览后下载。')
 }
 async function run(single){
  if(busy)return
  if(movieURL)return download(movieURL,baseName+'-转台-'+seconds()+'s.mp4')
  playPreview(false);cancelled=false;progress.value=0;lock(true)
  message('正在准备导出…')
  try{
   if(video)await turntable()
   else await photos(single)
  }catch(e){
   if(cancelled)message('已取消导出。')
   else message(e.constructor===Error?e.message:'导出失败，请使用新版 Chrome 或 Edge 重试。',true)
  }finally{
   lock(false)
   if(!movieURL&&!gl.isContextLost())preview()
  }
 }
 el('cancelAsset').onclick=()=>{cancelled=true}
 el('single').onclick=()=>run(true)
 el('exportAsset').onclick=()=>run(false)
}
subjectStudio()
