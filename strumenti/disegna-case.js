// Disegna le case dell'Architetto dai dati del client (multi + figure): immagini/case/<id>.png. Uso: node disegna-case.js [cartella]
const fs=require('fs'),path=require('path'),arte=require('./arte.js');const UO='C:/UO Awakening/Sviluppo/Client/UO/';const uo=arte.crea(UO.slice(0,-1));
const S=fs.readFileSync('C:/UO Awakening/Sviluppo/Script/midian/SPHEREItem.scp','latin1').replace(/\r/g,'');
const idx=fs.readFileSync(UO+'Multi.idx'),mul=fs.readFileSync(UO+'Multi.mul'),td=fs.readFileSync(UO+'tiledata.mul');const OUT=process.argv[2]||path.join(__dirname,'../immagini/case');fs.mkdirSync(OUT,{recursive:true});
const alt=id=>{const g=id>>5,p=512*(4+32*26)+g*(4+32*37)+4+(id&31)*37;return{h:td[p+16],fl:td.readUInt32LE(p)}};
const ID=['4212','4214','4210','4206','4208','4202','4204','4200','422e','422f','423a','422a','422b','422c','422d','4228','4229','4218','4216','4224','4220','4222','4226'];
module.exports=ID.map(i=>{const m=S.match(new RegExp('\\[ITEMDEF 0'+i+'\\][\\s\\S]*?(?=\\n\\[)','i'))[0];return{i,nome:m.match(/NAME=Deed to an? (.*)/)[1].trim(),prezzo:+m.match(/\nVALUE=(\d+)/)[1],multi:parseInt(m.match(/MORE=0?([0-9a-f]+)/i)[1],16)&0xffff}});
for(const c of module.exports){const o=c.multi*12,off=idx.readInt32LE(o),len=idx.readInt32LE(o+4);if(off<0){console.log(c.nome,'manca');continue}const P=[];
for(let p=off;p<off+len;p+=12){if(!mul.readUInt32LE(p+8))continue;const id=mul.readUInt16LE(p),t=alt(id);P.push({id,x:mul.readInt16LE(p+2),y:mul.readInt16LE(p+4),z:mul.readInt16LE(p+6),n:p,...t})}
const xs=P.map(a=>a.x),ys=P.map(a=>a.y);c.w=Math.max(...xs)-Math.min(...xs)+1;c.h=Math.max(...ys)-Math.min(...ys)+1;
const pr=a=>a.z+(a.fl&1?-1:0)+(a.h?1:0);P.sort((a,b)=>(a.x+a.y)-(b.x+b.y)||pr(a)-pr(b)||a.n-b.n);
const W=2400,H=2400,px=Buffer.alloc(W*H*4);for(const a of P){const f=uo.figura(a.id);if(!f)continue;const X=W/2+(a.x-a.y)*22-(f.w>>1),Y=H/2+(a.x+a.y)*22-a.z*4+44-f.h;for(let y=0;y<f.h;y++)for(let x=0;x<f.w;x++){const s=(y*f.w+x)*4;if(!f.px[s+3])continue;const q=((Y+y)*W+X+x)*4;if(X+x<0||X+x>=W||q<0||q+4>px.length)continue;f.px.copy(px,q,s,s+4)}}
const b=arte.png({w:W,h:H,px});fs.writeFileSync(path.join(OUT,c.i+'.png'),b);c.pw=b.readUInt32BE(16);c.ph=b.readUInt32BE(20);if(require.main===module)console.log(c.i,c.nome,c.prezzo,c.w+'x'+c.h,'img',c.pw,c.ph,b.length)}
fs.writeFileSync(path.join(OUT,'elenco.json'),JSON.stringify(module.exports.map(({i,nome,prezzo,w,h,pw,ph})=>({i,nome,prezzo,w,h,pw,ph})),null,1));
