import {hex,uid} from './model.js';
const RASTER = ['image/png','image/jpeg','image/webp','image/gif','image/avif','image/x-icon','image/vnd.microsoft.icon'];
export const acceptsRaster = blob => RASTER.includes(blob?.type) && blob.size>0 && blob.size<=25*1024*1024;

async function validSignature(blob) {
  const header=new Uint8Array(await blob.slice(0,32).arrayBuffer());
  const ascii=(start,end)=>String.fromCharCode(...header.slice(start,end));
  switch(blob.type) {
    case 'image/png': return header[0]===137&&ascii(1,4)==='PNG'&&ascii(12,16)==='IHDR';
    case 'image/jpeg': return header[0]===255&&header[1]===216&&header[2]===255;
    case 'image/webp': return ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP';
    case 'image/gif': return ['GIF87a','GIF89a'].includes(ascii(0,6));
    case 'image/avif': return ascii(4,8)==='ftyp'&&/avif|avis/.test(ascii(8,32));
    case 'image/x-icon':
    case 'image/vnd.microsoft.icon': return header[0]===0&&header[1]===0&&header[2]===1&&header[3]===0;
    default:return false;
  }
}
function decode(blob) {
  return new Promise((resolve,reject)=>{
    const url=URL.createObjectURL(blob);
    const image=new Image();
    const timer=setTimeout(()=>{URL.revokeObjectURL(url);reject(new Error('Décodage de l’image interrompu.'));},6000);
    image.onload=()=>{clearTimeout(timer);resolve({image,release:()=>URL.revokeObjectURL(url)});};
    image.onerror=()=>{clearTimeout(timer);URL.revokeObjectURL(url);reject(new Error('Image illisible.'));};
    image.src=url;
  });
}
function canvas(width,height) {
  const node=document.createElement('canvas'); node.width=width; node.height=height;
  return node;
}
export async function optimizeImage(file,maximum=1920) {
  if(!acceptsRaster(file)) throw new Error('Choisissez une image matricielle compatible (25 Mo maximum).');
  if(!await validSignature(file))throw new Error('Le contenu ne correspond pas à un format d’image pris en charge.');
  const {image,release}=await decode(file);
  try {
    if(image.naturalWidth*image.naturalHeight>100_000_000) throw new Error('Dimensions de l’image trop grandes.');
    const ratio=Math.min(1,maximum/Math.max(image.naturalWidth,image.naturalHeight));
    const frame=canvas(Math.max(1,Math.round(image.naturalWidth*ratio)),Math.max(1,Math.round(image.naturalHeight*ratio)));
    frame.getContext('2d').drawImage(image,0,0,frame.width,frame.height);
    const mime=maximum<=192?'image/png':'image/webp';
    const blob=await new Promise(resolve=>frame.toBlob(resolve,mime,.85));
    if(!blob) throw new Error('L’optimisation de l’image a échoué.');
    const sample=canvas(32,32).getContext('2d',{willReadFrequently:true});
    sample.drawImage(image,0,0,32,32);
    return { id:uid(), blob, dominant:dominantColor(sample.getImageData(0,0,32,32).data) };
  } finally {release();}
}
const rgbToHex=rgb=>'#'+rgb.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
export function dominantColor(data) {
  const bins=new Map();
  for(let offset=0;offset<data.length;offset+=4) {
    const [r,g,b,a]=data.subarray(offset,offset+4);
    if(a<170) continue;
    const diff=Math.max(r,g,b)-Math.min(r,g,b);
    const key=[r>>5,g>>5,b>>5].join(',');
    const item=bins.get(key)??{r:0,g:0,b:0,count:0,weight:0};
    item.r+=r; item.g+=g; item.b+=b; item.count++;
    item.weight+=.7+diff/160;
    bins.set(key,item);
  }
  const top=[...bins.values()].sort((a,b)=>b.weight-a.weight)[0];
  return top ? rgbToHex([top.r,top.g,top.b].map(v=>v/top.count)) : '';
}
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
export const mix=(a,b,f)=>rgbToHex(rgb(a).map((v,i)=>v*(1-f)+rgb(b)[i]*f));
function luminance(h) {
  return rgb(h).map(v=>v/255).map(v=>v<.04045?v/12.92:((v+.055)/1.055)**2.4)
    .reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
}
export function contrast(a,b) {
  const values=[luminance(a),luminance(b)].sort((a,b)=>b-a);
  return (values[0]+.05)/(values[1]+.05);
}
export function readableAccent(value,paper,dark) {
  let color=hex(value);
  if(!color) return '';
  const target=dark?'#ffffff':'#000000';
  for(let i=0;i<24&&contrast(color,paper)<4.5;i++) color=mix(color,target,.12);
  return color;
}
