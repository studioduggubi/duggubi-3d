import {typeSheet,photoSheet} from './backing.js?v=opal1';
import {makeRenderer} from './renderer.js?v=opal1';
import {attachOrbit} from './orbit.js?v=opal1';

const $=id=>document.getElementById(id);
const canvas=$('sculpture'),app=$('app');
const looks=[
  [6,'그레인','grain'],[9,'노이즈 유리','frost'],[7,'리소','riso'],[8,'오로라','aurora'],
  [10,'오팔 레진','opal']
].map(([kind,name,file])=>({kind,name,file}));
const materials=new Map(looks.map(x=>[x.kind,x]));
const supportsSheet=kind=>kind===9||kind===10;
// HSL is used for art-directed angular pairs. The two control colours remain
// exact. A derived low light and a highlight extend them over the surface.
const harmonies=[
  {name:'잔광',key:'after',step:58,s:.95,l:.49,tip:'가까운 색을 겹쳐 빛을 더해요.'},
  {name:'보색',key:'opposite',step:180,s:.98,l:.51,tip:'색상환의 정반대 색을 맞춰요.'},
  {name:'엇보색',key:'split',step:150,s:.97,l:.61,tip:'보색에서 30° 비껴가요.'},
  {name:'네온',key:'neon',step:-105,s:1,l:.55,tip:'채도가 높은 두 빛을 겹쳐요.'},
  {name:'안개',key:'haze',step:-52,s:.76,l:.81,tip:'옆 색을 밝고 부드럽게 풀어요.'}
];
const hslOf=hex=>{
  const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
  const hi=Math.max(r,g,b),lo=Math.min(r,g,b),d=hi-lo,l=(hi+lo)*.5;
  if(d<1e-6)return [253,0,l];
  const h=hi===r?(g-b)/d:hi===g?(b-r)/d+2:(r-g)/d+4;
  return [(h*60+360)%360,d/(1-Math.abs(2*l-1)),l];
};
function paint(h,s,l){
  const a=s*Math.min(l,1-l);
  return '#'+[0,8,4].map(o=>{
    const k=(o+((h%360+360)%360)/30)%12;
    return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0');
  }).join('');
}
function partner(main,rule){
  const [h,s,l]=hslOf(main);
  if(rule.anchor){
    if(main===rule.anchor)return rule.second;
    const desaturated=s<.07?hslOf(rule.anchor)[0]:h;
    const drift=(l-rule.baseL)*-.24;
    return paint(desaturated+rule.step,rule.s,Math.max(.29,Math.min(.88,rule.l+drift)));
  }
  const offset=s<.07?222:h;
  const lightness=rule.l+(l<.31?.065:l>.79?-.115:0);
  return paint(offset+rule.step,rule.s,lightness);
}
function lights(main,other,rule){
  const [a,s,l]=hslOf(main),[b,t,f]=hslOf(other);
  const direction=rule?Math.sign(rule.step):((b-a+540)%360-180<0?-1:1);
  const shift=rule?.key==='after'?73:rule?.key==='haze'?28:53;
  const dark=paint((s<.07?b+92:a)-direction*1.4,Math.max(.73,s),Math.min(.28,.115+.28*l));
  const pale=paint((t<.07?a+50:b)+direction*shift,rule?.key==='haze'?.76:1,
    Math.min(.94,Math.max(.67,.60+.215*f)));
  return [dark,main,other,pale];
}
function pair(main,rule,other){
  const second=rule?partner(main,rule):other;
  return {colors:lights(main,second,rule),rule:rule?.key||'manual'};
}
const home={yaw:.495,pitch:.142,zoom:1.01};
const legacyScenes=[
  ['Iris',6,'431afe',0,116,134,61,82,42,64],
  ['Pacific',9,'243aff',3,86,132,68,80,39,69],
  ['Solar',6,'750abb',0,108,133,58,74,37,60],
  ['Eclipse',6,'be0061',0,52,42,65,80,39,56],
  ['Opal',9,'5131f3',4,92,119,66,84,38,79]
].map(([name,kind,a,index,angle,light,contrast,grain,size,clarity],id)=>({
  ...home,name,kind,id,...pair('#'+a,harmonies[index]),
  angle,light,contrast,detail:70,grain,size,clarity:Math.max(74,clarity),flow:0,haze:67,rate:14,plate:'type',level:50,photo:null,
  iridescence:73,bend:58
}));
const scenes=[
  {...legacyScenes[0],name:'Jade',kind:10,...pair('#27ff27',null,'#360029'),
   angle:117,light:133,contrast:70,grain:77,size:37,clarity:67,haze:42,plate:'logo'},
  ...legacyScenes.slice(1)
];

// Each studio pair is anchored to two exact inks. Editing its main colour
// turns the pair together, retaining the difference in value and saturation.
const recipes=[
 ['카카오','381721','c7fc11'],['페트롤','003f42','ff3994'],
 ['올리브','535413','d3afff'],['코발트','1005a0','ff411b'],
 ['와인','690036','71fbdc'],['세이지','88b8a6','ff4b15'],
 ['잉크','081e66','ff43a8'],['오팔','4723fa','99fda2'],
 ['소다','b6153b','6fcfff'],['유황','33166d','ffd21a'],
 ['스모크','2b0e2a','dedead'],['빙하','3205cb','8ad7ff']
].map(([name,left,right],i)=>{
  const [h,s,l]=hslOf('#'+left),[b,t,f]=hslOf('#'+right);
  const rule={key:'ink-'+i,name,anchor:'#'+left,second:'#'+right,step:(b-h+540)%360-180,s:t,l:f,baseL:l};
  return {...rule,tip:name+' 조합에 맞춰 두 색을 연결해요.'};
});
const rules=new Map([...harmonies,...recipes].map(x=>[x.key,x]));
const sets=recipes.map(rule=>({name:rule.name,...pair(rule.anchor,rule)}));
const thumb=kind=>'look-'+kind+'.webp?v=opal1';
const still=i=>'scene-'+i+'.webp?v=opal1';
const clone=s=>({...s,lastRule:s.lastRule||s.rule,colors:[...s.colors]});
const duration=12, span=duration/scenes.length, tau=2*Math.PI;
let state, sequence, presets=scenes, render, frame=0, last=0, stopOrbit=()=>{},timer, shareFile, objectURL;
let time=0,playing=false,editing=null,panel='palette',saveAlpha=null;
const past=[];
const eq=(a,b)=>a.join()===b.join();
const assertHex=x=>/^#[0-9a-f]{6}$/i.test(x);
const setActive=(el,yes)=>el.setAttribute('aria-pressed',String(yes));
function toast(msg){
  clearTimeout(timer);$('notice').textContent=msg;
  timer=setTimeout(()=>$('notice').textContent='',2300);
}
function remember(){
  pause();stopOrbit();editing=null;
  past.push({sequence:sequence.map(clone),id:state.id,time,motion:$('motion').value,panel});
  if(past.length>45)past.shift();
  $('back').disabled=false;
}
function undo(){
  if(!past.length)return;
  stopOrbit();pause();editing=null;
  const prior=past.pop();
  sequence=prior.sequence;state=sequence[prior.id];time=prior.time;
  $('motion').value=prior.motion;
  refresh(prior.panel);schedule();
}

function bindInput(input,apply){
  input.addEventListener('pointerdown',pause);
  input.addEventListener('input',()=>{
    if(editing!==input){remember();editing=input;}
    apply();schedule();
  });
  const end=()=>{if(editing===input){editing=null;schedule();}};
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
function well(name,change){
  const l=document.createElement('label');
  const i=document.createElement('input');
  i.type='color';i.onpointerdown=pause;i.setAttribute('aria-label',name);
  const text=document.createElement('span');text.textContent=name;
  l.append(document.createElement('i'),text,document.createElement('code'),i);
  bindInput(i,()=>{change(i.value);refresh();});
  return l;
}
const mainWell=well('메인 색',value=>{
  const rule=rules.get(state.rule);
  Object.assign(state,pair(value,rule,state.colors[2]));
});
const secondWell=well('두 번째 색',value=>Object.assign(state,pair(state.colors[1],null,value)));
$('mix').prepend(mainWell);$('mix').append(secondWell);
const lookButtons=new Map(looks.map(({name,kind})=>{
  const b=button($('looks'),name,()=>{
    if(state.kind!==kind){
      remember();state.kind=kind;saveAlpha=null;
      if(panel==='adjust')$('fields').scrollTop=0;
    }
    refresh(panel==='reel'?'palette':panel);schedule();
  },'<img alt="" src="'+thumb(kind)+'"><span>'+name+'</span>');
  b.dataset.kind=kind;
  return [kind,b];
}));
const sceneButtons=scenes.map(({name,id})=>button($('scenes'),name,()=>{
  stopOrbit();pause();editing=null;
  state=sequence[id];time=$('motion').value==='reel'?id*span:0;
  refresh();schedule();
},'<img alt="" src="'+still(id)+'"><span>'+name+'</span>'));
function selectRule(rule){
  remember();state.lastRule=rule.key;
  Object.assign(state,pair(state.colors[1],rule));
  refresh();schedule();
}
const pairButton=(name,group,click)=>button($(group),name,click,'<i></i><span>'+name+'</span>');
const gradient=colors=>'linear-gradient(112deg,'+colors[0]+' -26%,'+colors[1]+' 29%,'+colors[2]+' 72%,'+colors[3]+' 120%)';
const harmonyButtons=harmonies.map(rule=>{
  const b=pairButton(rule.name,'harmonies',()=>selectRule(rule));
  b.dataset.rule=rule.key;b.title=rule.tip;
  return b;
});
const setButtons=sets.map(({name,colors,rule},i)=>{
  const b=pairButton(name,'sets',()=>{
    remember();Object.assign(state,{colors:[...colors],rule,lastRule:rule});refresh();schedule();
  });
  b.firstChild.style.setProperty('--col',100*i/(sets.length-1)+'%');
  b.style.setProperty('--duo','linear-gradient(90deg,'+colors[1]+' 50%,'+colors[2]+' 50%)');
  b.title=[name,colors[1],colors[2]].join(' · ');
  return b;
});
const controls=[
  ['clarity','투명도',100,'%','grainControls'],['iridescence','이색광',100,'%','grainControls'],
  ['bend','굴절',100,'%','grainControls'],['haze','흐림',100,'%','grainControls'],
  ['level','글자 위치',100,'%','grainControls'],
  ['grain','그레인',100,'%','grainControls'],['size','입자 크기',100,'%','grainControls'],
  ['rate','입자 속도',24,' fps','grainControls'],['detail','입체감',100,'%','sliders'],
  ['light','조명 각도',360,'°'],['contrast','대비',100,'%'],['angle','색 방향',360,'°']
];
const ranges=controls.map(([key,title,max,unit,parent='sliders'])=>{
  const label=document.createElement('label');
  const text=document.createElement('span'),i=document.createElement('input'),value=document.createElement('output');
  text.textContent=title;i.setAttribute('aria-label',title);i.type='range';i.min=key==='rate'?'1':'0';i.max=String(max);i.step=1;
  i.name=key;
  bindInput(i,()=>{state[key]=i.valueAsNumber;update();
    if(key==='rate'||key==='grain')animateGrain();});
  label.append(text,i,value);$(parent).appendChild(label);
  function update(){

    const v=state[key];i.value=v;
    value.textContent=v+unit;i.style.setProperty('--fill',100*(v-Number(i.min))/(max-Number(i.min))+'%');
    i.setAttribute('aria-valuetext',key==='rate'?'초당 '+v+'프레임':v+unit);
  }
  return update;
});
const tabs=[...$('tabs').querySelectorAll('button[aria-controls]')];
const target=b=>b.getAttribute('aria-controls');
const compact=matchMedia('(max-width:820px) and (orientation:portrait),(max-width:619px)');
compact.addEventListener?.('change',()=>{
  if(!compact.matches&&panel==='collection')syncTabs('palette');
});
function syncTabs(next=panel){
  const previous=panel;
  panel=next==='collection'&&!compact.matches?'palette':next;
  $('edit').dataset.panel=panel;
  tabs.forEach(b=>{
    const id=target(b),selected=id===panel;setActive(b,selected);
    $(id).classList.toggle('current',selected);
  });
  plateControls();
  if(previous!==panel)$('fields').scrollTop=0;
  if(document.activeElement===$('back')&&!past.length)tabs.find(b=>target(b)===panel).focus();
}
tabs.forEach(b=>{
  b.onclick=()=>{pause();syncTabs(target(b));};
  b.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    const shown=tabs.filter(x=>x.offsetWidth>0);
    const next=shown[(shown.indexOf(b)+(e.key==='ArrowLeft'?-1:1)+shown.length)%shown.length];
    next.focus();next.click();
  };
});
function refresh(next){
  syncTabs(next);
  animateGrain();
  $('sceneName').textContent=state.name;
  $('material').textContent=materials.get(state.kind).name;
  sceneButtons.forEach((b,i)=>setActive(b,state.id===i));
  lookButtons.forEach((b,kind)=>setActive(b,state.kind===kind));
  $('sets').style.setProperty('--row',(state.kind-6)*100/(looks.length-1)+'%');
  setButtons.forEach((b,i)=>setActive(b,eq(sets[i].colors,state.colors)));
  [mainWell,secondWell].forEach((l,i)=>{
    const hex=state.colors[1+i];
    l.firstChild.style.background=hex;
    if(l.lastChild.value!==hex)l.lastChild.value=hex;
    l.querySelector('code').textContent=hex.toUpperCase();
    l.title=l.querySelector('span').textContent+' '+hex.toUpperCase();
  });
  harmonyButtons.forEach((b,i)=>{
    const rule=harmonies[i];
    b.firstChild.style.background=gradient(pair(state.colors[1],rule).colors);
    setActive(b,rule.key===state.rule);
  });
  const linked=rules.get(state.rule);
  $('hint').textContent=linked?linked.tip:'두 색을 따로 고를 수 있어요.';
  setActive($('link'),!!linked);
  $('link').title=linked?'자동 맞춤 끄기':'자동 맞춤 켜기';
  ranges.forEach(update=>update());
  $('back').disabled=!past.length;
  clock();
}
$('reset').onclick=()=>{
  remember();const id=state.id;
  state=sequence[id]=clone(presets[id]);time=$('motion').value==='reel'?id*span:0;
  refresh();schedule();
};
$('link').onclick=()=>{
  if(state.rule==='manual'){
    selectRule(rules.get(state.lastRule)||harmonies[0]);
  }else{
    remember();state.lastRule=state.rule;state.rule='manual';refresh();schedule();
  }
};
$('flip').onclick=()=>{
  remember();
  Object.assign(state,pair(state.colors[2],null,state.colors[1]));
  refresh();schedule();
};
$('random').onclick=()=>{
  remember();
  const choices=sets.filter(s=>s.colors[1]!==state.colors[1]);
  const next=choices[Math.floor(Math.random()*choices.length)];
  const rule=harmonies[Math.floor(Math.random()*harmonies.length)];
  Object.assign(state,pair(next.colors[1],rule),{lastRule:rule.key});
  // Keep the chosen material, transparency, grain and camera for comparison.
  state.angle=40+Math.round(Math.random()*125);
  state.light=35+Math.round(Math.random()*115);
  refresh('palette');schedule();
};
$('back').onclick=undo;
const seeker=$('seek'),motion=$('motion');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const fixed=v=>v.toFixed(2).padStart(5,'0');
function clock(){
  const tick=Math.round(time*100);
  if(seeker.valueAsNumber!==tick)seeker.value=tick;
  $('now').textContent=fixed(tick/100);
  seeker.setAttribute('aria-valuetext',state.name+', '+(tick/100)+'초');
  seeker.style.setProperty('--fill',(100*tick/1200)+'%');
  $('ticks').hidden=motion.value!=='reel';
}
function seek(t){
  time=t;
  if(motion.value==='reel'){
    const i=Math.min(scenes.length-1,Math.floor((time+1e-7)/span));
    if(state.id!==i){state=sequence[i];refresh();return;}
  }
  clock();
}
function evaluated(){
  const u=time/duration*tau;
  if(motion.value==='turn')return {...state,yaw:state.yaw+u};
  if(motion.value==='wave')return {...state,flow:state.flow+3.14*(1-Math.cos(u)),light:state.light+38*Math.sin(u)};
  if(reduce.matches)return state;
  const wave=Math.sin(u), sweep=Math.sin(2*u);
  return {...state,yaw:state.yaw+.292*wave,pitch:state.pitch+.071*sweep,
    flow:state.flow+.82*sweep,light:state.light+28*sweep};
}
function play(on){
  playing=on;last=0;
  setActive($('play'),on);
  $('play').title=on?'일시 정지':'재생';$('play').setAttribute('aria-label',$('play').title);
  schedule();
}
function pause(){if(playing)play(false);}
function cameraReset(){
  stopOrbit();pause();Object.assign(state,home);
  time=motion.value==='reel'?state.id*span:0;
  clock();schedule();
}
$('play').onclick=()=>{stopOrbit();editing=null;play(!playing);};
seeker.onpointerdown=()=>{stopOrbit();pause();};
seeker.oninput=()=>{stopOrbit();pause();seek(seeker.valueAsNumber/100);schedule();};
motion.onchange=()=>{
  stopOrbit();pause();time=motion.value==='reel'?state.id*span:0;
  clock();schedule();
};
const plateButtons=[...document.querySelectorAll('#plates button')];
const sheets={type:typeSheet(),logo:null,white:null};
function visibleSheet(){
  return supportsSheet(state.kind)&&state.plate!=='white';
}
function decorate(view){
  return {...view,tick,sheet:supportsSheet(view.kind)?(view.plate==='photo'?view.photo:sheets[view.plate]):null};
}
function plateControls(){
  const glass=supportsSheet(state.kind),opal=state.kind===10;
  const material=opal?'오팔 레진':'유리';
  $('sheets').hidden=!glass;
  $('plates').setAttribute('aria-label',material+' 뒤 배경');
  plateButtons.forEach(b=>setActive(b,b.dataset.plate===state.plate));
  $('sheets').querySelector('[data-plate=photo]').title=state.plate==='photo'?'다른 사진 선택':'이 기기의 사진을 '+material+' 뒤에 넣기';
  const slot=panel==='adjust'?$('sheetsSlot'):$('glassSlot');
  if($('sheets').parentNode!==slot)slot.append($('sheets'));
  const toggleSlot=panel==='adjust'?$('fxHead'):$('link').parentNode;
  if($('live').parentNode!==toggleSlot){
    if(panel==='adjust')toggleSlot.append($('live'));
    else $('link').before($('live'));
  }
  const show=key=>document.querySelector('input[name="'+key+'"]').parentElement;
  show('clarity').hidden=!glass;
  show('iridescence').hidden=!opal;
  show('bend').hidden=!opal||!visibleSheet();
  show('haze').hidden=!visibleSheet();
  show('level').hidden=!visibleSheet()||state.plate==='photo';
  setActive($('live'),liveOn);
}
plateButtons.forEach(b=>b.onclick=()=>{
  const next=b.dataset.plate;
  if(next==='photo'){
    pause();$('picture').click();return;
  }
  if(next===state.plate)return;
  remember();state.plate=next;saveAlpha=null;refresh();schedule();
});
let readTicket=0;
$('picture').onchange=async e=>{
  const file=e.target.files?.[0];
  if(!file)return;
  e.target.value='';
  const ticket=++readTicket,scene=state;
  pause();stopOrbit();
  try{
    const decoded=await photoSheet(file);
    if(ticket!==readTicket||state!==scene||!supportsSheet(state.kind))return;
    remember();
    state.photo=decoded;state.plate='photo';saveAlpha=null;
    // Bound memory when trying different full-size photos in a single scene.
    const keep=new Set(sequence.map(x=>x.photo).filter(Boolean));
    for(let i=past.length-1;i>=0;i--){
      const images=past[i].sequence.map(x=>x.photo).filter(Boolean);
      images.forEach(photo=>keep.add(photo));
      if(keep.size>3){past.splice(0,i+1);break;}
    }
    refresh();schedule();
  }catch(err){toast(err.message);}
};
let liveOn=!reduce.matches,tick=0,ticker=0,exporting=false;
function animateGrain(){
  clearTimeout(ticker);
  if(!render||!liveOn||!state.grain||document.hidden||exporting||$('export').open)return;
  ticker=setTimeout(()=>{
    tick=(tick+1)%4096;
    schedule();animateGrain();
  },1000/state.rate);
}
function moveGrain(on){
  liveOn=on;setActive($('live'),on);
  animateGrain();schedule();
}
$('live').onclick=()=>moveGrain(!liveOn);
reduce.addEventListener?.('change',()=>{
  if(reduce.matches)moveGrain(false);
  pause();schedule();
});


$('home').onclick=cameraReset;
$('full').onclick=()=>{
  const on=app.classList.toggle('focus');setActive($('full'),on);
  $('full').setAttribute('aria-label',on?'편집으로 돌아가기':'크게 보기');
  $('full').title=$('full').getAttribute('aria-label');
  schedule();
};
window.addEventListener('keydown',e=>{
  if(!render||e.defaultPrevented||e.isComposing||$('export').open)return;
  if(e.code==='Space'&&(e.target===canvas||e.target===document.body)){
    e.preventDefault();if(!e.repeat)$('play').click();
  }
  if(e.key==='Escape'&&app.classList.contains('focus'))$('full').click();
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&past.length){e.preventDefault();undo();}
});
// Small material previews use the same two colours as the central artwork.
let sampleKey='',firstPreview=scenes[0];
function updateSamples(){
  if(playing||editing)return;
  // Older links still open the Iris reel. Its old thumbnail has been replaced by Jade.
  if(firstPreview!==presets[0]){
    firstPreview=presets[0];
    if(presets===legacyScenes)render(firstPreview,184,128,false);
    sceneButtons[0].firstElementChild.src=presets===legacyScenes?canvas.toDataURL('image/png'):still(0);
  }
  const signature=state.colors.join(',');
  if(sampleKey===signature)return;
  for(const {kind} of looks){
    render({...state,...home,kind,flow:0,detail:70},184,128,false);
    lookButtons.get(kind).firstElementChild.src=canvas.toDataURL('image/png');
  }
  sampleKey=signature;
}
function schedule(){
  if(!frame&&render&&!document.hidden)frame=requestAnimationFrame(draw);
}
function draw(now){
  frame=0;
  if(!render)return;
  const dt=last?Math.min(.22,(now-last)/1000):0;
  last=now;
  if(playing)seek((time+dt)%duration);
  updateSamples();
  const box=canvas.getBoundingClientRect();
  const ratio=Math.min(devicePixelRatio||1,2.75,Math.sqrt(2900000/(box.width*box.height)));
  if(box.width<1||box.height<1)return;
  render(decorate(evaluated()),Math.round(box.width*ratio),Math.round(box.height*ratio),false);
  if(playing)schedule();
}
stopOrbit=attachOrbit(canvas,{
  read:()=>state,change:obj=>{Object.assign(state,obj);schedule();},
  home:cameraReset,started:pause
});
new ResizeObserver(schedule).observe($('space'));
document.addEventListener('visibilitychange',()=>{last=0;animateGrain();schedule();});
function permalink(){
  const h=new URLSearchParams();
  h.set('r',state.kind);h.set('scene',state.id);h.set('first',presets[0].name);
  h.set('at',time.toFixed(5));h.set('play',motion.value);
  const savedColors=state.rule==='manual'?state.colors:state.colors.slice(1,3);
  h.set('colors',savedColors.map(x=>x.slice(1)).join('-'));
  h.set('harmony',state.rule);
  h.set('pair',state.lastRule);
  h.set('bg',(saveAlpha??!visibleSheet())?'clear':'ffffff');
  h.set('plate',state.plate==='photo'?'white':state.plate);
  h.set('live',liveOn?1:0);
  h.set('grainFrame',tick);
  for(const [key] of controls)h.set(key,state[key]);
  for(const k of ['yaw','pitch','zoom','flow'])h.set(k,+state[k].toFixed(4));
  return location.origin+location.pathname+'#'+h.toString();
}
function restore(){
  const h=new URLSearchParams(location.hash.slice(1));
  // A new link can still use any of the four previous materials.
  const first=h.get('first')||(h.has('r')&&Number(h.get('r'))!==10?'Iris':'Jade');
  presets=first==='Iris'?legacyScenes:scenes;
  const opening=sceneButtons[0];
  opening.title=opening.lastElementChild.textContent=presets[0].name;
  opening.setAttribute('aria-label',opening.title);
  sequence=presets.map(clone);state=sequence[0];time=0;motion.value='reel';
  saveAlpha=null;
  $('alpha').checked=true;
  liveOn=!reduce.matches&&h.get('live')!=='0';
  tick=0;
  if(!h.has('r'))return;
  const read=(key,lo,hi,def)=>{
    const raw=h.get(key),v=Number(raw);
    return raw?.trim()&&Number.isFinite(v)&&v>=lo&&v<=hi?v:def;
  };
  const id=Math.round(read('scene',0,scenes.length-1,0));
  state=sequence[id];
  if(h.has('scene')){
    if(['turn','wave'].includes(h.get('play')))motion.value=h.get('play');
    time=read('at',0,duration,motion.value==='reel'?id*span:0);
    if(motion.value==='reel'&&Math.min(scenes.length-1,Math.floor((time+1e-7)/span))!==id)time=id*span;
  }else motion.value='turn';
  tick=Math.round(read('grainFrame',0,4095,0));
  if(['white','type','logo'].includes(h.get('plate')))state.plate=h.get('plate');
  // Restore Frost links on their original plain white sheet.
  if(presets===legacyScenes&&!h.has('plate')&&h.has('scene')&&h.has('colors')){
    state.plate='white';
    liveOn=false;
  }
  const r=read('r',6,10,-1);
  state.kind=materials.has(r)?r:6;
  const colors=(h.get('colors')||'').toLowerCase().split('-').map(x=>'#'+x);
  const rule=rules.get(h.get('harmony'));
  if(colors.length===2&&colors.every(assertHex)){
    Object.assign(state,pair(colors[0],rule,colors[1]));
    state.lastRule=rule?.key||(rules.has(h.get('pair'))?h.get('pair'):state.lastRule);
  }else if(colors.length===4&&colors.every(assertHex)){
    // Legacy print links retain both outside stops until a colour is changed.
    state.colors=colors;state.rule='manual';
    if(rules.has(h.get('pair')))state.lastRule=h.get('pair');
  }
  if(['ffffff','clear'].includes(h.get('bg')))saveAlpha=h.get('bg')==='clear';
  $('alpha').checked=saveAlpha??!visibleSheet();
  for(const [key,,max] of controls){
    if(key==='detail'&&r===-1)continue;
    state[key]=Math.round(read(key,key==='rate'?1:0,max,state[key]));
  }
  state.yaw=read('yaw',-10000,10000,state.yaw);
  state.pitch=read('pitch',-1.52,1.52,state.pitch);
  state.zoom=read('zoom',.55,2.6,state.zoom);
  state.flow=read('flow',0,315,0);
}
$('copy').onclick=async()=>{
  const url=permalink();
  try{await navigator.clipboard.writeText(url);toast(state.plate==='photo'?'개인 사진을 제외한 설정 링크를 복사했어요.':'이 각도와 색을 담은 링크를 복사했어요.');}
  catch{window.prompt('이 링크를 복사하세요.',url);}
};
window.addEventListener('hashchange',()=>{
  stopOrbit();pause();
  editing=null;past.length=0;
  restore();refresh('palette');schedule();
});
let saving=0;
async function makePNG(){
  if(!render)return;
  stopOrbit();pause();toast('');
  exporting=true;animateGrain();
  const ticket=++saving;
  $('bgNote').textContent=visibleSheet()?'투명 배경으로 저장 (글자와 사진 제외)':'투명 배경';
  const transparent=$('alpha').checked;
  $('save').disabled=true;
  $('alpha').disabled=true;
  $('export').setAttribute('aria-busy','true');
  const dimension=2160;
  const fileName='duggubi-'+state.name.toLowerCase()+'-'+materials.get(state.kind).file+'.png';
  try{
    render(decorate(evaluated()),dimension,dimension,transparent);
    const data=new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    schedule();
    const blob=await data;
    if(ticket!==saving)return;
    if(!blob)throw Error('Empty canvas');
    const next=URL.createObjectURL(blob);
    const preview=new Image();preview.src=next;
    try{await preview.decode();}catch(err){URL.revokeObjectURL(next);throw err;}
    if(ticket!==saving){URL.revokeObjectURL(next);return;}
    if(objectURL)URL.revokeObjectURL(objectURL);
    objectURL=next;
    $('download').href=objectURL;$('download').download=fileName;
    $('result').src=objectURL;
    shareFile=new File([blob],fileName,{type:'image/png'});
    $('share').hidden=!(navigator.canShare?.({files:[shareFile]}));
    $('note').textContent='2,160 × 2,160 PNG'+(matchMedia('(pointer: coarse)').matches?' · 길게 눌러 사진에 저장하세요.':'');
    if(!$('export').open)$('export').showModal();
  }catch{
    if($('export').open)$('export').close();
    toast('저장할 수 없어요. 다시 시도해 주세요.');
  }finally{
    exporting=false;animateGrain();
    $('save').disabled=!render;$('alpha').disabled=false;
    $('export').setAttribute('aria-busy','false');schedule();
  }
}
$('save').onclick=()=>{
  $('alpha').checked=saveAlpha??!visibleSheet();
  makePNG();
};
$('alpha').onchange=()=>{saveAlpha=$('alpha').checked;makePNG();};
$('share').onclick=async()=>{
  try{await navigator.share({files:[shareFile]});}
  catch(e){if(e.name!=='AbortError')$('note').textContent='다운로드를 눌러 PNG 파일을 저장하세요.';}
};
$('close').onclick=()=>$('export').close();
$('export').onclose=()=>{saving++;if(objectURL)URL.revokeObjectURL(objectURL);objectURL=null;shareFile=null;animateGrain();$('save').focus({preventScroll:true});};
function unavailable(){
  render=null;clearTimeout(ticker);
  $('poster').hidden=false;
  $('save').disabled=true;
  canvas.setAttribute('aria-busy','false');
  $('loading').hidden=false;
  $('loading').innerHTML='심볼을 열지 못했어요. <button>다시 시도</button>';
  $('loading').querySelector('button').onclick=()=>location.reload();
  pause();$('edit').inert=true;$('back').disabled=true;$('random').disabled=true;
  for(const b of [$('play'),$('motion'),$('seek'),$('home'),$('full'),$('copy')])b.disabled=true;
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();unavailable();});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
restore();refresh('palette');
async function start(){
  const res=await fetch('duggubi.glb');
  if(!res.ok)throw Error('GLB '+res.status);
  const logo=document.querySelector('h1 img.name');
  await logo.decode();sheets.logo=typeSheet(logo);
  render=makeRenderer(canvas,await res.arrayBuffer());
  draw(performance.now());
  $('play').disabled=false;$('poster').hidden=true;$('loading').hidden=true;
  canvas.setAttribute('aria-busy','false');$('save').disabled=false;animateGrain();
}
start().catch(e=>{console.error(e);unavailable();});

