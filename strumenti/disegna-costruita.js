// Una casa di esempio fatta con i pezzi del Costruttore di case, in tre momenti: immagini/case/costruita1..3.png
const fs=require('fs'),path=require('path'),arte=require('./arte.js');const UO='C:/UO Awakening/Sviluppo/Client/UO/';const uo=arte.crea(UO.slice(0,-1));
const L=[];const a=(id,x,y,z)=>L.push([id,x,y,z]);
const fl=[0x4b5,0x4b6,0x4b7,0x4b8];
for(const z of [7,27]){for(let x=-5;x<=5;x++)for(let y=-5;y<=0;y++)a(fl[(x*3+y*5+40)%4],x,y,z);
 a(0x93,-6,-6,z);for(let x=-5;x<=5;x++)a(0x92,x,-6,z);for(let y=-5;y<=0;y++)a(0x91,-6,y,z);
 for(let y=-5;y<0;y++)a(y==-4||y==-2?0x9b:0x91,5,y,z);
 for(let x=-5;x<5;x++){if(z==7&&(x==-1||x==0))continue;a([-4,-3,2,3].includes(x)||(z==27&&(x==-1||x==0))?0x9c:0x92,x,0,z)}a(0x90,5,0,z)}
a(0x6ad,-1,0,7);a(0x6af,0,0,7);
for(let x=-5;x<=5;x++){a(0x5a9,x,-5,50);a(0x5a9,x,-4,54);a(0x5a8,x,-3,58);a(0x5a7,x,-2,55);a(0x5a7,x,-1,52);a(0x5a7,x,0,49);a(0x5a7,x,1,46);a(0x5a9,x,-6,46)}
a(0xa3,5,-4,51);a(0xa5,5,-3,51);a(0xa5,5,-2,51);a(0xa5,5,-1,51);
// cortile davanti: pavimento di pietra, staccionata, aiuole
for(let x=-5;x<=5;x++)for(let y=1;y<=5;y++)a((x<-1||x>0)&&y<5&&x<5?0x177d+(x+y*2+20)%4:0x52a-(x+y&1),x,y,7);
for(let y=1;y<5;y++)a(0x3b5,5,y,7),a(0x3b5,-6,y,7);for(let x=-5;x<5;x++)if(x!=-1&&x!=0)a(0x3b4,x,5,7);a(0x3b3,5,5,7);

const idx=fs.readFileSync(UO+'Multi.idx'),mul=fs.readFileSync(UO+'Multi.mul'),td=fs.readFileSync(UO+'tiledata.mul');const n=0x142d,o=idx.readInt32LE(n*12),l=idx.readInt32LE(n*12+4),F=[];	// fondamenta 12x12
for(let p=o;p<o+l;p+=12)if(mul.readUInt32LE(p+8))F.push([mul.readUInt16LE(p),mul.readInt16LE(p+2),mul.readInt16LE(p+4),mul.readInt16LE(p+6)]);
const alt=id=>td[512*(4+32*26)+(id>>5)*(4+32*37)+4+(id&31)*37+16];const pr=a=>a.z+(a.h?1:0);
const M=L.filter(q=>q[3]<46&&q[3]!=27&&(q[3]!=7||q[2]<=0));const passi=[F,[...F,...M],[...F,...L]];
passi.forEach((Q,k)=>{const P=Q.map((q,i)=>({id:q[0],x:q[1],y:q[2],z:q[3],n:i,h:alt(q[0])})).sort((a,b)=>a.x+a.y-b.x-b.y||pr(a)-pr(b)||a.n-b.n);
const W=560,H=760,px=Buffer.alloc(W*H*4);for(const p of P){const f=uo.figura(p.id);if(!f)continue;const X=290+(p.x-p.y)*22-(f.w>>1),Y=455+(p.x+p.y)*22-p.z*4+44-f.h;for(let y=0;y<f.h;y++)for(let x=0;x<f.w;x++){const s=(y*f.w+x)*4,q=((Y+y)*W+X+x)*4;if(f.px[s+3]&&X+x>=0&&X+x<W&&q>=0&&q+4<=px.length)f.px.copy(px,q,s,s+4)}}
fs.writeFileSync(path.join(__dirname,'../immagini/case/costruita'+(k+1)+'.png'),arte.png({w:W,h:H,px}))});
if(require.main===module)console.log('pezzi',L.length,'costo',L.length*500+144000);
