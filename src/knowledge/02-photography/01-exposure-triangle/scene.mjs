import { controls, correction } from './exposure.mjs'
import coastUrl from './assets/coast.webp'
import rotorUrl from './assets/rotor.webp'
import portraitUrl from './assets/portrait.webp'
import gardenUrl from './assets/garden.webp'
import avenueUrl from './assets/avenue.webp'
import cyclistUrl from './assets/cyclist.webp'
import trafficUrl from './assets/traffic.webp'
import {trafficExposure} from './traffic.mjs'

const layers={
  wheel:[coastUrl,rotorUrl],
  portrait:[gardenUrl,portraitUrl],
  cycle:[avenueUrl,cyclistUrl],
  night:[trafficUrl],
}

// The output represents one exposure at the midpoint of the rotor's motion.
// Blur only the parts that move relative to the fixed camera.
const width = 1050, height = 700
const pivot = [Math.round(width*.351), Math.round(height*.455)]
const box = 488
function surface(w=width,h=height,read=false) {
  const c=document.createElement('canvas')
  c.width=w; c.height=h
  return c.getContext('2d',{willReadFrequently:read})
}
async function load(src) {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}
function shaft(g) {
  g.save()
  g.translate(...pivot)
  g.rotate(-.058)
  const wood = g.createLinearGradient(-9,0,9,0)
  for (const [offset,color] of [[0,'#8c4f24'],[.09,'#d68b3b'],[.3,'#ffdc97'],[.56,'#eab163'],[.83,'#b96c2a'],[1,'#6a3515']]) wood.addColorStop(offset,color)
  g.fillStyle=wood
  g.fillRect(-9,0,18,height)
  const shade=g.createLinearGradient(0,0,0,140)
  shade.addColorStop(0,'#361506ab'); shade.addColorStop(1,'#58340800')
  g.fillStyle=shade; g.fillRect(-9,0,18,140)
  g.restore()
}

function exposeWheel(image, shutterIndex) {
  const ctx = surface(box, box)
  const divisor = controls[0].values[shutterIndex]
  const sweep = Math.PI*2*2.2 / divisor
  // Integrate uniformly over the exposure. Each count divides the 255 alpha levels.
  const count = [51,51,17,15,5,3,1,1][shutterIndex]
  const side = height*.542
  ctx.globalCompositeOperation='lighter'
  ctx.globalAlpha=1/count
  ctx.translate(box/2,box/2)
  for (let k=0;k<count;k++) {
    ctx.save()
    ctx.rotate(((k+.5)/count-.5)*sweep + .16)
    ctx.drawImage(image,-side*.49681,-side*.49282,side,side)
    ctx.restore()
  }
  return ctx.canvas
}

function background(image, apertureIndex, id) {
  const g=surface()
  const blur=id==='night' ? [2.7,1.05,.6,.28,.12,0,0][apertureIndex] :
    [12.5,7.8,4.2,1.8,1,.42,0][apertureIndex]*({wheel:1,portrait:1.24,cycle:.64})[id]
  // Extend the edges so a blur kernel never samples a transparent border.
  const pad=40
  const extended=surface(width+pad*2,height+pad*2)
  extended.drawImage(image,pad,pad,width,height)
  extended.drawImage(image,0,0,image.width,1,pad,0,width,pad)
  extended.drawImage(image,0,image.height-1,image.width,1,pad,height+pad,width,pad)
  extended.drawImage(extended.canvas,pad,0,1,height+2*pad,0,0,pad,height+2*pad)
  extended.drawImage(extended.canvas,width+pad-1,0,1,height+2*pad,width+pad,0,pad,height+2*pad)
  g.fillStyle='#69bee8'; g.fillRect(0,0,width,height)
  if('filter' in g) {
    if(blur)g.filter='blur('+blur+'px)'
    g.drawImage(extended.canvas,-pad,-pad)
    g.filter='none'
  } else {
    const scale=Math.max(1,blur*1.9)
    const small=surface(Math.round(width/scale),Math.round(height/scale))
    small.drawImage(image,0,0,small.canvas.width,small.canvas.height)
    g.drawImage(small.canvas,0,0,width,height)
  }
  if(id==='wheel')shaft(g)
  if(id==='cycle' || id==='night'){
    // Keep the strip of road nearest to the subject within the focus plane.
    const road=surface()
    road.drawImage(image,0,0,width,height)
    const mask=road.createLinearGradient(0,0,0,height)
    if(id==='night'){
      mask.addColorStop(.39,'#0000');mask.addColorStop(.65,'#000')
    }else{
      mask.addColorStop(.75,'#0000');mask.addColorStop(.87,'#000');mask.addColorStop(1,'#0002')
    }
    road.globalCompositeOperation='destination-in'; road.fillStyle=mask
    road.fillRect(0,0,width,height)
    g.drawImage(road.canvas,0,0)
  }
  return g.canvas
}

function shadow(g,x,y,w,h,opacity) {
  g.save()
  g.translate(x,y);g.scale(w,h)
  const fill=g.createRadialGradient(0,0,0,0,0,1)
  fill.addColorStop(0,'rgba(5,7,14,'+opacity+')');fill.addColorStop(1,'rgba(5,7,14,0)')
  g.fillStyle=fill;g.fillRect(-1,-1,2,2);g.restore()
}

function drawSubject(g,id,image) {
  if(id==='portrait'){
    const h=height*.946,w=image.width/image.height*h
    g.drawImage(image,width*.628-w*.511,height-h+.8,w,h)
  }else if(id==='cycle'){
    shadow(g,479,613,315,20,.47)
    for(const x of [307,630])shadow(g,x,614,58,6,.97)
    g.drawImage(image,135,42,670,670)
  }else{
    shaft(g)
    const side=height*.542
    g.save();g.translate(...pivot);g.rotate(.16)
    g.drawImage(image,-side*.49681,-side*.49282,side,side);g.restore()
  }
}

// A fixed camera integrates a moving subject over a horizontal interval.
// A running sum of premultiplied pixels preserves transparency, including spokes.
function movingLayer(original,id,shutter) {
  const span=({cycle:3050,portrait:134})[id]/controls[0].values[shutter]
  if(span<1.55)return original.canvas
  const r=Math.floor(span/2),n=2*r+1
  if(!r)return original.canvas
  const out=surface()
  const src=original.getImageData(0,0,width,height).data
  const frame=out.createImageData(width,height),dst=frame.data
  for(let row=0;row<height;row++) {
    let red=0,green=0,blue=0,alpha=0
    const start=row*width
    for(let x=-r;x<width;x++) {
      if(x+r<width){
        const j=(start+x+r)*4, a=src[j+3]
        red+=src[j]*a;green+=src[j+1]*a;blue+=src[j+2]*a;alpha+=a
      }
      if(x-r-1>=0){
        const j=(start+x-r-1)*4, a=src[j+3]
        red-=src[j]*a;green-=src[j+1]*a;blue-=src[j+2]*a;alpha-=a
      }
      if(alpha && x>=0){
        const k=(start+x)*4
        dst[k]=red/alpha;dst[k+1]=green/alpha;dst[k+2]=blue/alpha;dst[k+3]=alpha/n
      }
    }
  }
  out.putImageData(frame,0,0)
  return out.canvas
}

// Cache decoded images only while the article is open. Thumbnails and
// viewfinder share exactly the same foreground placement.
export function makeLoader(){
  const images=new Map()
  const pair=id=>{
    if(!images.has(id)){
      images.set(id,Promise.all(layers[id].map(load)).catch(error=>{images.delete(id);throw error}))
    }
    return images.get(id)
  }
  return {
    async thumb(target,id){
      const [bg,subject]=await pair(id)
      const g=target.getContext('2d')
      g.save()
      g.scale(target.width/width,target.height/height)
      g.drawImage(bg,0,0,width,height)
      if(subject)drawSubject(g,id,subject)
      g.restore()
    },
    async create(scene){return createScene(scene,...await pair(scene.id))},
    clear(){images.clear()},
  }
}

function grainTexture() {
  // Fixed spatial grain for stable A/B comparisons.
  let seed=31661
  const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
  const grain=new Int8Array(width*height*4)
  for(let j=0;j<grain.length;j+=4) {
    const y=(rand()+rand()+rand()-1.5)*60
    grain[j]=y+22*(rand()-.5);grain[j+1]=y+15*(rand()-.5);grain[j+2]=y+30*(rand()-.5)
  }
  return grain
}

function createScene(scene,backdrop,foreground) {
  const id=scene.id
  const grain=grainTexture()
  const g=surface(width,height,true)
  const base=id==='wheel'||id==='night'?null:surface(width,height,true)
  if(base)drawSubject(base,id,foreground)
  let previousAperture,previousShutter,back,subject
  return function render(target,settings) {
    const [shutter,aperture,iso]=settings
    if(previousAperture!==aperture) back=background(backdrop,aperture,id)
    if(id==='night'){
      if(previousShutter!==shutter || previousAperture!==aperture)
        subject=trafficExposure(back,controls[0].values[shutter])
      g.drawImage(subject,0,0)
    }else{
      if(previousShutter!==shutter)
        subject=id==='wheel'?exposeWheel(foreground,shutter):movingLayer(base,id,shutter)
      g.drawImage(back,0,0)
      if(id==='wheel')g.drawImage(subject,pivot[0]-box/2,pivot[1]-box/2)
      else g.drawImage(subject,0,0)
    }
    previousAperture=aperture;previousShutter=shutter
    const pixels=g.getImageData(0,0,width,height)
    const p=pixels.data
    // Display-referred approximation for teaching whole stops, not raw sensor simulation.
    const gain=2**(correction(settings,scene.base)/2.2)
    const noise=[.042,.068,.118,.19,.30,.48,.77][iso]
    const lut=Float32Array.from({length:256},(_,i)=>i*gain)
    const bins=new Uint32Array(64)
    for(let j=0;j<p.length;j+=4) {
      const factor=noise*Math.max(.12,Math.min(1.3,1.41-lut[p[j+1]]*.0034))
      p[j]=lut[p[j]]+grain[j]*factor
      p[j+1]=lut[p[j+1]]+grain[j+1]*factor
      p[j+2]=lut[p[j+2]]+grain[j+2]*factor
      bins[(54*p[j]+183*p[j+1]+19*p[j+2])>>10]++
    }
    if(target.width!==width||target.height!==height){target.width=width;target.height=height}
    target.getContext('2d').putImageData(pixels,0,0)
    const peak=Math.sqrt(Math.max(...bins))
    return Array.from(bins,(v,i)=>i*2+','+(32-31*Math.sqrt(v)/peak).toFixed(1)).join(' ')
  }
}
