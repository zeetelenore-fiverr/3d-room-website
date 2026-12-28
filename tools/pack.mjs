// raw photo-scanned models -> small .js files that also work by double-click (no server)
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {dedup,prune,weld,simplify,textureCompress,meshopt,flatten,join,resample} from '@gltf-transform/functions'
import {MeshoptEncoder,MeshoptSimplifier,MeshoptDecoder} from 'meshoptimizer';import sharp from 'sharp';import fs from 'fs'
await Promise.all([MeshoptEncoder.ready,MeshoptSimplifier.ready,MeshoptDecoder.ready])
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder})
const [part=0,of=1]=process.argv.slice(2).map(Number),OUT='dist/assets/';fs.mkdirSync(OUT,{recursive:true});fs.mkdirSync('work/glb',{recursive:true})
const KEEP=/_d$/;const wrap=(id,b)=>fs.writeFileSync(OUT+id+'.js',`ROOM_ASSET(${JSON.stringify(id)},"${Buffer.from(b).toString('base64')}")`)
const ids=(process.env.ONLY?.split(',')||fs.readdirSync('raw/models')).filter((_,i)=>i%of===part)
for(const id of ids)try{
  const f=['.gltf','.glb'].map(e=>`raw/models/${id}/${id}${e}`).find(f=>fs.existsSync(f));if(!f){console.log('missing',id);continue}
  const d=await io.read(f);let tri=0;for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives())tri+=(p.getIndices()?.getCount()??p.getAttribute('POSITION').getCount())/3
  if(id=='pachira_aquatica_01')for(const n of d.getRoot().listNodes())if(n.getMesh()&&!KEEP.test(n.getName()))n.setMesh(null)
  const only={fern_02:/_b$/,calathea_orbifolia_01:/_a$/,cheiridopsis_succulent:/_c_/}[id];if(only)for(const n of d.getRoot().listNodes())if(n.getMesh()&&!only.test(n.getName()))n.setMesh(null)
  const cap=/plant|pachira/.test(id)?26000:/book|Chandelier/.test(id)?14000:11000,ratio=Math.min(1,cap/tri)
  const steps=[dedup(),flatten(),join(),weld()]
  if(ratio<1)steps.push(simplify({simplifier:MeshoptSimplifier,ratio,error:/plant|pachira/.test(id)?.02:.004}))
  steps.push(prune(),textureCompress({encoder:sharp,targetFormat:'webp',resize:[1024,1024],quality:78,slots:/baseColor|emissive|sheen/i}),textureCompress({encoder:sharp,targetFormat:'webp',resize:[512,512],quality:80,slots:/normal|metal|rough|occlusion|specular|clearcoat|transmission|thickness/i}),meshopt({encoder:MeshoptEncoder,level:'medium'}))
  await d.transform(...steps);const b=await io.writeBinary(d);let t2=0;for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives())t2+=(p.getIndices()?.getCount()??0)/3
  fs.writeFileSync(`work/glb/${id}.glb`,b);wrap(id,b);console.log(id,tri|0,'->',t2|0,'tris',(b.length/1024|0)+'KB',d.getRoot().listAnimations().length?'ANIM':'')
}catch(e){console.log('ERR',id,e.message)}
