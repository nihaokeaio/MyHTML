// Camera-space positions are projected independently: nearby stars move faster.
const introEase = t => { if(t<1e-9)return 0;if(t>1-1e-9)return 1;return Math.max(0,Math.min(1,t*t*t*(t*(t*6-15)+10))); };
class IntroTimeline {
  constructor(reduced=false){this.duration=13.2;this.reduced=reduced;this.elapsed=reduced?this.duration:0;}
  get active(){return this.elapsed<this.duration;}
  get phase(){return !this.active?'InteractiveTree':this.elapsed<2.5?'MeteorShower':this.elapsed<4.8?'CameraApproach':this.elapsed<6.2?'WaterImpact':this.elapsed<8.2?'BubbleRise':this.elapsed<11.9?'TreeFormation':'Starlight';}
  get cameraZ(){return 8.4*introEase((this.elapsed-1.8)/3);}
  get treeCamera(){return 3.85;}
  get reveal(){return introEase((this.elapsed-11.8)/1.4);}
  get skyReveal(){return introEase((this.elapsed-6)/3);}
  get starLight(){return introEase((this.elapsed-11.1)/1.5);}
  update(dt,paused=false){if(!paused)this.elapsed=Math.min(this.duration,this.elapsed+Math.max(0,Math.min(.1,dt)));}
  skip(){this.elapsed=this.duration;}
  replay(){this.elapsed=this.reduced?this.duration:0;}
}
// Shared emitter / camera framing for water, bubbles, the star and tree.
function ceremonyLayout(L,t,out){
  Object.assign(out,L);
  return out;
}
function meteorDestination(L,out){
  const focal=Math.min(L.w,L.h)*1.15,depth=12.1-8.4;
  out.x=(L.cx-L.w*.5)*depth/focal;
  out.y=(L.cy+L.scale*.5-L.h*.46)*depth/focal;
  return out;
}
function bubblePosition(seed,t,out){
  const fract=x=>x-Math.floor(x);
  const rise=introEase((t-6.15-seed*.9)/1.45),f=introEase((t-8.2)/3.7);
  const angle=seed*62.83185+(t-6.2)*(.55+seed*.35);
  const radius=(.12+Math.sqrt(fract(seed*83.17))*.6)*(1-.18*rise);
  out.x=Math.cos(angle)*radius;out.z=Math.sin(angle)*radius;
  out.y=.5-rise*(.12+fract(seed*37.31)*.72);
  out.rise=rise;out.formation=f;out.selected=fract(seed*137.57)<.038;
  out.visibility=(out.selected?introEase(rise*4):introEase((f-.18)/.67));
  return out;
}
function introProject(x,y,z,cameraZ,w,h,out){
  const depth=z-cameraZ;
  if(depth<.65)return false;
  const focal=Math.min(w,h)*1.15;
  out.x=w*.5+x*focal/depth;out.y=h*.46+y*focal/depth;out.scale=focal/depth;
  return Number.isFinite(out.x)&&Number.isFinite(out.y);
}
class ChristmasIntro {
  constructor(canvas,reduced){
    this.canvas=canvas;this.ctx=canvas.getContext('2d');this.timeline=new IntroTimeline(reduced);
    let seed=251226;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    this.tones=['154,215,255','255,209,143','218,164,255','150,255,220','255,157,192'];
    this.starGlows=this.tones.map(color=>{
      const cv=document.createElement('canvas');cv.width=cv.height=32;const c=cv.getContext('2d');
      const g=c.createRadialGradient(16,16,0,16,16,16);
      g.addColorStop(0,'#f6fbff');g.addColorStop(.12,`rgba(${color},.9)`);g.addColorStop(.38,`rgba(${color},.2)`);g.addColorStop(1,`rgba(${color},0)`);
      c.fillStyle=g;c.fillRect(0,0,32,32);return cv;
    });
    this.stars=Array.from({length:1500},(_,i)=>({x:(rand()-.5)*68,y:(rand()-.5)*46,z:10+rand()*48,r:.015+rand()**3*.08,phase:rand()*6.28,tone:i%5}));
    this.meteors=Array.from({length:48},(_,i)=>({x:(rand()-.65)*42,y:-12+rand()*16,z:12+rand()*30,start:rand()*4.4-.8,life:1.1+rand()*1.5,length:.12+rand()*.24,tone:i%5}));
    this.splashes=Array.from({length:100},()=>({a:rand()*Math.PI*2,v:.3+rand()*.7,delay:rand()*.15}));
    this.head={};this.tail={};this.previous={};this.destination={};
  }
  resize(L){this.canvas.width=Math.max(1,Math.round(L.w*L.dpr));this.canvas.height=Math.max(1,Math.round(L.h*L.dpr));}
  draw(L,framing=L){
    const c=this.ctx,T=this.timeline,t=T.elapsed,{w,h,dpr}=L,cam=T.cameraZ;
    c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
    if(!T.active)return;
    c.globalAlpha=1-T.skyReveal;
    const night=c.createRadialGradient(w*.57,h*.43,0,w*.5,h*.5,Math.max(w,h)*.8);
    night.addColorStop(0,'#0b1c35');night.addColorStop(.48,'#050d20');night.addColorStop(1,'#01040e');
    c.fillStyle=night;c.fillRect(0,0,w,h);
    c.globalCompositeOperation='lighter';
    const P=this.head,Q=this.tail,R=this.previous,alpha=1-T.skyReveal;
    // A gentle sideways camera drift makes depth visible even at the centre.
    const pan=.65*introEase((t-2.5)/3.5);
    const starCount=L.mobile?1050:this.stars.length;
    for(let i=0;i<starCount;i++){
      const s=this.stars[i];
      if(!introProject(s.x-pan,s.y,s.z,cam,w,h,P))continue;
      if(P.x<-12||P.x>w+12||P.y<-12||P.y>h+12)continue;
      const r=Math.min(2.8,Math.max(.6,s.r*P.scale));
      const near=Math.min(1,(s.z-cam-.65)/2);
      c.globalAlpha=alpha*near*(.4+.55*(.5+.5*Math.sin(s.phase+t*.6)));
      c.fillStyle='rgb('+this.tones[s.tone]+')';
      if(r>1.1&&s.phase>4.7){
        c.globalAlpha*=.6;c.drawImage(this.starGlows[s.tone],P.x-r*4,P.y-r*4,r*8,r*8);c.globalAlpha/=.6;
      }
      // Short radial motion streaks appear only while the camera is advancing.
      introProject(s.x-pan,s.y,s.z,Math.max(0,cam-.12),w,h,R);
      c.strokeStyle=c.fillStyle;c.lineWidth=r*.6;c.beginPath();c.moveTo(R.x,R.y);c.lineTo(P.x,P.y);c.stroke();
      c.beginPath();c.arc(P.x,P.y,r,0,Math.PI*2);c.fill();
    }
    const meteor=(x,y,z,u,tail,hero=false,tone=0)=>{
      const travel=hero?11:7;
      const px=x+travel*u-(hero?0:pan),py=y+3.6*u,pz=z-2.6*u;
      if(!introProject(px,py,pz,cam,w,h,P)||!introProject(px-travel*tail,py-3.6*tail,pz+2.6*tail,cam,w,h,Q))return;
      const envelope=hero?introEase(u*4)*(1-introEase((t-4.8)/.22)):Math.sin(Math.PI*u);
      c.globalAlpha=alpha*Math.max(0,envelope);
      const color=hero?'255,223,169':this.tones[tone];
      const g=c.createLinearGradient(Q.x,Q.y,P.x,P.y);
      g.addColorStop(0,`rgba(${color},0)`);g.addColorStop(.65,`rgba(${color},.22)`);g.addColorStop(1,'rgba(240,250,255,1)');
      c.strokeStyle=g;c.lineWidth=hero?Math.min(4.5,1.2+P.scale*.045):Math.min(2.3,.5+P.scale*.022);
      c.lineCap='round';c.beginPath();c.moveTo(Q.x,Q.y);c.lineTo(P.x,P.y);c.stroke();
      const radius=hero?Math.min(32,5+P.scale*.38):Math.min(9,2+P.scale*.07);
      const glow=c.createRadialGradient(P.x,P.y,0,P.x,P.y,radius);
      glow.addColorStop(0,'#fffaf0');glow.addColorStop(.12,`rgba(${color},.8)`);glow.addColorStop(1,`rgba(${color},0)`);
      c.fillStyle=glow;c.fillRect(P.x-radius,P.y-radius,radius*2,radius*2);
      if(hero){c.strokeStyle='#fff1d0';c.lineWidth=.65;c.beginPath();c.moveTo(P.x-radius*.7,P.y);c.lineTo(P.x+radius*.7,P.y);c.moveTo(P.x,P.y-radius*.7);c.lineTo(P.x,P.y+radius*.7);c.stroke();}
    };
    for(const m of this.meteors){const u=(t-m.start)/m.life;if(u>0&&u<1)meteor(m.x,m.y,m.z,u,m.length,false,m.tone);}
    // Project the final tree base back into world space. No water/emitter pan.
    if(t>1.7&&t<5.05){
      const u=Math.min(1,(t-1.7)/3.1),D=meteorDestination(L,this.destination);
      meteor(D.x-11,D.y-3.6,14.7,u,.35,true);
    }
    if(t>=4.8)this.water(framing);
    c.globalAlpha=1;c.globalCompositeOperation='source-over';
  }
  water(L){
    const c=this.ctx,T=this.timeline,age=T.elapsed-4.8;
    const fade=1-introEase((age-3.4)/2.5);
    if(fade<=0)return;
    const H=L.scale*3.85/T.treeCamera,x=L.cx,y=L.cy+H*.5;
    const initial=1-introEase(age/.5),size=H*(.1+.65*introEase(age/2.2));
    c.save();c.translate(x,y);c.globalCompositeOperation='lighter';
    // A luminous, tilted transparent surface. Rings use a damped wave envelope.
    c.save();c.scale(1,.34);
    const pool=c.createRadialGradient(0,0,0,0,0,Math.max(1,size));
    pool.addColorStop(0,'#85dfff26');pool.addColorStop(.45,'#7b74ff14');pool.addColorStop(.8,'#85dfff0a');pool.addColorStop(1,'#63caff00');
    c.globalAlpha=fade;c.fillStyle=pool;c.fillRect(-size,-size,size*2,size*2);
    for(let i=0;i<8;i++){
      const a=age-i*.14;if(a<=0)continue;
      const r=H*(.02+a*.37),envelope=Math.exp(-a*.95)*(1-i/10)*fade;
      c.strokeStyle=i%2?'#b29fff':'#9deaff';c.lineWidth=(1.6+i*.12);
      c.globalAlpha=envelope*.8;c.beginPath();c.ellipse(0,0,r,r,0,0,Math.PI*2);c.stroke();
      c.globalAlpha=envelope*.12;c.lineWidth=12;c.stroke();
    }
    c.restore();
    for(const s of this.splashes){
      const a=age-s.delay;if(a<0||a>1.6)continue;
      const distance=a*H*s.v*.43;
      const X=Math.cos(s.a)*distance,Y=Math.sin(s.a)*distance*.26-H*(a*s.v*.65-a*a*.45);
      c.globalAlpha=Math.max(0,1-a/1.6)*fade*.8;
      c.fillStyle='#c4eeff';c.beginPath();c.arc(X,Y,.8+s.v*1.8,0,Math.PI*2);c.fill();
    }
    if(initial>0){
      const r=H*(.1+.16*(1-initial)),flash=c.createRadialGradient(0,0,0,0,0,r);
      flash.addColorStop(0,'#fff7e6');flash.addColorStop(.07,'#e0faffcc');flash.addColorStop(.3,'#71cfff55');flash.addColorStop(1,'#6cafff00');
      c.globalAlpha=initial*.75;c.fillStyle=flash;c.fillRect(-r,-r,r*2,r*2);
    }
    c.restore();
  }
}
if(typeof module!=='undefined'&&module.exports)module.exports={IntroTimeline,introProject,ceremonyLayout,bubblePosition,meteorDestination};
