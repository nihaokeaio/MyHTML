// Kinematic silhouettes for portrait and landscape frames. No camera images.
'use strict';
function sample(opt = {}) {
  const {w=152,h=203, x=w*.64, y=h*.49, r=20, roll=0, wrist=0, faceX=w*.45, faceY=h*.42,
    skin=[211,151,120], face=[169,119,93], tone=0, noise=0, frame=0, spread=1,
    hand='open', showFace=true, withArm=true, aspect=1, length=1, width=1}=opt;
  const data=new Uint8ClampedArray(w*h*4);
  let seed=frame+400;
  const random=()=> ((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<data.length;i+=4) data.set([172,184,191,255],i);
  function ellipse(cx,cy,rx,ry,rad,c){
    const C=Math.cos(rad),S=Math.sin(rad),sx=Math.hypot(rx*C,ry*S),sy=Math.hypot(rx*S,ry*C);
    const bx=Math.max(0,Math.floor(cx-sx)),ex=Math.min(w-1,Math.ceil(cx+sx));
    const by=Math.max(0,Math.floor(cy-sy)),ey=Math.min(h-1,Math.ceil(cy+sy));
    for(let iy=by;iy<=ey;iy++)for(let ix=bx;ix<=ex;ix++){
      const dx=ix-cx,dy=iy-cy,a=(C*dx+S*dy)/rx,b=(C*dy-S*dx)/ry;
      if(a*a+b*b<1) data.set(c,4*(iy*w+ix));
    }
  }
  if(showFace) {
    ellipse(faceX,faceY+12,24,26,0,face);
    ellipse(faceX,faceY-10,23,27,0,face);
    ellipse(faceX,faceY-26,24,12,.1,[28,28,31]);
    for(let k of [-1,1]){
      ellipse(faceX+k*11,faceY,11,6,0,[73,69,68]);
      ellipse(faceX+k*11,faceY,9,4,0,face);
    }
  }
  if(hand!=='none'){
    const C=Math.cos(roll),S=Math.sin(roll);
    const at=(a,b,rx,ry,ang=0,color=skin)=>ellipse(x+r*(C*a-S*b),y+r*(S*a+C*b),r*rx*aspect,r*ry,ang+roll,color);
    if(withArm){
      const rot=wrist+roll;
      ellipse(x-3.3*r*Math.sin(rot),y+3.3*r*Math.cos(rot),.69*r*width,3.6*r,rot,skin);
    }
    if(hand==='fist'){
      at(.02,0,1.08,1,.1);
      for(let k=0;k<4;k++)at((k-1.5)*.46,-.58+Math.abs(k-1.4)*.08,.285,.515,.15);
      at(-.38,.08,.39,.87,-.85);
    }else{
      const angles=[-.44,-.145,.14,.50];
      for(let i=0;i<(hand==='two'?2:4);i++){
        const a=angles[i]*spread;
        const len=[.98,1.13,1.055,.83][i]*length,base=(i-1.5)*.445;
        at(base+Math.sin(a)*len,-.68-Math.cos(a)*len,.216,len+.04,a);
      }
      if(hand!=='two')at(-1.13,-.37,.315,.99,-1.04);
      at(0,.02,.98,1.11);
    }
  }
  if(tone || noise)for(let i=0;i<data.length;i+=4){
    for(let c=0;c<3;c++)data[i+c]+=tone+noise*(random()-.5);
  }
  return {width:w,height:h,data};
}
module.exports=sample;
