const $=id=>document.getElementById(id);
// Some embedded WebViews support canvas and touch but lack native dialogs.
for (const panel of document.querySelectorAll('dialog')) {
  if (!panel.showModal) {
    panel.showModal=()=>panel.setAttribute('open','');
    panel.close=()=>panel.removeAttribute('open');
  }
}
const stage=$('stage'),bg=$('sky'),fx=$('fx'),ctx=fx.getContext('2d');
let treeCanvas=$('tree'),particles;
try{particles=new Particles(treeCanvas)}catch(err){
  const other=treeCanvas.cloneNode();treeCanvas.replaceWith(other);treeCanvas=other;
  particles=Object.create(Particles.prototype);particles.ctx=other.getContext('2d');
}
let L,A,clock=0,turn=.4,scatter=0,goal=0,dx=0,dy=0,aimX=0,aimY=0,zoom=1,moving=null,auto=false,started=0,theme=0;
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const intro=new ChristmasIntro($('introCanvas'),reduced);
const ceremonyView={};
let introPhase='';
function syncIntro(){
  const T=intro.timeline;
  document.body.style.setProperty('--intro-reveal',String(T.reveal));
  document.body.style.setProperty('--intro-caption',String(1-introEase((T.elapsed-10.7)/1)));
  $('introProgress').style.transform='scaleX('+(T.elapsed/T.duration)+')';
  if(introPhase===T.phase)return;
  introPhase=T.phase;document.body.dataset.introPhase=introPhase;
  document.body.classList.toggle('intro-active',T.active);
  $('introCanvas').hidden=$('introCaption').hidden=$('skipIntro').hidden=!T.active;
  for(const el of document.querySelectorAll('header nav,.hero,.interaction-panel,footer'))el.inert=T.active;
  const captions={MeteorShower:['星辰将至','让愿望，穿过这一片星海。'],CameraApproach:['循光而来','循着一束光，慢慢靠近。'],WaterImpact:['一瞬涟漪','一颗星，唤醒整片星海。'],BubbleRise:['愿望升起','让所有微小的愿望，慢慢发光。'],TreeFormation:['聚光成树','每一颗光，都找到了自己的位置。'],Starlight:['为你点亮','今夜，愿星光为你停留。'],InteractiveTree:['星愿圣诞','每一颗星，都在为你而来。']};
  $('introCaption').querySelector('h2').textContent=captions[introPhase][0];
  $('introPhase').textContent=captions[introPhase][1];
}
function skipIntro(){intro.timeline.skip();syncIntro();}
$('skipIntro').onclick=()=>{skipIntro();$('replayIntro').focus();};
$('replayIntro').hidden=reduced;
$('replayIntro').onclick=()=>{
  if(camState)stopCamera();if(auto)demo(false);
  settings(false);moving=null;goal=scatter=handTurn=aimX=aimY=dx=dy=0;
  intro.timeline.replay();ceremonyLayout(L,0,ceremonyView);intro.draw(L,ceremonyView);syncIntro();$('skipIntro').focus();
};
syncIntro();
let rate=reduced?0:1,snow=reduced?0:1,size=1;
function layout(){
  const w=stage.clientWidth,h=stage.clientHeight,dpr=Math.min(Math.max(1.18,window.devicePixelRatio||1),2.25,Math.sqrt(3400000/(w*h)));
  const mobile=w/h<=1.1,scale=mobile?Math.min(h*.405,w*.91):Math.min(h*.698,w*.46);
  const cx=w*(mobile?.5:.56),cy=h*(mobile?.5:.511);
  L={w,h,cx,cy,dpr,mobile,scale,ground:cy+.49*scale};
  for(const cv of [bg,treeCanvas,fx]){
    cv.width=Math.max(1,Math.round(w*dpr));cv.height=Math.max(1,Math.round(h*dpr));
  }
  sky(bg,L);
  intro.resize(L);
}
let timer;
window.addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(layout,80)});
function updatePalette(i){
  theme=i;const P=palettes[i];A=makeAssets(P);particles.set(P);
  $('paletteName').textContent=P.name;
  Array.from($('colors').children).forEach((el,n)=>el.setAttribute('aria-pressed',n===i));
}
palettes.forEach((p,i)=>{
  const b=document.createElement('button');
  b.className='swatch';b.setAttribute('aria-label',p.name);b.title=p.name;
  b.style.cssText='--sw:'+['#ffd17a','#84cbff','#ff9abe','#7aeecb'][i]+';--deep:'+p.base+';--light:'+p.beam+'55';
  b.onclick=()=>updatePalette(i);$('colors').appendChild(b);
});
const measure=document.createElement('canvas').getContext('2d');
measure.font='88px monospace';const plain=measure.measureText('Merry').width;
measure.font='88px "Edwardian Script ITC", "Snell Roundhand", monospace';
document.body.classList.toggle('serif',plain===measure.measureText('Merry').width);
if(!document.documentElement.requestFullscreen&&!document.documentElement.webkitRequestFullscreen)$('full').hidden=true;
const touch=matchMedia('(pointer:coarse)').matches;
if(touch){$('dragMsg').textContent='滑动旋转';$('clickMsg').textContent='轻点聚散'}
let toastTimer;
function notify(msg,ms=4400){
  clearTimeout(toastTimer);
  $('notice').querySelector('span').textContent=msg;$('notice').hidden=false;
  toastTimer=setTimeout(()=>$('notice').hidden=true,ms);
}
$('dismiss').onclick=()=>$('notice').hidden=true;
const ico=(id,name)=>$(id).querySelector('use').setAttribute('href','#i-'+name);
function settings(v){
  $('settingsBtn').setAttribute('aria-expanded',String(v));$('settings').hidden=!v;
}
$('settingsBtn').onclick=()=>settings($('settings').hidden);
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#settings,#settingsBtn'))settings(false)});
$('guideBtn').onclick=()=>$('guide').showModal();
$('closeGuide').onclick=$('understood').onclick=()=>$('guide').close();
for(const dialog of document.querySelectorAll('dialog')){
  dialog.addEventListener('click',e=>{
    if(e.target===dialog){const r=dialog.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
    }
  });
}
function controls(){
  rate=+$('rate').value/10;snow=+$('snow').value/100;size=+$('size').value/100;
  $('rateOut').textContent=rate.toFixed(1)+'×';
  $('snowOut').textContent=$('snow').value+'%';$('sizeOut').textContent=$('size').value+'%';
}
function defaults(){
  $('rate').value=reduced?0:10;$('snow').value=reduced?0:100;$('size').value=100;controls();
}
$('reset').onclick=defaults;
['rate','size','snow'].forEach(id=>$(id).oninput=controls);defaults();
$('full').onclick=async()=>{
  try{const el=document.documentElement;
    if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
    else await (el.requestFullscreen||el.webkitRequestFullscreen).call(el);
  }catch{notify('当前窗口不支持全屏，可在系统浏览器中打开。')}
};
function fullscreen(){
  const yes=document.fullscreenElement||document.webkitFullscreenElement;
  $('full').title=yes?'退出全屏':'全屏';$('full').setAttribute('aria-label',$('full').title);ico('full',yes?'exit':'full');
}
document.addEventListener('fullscreenchange',fullscreen);document.addEventListener('webkitfullscreenchange',fullscreen);
function demo(v){
  auto=v;started=clock;goal=0;
  if(v&&camState)stopCamera();
  ico('demo',v?'stop':'play');$('demoTxt').textContent=v?'结束演示':'播放演示';
  $('demo').setAttribute('aria-pressed',String(v));
  if(v){goal=1;$('notice').hidden=true}
}
$('demo').onclick=()=>demo(!auto);
function manual(){
  if(auto){demo(false);goal=scatter<.5?1:0;return}
  goal=goal===0?1:0;
  if(camState===2){
    tracker.pause(performance.now());hint('hold');
  }
}
stage.onpointerdown=e=>{
  if(intro.timeline.active)return;
  if(moving||e.button!==0)return;
  stage.setPointerCapture(e.pointerId);
  moving={id:e.pointerId,x:e.clientX,y:e.clientY,angle:turn,drag:false};
};
stage.onpointermove=e=>{
  if(moving?.id!==e.pointerId)return;
  const x=e.clientX-moving.x,y=e.clientY-moving.y;
  if(Math.hypot(x,y)>5||moving.drag){
    if(auto)demo(false);
    moving.drag=true;handTurn=0;turn=moving.angle+5.1*x/L.scale;
    aimY=clamp(y/L.scale*3,-.68,.68);
  }
};
stage.onpointerup=e=>{
  if(moving?.id!==e.pointerId)return;
  if(!moving.drag)manual();
  moving=null;aimY=0;
};
stage.onlostpointercapture=stage.onpointercancel=()=>{moving=null;aimY=0};
document.addEventListener('keydown',e=>{
  if(intro.timeline.active){
    if(e.key==='Escape'){skipIntro();$('replayIntro').focus();}
    return;
  }
  if(document.querySelector('dialog[open]')||e.target.matches('input'))return;
  if(e.key==='Escape'){settings(false);if(auto)demo(false);$('notice').hidden=true}
  if(e.code==='Space'&&!(e.target.matches('button')&&e.target.matches(':focus-visible'))){
    e.preventDefault();if(!e.repeat)manual();
  }
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){turn+=e.key==='ArrowLeft'?-.23:.23}
});
const tracker=new HandTracker(),video=$('feed'),preview=$('preview');
let camState=0,req=0,stream=null,was=0,lastScan=0,handTurn=0;
let lastVideoTime=-1,feedAspect=0,waiting=false;
// Some devices advance the video clock even when the camera is stalled.
let frameWatch=null,frameSerial=0,scannedSerial=0;
function watchFrames(id){
  if(!video.requestVideoFrameCallback)return;
  const arrived=()=>{
    if(req!==id || camState!==2)return;
    frameSerial++;
    frameWatch=video.requestVideoFrameCallback(arrived);
  };
  frameWatch=video.requestVideoFrameCallback(arrived);
}
function camLabel(txt,icon='camera'){
  ico('camera',icon);$('camera').querySelector('span').textContent=txt;
}
function stopCamera(){
  req++;camState=0;
  if(frameWatch!==null)video.cancelVideoFrameCallback?.(frameWatch);
  frameWatch=null;frameSerial=scannedSerial=0;
  if(stream)stream.getTracks().forEach(t=>t.stop());
  stream=null;video.srcObject=null;preview.hidden=true;
  tracker.clear();goal=handTurn=aimX=aimY=0;
  camLabel('开启手势控制');$('notice').hidden=true;
  $('subtitle').textContent='挥动手掌，让星光汇成圣诞树';
}
function hint(phase,direction=1,progress=0){
  const labels={
    readying:'正在准备',waiting:'等待画面',steady:'请拿稳设备',
    ready:goal?'横挥成树':'横挥散开',
    moving:direction>0?'继续往右挥':'继续往左挥',
    hold:goal?'已散开 · 稍停':'已成树 · 稍停'
  };
  if(preview.dataset.phase!==phase)preview.dataset.phase=phase;
  if(phase==='moving'){
    preview.style.setProperty('--progress',(100*(direction>0?progress:1-progress))+'%');
    preview.dataset.dir=direction>0?'right':'left';
  }
  if($('camStatus').textContent!==labels[phase])$('camStatus').textContent=labels[phase];
}
function resetCam(){
  tracker.reset();hint('readying');
  goal=handTurn=aimX=aimY=0;
  waiting=false;lastVideoTime=-1;lastScan=performance.now();resizePreview();
}
$('calib').onclick=resetCam;
async function camera(){
  if(camState){stopCamera();return}
  if(auto)demo(false);
  const id=++req;
  camLabel('取消开启','close');camState=1;
  $('subtitle').textContent='请允许使用摄像头';
  try{
    if(!navigator.mediaDevices?.getUserMedia)throw new Error('unavailable');
    const src=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'user'},width:{ideal:640},height:{ideal:480},aspectRatio:{ideal:4/3}},audio:false});
    if(req!==id){src.getTracks().forEach(t=>t.stop());return}
    stream=src;
    src.getVideoTracks()[0].onended=()=>{if(req===id){stopCamera();notify('摄像头已断开，你仍可以点按或拖动。')}};
    video.srcObject=src;await video.play();
    if(req!==id)return;
    preview.hidden=false;camLabel('关闭手势控制','close');camState=2;resetCam();watchFrames(id);
    $('subtitle').textContent='横挥一下散开 · 稍停再挥成树';
  }catch(err){
    if(req!==id)return;
    stopCamera();
    const why=err.name==='NotAllowedError'?'未获得摄像头权限。请允许访问，或在系统浏览器中打开。':
     err.name==='NotFoundError'?'未找到摄像头。':err.name==='NotReadableError'?'摄像头可能正被占用。':'当前环境无法使用摄像头，试试系统浏览器。';
    notify(why+' 也可以直接点按画面切换聚散，拖动旋转。',6800);
  }
}
$('camera').onclick=camera;
window.addEventListener('pagehide',stopCamera);
function resizePreview(){
  if(!video.videoWidth || !video.videoHeight)return;
  const ratio=video.videoWidth/video.videoHeight;
  if(ratio!==feedAspect){
    feedAspect=ratio;
    preview.style.setProperty('--feed-ratio',String(ratio));
  }
}
function scan(now){
  if(camState!==2||now-lastScan<40)return;
  const repeated=frameSerial>0 ? frameSerial===scannedSerial :
    video.currentTime>0 && video.currentTime===lastVideoTime;
  // An interrupted stroke must never carry over to a later gesture.
  const interrupted=moving||document.hidden||document.querySelector('dialog[open]')||!$('settings').hidden;
  if(video.readyState<2||video.paused||repeated||interrupted){
    if(!waiting && (interrupted||now-lastScan>380)){
      waiting=true;tracker.reset();hint('waiting');
    }
    return;
  }
  lastScan=now;scannedSerial=frameSerial;
  lastVideoTime=video.currentTime;
  resizePreview();
  waiting=false;
  const info=tracker.update(video,now);
  if(info.toggle){
    goal=1-goal;
    // Spin in the direction of the swipe and coast to the regular speed.
    handTurn=info.direction*2.8;
  }
  hint(info.phase,info.direction,info.progress);
}

function frame(now){
  const dt=was?clamp((now-was)/1000,0,.1):.016;
  was=now;clock+=dt;
  intro.timeline.update(dt,document.hidden);syncIntro();
  scan(now);
  if(auto){
    const t=(clock-started)%10;
    goal=t<3.45?1:0;
    turn+=dt*(t<3.45?.43:.27);
  }
  if(!moving)turn+=dt*(handTurn+rate*.107);
  handTurn*=Math.exp(-dt*3.15);
  const k=1-Math.exp(-dt*5);
  dx+=(aimX-dx)*k;dy+=(aimY-dy)*k;zoom+=(size-zoom)*k;
  const response=camState===2 ? (goal?3.15:4.7) : (goal?1.65:1.97);
  scatter+=(goal-scatter)*(1-Math.exp(-dt*response));
  const t=reduced&&!auto?clock*.22:clock;
  const T=intro.timeline;
  const sceneZoom=T.active?1+(zoom-1)*introEase((T.elapsed-11.9)/1.3):zoom;
  ceremonyLayout(L,T.elapsed,ceremonyView);
  particles.draw(ceremonyView,t,turn,scatter,dx,dy,sceneZoom,T.elapsed);
  scenery(ctx,ceremonyView,A,t,scatter,dx,sceneZoom,snow,T.elapsed,T.treeCamera,!reduced);
  if(T.active)intro.draw(L,ceremonyView);
  requestAnimationFrame(frame);
}
layout();updatePalette(0);requestAnimationFrame(frame);
// Resume without counting time spent in a background tab or the back/forward cache.
document.addEventListener('visibilitychange',()=>{was=0;});
window.addEventListener('pageshow',()=>{was=0;});
// Share the actual deployed address on mirrors without passing along query parameters.
if (/^https?:$/.test(location.protocol)) {
  const current = (location.origin + location.pathname).replace(/index\.html$/i,'');
  $('link').value=current;
}
$('shareBtn').onclick=()=>{$('link').hidden=true;$('copy').textContent='复制分享链接';$('share').showModal()};
$('closeShare').onclick=()=>$('share').close();
$('copy').onclick=async()=>{
  const link=$('link');
  try{
    await navigator.clipboard.writeText(link.value);
    $('copy').textContent='链接已复制，去微信粘贴';
  }catch{
    link.hidden=false;link.select();link.setSelectionRange(0,link.value.length);
    let ok=false;try{ok=document.execCommand('copy')}catch{}
    $('copy').textContent=ok?'链接已复制，去微信粘贴':'请长按下方链接复制';
  }
};
