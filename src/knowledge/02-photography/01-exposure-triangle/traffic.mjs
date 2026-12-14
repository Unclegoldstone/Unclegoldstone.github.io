// The overpass is fixed. Model projected travel within small, soft masks
// around the vehicles rather than moving the bridge, trees or lane markings.
// Vehicle centres and half sizes refer to the 1536 x 1024 source photograph.
export function trafficExposure(photo,denominator){
  const w=photo.width,h=photo.height
  const cars=[
    [246,807,140,118],[199,593,122,92],[156,324,92,60],[238,429,102,69],
    [394,242,74,52],[572,127,59,39],[506,376,85,67],[535,596,110,88],
    [604,200,68,45],[735,111,54,42],[829,28,54,42],[907,5,49,34],
    [720,230,66,49],[709,418,88,75],[908,308,64,55],[934,184,59,42],
    [857,126,53,39],[949,104,46,35],[1024,44,47,33],[1077,73,49,34],
    [1095,145,55,38],[1177,77,49,36],[1266,14,43,30],[1197,10,39,29],
    [648,864,133,132],[424,1018,91,41],[951,873,109,114],[826,615,90,71],
    [976,464,75,60],[1104,358,62,50],[1193,255,54,45],[1287,152,47,39],
    [1358,78,41,31],[1402,30,38,30],[1519,15,41,33],[1470,86,44,33],
    [1517,157,39,36],[1413,193,51,40],[1335,306,57,44],[1471,317,59,41],
    [1251,447,69,57],[1095,612,84,84],[1300,707,82,85]
  ]
  const result=document.createElement('canvas')
  result.width=w; result.height=h
  const ctx=result.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(photo,0,0)
  if(denominator>=2000)return result
  const shot=ctx.getImageData(0,0,w,h), dst=shot.data, src=dst.slice()
  const scales=new Float32Array(w*h)
  for(const [cx,cy,rx,ry] of cars){
    // The two rows of traffic converge beyond the upper right of the photo.
    const sx=w/1536,sy=h/1024
    const tx=(2110-cx)*sx,ty=(-660-cy)*sy
    const norm=Math.hypot(tx,ty)
    const dx=tx/norm,dy=ty/norm
    const reach=1.25*Math.max(rx*sx,ry*sy)
    const halfLength=1.04*Math.hypot(rx*sx,ry*sy)
    const halfWidth=Math.min(rx*sx,ry*sy)*.81
    const distance=(220+cy*.78)*(h/1024)/denominator
    if(distance<.68)continue
    const n=Math.max(3,Math.ceil(distance*1.25)|1)
    const offsets=[]
    for(let t=0;t<n;t++){
      const s=((t+.5)/n-.5)*distance
      offsets.push([Math.round(dx*s),Math.round(dy*s)])
    }
    const bottom=Math.min(h,Math.ceil(cy*sy+reach))
    const right=Math.min(w,Math.ceil(cx*sx+reach))
    for(let y=Math.max(0,Math.floor(cy*sy-reach));y<bottom;y++){
      for(let x=Math.max(0,Math.floor(cx*sx-reach));x<right;x++){
        const px=x-cx*sx,py=y-cy*sy
        const a=(px*dx+py*dy)/halfLength, b=(px*dy-py*dx)/halfWidth
        const coverage=Math.min(1,(1-a*a-b*b)*3.4)
        const pixel=y*w+x
        if(coverage<=scales[pixel])continue
        const u=x/w,v=y/h
        // Reserve the median and the near handrail, even at the slowest shutter.
        if(Math.abs(u-(.89-.762*v))<.012+.024*v || v>1.18-.35*u)continue
        scales[pixel]=coverage
        let r=0,g=0,blue=0,count=0
        for(let k=0;k<n;k++){
          const xx=x+offsets[k][0],yy=y+offsets[k][1]
          if(xx<0||xx>=w||yy<0||yy>=h)continue
          const i=(yy*w+xx)*4
          r+=src[i]*src[i];g+=src[i+1]*src[i+1];blue+=src[i+2]*src[i+2];count++
        }
        const index=pixel*4
        dst[index]=src[index]*(1-coverage)+Math.sqrt(r/count)*coverage
        dst[index+1]=src[index+1]*(1-coverage)+Math.sqrt(g/count)*coverage
        dst[index+2]=src[index+2]*(1-coverage)+Math.sqrt(blue/count)*coverage
      }
    }
  }
  ctx.putImageData(shot,0,0)
  return result
}
