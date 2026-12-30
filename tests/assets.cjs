// node tests/assets.cjs [optional local .glb files...]
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {Blob}=require('node:buffer')
const src=name=>fs.readFileSync(__dirname+'/../src/'+name+'.js','utf8')
const {readGLB,rover,subjectDistance,movieMP4,photoZip}=new Function('Blob',
 [src('glb'),src('sample'),src('formats'),src('assets').replace(/subjectStudio\(\)\s*$/,''),
 'return {readGLB,rover,subjectDistance,movieMP4,photoZip}'].join('\n'))(Blob)

function framing(data){
 const {parts,box}=readGLB(data)
 for(const ratio of [.75,9/16,1]){
  const lens=.2,d=subjectDistance(parts,box,ratio,lens)
  assert(Number.isFinite(d)&&d>0)
  let edge=0
  for(let i=0;i<192;i++){
   const theta=2*Math.PI*i/192,c=Math.cos(theta),s=Math.sin(theta)
   for(const {p,m} of parts)for(let j=0;j<p.length;j+=3){
    const x=p[j],y=p[j+1],z=p[j+2]
    const X=(x*m[0]+y*m[4]+z*m[8]+m[12]-box.center[0])/box.size
    const Y=(x*m[1]+y*m[5]+z*m[9]+m[13]-box.center[1])/box.size
    const Z=(x*m[2]+y*m[6]+z*m[10]+m[14]-box.center[2])/box.size
    const depth=d-X*s-Z*c
    assert(depth>.001)
    edge=Math.max(edge,Math.abs(X*c-Z*s)/(depth*lens*ratio),Math.abs(Y)/(depth*lens))
   }
  }
  assert(edge<=.90001&&edge>.89,'unexpected framing '+edge)
 }
}

async function containers(){
 const zip=Buffer.from(await (await photoZip(['正面','背面'].map(name=>({name,blob:new Blob(['123456789'])})))).arrayBuffer())
 assert.equal(zip.readUInt32LE(14),0xcbf43926)
 assert.equal(zip.readUInt16LE(zip.length-12),2)
 assert.equal(zip.readUInt32LE(zip.readUInt32LE(zip.length-6)),0x02014b50)
 assert.equal(zip.subarray(30,36).toString(),'正面')
 for(let seconds=3;seconds<=8;seconds++){
  const samples=Array.from({length:seconds*24},(_,i)=>({key:i%48===0,data:Uint8Array.of(i,1,2)}))
  const file=Buffer.from(await movieMP4(1080,1440,24,[1,66,0,40],samples).arrayBuffer())
  const field=(type,offset)=>file.readUInt32BE(file.indexOf(type)+offset)
  assert.equal(field('mvhd',16),24)
  assert.equal(field('mvhd',20),seconds*24)
  assert.equal(field('stsz',12),seconds*24)
  assert.equal(field('stco',12),file.indexOf('mdat')+4)
  assert.equal(file.length-field('stco',12),3*seconds*24)
 }
}
framing(rover())
for(const path of process.argv.slice(2)){
 framing(Uint8Array.from(fs.readFileSync(path)).buffer)
 console.log('Framing OK',path)
}
containers().then(()=>console.log('Asset tests passed'))
