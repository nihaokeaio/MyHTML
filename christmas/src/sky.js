'use strict';
const PI=Math.PI, TAU=PI*2, sin=Math.sin, cos=Math.cos;
const clamp=(x,a=0,b=1)=> Math.min(b,Math.max(a,x));
const mix=(a,b,t)=>a+(b-a)*t;
function rng(seed) {
  return ()=>{ seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; };
}
function makeNoise(){
  const rand=rng(54656), table=new Float32Array(65536);
  for(let i=0;i<65536;i++) table[i]=rand();
  return function noise(x,y){
    let X=Math.floor(x),Y=Math.floor(y),a=x-X,b=y-Y;
    a=a*a*(3-2*a); b=b*b*(3-2*b);
    const l=X&255,r=(X+1)&255,j=(Y&255)<<8,k=((Y+1)&255)<<8;
    return mix(mix(table[l+j],table[r+j],a),mix(table[l+k],table[r+k],a),b);
  };
}
function radial(c,x,y,r,colors){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  colors.forEach(([t,col])=>g.addColorStop(t,col));
  c.fillStyle=g; c.fillRect(x-r,y-r,r*2,r*2);
}
function sparkle(c,x,y,r,color,aspect=1){
  c.save();c.translate(x,y);c.scale(r,r*aspect);c.fillStyle=color;
  c.beginPath();c.moveTo(0,-1);
  for(let j=0;j<4;j++){c.quadraticCurveTo(0,0,1,0);c.rotate(PI/2)}
  c.fill();c.restore();
}
function sky(canvas,L) {
  const {w,h,cx,ground:g,scale:s,dpr:d,mobile}=L;
  const horizon=g+s*.055;
  const rand=rng(333),noise=makeNoise();
  const c=canvas.getContext('2d',{alpha:false});
  c.setTransform(d,0,0,d,0,0);
  const tex=document.createElement('canvas');
  const scale=Math.min(1.05,1330/w);
  const tw=tex.width=Math.round(w*scale),th=tex.height=Math.round(h*scale);
  const t=tex.getContext('2d'),im=t.createImageData(tw,th);
  let ii=0;
  // A painted night sky, with a faint band of dust extending over the mountains.
  for(let j=0;j<th;j++) for(let i=0;i<tw;i++){
    let u=i/tw,v=j/th,X=(i/scale-cx)/h,Y=(j/scale-g)/h;
    let x=u*4,y=v*3, a=noise(x+20,y),b=noise(3*x,3*y),clouds=a*.48+b*.26;
    for(let f=7,amp=.17;f<160;f*=2.2,amp*=.54) clouds+=noise(x*f+2*clouds,y*f)*amp;
    const band=v-.87+.76*u+.27*(clouds-.53);
    let mist=Math.exp(-band*band*18)*Math.pow(clamp((clouds-.14)*1.38),2);
    let aura=Math.exp(-3.9*X*X-4*(Y+.07)*(Y+.07));
    let sheen=Math.exp(-Math.abs(Y-.055)*11)*(.34+clouds);
    const edge=clamp((u-.5)**2*1.6+(v-.58)**2*1.04);
    let lum=.47+v*.45+mist*.84+clouds*.52-edge*.78;
    if(!mobile && u<.5)lum*=.76+.24*clamp((u-.21)*3.5)**2;
    let grit=(rand()-.5)*3.3;
    im.data[ii++]=2+5*lum+mist*12+aura*5+sheen*17+grit;
    im.data[ii++]=5+12*lum+mist*26+aura*16+sheen*26+grit;
    im.data[ii++]=12+26*lum+mist*39+aura*20+sheen*37+grit;
    im.data[ii++]=255;
  }
  t.putImageData(im,0,0);c.drawImage(tex,0,0,w,h);
  c.globalCompositeOperation='lighter';
  for(let i=0;i<w*h/375;i++){
    let x=rand()*w,y=rand()*g,r=(.22+rand()**5*1.15)*clamp(h/900,.78,1.4);
    if(i%3===0)y=h*(.85-.70*x/w+.55*(rand()+rand()-1));
    const v=rand()**2*(x<cx-.31*s&&x>40?.47:.8);
    c.globalAlpha=.1+v;
    const warm=rand()>.8;
    const col=warm?'#ffd999':'#bcd9ff';
    if(r>1 && v>.28)radial(c,x,y,r*5,[[0,warm?'#e0934877':'#648ee790'],[1,'#00000000']]);
    if(i%59===1) sparkle(c,x,y,r*4,col,1.4);
    else{c.fillStyle=col;c.beginPath();c.arc(x,y,r*.77,0,TAU);c.fill();}
  }
  c.globalAlpha=1;c.globalCompositeOperation='source-over';
  // Several planes of jagged, moonlit alpine ridges.
  const unit=Math.min(w*1.12,h), side=x=>Math.pow(Math.abs(x/w*2-1),2);
  for(let k=0;k<3;k++){
    const ridge=[];
    for(let x=0;x<w+1;x+=.75){
      let u=x/unit+9*k+6, n=.0;
      for(let f=3.9,amp=.105;f<620;f*=2.14,amp*=.51)n+=amp*(noise(u*f,19.15+k)-.5);
      const y=horizon-unit*((.061-.022*k)+n+(.08+.018*k)*side(x));
      ridge.push([x,y]);
    }
    let col=['#263b58','#192e49','#0e2037'][k];
    let grad=c.createLinearGradient(0,horizon-unit*.16,0,horizon);
    grad.addColorStop(0,col);grad.addColorStop(1,['#394c66','#263d57','#172d46'][k]);
    c.beginPath();c.moveTo(-1,horizon+2);
    for(const [x,y] of ridge)c.lineTo(x,y);
    c.lineTo(w+1,horizon+2);c.closePath();c.fillStyle=grad;c.fill();
    if(k===0){
      c.strokeStyle='#96b1d2';c.lineWidth=1;
      for(let i=1;i<ridge.length;i++){
        let [x,y]=ridge[i], across=x<cx?1:-1;
        let slope=ridge[clamp(i-9*across,0,ridge.length-1)][1]-y;
        let len=clamp(.24-slope*.08)*unit*.03*(.5+rand());
        c.globalAlpha=.042+rand()*.095;
        c.beginPath();c.moveTo(x,y);c.lineTo(x+across*len*.76,y+len);c.stroke();
      }
      c.globalAlpha=1;
    }
  }
  function spruce(x,y,height,base,light,detail){
    const lean=(rand()-.5)*height*.084, wid=height*(.085+.07*rand());
    c.fillStyle=base;c.beginPath();c.moveTo(x-wid*.11,y);c.lineTo(x+lean,y-height);c.lineTo(x+wid*.11,y);c.fill();
    for(let side=-1;side<=1;side+=2){
      const branches=Math.min(48,Math.max(7,Math.round(height*.24)));
      for(let n=0;n<branches;n++){
        const u=(n+rand()*.8)/branches,xc=x+lean*(1-u),yc=y-height+height*u*.94;
        let l=side*(u*.9+.14)*wid*(.52+rand()*.68);
        let dy=height*(.019+(rand()*.068+.057)*u);
        c.beginPath();c.moveTo(xc-side*.8,yc);
        for(let j=1;j<=6;j++){
          c.lineTo(xc+l*j/6,yc+dy*(j/6)**.65-(rand()-.26)*height*.024);
        }
        c.lineTo(xc+l*.69,yc+dy+rand()*height*.028);
        c.lineTo(xc-side*.8,yc+dy+height*.046);
        c.fillStyle=base;c.fill();
        if(detail && rand()>.39){
          c.strokeStyle=light;c.lineWidth=.46+height*.004;
          c.beginPath();c.moveTo(xc+l*.32,yc+dy*.49);c.lineTo(xc+l*.67,yc+dy*.73);
          c.lineTo(xc+l,yc+dy*.95);c.stroke();
        }
      }
    }
  }
  // A still lake and small horizontal glints in its surface.
  const depth=h-horizon;
  const lake=c.createLinearGradient(0,horizon-1,0,h);
  lake.addColorStop(0,'#233957');lake.addColorStop(.26,'#152844');lake.addColorStop(1,'#030c1e');
  c.fillStyle=lake;c.fillRect(0,horizon-1,w,depth+2);
  for(let i=0;i<8500;i++){
    let x=w*rand(),v=rand()**1.3,y=horizon+depth*v;
    c.fillStyle=i%3?'#061126':'#81a8d0';c.globalAlpha=rand()*(.2-v*.065);
    c.fillRect(x,y,rand()*w*.054,.25+rand()*v*1.7);
  }
  c.globalAlpha=1;
  for(let k=0;k<3;k++){
    let far=k<2;
    const base=['#10243b','#09192e','#060f20'][k];
    const line=x=>horizon+unit*((.002+.021*k)*(.6+side(x))+
      (noise(x/unit*4,k+3)-.45)*.019);
    c.beginPath();c.moveTo(-1,h+10);
    for(let x=-1;x<w+5;x+=2){
      let delta=Math.abs(x-cx)/s;
      let m=clamp((delta-.31-k*.084)*4);
      let y=line(x);
      if(!m)y=horizon+1;
      c.lineTo(x,y+(1-m)**2*(h-horizon)+unit*.02*noise(x/unit*31,k));
    }
    c.lineTo(w+5,h+10);c.fillStyle=base;c.fill();
    for(let x=-5;x<w+8;){
      const m=clamp((Math.abs(x-cx)/s-.3-k*.072)*4);
      if(m>.04){
        let z=unit*(.015+(.03+.023*k)*rand()**2+side(x)*(.04+.05*k)*(noise(x/unit*9,6+k)+rand()*.54))*m;
        spruce(x,line(x)+unit*.022,z,base,k?'#4160814f':'#42638052',k===2);
      }
      x+=.4+rand()*(k===2?9:k===1?6:3);
    }
  }
  for(let sign of [-1,1]){
    for(let j=0;j<13;j++){
      let v=rand()**1.7,x=sign===-1?w*v*.158:w-w*v*.109;
      let height=unit*(.11+.25*(1-v))*(.52+.6*rand());
      spruce(x,horizon+unit*(.18+.14*rand()),height,'#040d1b','#5f769345',true);
    }
  }
  let shade=c.createLinearGradient(0,h*.8,0,h);
  shade.addColorStop(0,'#02071300');shade.addColorStop(1,'#01061796');
  c.fillStyle=shade;c.fillRect(0,h*.8,w,h*.21);
  if(!mobile){
    let l=c.createLinearGradient(0,0,w*.63,0);
    l.addColorStop(0,'#03081744');l.addColorStop(.49,'#03091c66');l.addColorStop(1,'#02061900');
    c.fillStyle=l;c.fillRect(0,0,w*.63,h);
  }
}
