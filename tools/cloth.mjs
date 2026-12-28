// Real cloth simulation (made here, offline): cloth falls on a bed, folds, and the final shape is saved.
import fs from 'fs'
let S=7;const rnd=()=>(S=(S*16807)%2147483647)/2147483647
const VM=.0045,V=.02 // voxel for "cloth lying on cloth"
const box=(cx,cy,cz,hx,hy,hz,r)=>(x,y,z,o)=>{const lx=x-cx,ly=y-cy,lz=z-cz,ix=hx-r,iy=hy-r,iz=hz-r,qx=Math.max(-ix,Math.min(ix,lx)),qy=Math.max(-iy,Math.min(iy,ly)),qz=Math.max(-iz,Math.min(iz,lz));let dx=lx-qx,dy=ly-qy,dz=lz-qz,l=Math.hypot(dx,dy,dz);if(l>1e-9){o[0]=dx/l;o[1]=dy/l;o[2]=dz/l;return l-r}
 const a=ix-Math.abs(lx),b=iy-Math.abs(ly),c=iz-Math.abs(lz);o[0]=o[1]=o[2]=0;if(b<=a&&b<=c){o[1]=Math.sign(ly)||1;return -b-r}if(a<=c){o[0]=Math.sign(lx)||1;return -a-r}o[2]=Math.sign(lz)||1;return -c-r}
function layer(c){const{nx,nz,p}=c,n=normals(c),map=new Map,K=(i,j,k)=>(i+500)*1e6+(j+200)*1e3+(k+500),B=2
 const put=(x,y,z,a,b,d)=>{const i=Math.floor(x/V),j=Math.floor(y/V),k=Math.floor(z/V);for(let u=-B;u<=B;u++)for(let v=-B;v<=B;v++)for(let w=-B;w<=B;w++){const X=(i+u+.5)*V,Y=(j+v+.5)*V,Z=(k+w+.5)*V,q=(X-x)**2+(Y-y)**2+(Z-z)**2,key=K(i+u,j+v,k+w),e=map.get(key);if(!e||q<e[0])map.set(key,[q,x,y,z,a,b,d])}}
 for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++)for(const[s,t]of[[0,0],[.5,.5]]){const f=(A,o)=>{const a=j*nx+i;return(1-s)*(1-t)*A[a*3+o]+s*(1-t)*A[(a+1)*3+o]+(1-s)*t*A[(a+nx)*3+o]+s*t*A[(a+nx+1)*3+o]};let N=[f(n,0),f(n,1),f(n,2)],l=Math.hypot(...N)||1;put(f(p,0),f(p,1),f(p,2),N[0]/l,N[1]/l,N[2]/l)}
 return(x,y,z,o)=>{const e=map.get(K(Math.floor(x/V),Math.floor(y/V),Math.floor(z/V)));if(!e)return 1;o[0]=e[4];o[1]=e[5];o[2]=e[6];return(x-e[1])*e[4]+(y-e[2])*e[5]+(z-e[3])*e[6]}}
function normals({nx,nz,p}){const n=new Float64Array(p.length);for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=(j*nx+Math.max(0,i-1))*3,b=(j*nx+Math.min(nx-1,i+1))*3,c=(Math.max(0,j-1)*nx+i)*3,d=(Math.min(nz-1,j+1)*nx+i)*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[d]-p[c],vy=p[d+1]-p[c+1],vz=p[d+2]-p[c+2],x=vy*uz-vz*uy,y=vz*ux-vx*uz,z=vx*uy-vy*ux,l=Math.hypot(x,y,z)||1,k=(j*nx+i)*3;n[k]=x/l;n[k+1]=y/l;n[k+2]=z/l}return n}
function links(nx,nz,p0,w,d,bend){const L=[],hx=w/(nx-1),hz=d/(nz-1),id=(i,j)=>j*nx+i,dg=Math.hypot(hx,hz);for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=id(i,j);if(i+1<nx)L.push([a,id(i+1,j),hx,.5]);if(j+1<nz)L.push([a,id(i,j+1),hz,.5]);if(i+1<nx&&j+1<nz){L.push([a,id(i+1,j+1),dg,.18]);L.push([id(i+1,j),id(i,j+1),dg,.18])}for(const m of[2,4]){if(i+m<nx)L.push([a,id(i+m,j),hx*m,bend/m]);if(j+m<nz)L.push([a,id(i,j+m),hz*m,bend/m])}}
 return{a:Int32Array.from(L,l=>l[0]*3),b:Int32Array.from(L,l=>l[1]*3),r:Float64Array.from(L,l=>l[2]),k:Float64Array.from(L,l=>l[3]),soft:Uint8Array.from(L,l=>l[3]<.15?1:0)}}
export function drape({nx,nz,w,d,start,solids,off=.012,fric=.55,bend=.06,frames=210,sub=12,drag=.02}){
 const N=nx*nz,p=new Float64Array(N*3),o=[0,0,0];for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const q=start((i/(nx-1)-.5)*w,(j/(nz-1)-.5)*d);for(let k=0;k<3;k++)p[(j*nx+i)*3+k]=q[k]+(rnd()-.5)*.002}
 const q=p.slice(),L=links(nx,nz,p,w,d,bend),h=1/60/sub,g=-9.8*h*h
 for(let f=0;f<frames;f++){const dm=1-(f>frames*.75?.06:drag)/sub*4;for(let s=0;s<sub;s++){
  for(let i=0;i<N*3;i++){const v=Math.max(-VM,Math.min(VM,(p[i]-q[i])*dm));q[i]=p[i];p[i]+=v+(i%3==1?g:0)}
  for(let c=0;c<L.a.length;c++){const a=L.a[c],b=L.b[c],x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2],l=Math.sqrt(x*x+y*y+z*z)+1e-12;if(L.soft[c]&&l>L.r[c])continue;const m=(l-L.r[c])/l*.5*L.k[c];p[a]+=x*m;p[a+1]+=y*m;p[a+2]+=z*m;p[b]-=x*m;p[b+1]-=y*m;p[b+2]-=z*m}
  for(let i=0;i<N*3;i+=3){for(const sd of solids){const e=sd(p[i],p[i+1],p[i+2],o)-off;if(e<0&&e>-.12){const vx=p[i]-q[i],vy=p[i+1]-q[i+1],vz=p[i+2]-q[i+2],vn=vx*o[0]+vy*o[1]+vz*o[2],pu=Math.min(-e,.004),t=1-fric;for(let k=0;k<3;k++)p[i+k]+=pu*o[k];q[i]=p[i]-(vx-vn*o[0])*t;q[i+1]=p[i+1]-(vy-vn*o[1])*t;q[i+2]=p[i+2]-(vz-vn*o[2])*t}}
   if(p[i+1]<off){p[i+1]=off;q[i]+=(p[i]-q[i])*fric;q[i+2]+=(p[i+2]-q[i+2])*fric}}
 }}
 return{nx,nz,w,d,p}}
// a pillow: two sheets sewn together and blown up
export function pillow({n=36,w,d,P,frames=70,sub=10,bend=.05}){const sh=[1,-1].map(s=>{const p=new Float64Array(n*n*3);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const u=i/(n-1)-.5,v=j/(n-1)-.5,k=(j*n+i)*3;p[k]=u*w;p[k+2]=v*d;p[k+1]=s*.01*(1-4*u*u)*(1-4*v*v)+(rnd()-.5)*.001}return{nx:n,nz:n,w,d,p,q:p.slice()}}),L=links(n,n,0,w,d,bend),h=1/60/sub
 for(let f=0;f<frames;f++)for(let s=0;s<sub;s++){sh.forEach((c,t)=>{const p=c.p,q=c.q,N=normals(c),k=(t?-1:1)*P*h*h;for(let i=0;i<p.length;i++){const v=(p[i]-q[i])*.985;q[i]=p[i];p[i]+=v+N[i]*k}
  for(let c=0;c<L.a.length;c++){const a=L.a[c],b=L.b[c],x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2],l=Math.sqrt(x*x+y*y+z*z)+1e-12;if(L.soft[c]&&l>L.r[c])continue;const m=(l-L.r[c])/l*.5*L.k[c];p[a]+=x*m;p[a+1]+=y*m;p[a+2]+=z*m;p[b]-=x*m;p[b+1]-=y*m;p[b+2]-=z*m}})
  const A=sh[0].p,B=sh[1].p;for(let j=0;j<n;j++)for(let i=0;i<n;i++)if(!i||!j||i==n-1||j==n-1)for(let k=0;k<3;k++){const a=(j*n+i)*3+k,m=(A[a]+B[a])/2;A[a]=B[a]=m}}
 return sh}
export function save(id,parts){const bufs=[Buffer.from(Uint32Array.of(parts.length).buffer)];for(const c of parts){const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];c.p.forEach((v,i)=>{lo[i%3]=Math.min(lo[i%3],v);hi[i%3]=Math.max(hi[i%3],v)});if(c.p.some(Number.isNaN))throw id+' NaN';const pad=c.p.length%2;bufs.push(Buffer.from(Uint32Array.of(c.nx,c.nz).buffer),Buffer.from(Float32Array.of(...lo,...hi,c.w,c.d).buffer),Buffer.from(Uint16Array.from({length:c.p.length+pad},(_,i)=>i<c.p.length?Math.round((c.p[i]-lo[i%3])/(hi[i%3]-lo[i%3]||1)*65535):0).buffer));console.log(id,c.nx+'x'+c.nz,'min',lo.map(v=>v.toFixed(2)).join(),'max',hi.map(v=>v.toFixed(2)).join())}
 const b=Buffer.concat(bufs);fs.writeFileSync(`dist/assets/${id}.js`,`ROOM_ASSET(${JSON.stringify(id)},"${b.toString('base64')}")`)}
const rot=(x,z,a)=>[x*Math.cos(a)+z*Math.sin(a),-x*Math.sin(a)+z*Math.cos(a)],pleat=(x,k,n,w,h)=>[x*k,h*Math.sin(x/w*Math.PI*2*n)]
const T={
 grey(){const bed=box(0,.24,0,.82,.24,1.02,.09)
  const du=drape({nx:132,nz:112,w:2.75,d:2.3,bend:.09,solids:[bed],off:.02,start:(x,z)=>[x*.9+.03*Math.sin(z*6+x*2),.64+.045*Math.sin(x*9+z*4)*Math.cos(z*6-x*2),z*.91+.42]});save('cl_duvet_grey',[du]);const l1=layer(du)
  const nv=drape({nx:64,nz:108,w:1.0,d:1.95,bend:.05,solids:[bed,l1],off:.014,frames:170,start:(x,z)=>{const[a,h]=pleat(x,.62,4,1,.03),[X,Z]=rot(a,z,.32);return[X+.36,.66+h,Z+.62]}});save('cl_throw_navy',[nv]);const l2=layer(nv)
  save('cl_throw_cream',[drape({nx:72,nz:124,w:1.15,d:2.55,bend:.09,solids:[bed,l1,l2],off:.017,frames:190,start:(x,z)=>{const[a,h]=pleat(x,.6,4,1.15,.035),[X,Z]=rot(a,z,.42);return[X+.02,.74+h,Z+.84]}})])},
 white(){const bed=box(0,.4,0,.86,.22,1.04,.08)
  const du=drape({nx:132,nz:120,w:2.62,d:2.42,bend:.12,solids:[bed],off:.018,start:(x,z)=>[x*.95+.015*Math.sin(z*5),.78+.03*Math.sin(x*7+z*5)*Math.cos(z*5),z*.95+.42]});save('cl_quilt',[du]);const l=layer(du)
  save('cl_throw_teal',[drape({nx:74,nz:120,w:1.02,d:2.1,bend:.09,solids:[bed,l],off:.017,fric:.85,frames:190,start:(x,z)=>{const[a,h]=pleat(x,.5,3,1.02,.055),[X,Z]=rot(a,z,-.36);return[X+.5,.86+h,Z+.72]}})])},
 pillows(){save('cl_pillow',pillow({w:.72,d:.5,P:26}));save('cl_cushion',pillow({w:.5,d:.5,P:30}))}}
const t=Date.now();for(const k of process.argv.slice(2))T[k]();console.log(process.argv.slice(2).join(),(Date.now()-t)/1000|0,'s')
