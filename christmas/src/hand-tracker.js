/* A single horizontal swipe toggles the scene. The hidden analysis canvas
   is independent of the mirrored preview. No face, skin or pose detection. */
(() => {
  'use strict';
  const W=96; // Positions are fractions of the frame. Displacements use this pixel width.
  const limit=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));

  // Ignore uniform changes in exposure and white balance. Estimate the change
  // at a sparse grid so most samples are unaffected by a passing hand.
  function bias(a,b,channel){
    const samples=[];
    for(let i=channel+80;i<a.length;i+=4*61) samples.push(a[i]-b[i]);
    samples.sort((x,y)=>x-y);
    return samples[samples.length>>1];
  }

  // Compensate small handheld camera translations. Only accept an offset
  // supported by edges spread across the image, never by the hand alone.
  function align(prev,cur,w,h,light){
    const edges=[];
    for(let y=3;y<h-3;y+=4) for(let x=3;x<w-3;x+=4){
      const p=(y*w+x)*4+1;
      if(Math.abs(prev[p-8]-prev[p+8])+Math.abs(prev[p-8*w]-prev[p+8*w])>32)
        edges.push(p);
    }
    if(edges.length<15)return 0;
    let best=Infinity,dx=0,dy=0;
    function score(x,y){
      const step=4*(y*w+x);
      let sum=0;
      for(let i=0;i<edges.length;i++){
        const p=edges[i], q=p+step, u=(p>>2)%w+x;
        if(q<0||q>=cur.length||u<0||u>=w)sum+=38;
        else sum+=Math.min(38,Math.abs(cur[q]-prev[p]-light));
      }
      sum=sum/edges.length+.1*(Math.abs(x)+Math.abs(y));
      if(sum<best){best=sum;dx=x;dy=y;}
    }
    score(0,0);
    const base=best;
    if(base<4)return 0;
    for(let y=-6;y<=6;y+=2)for(let x=-8;x<=8;x+=2)score(x,y);
    const a=dx,b=dy;
    for(let y=b-1;y<=b+1;y++)for(let x=a-1;x<=a+1;x++)score(x,y);
    if(best>base*.81||best>21)return 0;
    let x1=w,x2=0,y1=h,y2=0,count=0;
    const offset=dy*w+dx;
    for(const p of edges){
      const x=(p>>2)%w,y=(p>>2)/w|0;
      if(x+dx<0 || x+dx>=w || y+dy<0 || y+dy>=h)continue;
      const d=Math.abs(cur[p]-prev[p]-light);
      if(d<13||Math.abs(cur[p+4*offset]-prev[p]-light)>d*.55)continue;
      x1=Math.min(x1,x);x2=Math.max(x2,x);
      y1=Math.min(y1,y);y2=Math.max(y2,y);count++;
    }
    // Require wider support for a large shift so a nearby palm against
    // a plain wall is not subtracted as camera movement.
    const minSpan=Math.abs(dx)<=3 && Math.abs(dy)<=3 ? .52 : .76;
    return count>=8 && x2-x1>w*minSpan && y2-y1>h*.34 ? offset : 0;
  }

  // Match the colour edges that actually moved. Each row votes for a
  // signed horizontal displacement. Background edges with no change give
  // no vote. This measures a swipe even with a hand held at the start.
  function drift(prev,cur,w,h,dr,dg,db,off){
    const len=37, votes=new Float32Array(len*2+1);
    const ax=new Int16Array(w),ar=new Int16Array(w),ag=new Int16Array(w),ab=new Int16Array(w);
    let pa=0,pb=0;
    function change(i){
      const j=i-off*4;
      return Math.abs(prev[j]-cur[i]+dr)+Math.abs(prev[j+1]-cur[i+1]+dg)+Math.abs(prev[j+2]-cur[i+2]+db);
    }
    const deltaY=Math.round(off/w),deltaX=off-deltaY*w;
    for(let y=Math.max(3,deltaY+1);y<h-3+Math.min(deltaY,0);y+=2){
      let n=0;
      for(let x=1+Math.max(0,deltaX),p=4*(y*w+x);x<w-1+Math.min(0,deltaX);x++,p+=4){
        const a=p-4,b=p+4;
        const r=prev[b-off*4]-prev[a-off*4],g=prev[b+1-off*4]-prev[a+1-off*4],blue=prev[b+2-off*4]-prev[a+2-off*4];
        const edge=Math.abs(r)+Math.abs(g)+Math.abs(blue);
        if(edge<72)continue;
        if(change(a)+change(b)<48)continue;
        ax[n]=x;ar[n]=r;ag[n]=g;ab[n]=blue;n++;
      }
      pa+=n;
      for(let x=1+Math.max(0,deltaX),p=4*(y*w+x);n>0&&x<w-1+Math.min(0,deltaX);x++,p+=4){
        const a=p-4,b=p+4;
        const r=cur[b]-cur[a],g=cur[b+1]-cur[a+1],blue=cur[b+2]-cur[a+2];
        const edge=Math.abs(r)+Math.abs(g)+Math.abs(blue);
        if(edge<72)continue;
        if(change(a)+change(b)<48)continue;
        pb++;
        for(let i=0;i<n;i++){
          const j=len+ax[i]-x;
          if(j<0||j>=votes.length)continue;
          const score=r*ar[i]+g*ag[i]+blue*ab[i];
          if(score>1900)votes[j]+=Math.min(1,score/9200);
        }
      }
    }
    let peak=0,offset=0,second=0;
    for(let k=1;k<votes.length-1;k++){
      const strength=votes[k]+(votes[k-1]+votes[k+1])*.46;
      if(strength>peak){peak=strength;offset=k-len;}
    }
    for(let k=1;k<votes.length-1;k++){
      if(Math.abs(k-len-offset)<=2)continue;
      second=Math.max(second,votes[k]+(votes[k-1]+votes[k+1])*.46);
    }
    return {velocity:offset,power:peak,confidence:(peak-second)/(Math.sqrt(pa*pb)+1),ratio:(peak-second)/(peak+1)};
  }

  function motion(prev,cur,w,h,cols){
    const dr=bias(cur,prev,0),dg=bias(cur,prev,1),db=bias(cur,prev,2);
    const off=align(prev,cur,w,h,dg);
    const dy=Math.round(off/w), dx=off-dy*w;
    if(Math.abs(dx)>5 || Math.abs(dy)>h*.075)return {unstable:true};
    cols.fill(0);
    const top=Math.max(Math.round(h*.04),dy);
    const end=Math.min(Math.round(h*.93),h+dy);
    const right=Math.min(w,w+dx);
    // Project the temporal colour change onto spatial gradients to
    // distinguish a lateral sweep from a hand being lifted or lowered.
    let hx=0,hy=0,ha=0;
    for(let y=top;y<end;y++){
      for(let x=Math.max(0,dx);x<right;x++){
        const i=(y*w+x)*4,j=i-4*off;
        const r=cur[i]-prev[j]-dr,g=cur[i+1]-prev[j+1]-dg,b=cur[i+2]-prev[j+2]-db;
        const luma=Math.abs(r+2*g+b)*.25;
        const delta=luma+.52*Math.max(Math.abs(r-g),Math.abs(r-b),Math.abs(g-b));
        if(delta<=18)continue;
        cols[w-x-1]+=Math.min(1,(delta-18)/19);
        if((y&1) || x<=3 || x<=3+dx || x>=right-3 || y<=3+Math.max(0,dy) || y>=end-3)continue;
        for(let k=0;k<=2;k++){
          const a=i+k,p=j+k;
          const ex=cur[a+12]-cur[a-12]+prev[p+12]-prev[p-12];
          const ey=cur[a+12*w]-cur[a-12*w]+prev[p+12*w]-prev[p-12*w];
          const t=k===0?r:k===1?g:b;
          hx+=t*ex;hy+=t*ey;ha+=Math.abs(t*ex)+Math.abs(t*ey);
        }
      }
    }
    let mass=0,peak=0,moment=0,outerA=0,outerB=0,mid=0,active=0;
    for(let i=1;i<w-1;i++){
      const height=(cols[i-1]+2*cols[i]+cols[i+1])/(4*h);
      if(height>.073)active++;
      peak=Math.max(peak,height);
      const power=limit(height-.027,0,.56)**2;
      const x=(i+.5)/w;
      mass+=power;moment+=x*power;
      if(x<.28)outerA+=power;
      if(x>.72)outerB+=power;
      if(x>.37&&x<.63)mid+=power;
    }
    if(peak<.082 || mass<.022 || active<2)return {weak:true};
    const flow=drift(prev,cur,w,h,dr,dg,db,off);
    flow.hx=hx/(ha+1);flow.hy=hy/(ha+1);
    if(active>w*.93 && Math.min(outerA,outerB)>.10*mass)return {unstable:true,wide:true,...flow};
    return {x:moment/mass,left:outerA/mass,right:outerB/mass,mid:mid/mass,mass,...flow};
  }

  class HandTracker {
    constructor(){
      this.canvas=document.createElement('canvas');
      this.ctx=this.canvas.getContext('2d',{alpha:false,willReadFrequently:true});
      this.cols=new Float32Array(W);
      this.reset();
    }
    reset(){
      this.prev=null;
      this.last=-Infinity;
      this.start=-Infinity;
      this.history=[];
      this.locked=false;
      this.fired=-Infinity;
      this.moved=-Infinity;
    }
    clear(){
      this.prev?.fill(0);
      this.ctx.clearRect?.(0,0,this.canvas.width,this.canvas.height);
      this.cols.fill(0);
      this.reset();
    }
    update(source,now=performance.now()){
      const sw=source.videoWidth??source.width,sh=source.videoHeight??source.height;
      if(!sw||!sh||source.readyState<2) return {phase:'waiting'};
      const h=limit(Math.round(W*sh/sw),54,160);
      if(this.canvas.width!==W||this.canvas.height!==h){
        this.canvas.width=W;this.canvas.height=h;this.reset();
      }
      if(now<=this.last) return {phase:'waiting'};
      this.ctx.drawImage(source,0,0,W,h);
      const data=this.ctx.getImageData(0,0,W,h).data;
      const prev=this.prev;
      this.prev=data;
      if(!prev||now-this.last>350){
        this.last=this.start=now;
        this.history=[];
        return {phase:'readying'};
      }
      this.last=now;
      const m=motion(prev,data,W,h,this.cols);
      return this.advance(m,now);
    }
    // One event per stroke. Wait through the return motion before rearming.
    pause(now){
      this.history.length=0;
      this.locked=true;
      this.fired=this.moved=now;
    }
    advance(m,now){
      if(now-this.start<220)return {phase:'readying'};
      const v=m.power>=5 && m.ratio>.15 && m.confidence>.03 && !m.weak ? m.velocity : 0;
      if(this.locked){
        const still=now-this.moved>=330;
        // Camera noise must not leave the interface waiting indefinitely.
        const settled=now-this.fired>1700 && !m.unstable && Math.abs(v)<4;
        if(now-this.fired>=800 && (still||settled))this.locked=false;
        else{
          if((Math.abs(v)>=4 && m.mass>.22) || m.mass>1.15 || m.unstable)this.moved=now;
          return {phase:'hold'};
        }
      }
      const history=this.history;
      // A hand can briefly pause at one side before sweeping through.
      const entry=history.length<=2 && Math.abs((history[0]?.x??.5)-.5)>.23;
      if(now-this.moved>(entry?490:265))history.length=0;
      while(history.length && now-history[0].t>1150)history.shift();
      if(m.weak)return {phase:'ready'};
      if(m.unstable && !m.wide)return {phase:'steady'};
      this.moved=now;
      const x=m.x??.50;
      history.push({...m,x,v,t:now});
      // Look back at short strokes ending on this frame. The moving region
      // and its edge displacement must agree on the direction of travel.
      let focused=0,sum=0,travel=0,middle=false;
      let progress=0,direction=0,side=0,vertical=0,large=0,fastest=0,fastCount=0,center=0;
      let rightSteps=0,leftSteps=0,span=0,lo=x,hi=x;
      for(let i=history.length-1;i>=0;i--){
        const s=history[i],dir=x>=s.x?1:-1;
        lo=Math.min(lo,s.x);hi=Math.max(hi,s.x);
        const w=limit(s.mass??1,.02,3);
        side+=(s.hx||0)*w;
        vertical+=Math.abs(s.hy||0)*w;
        if(w>.35)large++;
        if(Math.abs(s.v)>=3)fastCount++;
        fastest=Math.max(fastest,Math.abs(s.v));
        if(s.mid>.56 && s.x>.325 && s.x<.675)focused++;
        if(s.mid>.18 && s.x>.285 && s.x<.715)center++;
        sum+=s.v;
        travel+=Math.abs(s.v);
        if((s.mid>.105 && s.x>.26 && s.x<.74) || s.wide)middle=true;
        if(i===history.length-1)continue;
        const shift=sum*dir;
        const dist=Math.abs(x-s.x);
        const begin=(.50-s.x)*dir, end=(x-.50)*dir;
        const startEdge=dir===1?s.left:s.right, endEdge=dir===1?m.right:m.left;
        const move=Math.abs(history[i+1].x-s.x);
        span+=move;
        if(history[i+1].x-s.x>.02)rightSteps++;
        if(s.x-history[i+1].x>.02)leftSteps++;
        const steps=dir===1?rightSteps:leftSteps;
        const elapsed=now-s.t;
        if(begin>.05 && shift>7 && dist>.055 && side*dir>.5*vertical){
          const f=Math.max(shift/48,dist/.48);
          if(f>progress){progress=f;direction=dir;}
        }
        if(elapsed<65 || !middle || steps<2 || history.length-i<3)continue;
        // A smaller sweep needs stronger evidence in the central band.
        const central=focused>=2 && shift>=31 && shift>travel*.78 && fastCount>=3 &&
          dist>.25 && begin>.105 && end>.105 && dist>.65*span && side*dir>1.22*vertical;
        const edgeRun=dist>.39 && begin>.10 && end>.10 && dist>.58*span &&
          (Math.max(begin,end)>.265 || fastest>=12 && shift>=39) && shift>=32 && shift>=travel*.64 && fastest>=4 &&
          (side*dir>.78*vertical || fastCount>=3 && elapsed<=585 || fastest>=12);
        // With a broad hand the leading and trailing edges can be far
        // apart, so the centre alone need not trace the entire sweep.
        const path=begin>.106 && end>.09 && startEdge>.15 && endEdge>.11 &&
          (dist>.49 && shift>=24 && fastCount>=2 && shift>.50*travel ||
           dist>.56 && steps>=3 && center>=1 && (fastCount>=2 && large>=2 || large>=3&&elapsed<420));
        const flow=shift>=48 && shift>travel*.72 && fastCount>=3 &&
          hi-lo>.21 && lo<.455 && hi>.545 &&
          (side*dir>1.05*vertical||fastest>=12&&elapsed<420||shift>52&&span<1.1);
        // Fast strokes may jump a band between two camera frames.
        const fast=dist>.53 && startEdge>.32 && endEdge>.32 &&
          elapsed<=320 && large>=3 && span<1 && (dist>.6 || shift>=8 || fastest>=12);
        if(central || edgeRun || flow || path || fast){
          this.pause(now);
          return {phase:'hold',toggle:true,direction:dir};
        }
      }
      if(progress>.20)return {phase:'moving',direction,progress:Math.min(.97,progress)};
      return {phase:'ready'};
    }
  }
  window.HandTracker=HandTracker;
})();
