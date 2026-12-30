// Store PNGs without recompressing them. All names are UTF-8, no ZIP64 needed.
async function photoZip(files){
 const table=Uint32Array.from({length:256},(_,c)=>{
  for(let i=0;i<8;i++)c=c&1?0xedb88320^(c>>>1):c>>>1
  return c
 })
 const le=n=>[n&255,n>>>8&255],long=n=>[...le(n),...le(n>>>16)]
 const local=[],central=[]
 let offset=0,dirSize=0
 for(const {name,blob} of files){
  const path=new TextEncoder().encode(name),bytes=new Uint8Array(await blob.arrayBuffer())
  let crc=-1
  for(const b of bytes)crc=table[(crc^b)&255]^(crc>>>8)
  const fields=[20,0,0,8,0,0,0,0,33,0,...long(~crc),...long(bytes.length),...long(bytes.length),...le(path.length),0,0]
  const header=new Uint8Array([80,75,3,4,...fields,...path])
  const record=new Uint8Array([80,75,1,2,20,0,...fields,...Array(10).fill(0),...long(offset),...path])
  local.push(header,bytes);central.push(record)
  offset+=header.length+bytes.length;dirSize+=record.length
 }
 const n=le(files.length)
 const end=new Uint8Array([80,75,5,6,0,0,0,0,...n,...n,...long(dirSize),...long(offset),0,0])
 return new Blob([...local,...central,end],{type:'application/zip'})
}

// One constant-rate AVC video track. The baseline profile has no reordered frames.
// Keep all samples in a single chunk so stco needs only the start of mdat.
function movieMP4(width,height,fps,avcC,samples){
 const u16=n=>[n>>>8&255,n&255],u32=n=>[...u16(n>>>16),...u16(n)]
 const ascii=s=>Array.from(s,c=>c.charCodeAt(0)),zeros=n=>Array(n).fill(0)
 function box(type,...parts){
  const data=parts.flat()
  return [...u32(8+data.length),...ascii(type),...data]
 }
 const full=(type,...parts)=>box(type,u32(0),...parts)
 const matrix=[65536,0,0,0,65536,0,0,0,1073741824].flatMap(u32)
 const n=samples.length,clock=[...zeros(8),...u32(fps),...u32(n)]
 const ftyp=box('ftyp',ascii('isom'),u32(512),ascii('isomiso2avc1mp41'))
 const mvhd=full('mvhd',clock,u32(65536),u16(256),zeros(10),matrix,zeros(24),u32(2))
 const tkhd=box('tkhd',u32(7),zeros(8),u32(1),u32(0),u32(n),zeros(16),matrix,u32(width*65536),u32(height*65536))
 const mdhd=full('mdhd',clock,u16(0x55c4),u16(0))
 const hdlr=full('hdlr',u32(0),ascii('vide'),zeros(12),ascii('Video'),0)
 const vmhd=box('vmhd',u32(1),zeros(8))
 const dinf=box('dinf',full('dref',u32(1),box('url ',u32(1))))
 const avc1=box('avc1',zeros(6),u16(1),zeros(16),u16(width),u16(height),
  u32(72<<16),u32(72<<16),u32(0),u16(1),zeros(32),u16(24),u16(65535),box('avcC',Array.from(avcC)))
 const keys=samples.flatMap((s,i)=>s.key?[i+1]:[])
 function movie(offset){
  const stbl=box('stbl',
   full('stsd',u32(1),avc1),
   full('stts',u32(1),u32(n),u32(1)),
   full('stss',u32(keys.length),keys.flatMap(u32)),
   full('stsc',u32(1),u32(1),u32(n),u32(1)),
   full('stsz',u32(0),u32(n),samples.flatMap(s=>u32(s.data.length))),
   full('stco',u32(1),u32(offset)))
  const mdia=box('mdia',mdhd,hdlr,box('minf',vmhd,dinf,stbl))
  return box('moov',mvhd,box('trak',tkhd,mdia))
 }
 const moov=movie(ftyp.length+movie(0).length+8)
 const size=8+samples.reduce((n,s)=>n+s.data.length,0)
 const header=new Uint8Array([...ftyp,...moov,...u32(size),...ascii('mdat')])
 return new Blob([header,...samples.map(s=>s.data)],{type:'video/mp4'})
}

async function encodeTurntable(source,width,height,seconds,draw,check){
 const fps=24,total=seconds*fps
 const config={codec:'avc1.420028',width,height,framerate:fps,bitrate:10000000,
  latencyMode:'quality',avc:{format:'avc'}}
 if(!window.VideoEncoder||!window.VideoFrame||!(await VideoEncoder.isConfigSupported(config)).supported)
  throw Error('此浏览器无法编码 H.264，请用新版 Chrome 或 Edge 打开本地文件，或改用照片。')
 const samples=[]
 let avcC,failure
 const encoder=new VideoEncoder({
  output(chunk,meta){
   if(meta?.decoderConfig?.description)avcC=new Uint8Array(meta.decoderConfig.description)
   const data=new Uint8Array(chunk.byteLength)
   chunk.copyTo(data)
   samples.push({data,key:chunk.type==='key',time:chunk.timestamp})
  },
  error(e){failure=e}
 })
 try{
  encoder.configure(config)
  for(let i=0;i<total;i++){
   while(encoder.encodeQueueSize>3){
    await new Promise(r=>setTimeout(r,10));check()
    if(failure)throw failure
   }
   check()
   if(failure)throw failure
   draw(i,total)
   const frame=new VideoFrame(source,{timestamp:Math.round(i*1e6/fps),duration:Math.round(1e6/fps)})
   try{encoder.encode(frame,{keyFrame:i%(fps*2)===0})}finally{frame.close()}
   if(i%4===3)await new Promise(requestAnimationFrame)
  }
  await encoder.flush()
  check()
  if(!avcC||samples.length!==total||!samples[0].key||samples.some((s,i)=>i&&s.time<=samples[i-1].time))
   throw Error('视频帧不完整，请关闭其他占用显卡的页面后重试。')
  return movieMP4(width,height,fps,avcC,samples)
 }finally{if(encoder.state!=='closed')encoder.close()}
}
