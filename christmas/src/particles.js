const palettes=[
 {name:'鎏金星夜',core:'#ffda86',beam:'#ff9734',shine:'#fff0c6',base:'#f19237',leaf:'#54ab9d',ice:'#d4f5ff',gem:'#ff643b'},
 {name:'冰川蓝梦',core:'#c3edff',beam:'#639cff',shine:'#e9fbff',base:'#537dff',leaf:'#5c90b4',ice:'#baefff',gem:'#9f66ff'},
 {name:'玫瑰星云',core:'#ffd2dc',beam:'#fb648f',shine:'#fff0e1',base:'#ed4f9f',leaf:'#9e69a9',ice:'#ffdca8',gem:'#c289ff'},
 {name:'极光森林',core:'#abffe2',beam:'#32e8b5',shine:'#f5ffea',base:'#2ddca7',leaf:'#319e8b',ice:'#afffff',gem:'#ffb235'}
];
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
function treePoints(pal) {
  const data=[],rand=rng(1126),gauss=()=>(rand()+rand()+rand()-1.5)*1.82;
  const col=Object.fromEntries(Object.entries(pal).map(([k,v])=>[k,rgb(v)]));
  function p(x,y,z,r,clr,power,type=0,seed=rand()){
    // p.xyz is the position in units of tree height. A second coordinate
    // stores a personal orbit for each mote when the hand opens.
    const t=rand(),a=t*TAU*2.3+gauss()*.55+Math.floor(rand()*3)*TAU/3;
    const rad=.075+Math.sqrt(t)*.77+gauss()*.055;
    const yy=(t-.62)*.23+.19*gauss()+.11*sin(a*1.16);
    data.push(x,y,z,r, clr[0]*power/255,clr[1]*power/255,clr[2]*power/255,type,
      cos(a)*rad,yy,sin(a)*rad,seed);
  }
  function light(x,y,z,r,c,b,flare=false){
    const seed=rand();
    p(x,y,z,r,c,b,1,seed);
    p(x,y,z,r*6.3,c,b*.23,2,seed);
    if(flare)p(x,y,z,r*4.6,c,b*.84,3,seed);
  }
  const R=t=>.013+.397*Math.pow(Math.max(.001,t),.95);
  // Branches carry nested sprays. Their tips droop, while the needles
  // turn up at the ends. The individual trees are stable across palettes.
  for(let layer=0;layer<14;layer++){
    const v=layer/13;
    const ty=.055+v**1.25*.89, len=R(ty)*(.93+rand()*.06),n=Math.floor(9+v*23);
    for(let b=0;b<n;b++){
      const az=(b+rand()*.66)*TAU/n+layer*2.4, slant=(rand()-.5)*.58;
      const l=len*(.8+rand()*.24), drop=(.035+.12*v)*(.65+rand()*.6);
      const Tip=ty+(rand()-.5)*(.02+v*.06),level=.47+.74*rand();
      for(let twig=0;twig<15;twig++){
        let t=.14+.86*rand()**.67, f=(1-t)*.63+.16,
          ang=az+slant*t+gauss()*.24*f, dist=l*t,
          y0=Tip-drop*(1-t**1.7)+gauss()*.023*f;
        let side=rand()<.5?1:-1,l2=(.022+l*.16)*(.3+.7*rand());
        for(let j=0;j<7;j++){
          let q=rand(),r=dist+l2*q*.72,dy=l2*q*(-.41+rand()*.55);
          let drift=q*l2*side*.56;
          const x=cos(ang)*r-sin(ang)*drift+gauss()*.004;
          const y=y0+dy+gauss()*.0055,z=sin(ang)*r+cos(ang)*drift+gauss()*.004;
          const w=rand();
          const cool=w<.28,bri=(.24+.76*t)*level*(.18+rand()**2*1.1);
          if(w>.975){
            light(x,y,z,1.6+rand()**2*4.6,rand()<.48?col.shine:col.beam,1.4+rand()*.9,rand()>.78);
          }else if(w>.938) p(x,y,z,1.3+3.2*rand(),rand()<.4?col.ice:col.core,bri*1.65,1);
          else p(x,y,z,1.1+rand()**2*2.8,cool?col.leaf:w<.54?col.base:col.core,bri*(cool?1.25:1.32));
        }
      }
      if(rand()>.21){
        const angle=az+slant+.08;
        const x=cos(angle)*l*.96,z=sin(angle)*l*.96;
        const c=rand()<.22?col.gem:rand()<.73?col.beam:col.ice;
        const r=(.57+.5*v)*(3.4+rand()**2*11.7);
        p(x,Tip-.01,z,r*5,c,.235,2);p(x,Tip-.01,z,r,c,1.18,4);
      }
    }
  }
  // Stray fairy lights give the silhouette a soft edge.
  for(let i=0;i<3400;i++){
    const t=rand()**.77*.93+.021,a=rand()*TAU,r=R(t)*(.88+.12*gauss())+.008;
    let x=r*cos(a),z=r*sin(a),y=t+.019*gauss();
    let clr=rand()<.075?col.gem:rand()<.5?col.beam:col.shine;
    if(i%9===0) light(x,y,z,1.7+rand()**2*4.8,clr,1.63,rand()>.56);
    else p(x,y,z,.75+2*rand()**2,clr,.69+1.32*rand());
  }
  // Fine gold filaments, dotted with brighter points of light.
  function wire(u,off,t,rough){
    const y=.014+u*.942+off;
    const a=TAU*(u*4.15+.47)+t;
    const r=R(y)*(1.11+.037*sin(4*a+u))+.008+rough;
    return [cos(a)*r,y+.043*sin(a)*(.25+.75*u)+.011*sin(2*a+1)*u,sin(a)*r];
  }
  for(let j=0;j<3;j++){
    for(let i=0;i<4600;i++){
      const u=i/4600, ph=(j-1)*(u+.4);
      const [x,y,z]=wire(u,ph*(.009+.007*sin(u*48)),ph*(.098+.08*sin(u*45)),ph*.007);
      p(x,y,z,j===1?1.64:1.1,j===1?col.core:col.beam,(j===1?.78:.46)*(.38+u*1.3),5);
      if(i%19===0)p(x,y,z,21,col.base,.13,2);
    }
  }
  for(let i=0;i<6900;i++){
    const u=rand()**.69,q=(rand()**2+.08)*(.58+u*.61);
    const [x,y,z]=wire(u,.021*q*gauss(),.08*q*gauss(),.022*q*gauss());
    const c=rand()<.55?col.core:col.beam;
    if(i%31===1)light(x,y,z,2.8+rand()*3.2,c,1.37,rand()<.41);
    else p(x,y,z,.85+2.64*rand()**2,c,.39+rand()*1.1);
  }
  for(let i=0;i<1850;i++){
    const u=rand(),a=rand()*TAU,r=R(u)*(.99+rand()*.32)+rand()**2*.18;
    let x=r*cos(a),z=r*sin(a),y=u+gauss()*.06;
    const c=rand()<.5?col.core:col.ice;
    if(i%23===0)light(x,y,z,2+rand()*2.8,c,1.3,rand()>.6);
    else p(x,y,z,.73+rand()**2*1.78,c,.3+1.13*rand());
  }
  // The uppermost lights narrow into the star.
  for(let i=0;i<230;i++){
    let t=rand()*.09,a=t*62+i*1.03;
    p(cos(a)*t*.41,t,sin(a)*t*.41,.75+rand()*1.75,col.core,1.1);
  }
  // Suspended jewels and soft light halos add depth outside the fine filaments.
  for(let i=0;i<180;i++){
    const y=rand()*.88+.04,a=rand()*TAU,r=R(y)*(.8+rand()*.65);
    const c=i%3===0?col.ice:i%3===1?col.shine:col.gem;
    const x=cos(a)*r,z=sin(a)*r,size=3.8+rand()**2*10;
    p(x,y,z,size*5,c,.11,2);p(x,y,z,size,c,1.15,4);
    if(i%4===0)p(x,y,z,size*3,col.shine,.5,3);
  }
  return new Float32Array(data);
}
const vertex=`
precision highp float;
attribute vec4 aPoint, aTint, aOrbit;
uniform vec4 layoutPx;
uniform vec4 view;
uniform vec3 motion;
uniform float zoom;
uniform float ceremony;
varying mediump vec4 ink;
varying mediump float kind;
varying mediump vec3 bubble;
float ease(float t){t=clamp(t,0.,1.);return clamp(t*t*t*(t*(t*6.-15.)+10.),0.,1.);}
void main(){
  float time=view.x;
  float seed=aOrbit.w;
  float k=smoothstep(seed*.17, .77+seed*.23,view.z);
  float turn=view.y;
  float twinkle=.5+.5*sin(time*(1.3+seed*3.5)+seed*741.2);
  float pulse=twinkle*twinkle*twinkle;
  vec3 v=aPoint.xyz;
  v.y-=.50;
  vec3 e=aOrbit.xyz;
  float ct=time*(.1+seed*.12)+turn*.88+seed*.13+2.25*k;
  e.xz=mat2(cos(ct),sin(ct),-sin(ct),cos(ct))*e.xz;
  e.y+=.11*sin(ct*1.77+seed*12.1);
  e.xy=mat2(.916,-.4,.4,.916)*e.xy;
  float angle=turn+k*(1.2+seed*1.1)+v.y*k*.56;
  v.xz=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*v.xz;
  float front=v.z;
  float light=smoothstep(-.72,.38,front/(.095+aPoint.y*.43));
  v=mix(v,e,k);
  v.x+=motion.x*(.5-v.y)*.12;
  v.y+=motion.y*v.z*.38;
  float formation=ease((ceremony-8.2)/3.7);
  float rise=ease((ceremony-6.15-seed*.9)/1.45);
  float selected=1.-step(.038,fract(seed*137.57));
  float a=seed*62.83185+(ceremony-6.2)*(.55+seed*.35);
  float radius=(.12+sqrt(fract(seed*83.17))*.6)*(1.-.18*rise);
  vec3 origin=vec3(cos(a)*radius,.5-rise*(.12+fract(seed*37.31)*.72),sin(a)*radius);
  v=mix(origin,v,formation);
  float camera=3.85;
  float perspective=3.85/(camera-v.z);
  float H=layoutPx.z*zoom;
  vec2 pos=v.xy*perspective*H+vec2(layoutPx.x,layoutPx.y);
  pos+=motion.z*k*vec2(sin(seed*115.0+time),cos(seed*78.4+time))*H*.027;
  gl_Position=vec4(pos*vec2(2.,-2.)/view.ww/vec2(layoutPx.w,1.)+vec2(-1.,1.),0.,1.);
  float size=aPoint.w*perspective*pow(H/670.,.79);
  kind=aTint.w;
  float lum=mix(.09,1.,light);
  float bright=mix(lum,.68,k);
  if(kind<.5) bright*=.54+.55*twinkle+.6*pulse;
  else if(kind<3.5) bright*=.66+.75*pulse;
  if(kind>2.5 && kind<3.5){
    size*=.64+.8*pulse;
    bright*=.07+1.34*pulse;
  }
  if(kind>4.5)bright*=1.-.68*k;
  if(kind>3.5 && kind<4.5)size*=1.-.44*k;
  float appearance=mix(ease((formation-.18)/.67),ease(rise*4.),selected);
  float membrane=(1.-formation)*selected;
  size=mix(size,(6.+fract(seed*63.1)*13.)*perspective*pow(H/670.,.79),membrane);
  bubble=vec3(membrane,appearance,seed);
  float pix=max(1.25,size);
  gl_PointSize=pix;
  ink=vec4(aTint.rgb*bright*min(1.,size/pix+.14),pulse);
}`;
const fragment=`
precision mediump float;
varying mediump vec4 ink;
varying mediump float kind;
varying mediump vec3 bubble;
void main(){
  vec2 uv=gl_PointCoord*2.-1.;
  float d=dot(uv,uv);
  if(d>1.)discard;
  float f=1.-d;
  vec3 tint=ink.rgb;
  if(kind<.5) f=smoothstep(0.,.91,f);
  else if(kind<1.5) f=exp(-d*4.7)*1.2+.23*f*f;
  else if(kind<2.5) f=exp(-d*5.2)*f;
  else if(kind<3.5){
    vec2 a=abs(uv);
    f=pow(max(0.,1.-sqrt(min(a.x,a.y))),8.)*f*f*1.85;
  }else if(kind<4.5){
    float shine=max(0.,1.-length((uv+vec2(.3,.39))*vec2(2.4,2.95)));
    float rim=smoothstep(.49,.96,d)*.51;
    tint=tint*(.57+.36*(-uv.y-uv.x*.42)+.38*d+rim)+vec3(.75,.91,1.)*shine*1.6;
    f=smoothstep(0.,.36,f);
  }else f=smoothstep(0.,.73,f);
  float edge=pow(d,3.)*.72+exp(-pow((sqrt(d)-.89)*18.,2.))*.55;
  float spec=exp(-dot(uv+vec2(.32,.38),uv+vec2(.32,.38))*100.);
  vec3 rainbow=.56+.44*cos(vec3(0.,2.1,4.2)+bubble.z*24.+uv.y*3.8+d*2.);
  vec3 membrane=rainbow*(edge+.025*(1.-d))+vec3(.75,.94,1.)*spec*1.4;
  float glass=max(bubble.x,kind>3.5&&kind<4.5?.24:0.);
  gl_FragColor=vec4(mix(tint*f,membrane,glass)*bubble.y,1.);
}`;
class Particles{
  constructor(canvas){
    this.canvas=canvas;
    const gl=this.gl=canvas.getContext('webgl',{antialias:false,alpha:false,depth:false,stencil:false,preserveDrawingBuffer:false});
    if(!gl){this.ctx=canvas.getContext('2d');return}
    this.setup();
    canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
    canvas.addEventListener('webglcontextrestored',()=>{this.setup();this.set(this.pal)});
  }
  setup(){
    const gl=this.gl,program=gl.createProgram();
    for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(program,sh);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    ['aPoint','aTint','aOrbit'].forEach((a,i)=>{
      const j=gl.getAttribLocation(program,a);
      gl.enableVertexAttribArray(j);gl.vertexAttribPointer(j,4,gl.FLOAT,false,48,16*i);
    });
    for(const u of ['layoutPx','view','motion','zoom','ceremony'])this[u]=gl.getUniformLocation(program,u);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.clearColor(0,0,0,1);
  }
  set(pal){
    this.pal=pal;this.data=treePoints(pal);
    if(this.gl)this.gl.bufferData(this.gl.ARRAY_BUFFER,this.data,this.gl.STATIC_DRAW);
    else{
      let a=this.data;
      this.pens=[];
      for(let i=0;i<a.length;i+=12){
        this.pens.push('rgb('+[4,5,6].map(j=>Math.round(a[i+j]*255)).join(',')+')');
      }
    }
  }
  draw(L,time,turn,scatter,mx,my,zoom,ceremony=13.2){
    const gl=this.gl;
    if(!gl) return this.fallback(L,time,turn,scatter,mx,my,zoom,ceremony);
    const {width:w,height:h}=this.canvas,d=h/L.h;
    gl.viewport(0,0,w,h);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if(ceremony<6.15)return;
    gl.uniform4f(this.layoutPx,L.cx*d,L.cy*d,L.scale*d,w/h);
    gl.uniform4f(this.view,time,turn,scatter,h);
    gl.uniform3f(this.motion,mx,my,1.);
    gl.uniform1f(this.zoom,zoom);
    gl.uniform1f(this.ceremony,ceremony);
    gl.drawArrays(gl.POINTS,0,this.data.length/12);
  }
  fallback(L,time,turn,k,dx,dy,zoom,ceremony=13.2){
    const c=this.ctx,d=L.dpr,a=this.data,S=L.scale*zoom;
    c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,L.w,L.h);c.globalCompositeOperation='lighter';
    if(ceremony<6.15)return;
    const ac=cos(turn),as=sin(turn),bc=cos(time*.135+turn+2*k),bs=sin(time*.135+turn+2*k),B={};
    const camera=3.85;
    for(let i=0;i<a.length;i+=12){
      const z=a[i]*as+a[i+2]*ac,j=a[i+7],t=a[i+11];
      bubblePosition(t,ceremony,B);if(B.visibility<.001)continue;
      if(B.formation===1&&(z<-.04||i%24)&&k<.3&&j===0)continue;
      let Z=mix(B.z,mix(z,a[i+8]*bs+a[i+10]*bc,k),B.formation);
      const depth=3.85/(camera-Z);
      let y=mix(a[i+1]-.5,a[i+9],k),x=mix(a[i]*ac-a[i+2]*as,a[i+8]*bc-a[i+10]*bs,k);
      x=mix(B.x,x,B.formation);y=mix(B.y,y,B.formation);
      let X=L.cx+(x+dx*(.5-y)*.12)*S*depth,Y=L.cy+(y+dy*z*.38)*S*depth;
      let r=a[i+3]*(S/670)**.77*depth,glow=.68+.25*sin(t*325+time*(t+2));
      c.globalAlpha=B.visibility*clamp((z<0?.43:1)*glow*(j===2?.13:j===3?.34:j===5?.66:.98));
      c.fillStyle=this.pens[i/12];
      if(B.selected&&B.formation<.999){
        const radius=mix((6+(t*63.1%1)*13)*(S/670)**.79*depth,r, B.formation)*.5;
        c.strokeStyle='hsl('+(t*360+ceremony*8)+',85%,78%)';c.lineWidth=1;
        c.beginPath();c.arc(X,Y,radius,0,TAU);c.stroke();
        c.fillStyle='#d9f5ff';c.beginPath();c.arc(X-radius*.3,Y-radius*.35,Math.max(.6,radius*.1),0,TAU);c.fill();continue;
      }
      if(r<3){c.fillRect(X,Y,r*.86,r*.86)}
      else if(j===3){c.fillRect(X-r/2,Y,r,1);c.fillRect(X,Y-r/2,1,r)}
      else{c.beginPath();c.arc(X,Y,r*(j===2?.29:.4),0,TAU);c.fill()}
    }
    c.globalAlpha=1;
  }
}
