function sprite(w,h,draw){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  draw(cv.getContext('2d'),w,h);return cv;
}
function makeAssets(P){
  const star=sprite(640,640,c=>{
    c.translate(320,320);
    radial(c,0,0,316,[[0,P.shine],[.09,P.beam+'ce'],[.24,P.beam+'57'],[.56,P.beam+'18'],[1,P.beam+'00']]);
    c.globalCompositeOperation='lighter';
    for(let i=0;i<20;i++){
      c.save();c.rotate(i*PI/10);
      c.fillStyle=P.core+(i%5===0?'58':'22');
      c.beginPath();c.moveTo(-7,0);c.lineTo(0,-(i%5===0?245:i%2?136:215));c.lineTo(7,0);c.fill();c.restore();
    }
    c.globalCompositeOperation='source-over';
    for(let i=0;i<10;i++){
      const a=i*PI/5-PI/2,b=a+PI/5,r=i%2?46:109,r2=i%2?109:46;
      let g=c.createLinearGradient(0,0,cos(a)*r,sin(a)*r);
      g.addColorStop(0,P.shine);g.addColorStop(.55,i%2?P.shine:P.core);g.addColorStop(1,i%2?P.core:P.beam);
      c.beginPath();c.moveTo(0,0);c.lineTo(cos(a)*r,sin(a)*r);c.lineTo(cos(b)*r2,sin(b)*r2);
      c.closePath();c.fillStyle=g;c.fill();c.strokeStyle=P.shine+'d9';c.lineWidth=1.6;c.stroke();
    }
    c.globalCompositeOperation='lighter';
    radial(c,0,0,37,[[0,'#fffefa'],[1,P.shine+'00']]);
  });
  const glow=sprite(160,160,c=>radial(c,80,80,80,[[0,P.beam+'b0'],[.24,P.base+'51'],[.52,P.base+'19'],[1,P.base+'00']]));
  const rand=rng(3446);
  const pool=sprite(1680,360,c=>{
    c.translate(840,104);c.globalCompositeOperation='lighter';
    c.drawImage(glow,-795,-97,1590,194);c.globalAlpha=.5;
    c.drawImage(glow,-510,-43,1020,86);
    for(let i=0;i<5300;i++){
      const a=rand()*TAU,r=rand()**.64*775,y=(r*sin(a))*.094+(rand()+rand()-1)*23;
      const sz=rand()**5*3+.65;
      c.fillStyle=rand()<.4?P.beam:P.core;c.globalAlpha=rand()**2*(1-r/940);
      c.fillRect(r*cos(a),y,sz*(1+rand()**3*6),sz*.9);
    }
    for(let i=0;i<3600;i++){
      const u=rand(),y=11+u*250,x=(rand()+rand()+rand()-1.5)*(430-270*u);
      c.globalAlpha=(1-u)**1.8*rand()**2*.52;
      c.fillStyle=rand()<.65?P.beam:P.shine;
      c.fillRect(x,y,rand()**3*58+1,.4+rand()*2.25);
    }
  });
  const snow=['#bfdfff','#ffe0a1','#f6faff'].map(color=>sprite(72,72,c=>{
    radial(c,36,36,36,[[0,'#ffffff'],[.13,color+'ed'],[.2,color+'6a'],[.39,color+'24'],[1,color+'00']]);
  }));
  const flare=sprite(96,96,c=>{
    radial(c,48,48,48,[[0,'#ffffff'],[.18,'#ffedc991'],[.4,'#ffd77b22'],[1,'#ebc46c00']]);
    sparkle(c,48,48,29,'#fff2d8',1.45);
  });
  const aura=sprite(720,960,c=>{
    c.save();c.translate(360,480);c.scale(.72,1.2);
    radial(c,0,0,350,[[0,P.beam+'22'],[.3,P.base+'18'],[.7,'#547aff12'],[1,'#547aff00']]);
    c.restore();
    radial(c,455,470,220,[[0,'#72dbff0d'],[.6,'#8389ff09'],[1,'#8389ff00']]);
  });
  const bokeh=sprite(128,128,c=>{
    radial(c,64,64,63,[[0,P.shine+'22'],[.48,P.core+'1c'],[.68,P.beam+'12'],[.88,P.beam+'05'],[1,P.beam+'00']]);
  });
  return {glow,star,pool,snow,flare,aura,bokeh};
}
const dust=(()=>{
  const r=rng(14929);
  return Array.from({length:970},(_,i)=>({x:r(),y:r(),a:r()*TAU,v:r(),l:r(),c:i%7===0?1:i%4===1?2:0}));
})();
function scenery(ctx,L,A,time,k,dx,zoom,snowAmount,ceremony=13.2,camera=3.85,animate=true){
  const {dpr,w,h,cx,cy,scale}=L;
  const H=scale*zoom*3.85/camera,x=cx+.12*dx*H,y=cy-H*.523;
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  if(ceremony<6.15)return;
  const born=introEase((ceremony-8)/3.9),starLight=introEase((ceremony-11.1)/1.5);
  ctx.globalCompositeOperation='lighter';
  ctx.globalAlpha=(1-k*.93)*.78*introEase((ceremony-6.2)/2.1);
  ctx.drawImage(A.pool,cx-H*.88,cy+H*.425,H*1.76,H*.376);
  ctx.globalAlpha=(1-k*.7)*.28*born;
  ctx.drawImage(A.glow,cx-H*.54,cy-H*.59,H*1.08,H*1.33);
  ctx.globalAlpha=(1-k*.7)*born;
  ctx.drawImage(A.aura,cx-H*.65,cy-H*.7,H*1.3,H*1.55);
  ctx.globalAlpha=(1-k)**2*(.96+.04*sin(time*1.84))*starLight;
  const D=H*(.327+.012*sin(2.4*time));
  ctx.drawImage(A.star,x-D*.5,y-D*.5,D,D);
  const N=Math.min(dust.length,Math.round(w*h/2300+125));
  for(let i=0;i<N;i++){
    const a=dust[i],twinkle=.5+.5*sin(a.a+time*(.6+a.l*1.5));
    const f=a.v**3, size=(1.5+f*6+f*f*11)*(i%19===0?1.65:1);
    const px=(w*a.x+11*sin(time*.37+a.a)+w+time*(a.l-.44)*4)%(w+24)-12;
    const py=(h*a.y+time*(2+f*20))%(h+20)-10;
    ctx.globalAlpha=born*clamp(snowAmount*(.12+.88*twinkle)*(.32+a.l)*.72);
    ctx.drawImage(A.snow[a.c],px-size*.5,py-size*.5,size,size);
  }
  for(let i=0;i<32;i++){
    const f=dust[i+625],twinkle=.5+.5*sin(f.a+time*(.65+f.l*.56));
    const size=8+18*f.v;
    let u=f.x*w,v=f.y*h*.84;
    if(i%2){u=cx+H*(f.x>.5?.5:-.5)*(.2+.64*f.y+f.v*.7);v=y+H*f.y}
    ctx.globalAlpha=born*twinkle**2*.64;
    ctx.drawImage(A.flare,u-size*.5,v-size*.5,size,size);
  }
  // Projected orbiting light motes, with a few broad, defocused foreground discs.
  const drift=animate?time:0;
  for(let i=0;i<80;i++){
    const f=dust[i+400],u=f.y,a=f.a+drift*(.1+f.l*.05)+u*13;
    const r=.13+u*.48,depth=3.85/(3.85-Math.sin(a)*r);
    const X=cx+Math.cos(a)*r*H*depth,Y=cy+(u-.5)*H*depth;
    const size=(i%11===0?24+f.v*28:2+f.v*7)*depth;
    ctx.globalAlpha=born*(1-k*.7)*(i%11===0?.34:.35+.32*sin(a)**2);
    ctx.drawImage(i%11===0?A.bokeh:A.flare,X-size*.5,Y-size*.5,size,size);
  }
  ctx.globalAlpha=1;
}
