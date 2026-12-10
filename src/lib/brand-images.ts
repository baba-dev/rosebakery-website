import sharp from 'sharp';
import { resolve } from 'node:path';
const cream = '#f2e8cf';
const pink = '#d297a1';
const asset = (name: string) => resolve(process.cwd(), 'public/brand', name);
export async function brandIcon(size: number) {
 const mark = await sharp(asset('rose-monogram-transparent.webp')).trim({background:'#00000000'}).resize(Math.floor(size*.76),Math.floor(size*.76),{fit:'contain',background:'#00000000'}).png().toBuffer();
 return sharp({create:{width:size,height:size,channels:3,background:cream}}).composite([{input:mark,gravity:'centre'}]).png().toBuffer();
}
export async function socialCard() {
 const logo = await sharp(asset('rose-logo-transparent.webp')).trim({background:'#00000000'}).resize(800,392,{fit:'contain',background:'#00000000'}).png().toBuffer();
 const panel = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect x="36" y="36" width="1128" height="558" rx="8" fill="'+cream+'" stroke="#1a1214" stroke-width="2"/><rect x="48" y="48" width="1104" height="534" rx="5" fill="none" stroke="'+pink+'" stroke-width="2"/></svg>');
 return sharp({create:{width:1200,height:630,channels:3,background:pink}}).composite([{input:panel},{input:logo,gravity:'centre'}]).png().toBuffer();
}
