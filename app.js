import {makeRenderer} from './renderer.js?v=grain2';
import {attachOrbit} from './orbit.js';

const $=id=>document.getElementById(id);
const stage=$('stage'),canvas=$('sculpture'),app=$('app');
// Array indices are the public r= IDs and the renderer's kind values.
const looks=[
 ['프리즘','prism',0,'굴절'],['플록','flock',1,'섬유 길이'],
 ['메탈','metal',2,'금속 결'],['등고선','contour',4,'선 밀도'],
 ['망점','print',6,'망점 밀도'],['광선','rays',3,'광선 수'],
 ['그레인','grain',0],['리소','riso',6],['오로라','aurora',4]
].map(([name,file,palette,detail='입체감'],kind)=>({name,file,palette,detail,kind,mode:kind<6?'surface':'paper'}));
const sets=[
 ['애시드','15005a','4925ff','00ff55','f5ff94'],
 ['두꺼비','001e0b','008c30','00ff3c','c8ff94'],
 ['실버','19191d','636775','d8d8de','ffffff'],
 ['열화상','280069','df0834','ff711c','fff898'],
 ['블루밍','080b4f','1633ff','a591ff','ffdadd'],
 ['심해','001142','0063e1','00edc1','e9ffda'],
 ['체리','36001a','fe0344','ff9bb1','fff0e3'],
 ['자외선','260a3d','8634ff','ff47dc','ffddb5']
].map(([name,...rgb])=>({name,colors:rgb.map(x=>'#'+x)}));
const defaultColors=kind=>[...sets[looks[kind].palette].colors];
const defaultKind=6;
const lastLook={paper:6,surface:0};
const home={yaw:.318,pitch:.105,zoom:1.03};
const initial={...home,colors:defaultColors(defaultKind),kind:defaultKind,angle:65,light:119,contrast:64,detail:70,otherDetail:39,grain:82,size:42,flow:0,eye:1,bg:'#0a0a0b',custom:false};
let state, spinning=false, flowing=false, render, frame=0, last=0, stopOrbit=()=>{},timer, shareFile, objectURL;
const past=[];
let editing=null, panel;
const eq=(a,b)=>a.join()==b.join();
const toRgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const assertHex=x=>/^#[0-9a-f]{6}$/i.test(x);
const setActive=(el,yes)=>el.setAttribute('aria-pressed',String(yes));
function toast(msg){
  clearTimeout(timer);$('notice').textContent=msg;
  timer=setTimeout(()=>$('notice').textContent='',2200);
}
function remember(){
  editing=null;
  past.push({...state,colors:[...state.colors]});
  if(past.length>45)past.shift();
  $('back').disabled=false;
}
function undo(){
  if(!past.length)return;
  const previousKind=state.kind;
  editing=null;
  stopOrbit();spin(false);flow(false);state=past.pop();
  refresh(state.kind===previousKind?panel:looks[state.kind].mode);schedule();
}
function bindInput(input,apply){
  input.addEventListener('input',()=>{
    if(editing!==input){remember();editing=input;}
    apply();schedule();
  });
  const end=()=>{if(editing===input)editing=null;};
  input.addEventListener('change',end);
  input.addEventListener('blur',end);
  input.addEventListener('pointercancel',()=>{if(editing===input)undo();});
  input.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&editing===input){e.preventDefault();undo();}
  });
}
function button(parent,label,action,body){
  const b=document.createElement('button'); b.type='button';
  b.setAttribute('aria-label',label);b.title=label;
  b.innerHTML=body||'<i></i>';
  b.addEventListener('click',action);
  parent.appendChild(b);return b;
}
function well(parent,name,onInput){
  const l=document.createElement('label');
  const i=document.createElement('input');
  i.type='color';i.setAttribute('aria-label',name);
  l.title=name;
  l.append(document.createElement('i'),i);
  bindInput(i,()=>{onInput(i.value);refresh();});
  parent.append(l);return l;
}
function setKind(kind){
  // The same slider controls depth on paper and material-specific settings in 3D.
  // Keep both in the history snapshot, and share only the visible value.
  if(looks[state.kind].mode!==looks[kind].mode){
    [state.detail,state.otherDetail]=[state.otherDetail,state.detail];
  }
  state.kind=kind;
}
function selectLook(kind){
  if(kind===state.kind){syncTabs(looks[kind].mode);return;}
  remember();setKind(kind);
  if(!state.custom)state.colors=defaultColors(kind);
  refresh(looks[kind].mode);schedule();
}
const lookButtons=looks.map(({name,kind,mode})=>button($(mode==='paper'?'prints':'looks'),name,
  ()=>selectLook(kind),'<img alt="" src="look-'+kind+'.webp?v='+(mode==='paper'?'grain3':'grain2')+'"><span>'+name+'</span>'));
const setButtons=sets.map(({name,colors},i)=>{
  const b=button($('sets'),name,()=>{
    remember();state.custom=true;state.colors=[...colors];refresh();schedule();
  });
  b.firstChild.style.background='linear-gradient(135deg,'+colors.join(',')+')';
  return b;
});
const stops=initial.colors.map((_,i)=>well($('mix'),'그라데이션 '+(i+1)+'번째 색',v=>{state.custom=true;state.colors[i]=v;}));
const grounds=[['검정','#0a0a0b'],['미색','#f0efea'],['투명 PNG','clear']];
const bgButtons=grounds.map(([name,c])=>{
  const b=button($('backgrounds'),name,()=>{remember();state.bg=c;refresh();schedule();});
  if(c==='clear')b.firstChild.classList.add('clear');
  else b.firstChild.style.background=c;
  return b;
});
const bgWell=well($('backgrounds'),'배경색 직접 선택',v=>{state.bg=v;});
const controls=[
  ['angle','색 방향',360,'°'],['light','조명 각도',360,'°'],['detail','밀도',100,'%'],['contrast','대비',100,'%'],
  ['grain','그레인',100,'%','grainControls'],['size','입자 크기',100,'%','grainControls']
];
const ranges=controls.map(([key,title,max,unit,parent='sliders'])=>{
  const label=document.createElement('label');
  const text=document.createElement('span'),i=document.createElement('input'),value=document.createElement('output');
  text.textContent=title;i.setAttribute('aria-label',title);i.type='range';i.min='0';i.max=String(max);i.step=1;
  i.name=key;
  bindInput(i,()=>{state[key]=i.valueAsNumber;update();});
  label.append(text,i,value);$(parent).appendChild(label);
  function update(){
    if(key==='detail'){text.textContent=looks[state.kind].detail;i.setAttribute('aria-label',text.textContent);}
    const v=state[key];i.value=v;
    value.textContent=v+unit;i.style.setProperty('--fill',100*v/max+'%');
    i.setAttribute('aria-valuetext',v+unit);
  }
  return update;
});
const tabs=[...$('tabs').querySelectorAll('button[aria-controls]')];
const modes=[...$('modes').querySelectorAll('button[aria-controls]')];
const target=b=>b.getAttribute('aria-controls');
function syncTabs(next){
  const mode=looks[state.kind].mode, edit=$('edit'), focus=document.activeElement;
  const previous=panel;
  panel=next??(edit.dataset.mode===mode&&panel?panel:mode);
  lastLook[mode]=state.kind;
  edit.dataset.mode=mode;
  modes.forEach(b=>setActive(b,target(b)===mode));
  tabs.forEach(b=>{
    const id=target(b),selected=id===panel;
    setActive(b,selected);
    $(id).classList.toggle('current',selected);
  });
  if(panel!==previous)$('fields').scrollTop=0;
  if((focus===$('back')&&!past.length)||
     (panel!==previous&&$('fields').contains(focus)&&!focus.getClientRects().length)){
    [...tabs,...modes].find(b=>b.getAttribute('aria-pressed')==='true'&&b.getClientRects().length)?.focus();
  }
}
for(const group of [tabs,modes])group.forEach((b,i)=>{
  b.onclick=()=>{
    const id=target(b);
    if(id==='paper'||id==='surface')selectLook(lastLook[id]);
    else syncTabs(id);
  };
  b.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    const next=group[(i+(e.key==='ArrowLeft'?-1:1)+group.length)%group.length];
    next.focus();next.click();
  };
});
function refresh(next){
  syncTabs(next);
  lookButtons.forEach((b,i)=>setActive(b,state.kind===i));
  setButtons.forEach((b,i)=>setActive(b,eq(sets[i].colors,state.colors)));
  stops.forEach((l,i)=>{l.firstChild.style.background=state.colors[i];l.lastChild.value=state.colors[i];});
  $('mix').style.setProperty('--blend','linear-gradient(90deg,'+state.colors.join(',')+')');
  bgButtons.forEach((b,i)=>setActive(b,grounds[i][1]===state.bg));
  const valid=assertHex(state.bg);
  bgWell.classList.toggle('chosen',!grounds.some(g=>g[1]===state.bg));
  if(valid){bgWell.lastChild.value=state.bg;bgWell.style.setProperty('--custombg',state.bg);}
  setActive($('autoColor'),!state.custom);
  $('autoColor').firstElementChild.style.visibility=state.custom?'hidden':'visible';
  const luminance=valid?toRgb(state.bg).reduce((sum,x,i)=>{
    const c=x/255;
    return sum+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
  },0):.020;
  const ink=luminance>.179?'#000':'#fff';
  stage.style.setProperty('--fore',ink);
  stage.style.setProperty('--active',luminance<=.116?'#00ff3c':luminance>.36?'#073f11':ink);
  stage.style.background=valid?state.bg:'conic-gradient(#282829 25%,#171718 0 50%,#282829 0 75%,#171718 0) center / 26px 26px';
  ranges.forEach(update=>update());$('back').disabled=!past.length;
}
$('autoColor').onclick=()=>{
  remember();state.custom=!state.custom;
  if(!state.custom)state.colors=defaultColors(state.kind);
  toast(state.custom?'렌더를 바꿔도 이 색을 유지해요.':'렌더마다 기본색을 적용해요.');
  refresh();schedule();
};
$('flip').onclick=()=>{remember();state.custom=true;state.colors.reverse();refresh();schedule();};
$('random').onclick=()=>{
  remember();
  const mode=looks[state.kind].mode;
  const candidates=looks.filter(look=>look.mode===mode&&look.kind!==state.kind);
  state.kind=candidates[Math.floor(Math.random()*candidates.length)].kind;
  if(mode==='paper')state.grain=60+Math.floor(Math.random()*41);
  const i=sets.findIndex(s=>eq(state.colors,s.colors));
  state.colors=[...sets[(i+1+Math.floor(Math.random()*(sets.length-1)))%sets.length].colors];
  state.custom=true;
  state.angle=Math.round(Math.random()*360);state.detail=18+Math.round(Math.random()*58);
  state.light=35+Math.round(Math.random()*115);
  state.contrast=38+Math.round(Math.random()*53);
  refresh(mode);schedule();
};
$('back').onclick=undo;
function spin(value){
  spinning=value;
  setActive($('play'),value);
  $('play').querySelector('span').textContent=value?'정지':'회전';
  schedule();
}
function flow(value){flowing=value;setActive($('animate'),value);schedule();}
function cameraReset(){
  stopOrbit();spin(false);
  Object.assign(state,home);schedule();
}
$('play').onclick=()=>{stopOrbit();spin(!spinning);};
$('animate').onclick=()=>flow(!flowing);
$('home').onclick=cameraReset;
$('full').onclick=()=>{
  const on=app.classList.toggle('focus');setActive($('full'),on);
  $('full').setAttribute('aria-label',on?'편집으로 돌아가기':'크게 보기');
  $('full').title=$('full').getAttribute('aria-label');
  schedule();
};
window.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.isComposing||$('export').open)return;
  if(e.key==='Escape'&&app.classList.contains('focus'))$('full').click();
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&past.length){e.preventDefault();undo();}
});
function schedule(){
  if(!frame&&render&&!document.hidden)frame=requestAnimationFrame(draw);
}
function draw(now){
  frame=0;
  if(!render)return;
  const dt=last?Math.min(.05,(now-last)/1000):0;
  last=now;
  if(spinning)state.yaw=(state.yaw+dt*.42)%(Math.PI*2);
  if(flowing)state.flow=(state.flow+dt*.94)% (Math.PI*100);
  const box=canvas.getBoundingClientRect();
  const ratio=Math.min(devicePixelRatio||1,2.75,Math.sqrt(2900000/(box.width*box.height)));
  if(box.width<1||box.height<1)return;
  render(state,Math.round(box.width*ratio),Math.round(box.height*ratio),state.bg==='clear');
  if(spinning||flowing)schedule();
}
stopOrbit=attachOrbit(canvas,{
  read:()=>state,change:obj=>{Object.assign(state,obj);schedule();},
  home:cameraReset,started:()=>spin(false)
});
new ResizeObserver(schedule).observe($('space'));
document.addEventListener('visibilitychange',()=>{last=0;schedule();});
function permalink(){
  const h=new URLSearchParams();
  h.set('r',state.kind);
  h.set('colors',state.colors.map(x=>x.slice(1)).join('-'));
  h.set('bg',state.bg.replace('#',''));
  for(const [key] of controls)h.set(key,state[key]);
  for(const k of ['yaw','pitch','zoom','flow'])h.set(k,+state[k].toFixed(4));
  h.set('lock',state.custom?1:0);
  return location.origin+location.pathname+'#'+h.toString();
}
function restore(){
  state={...initial,colors:[...initial.colors]};
  const h=new URLSearchParams(location.hash.slice(1));
  if(!h.has('r'))return;
  const read=(key,lo,hi,def)=>{
    const raw=h.get(key),v=Number(raw);
    return raw?.trim()&&Number.isFinite(v)&&v>=lo&&v<=hi?v:def;
  };
  setKind(Math.round(read('r',0,looks.length-1,defaultKind)));
  state.custom=h.get('lock')==='1';
  const colors=(h.get('colors')||'').toLowerCase().split('-').map(x=>'#'+x);
  state.colors=colors.length===4&&colors.every(assertHex)?colors:defaultColors(state.kind);
  const ground=h.get('bg');
  if(ground==='clear')state.bg=ground;
  else if(assertHex('#'+ground))state.bg='#'+ground;
  for(const [key,,max] of controls)state[key]=Math.round(read(key,0,max,state[key]));
  state.yaw=read('yaw',-10000,10000,home.yaw);
  state.pitch=read('pitch',-1.52,1.52,home.pitch);
  state.zoom=read('zoom',.55,2.6,home.zoom);
  state.flow=read('flow',0,315,0);
}
$('copy').onclick=async()=>{
  const url=permalink();
  try{await navigator.clipboard.writeText(url);toast('이 각도와 색을 담은 링크를 복사했어요.');}
  catch{window.prompt('이 링크를 복사하세요.',url);}
};
window.addEventListener('hashchange',()=>{
  stopOrbit();spin(false);flow(false);
  editing=null;past.length=0;
  restore();refresh(looks[state.kind].mode);schedule();
});
$('save').onclick=()=>{
  if(!render)return;
  stopOrbit();spin(false);flow(false);toast('');
  $('save').disabled=true;
  const dimension=2160;
  const fileName='duggubi-'+looks[state.kind].file+'.png';
  try{
    render(state,dimension,dimension,state.bg==='clear');
    canvas.toBlob(blob=>{
      $('save').disabled=false;
      if(!blob){toast('이미지를 다시 저장해 주세요.');return;}
      objectURL=URL.createObjectURL(blob);
      $('download').href=objectURL;$('download').download=fileName;
      $('result').src=objectURL;
      shareFile=new File([blob],fileName,{type:'image/png'});
      $('share').hidden=!(navigator.canShare?.({files:[shareFile]}));
      $('note').textContent='2,160 × 2,160 PNG'+(state.bg==='clear'?' · 투명 배경':'')+(matchMedia('(pointer: coarse)').matches?' · 길게 눌러 사진에 저장하세요.':'');
      $('save').focus({preventScroll:true});$('export').showModal();
    },'image/png');
  }catch{toast('저장할 수 없어요. 다시 시도해 주세요.');$('save').disabled=false;}
  finally{schedule();}
};
$('share').onclick=async()=>{
  try{await navigator.share({files:[shareFile]});}
  catch(e){if(e.name!=='AbortError')$('note').textContent='다운로드를 눌러 PNG 파일을 저장하세요.';}
};
$('close').onclick=()=>$('export').close();
$('export').onclose=()=>{if(objectURL)URL.revokeObjectURL(objectURL);shareFile=null;$('save').focus({preventScroll:true});};
function unavailable(){
  render=null;
  $('poster').hidden=false;
  $('save').disabled=true;
  canvas.setAttribute('aria-busy','false');
  $('loading').hidden=false;
  $('loading').innerHTML='3D를 열지 못했어요. <button>다시 시도</button>';
  $('loading').querySelector('button').onclick=()=>location.reload();
  $('edit').inert=true;
  for(const b of [$('play'),$('animate'),$('home'),$('full'),$('copy')])b.disabled=true;
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();unavailable();});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
restore();refresh();
async function start(){
  const res=await fetch('duggubi.glb');
  if(!res.ok)throw Error('GLB '+res.status);
  render=makeRenderer(canvas,await res.arrayBuffer());
  draw(performance.now());
  $('poster').hidden=true;$('loading').hidden=true;
  canvas.setAttribute('aria-busy','false');$('save').disabled=false;
}
start().catch(e=>{console.error(e);unavailable();});

