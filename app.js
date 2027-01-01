import {makeRenderer} from './renderer.js';
import {attachOrbit} from './orbit.js';

const $=id=>document.getElementById(id);
const stage=$('stage'),canvas=$('sculpture'),app=$('app');
const looks=['프리즘','플록','메탈','등고선','망점','광선'];
const details=['굴절','섬유 길이','금속 결','선 밀도','망점 밀도','광선 수'];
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
const natural=[0,1,2,4,6,3];
const home={yaw:.318,pitch:.105,zoom:1.03};
const initial={...home,colors:[...sets[0].colors],kind:0,angle:65,light:119,contrast:64,detail:39,flow:0,eye:1,bg:'#0a0a0b',custom:false};
let state={...initial,colors:[...initial.colors]}, spinning=false, flowing=false, render, frame=0, last=0, stopOrbit=()=>{},timer, shareFile, objectURL;
let past=[];
const eq=(a,b)=>a.join()==b.join();
const toRgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const assertHex=x=>/^#[0-9a-f]{6}$/i.test(x);
const setActive=(el,yes)=>el.setAttribute('aria-pressed',String(yes));
function toast(msg){
  clearTimeout(timer);$('notice').textContent=msg;
  timer=setTimeout(()=>$('notice').textContent='',2200);
}
function remember(){
  past.push({...state,colors:[...state.colors]});
  if(past.length>45)past.shift();
  $('back').disabled=false;
}
function undo(){
  if(!past.length)return;
  stopOrbit();spin(false);flow(false);state=past.pop();
  refresh();schedule();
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
  let editing=false;
  i.addEventListener('input',()=>{
    if(!editing){remember();editing=true;}
    onInput(i.value);refresh();schedule();
  });
  const end=()=>{editing=false;};
  i.addEventListener('change',end);i.addEventListener('blur',end);
  parent.append(l);return l;
}
const lookButtons=looks.map((name,i)=>button($('looks'),name,()=>{
  if(i===state.kind)return;
  remember(); state.kind=i;
  if(!state.custom) state.colors=[...sets[natural[i]].colors];
  refresh();schedule();
},'<img alt="" src="look-'+i+'.webp"><span>'+name+'</span>'));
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
const controls=[['angle','색 방향',360,'°'],['light','조명 각도',360,'°'],['detail','밀도',100,'%'],['contrast','대비',100,'%']];
const ranges=controls.map(([key,title,max,unit])=>{
  const label=document.createElement('label');
  const text=document.createElement('span'),i=document.createElement('input'),value=document.createElement('output');
  text.textContent=title;i.setAttribute('aria-label',title);i.type='range';i.min='0';i.max=String(max);i.step=1;
  let editing=false;
  i.addEventListener('input',()=>{
    if(!editing){remember();editing=true;}
    state[key]=i.valueAsNumber;
    update(); schedule();
  });
  i.onchange=i.onblur=i.onpointercancel=()=>{editing=false;};
  label.append(text,i,value);$('sliders').appendChild(label);
  function update(){
    if(key==='detail'){text.textContent=details[state.kind];i.setAttribute('aria-label',text.textContent);}
    const v=state[key];i.value=v;
    value.textContent=v+unit;i.style.setProperty('--fill',100*v/max+'%');
    i.setAttribute('aria-valuetext',v+unit);
  }
  return update;
});
function refresh(){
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
const tabs=[...$('tabs').children];
tabs.forEach(b=>b.onclick=()=>{
  tabs.forEach(tab=>{
    setActive(tab,tab===b);
    $(tab.getAttribute('aria-controls')).classList.toggle('current',tab===b);
  });
  $('fields').scrollTop=0;
});
$('autoColor').onclick=()=>{
  remember();state.custom=!state.custom;
  if(!state.custom)state.colors=[...sets[natural[state.kind]].colors];
  toast(state.custom?'렌더를 바꿔도 이 색을 유지해요.':'렌더마다 기본색을 적용해요.');
  refresh();schedule();
};
$('flip').onclick=()=>{remember();state.custom=true;state.colors.reverse();refresh();schedule();};
$('random').onclick=()=>{
  remember();
  state.kind=(state.kind+1+Math.floor(Math.random()*(looks.length-1)))%looks.length;
  const i=sets.findIndex(s=>eq(state.colors,s.colors));
  state.colors=[...sets[(i+1+Math.floor(Math.random()*(sets.length-1)))%sets.length].colors];
  state.custom=true;
  state.angle=Math.round(Math.random()*360);state.detail=18+Math.round(Math.random()*58);
  state.light=35+Math.round(Math.random()*115);
  state.contrast=38+Math.round(Math.random()*53);
  refresh();schedule();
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
  if($('export').open)return;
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
  for(const k of ['angle','light','detail','contrast','yaw','pitch','zoom','flow'])h.set(k,+state[k].toFixed(4));
  h.set('lock',state.custom?1:0);
  return location.origin+location.pathname+'#'+h.toString();
}
function restore(){
  const h=new URLSearchParams(location.hash.slice(1));
  if(!h.has('r'))return;
  const read=(key,lo,hi,def)=>{
    const v=Number(h.get(key));
    return h.has(key)&&isFinite(v)&&v>=lo&&v<=hi?v:def;
  };
  state.kind=Math.round(read('r',0,5,0));
  state.custom=h.get('lock')==='1';
  const colors=(h.get('colors')||'').split('-').map(x=>'#'+x);
  if(colors.length===4&&colors.every(assertHex))state.colors=colors;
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
window.addEventListener('hashchange',()=>{stopOrbit();spin(false);flow(false);state={...initial,colors:[...initial.colors]};restore();refresh();schedule();});
$('save').onclick=()=>{
  if(!render)return;
  stopOrbit();spin(false);flow(false);toast('');
  $('save').disabled=true;
  const dimension=2160;
  const fileName='duggubi-'+['prism','flock','metal','contour','print','rays'][state.kind]+'.png';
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

