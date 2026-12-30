// Build a small original GLB in memory so the demo uses the same import path.
function rover(){
 const paint={
 porcelain:[0xedece7,.3,.08],pearl:[0xd5d9df,.34,.18],accent:[0xff7223,.28,.25],amber:[0xff9b32,.33,.15],
 carbon:[0x222632,.44,.42],seal:[0x10131c,.48,.01],alloy:[0x67717f,.25,.78],trim:[0x39414d,.25,.65],
 glass:[0x0a111f,.1,.48],led:[0x82faff,.23,0,[.15,.96,1]],light:[0xffffff,.2,0,[1,1,1]]
 }
 const parts={},pi=Math.PI,{sin,cos}=Math
 const power=(x,n)=>Math.sign(x)*Math.abs(x)**n
 let group=ident()
 function shape(color,x,y,z,w,h,d,round=.52,rx=0,ry=0,rz=0,axis='y'){
 const obj=parts[color]??={p:[],n:[],idx:[]}
 const rot=(a,b,c)=>{let X=a*cos(rz)-b*sin(rz),Y=a*sin(rz)+b*cos(rz),Z=Y*sin(rx)+c*cos(rx)
 return [X*cos(ry)+Z*sin(ry),Y*cos(rx)-c*sin(rx),-X*sin(ry)+Z*cos(ry)]}
 const vec=(a,b,c)=>axis==='z'?[a,-c,b]:axis==='x'?[b,-a,c]:[a,b,c]
 const [A,B,C]=axis==='z'?[w,d,h]:axis==='x'?[h,w,d]:[w,h,d]
 const m=Math.max(w,h,d)>.6?48:24,s=m/2,o=obj.p.length/3
 for(let i=0;i<=s;i++)for(let j=0;j<=m;j++){
 let v=(i/s-.5)*pi,u=j/m*2*pi
 const fn=(a,b)=>[power(cos(v),a)*power(cos(u),b),power(sin(v),a),power(cos(v),a)*power(sin(u),b)]
 let r=axis==='y'?round:1
 let q=fn(round,r),n=fn(2-round,2-r)
 let pos=rot(...vec(q[0]*A/2,q[1]*B/2,q[2]*C/2)),nor=unit(rot(...vec(n[0]/A,n[1]/B,n[2]/C)))
 for(let k=0;k<3;k++){
 obj.p.push(group[k]*(pos[0]+x)+group[k+4]*(pos[1]+y)+group[k+8]*(pos[2]+z)+group[12+k])
 obj.n.push(group[k]*nor[0]+group[k+4]*nor[1]+group[k+8]*nor[2])
 }
 const a=o+i*(m+1)+j
 if(i<s&&j<m)obj.idx.push(a,a+m+1,a+1,a+1,a+m+1,a+m+2)
 }
 }
 const disc=(c,x,y,z,w,h,d,axis='z')=>shape(c,x,y,z,w,h,d,.21,0,0,0,axis)
 const box=shape
 // Backpack, torso, collar and belt
 box('carbon',0,1.56,-.63,1.43,1.32,.72,.38)
 box('accent',0,1.57,-.87,1.31,1.13,.39,.35)
 for(let y of [1.3,1.5,1.7])box('trim',0,y,-1.07,.71,.08,.04,.32)
 box('seal',0,1.16,0,1.33,.57,1.03,.57)
 box('trim',0,1.21,.015,1.41,.22,1.09,.45)
 box('porcelain',0,1.68,0,1.63,1.09,1.27,.64)
 box('carbon',0,2.15,0,1.23,.4,1.04,.43)
 box('accent',0,2.16,.01,1.29,.15,1.09,.43)
 box('seal',0,2.27,0,1.14,.19,.93,.4)
 box('carbon',0,1.71,.621,.81,.426,.11,.37)
 box('trim',0,1.71,.654,.734,.36,.073,.35)
 box('seal',0,1.71,.68,.66,.285,.05,.36)
 for(let i=0;i<4;i++)box(i<3?'led':'alloy',-.209+.14*i,1.71,.71,.084,.143,.018,.32,0,0,-.2)
 for(let s of [-1,1]){
 // legs
 let x=s*.465
 box('carbon',x,.73,0,.63,.7,.71,.55)
 box('pearl',x,.761,.01,.685,.41,.75,.45)
 box('seal',x,.511,.05,.707,.2,.8,.41)
 box('accent',x,.545,.058,.737,.14,.81,.39)
 box('carbon',x,.147,.15,.87,.275,1.149,.42)
 box('porcelain',x,.32,.164,.868,.447,1.156,.54)
 box('trim',x,.22,.73,.462,.083,.035,.38)
 disc('alloy',s*.834,.771,0,.08,.245,.245,'x')
 // shoulder, elbow, gloves
 box('seal',s*.829,1.898,0,.42,.54,.59,.55)
 box('accent',s*1.017,1.858,0,.548,.583,.756,.63,0,0,s*.21)
 disc('trim',s*1.285,1.874,0,.08,.35,.35,'x')
 disc('carbon',s*1.324,1.874,0,.05,.278,.278,'x')
 disc('alloy',s*1.35,1.874,0,.04,.138,.138,'x')
 box('carbon',s*1.09,1.505,.029,.491,.474,.564,.78)
 box('porcelain',s*1.157,1.237,.118,.568,.625,.69,.49,.21,0,s*.1)
 box('accent',s*1.188,1.049,.166,.568,.126,.68,.45,.21,0,s*.1)
 box('seal',s*1.19,.925,.21,.483,.177,.551,.47,.21)
 box('trim',s*1.174,.782,.249,.478,.366,.526,.58)
 for(let i=0;i<3;i++)box('carbon',s*1.207,.726,.097+i*.174,.466,.281,.16,.5)
 box('carbon',s*.994,.817,.442,.198,.278,.236,.68,.12)
 disc('alloy',s*.515,1.56,.564,.078,.078,.045)
 }
 // Helmet and face
 group=trs({translation:[0,3.007,0],rotation:[0,-.062,0,Math.sqrt(1-.062**2)]})
 box('pearl',0,.015,-.09,2.49,1.68,1.89,.635)
 box('trim',0,.015,.029,2.514,1.697,1.839,.63)
 box('porcelain',0,.023,.126,2.54,1.735,1.823,.653)
 box('carbon',0,-.013,.611,2.29,1.351,1.075,.676)
 box('seal',0,-.01,.686,2.197,1.262,1.024,.71)
 box('glass',0,-.012,.717,2.136,1.206,1.054,.74)
 for(let s of [-1,1]){
 box('led',s*.435,.019,1.218,.155,.39,.072,.87,0,s*.16)
 disc('carbon',s*1.211,.009,.027,.312,1.012,1.012,'x')
 disc('accent',s*1.327,.009,.027,.245,.91,.91,'x')
 disc('amber',s*1.419,.009,.027,.085,.72,.72,'x')
 disc('trim',s*1.457,.009,.027,.056,.546,.546,'x')
 disc('carbon',s*1.48,.009,.027,.038,.418,.418,'x')
 disc('pearl',s*1.498,.009,.027,.022,.206,.206,'x')
 for(let i=0;i<3;i++)box('trim',s*(.61+i*.087),-.679+i*.026,.75,.041,.106,.076,.38,0,0,-s*.37)
 }
 box('carbon',.805,.788,-.119,.28,.23,.303,.46)
 box('alloy',.852,1.044,-.119,.069,.564,.069,.49,0,0,-.174)
 box('accent',.903,1.336,-.119,.216,.216,.216,1)
 const json={asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives:[]}],materials:[],bufferViews:[],accessors:[],buffers:[]}
 let offset=0,arrays=[]
 function put(a,idx=false){
 let i=arrays.length;arrays.push(a)
 json.bufferViews.push({buffer:0,byteOffset:offset,byteLength:a.byteLength})
 json.accessors.push({bufferView:i,count:idx?a.length:a.length/3,componentType:idx?5125:5126,type:idx?'SCALAR':'VEC3'})
 offset+=a.byteLength;return i
 }
 for(let [name,o] of Object.entries(parts)){
 let [hex,roughnessFactor,metallicFactor,emissiveFactor]=paint[name],baseColorFactor=[16,8,0].map(n=>(((hex>>n)&255)/255)**2.2).concat(1)
 let material=json.materials.push({name,pbrMetallicRoughness:{baseColorFactor,roughnessFactor,metallicFactor},emissiveFactor})-1
 json.meshes[0].primitives.push({attributes:{POSITION:put(new Float32Array(o.p)),NORMAL:put(new Float32Array(o.n))},indices:put(new Uint32Array(o.idx),true),material})
 }
 json.buffers.push({byteLength:offset})
 let str=JSON.stringify(json),bytes=new TextEncoder().encode(str.padEnd(Math.ceil(str.length/4)*4)),ab=new ArrayBuffer(28+bytes.length+offset)
 new Uint32Array(ab,0,5).set([0x46546c67,2,ab.byteLength,bytes.length,0x4e4f534a])
 new Uint8Array(ab,20).set(bytes);new Uint32Array(ab,20+bytes.length,2).set([offset,0x004e4942])
 let at=28+bytes.length
 for(let a of arrays){new Uint8Array(ab,at,a.byteLength).set(new Uint8Array(a.buffer));at+=a.byteLength}
 return ab
}
