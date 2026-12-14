import {loadImage,createCanvas} from '@napi-rs/canvas';
import fs from 'node:fs';
const svg=fs.readFileSync('docs/mark.svg','utf8');
const sizes=[16,32,48,64,128,256],dir=Buffer.alloc(6+sizes.length*16),files=[dir];
dir.writeUInt16LE(1,2);dir.writeUInt16LE(sizes.length,4);
let offset=dir.length;
for(const [i,n] of sizes.entries()){
 const img=await loadImage(Buffer.from(svg.replace('<svg ','<svg width="'+n+'" height="'+n+'" ')));
 const c=createCanvas(n,n);c.getContext('2d').drawImage(img,0,0,n,n);
 const buf=c.toBuffer('image/png'),j=6+i*16;
 dir[j]=dir[j+1]=n%256;dir.writeUInt16LE(1,j+4);dir.writeUInt16LE(32,j+6);
 dir.writeUInt32LE(buf.length,j+8);dir.writeUInt32LE(offset,j+12);offset+=buf.length;files.push(buf);
}
fs.writeFileSync('work/windows/nexus.ico',Buffer.concat(files));
