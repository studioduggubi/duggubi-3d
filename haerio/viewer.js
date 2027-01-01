function haerio(host,CAD,art,mini){
'use strict';
const $=s=>host.querySelector(s), $$=s=>[...host.querySelectorAll(s)], stage=$('.viewport'), canvas=$('.model'), overlay=$('.markers'),brush=overlay.getContext('2d');
const PI=Math.PI,Q=PI/2,D=PI/180,cl=(x,a=0,b=1)=>Math.min(b,Math.max(x,a)),ease=x=>(x=cl(x),x*x*(3-2*x)),tim=(v,a,b)=>ease((v-a)/(b-a));
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,f)=>[a[0]*f,a[1]*f,a[2]*f],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
const A=[1,0,0],B=[0,1,0],C=[0,0,1],O=[0,0,0],I=[A,B,C,O],rot=(m,[x,y,z])=>[m[0][0]*x+m[1][0]*y+m[2][0]*z,m[0][1]*x+m[1][1]*y+m[2][1]*z,m[0][2]*x+m[1][2]*y+m[2][2]*z],tr=(m,v)=>add(rot(m,v),m[3]);
function M(m,x=0,y=0,z=0){return [m[0],m[1],m[2],tr(m,[x,y,z])]}
function turn(m,axis,a,x=0,y=0,z=0){
 if(Math.abs(a)<1e-9)return m;
 let c=Math.cos(a),s=Math.sin(a),i=(axis+1)%3,j=(axis+2)%3,r=m.slice(),p=[x,y,z];
 r[i]=add(mul(m[i],c),mul(m[j],s));r[j]=add(mul(m[j],c),mul(m[i],-s));r[3]=sub(tr(m,p),rot(r,p));return r
}
const rx=(m,a,y=0,z=0)=>turn(m,0,a,0,y,z),ry=(m,a,x=0,z=0)=>turn(m,1,a,x,0,z),rz=(m,a)=>turn(m,2,a);
const P={ink:0x203538,pap:0x293c40,eps:0xf1f2e9,core:0xd4c19f,gold:0xc79a55,sea:0x97d6e2,deep:0x182444,ice:0xc3ecf4,green:0x16413e,sauce:0x163734,ch:0x638680,pack:0xf7eadd,edge:0x425151,fold:0xffb144,bond:0x6fb6a3,red:0xb04f3e};
if(mini){
 const dark=matchMedia('(prefers-color-scheme:dark)').matches;
 if(dark)Object.assign(P,{pap:0x435a5f,ink:0x365158,deep:0x354967,eps:0xe5e8e0,sea:0x8cc4d1,fold:0xffc169})
}
const kg=['R1','R2','R3','R4'],signs=[-1,1],faces=[],lines=[],labels=[],cache=new Map();
let st={casing:'upper',mode:'unbox',tone:'indigo',light:42,foil:true,wall:'four',tray:'T1',n:4,level:0,f:0,labels:true,crease:true,reinforce:true,az:15*D,el:37*D,zoom:1,dx:0,dy:0};
let dirty=false,job=null,rectW=0,rectH=0,ratio=1,scale=1,ox=0,oy=0,U,V,N,cbounds;
const opening=()=>st.mode==='unbox';
st.cooling='long';
const isStock=()=>st.cooling==='stock';
const perLayer=()=>isStock()?2:1;
const packSize=()=>isStock()?'220 × 150':'520 × 150';
const iceName=()=>isStock()?'기성팩':'긴 팩';
const gap=()=>72-17*st.n;
const iceAt=where=>where+' 아이스팩 '+perLayer()+'개';
function steps(){
 let cuts=['뚜껑 열기','상부 아이스팩 꺼내기','단열판 들어내기','소스 트레이 꺼내기','곁들임 꺼내기'];
 for(let j=0;j<st.n;j++)cuts.push(st.n===1?'장어 꺼내기':'장어 '+(j+1)+'팩째 꺼내기');
 return [...cuts,'검은 받침 들어내기','하부 아이스팩 꺼내기']
}
function openTitle(){
 const labels=['닫힌 상자',iceAt('상부'),'타공 단열판','장어와 곁들임','생강채와 명이나물','장어 진공팩'];
 for(let i=1;i<st.n;i++)labels.push('남은 장어 '+(st.n-i)+'팩');
 labels.push('장어 받침',iceAt('하부'),'개봉 완료');
 return labels[Math.round(st.f*(labels.length-1))]
}
function unbox(){
 const n=st.n,h=104-17*n,t=st.f*(7+n);
 shell(I,false);base(I);sides(I,1);partition(I);
 const bottom=M(I,-94);
 liner(bottom);absorbentPad(bottom);
 function lift(i,draw,vertical=1){
  if(t>=i+1-1e-6)return;
  const f=cl(t-i);
  if(!f){draw(I);return}
  const a=tim(f,0,.62),b=tim(f,.38,1);
  const v=add([0,0,vertical*155*a],mul(V,b*(1180+rectH/Math.max(.1,scale))));
  const b1=add(v,mul(U,(i===3||i===4?1:-1)*86*b));
  draw(rz(M(I,...b1),.115*b));
 }
 lift(6+n,m=>ice(M(m,-94,0,19+film)));
 lift(5+n,m=>support(M(m,-94,0,18+h-.5),n,1));
 for(let i=0;i<n;i++)lift(4+n-i,m=>item(M(m,-94,0,18+h+17*i)));
 lift(4,m=>{let a=M(m,283,0,0);tray(M(a,0,0,18.5),'T1',1);box(a,0,0,41,161,188,43,P.sauce,{texture:'tubs'})});
 lift(3,m=>{let a=M(m,283,-32,0);tray(M(a,0,0,64.5),'T2',1);box(a,0,0,93,175,125,56,P.sauce,{texture:'sauces'})});
 lift(2,m=>{
  piece(M(m,0,0,137.5),CAD.U1.panel[0],15,P.eps,{eps:true,line:0x8c9e9f});
  stops(M(m,-94,0,145),true);
  piece(M(m,0,0,158.5),CAD.U2.panel[0],27,P.eps,{eps:true,line:0x8c9e9f})
 });
 lift(1,m=>ice(M(m,-94,0,145)));
 lift(0,m=>shell(m,true),1.06)
}
function advance(step){
 autoReverse=false;
 const count=steps().length,at=st.f*count;
 let dest=step>0?Math.floor(at+.0001)+1:Math.ceil(at-.0001)-1;
 go(cl(dest,0,count)/count,true)
}
let lamp=false,lastLight=0,phase=0,lockedCamera=false,autoReverse=false;
let viewing=false,viewName='home';
function beam(){
 const slope=.082+.11*Math.sin(st.az*.94);
 const x=-.085+1.17*st.light/100 + .49*(N[0]-.17)+.31*(N[2]-.60);
 const offset=2.3*(N[0]+N[2])+.035*st.light;
 return [x,slope,offset,st.foil?1:0]
}
function tintCPU(key,s,o,pix,p,x,y,b){
 const front=key.includes('front')||key.includes('river'),white=key.startsWith('ivory');
 let r=s.data[o],g=s.data[o+1],l=s.data[o+2],u=x/s.width,v=y/s.height,mask=cachePic.foil;
 let lit=cl(((r+g+l)/3-34)/79),coverage=0;
 if(front)coverage=white?cl((l-r+13)/36)*.7:lit*.8;
 else if(mask){
  let idx=4*(Math.floor(v*mask.height)*mask.width+Math.floor(u*mask.width));
  coverage=(1-mask.data[idx]/255)*(white?lit:1)
 }
 if(coverage<.004||!b[3])return;
 let d=u+(v-.5)*b[1]-b[0],k=23*d+b[2]+Math.sin(8*v+6*u);
 let power=coverage*(.085+.64*Math.exp(-d*d*47)+.26*Math.exp(-Math.pow(Math.abs(d)-.43,2)*73));
 if(white)power*=.88;
 for(let ch=0;ch<3;ch++){
  let dest=187+68*Math.cos(k-ch*2.094)+23*Math.exp(-d*d*910);
  pix[p+ch]=s.data[o+ch]*(1-power)+dest*power
 }
}

// Keep lettering in the right orientation when the display wraps around the short sides.
const panels={
 "Brand": [
  0.0967741935483871,
  0.7668393782383419,
  0.9032258064516129,
  0.883419689119171
 ],
 "Maker": [
  0.0967741935483871,
  0.883419689119171,
  0.9032258064516129,
  1
 ],
 "Seal": [
  0.783,
  0.256,
  0.215,
  0.519
 ],
 "Story": [
  0.783,
  0.519,
  0.215,
  0.782
 ]
};
function outerWall(frame,side,upper) {
 const long=side==='front'||side==='back', width=long?788:232;
 const line=st.tone==='ivory'?0xb59c73:0x354569;
 const job=side==='front'?(upper?'Brand':'Maker'):side==='back'?(upper?'Seal':'Story'):'';
 const [u0,u1]={front:[0,1],right:[1,.783],back:[.783,.215],left:[.215,0]}[side];
 const [v0,v1]=upper?[.256,.519]:[.519,.782];
 const crop=job?panels[job]:[u0,v0,u1,v1];
 box(frame,0,0,0,width,86,2,P.deep,{texture:'river'+job,line,under:0x25354a,print:crop});
}
function casePanels(f){
 const upper=st.casing==='upper',base=M(I,0,0,0),p=tim(f,0,1),rise=Q*p,spread=9*(1-p);
 const top=upper?base:rx(base,PI);
 box(top,0,0,0,788,236,2,P.deep,{line:st.tone==='ivory'?0xb59c73:0x455171,texture:upper?'lid':null,under:0x314151});
 for(let s of signs){
  let l=rx(M(top,0,s*(118+spread-p),-p),-s*rise),b=ry(M(top,s*(394+spread-p),0,-p),s*rise);
  l=M(l,0,s*43,0);b=M(b,s*43,0,0);
  const t=upper?s:-s;
  outerWall(rz(l,t<0?0:PI),t<0?'front':'back',upper);
  outerWall(rz(b,t*Q),s<0?'left':'right',upper);
  if(s===1)tag(l,-220,0,0,'B2  긴 겉벽',-1);
  if(s===1)tag(b,0,0,0,'B3  짧은 겉벽',1);
 }
 tag(base,-175,0,0,'B1  '+(upper?'뚜껑판':'바닥판'),-1)
}
function shell(m,lid,spread=0){
 const z=lid?175:1,mid=lid?131:45;
 box(m,0,0,z,788,236,2,P.deep,{line:0x615e65,texture:lid?'lid':null,under:lid?0x1c2a3b:P.deep});
 for(let i of signs){
  let v=M(m,0,i*(117+spread),mid),w=M(m,i*(393+spread),0,mid);
  outerWall(rx(rz(v,i<0?0:PI),Q),i<0?'front':'back',lid);
  outerWall(rx(rz(w,i*Q),Q),i<0?'left':'right',lid)
 }
}

const plane=-42;
function cut(m,mesh,h,c,opt){
 const [points,tris,rings]=mesh;
 if(Math.abs(m[2][0])>.99){
  if(m[3][0]+h/2<plane)return;
  return solid(m,mesh,h,c,opt)
 }
 let X=points.map(([x,y])=>m[0][0]*x+m[1][0]*y+m[3][0]-plane);
 if(Math.min(...X)>=0)return solid(m,mesh,h,c,opt);
 if(Math.max(...X)<=0)return;
 const edge=(a,b)=>{
  const u=X[a]/(X[a]-X[b]),r=points[a],s=points[b];
  return [r[0]+u*(s[0]-r[0]),r[1]+u*(s[1]-r[1])]
 };
 let seg=[],index=new Map(),newPts=[],newTris=[];
 const id=p=>{let key=p[0].toFixed(7)+'#'+p[1].toFixed(7);if(!index.has(key)){index.set(key,newPts.length);newPts.push(p)}return index.get(key)};
 function clip(path){
  let out=[];
  for(let j=0;j<path.length;j++){
   let a=path[j],b=path[(j+1)%path.length];
   if(X[a]>=0)out.push(id(points[a]));
   if((X[a]>=0)!==(X[b]>=0))out.push(id(edge(a,b)))
  }
  return out
 }
 let loops=[],ends=[];
 for(let ring of rings){
  let q=clip(ring);
  for(let i=0;i<q.length;i++){
   let a=q[i],b=q[(i+1)%q.length];
   const on=id=>Math.abs(m[0][0]*newPts[id][0]+m[1][0]*newPts[id][1]+m[3][0]-plane)<1e-5;
   if(on(a)&&on(b))ends.push(a,b);else loops.push([a,b]);
  }
 }
 ends.sort((a,b)=>newPts[a][Math.abs(m[0][0])>.8?1:0]-newPts[b][Math.abs(m[0][0])>.8?1:0]);
 for(let i=0;i<ends.length;i+=2)loops.push([ends[i],ends[i+1]]);
 for(let t of tris){let q=clip(t);for(let i=1;i+1<q.length;i++)newTris.push([q[0],q[i],q[i+1]])}
 solid(m,[newPts,newTris,loops],h,c,{...opt,side:opt.eps?0xedeadf:opt.side||c});
}
function piece(m,mesh,h,c,opt={}){
 if(st.mode==='all'&&st.level===5)cut(m,mesh,h,c,opt);
 else solid(m,mesh,h,c,opt)
}

function solid(m,mesh,h,clr,opt={}){
 const [points,tris,rings]=mesh,H=h*.5;
 const top=points.map(p=>tr(m,[p[0],p[1],H])),bot=points.map(p=>tr(m,[p[0],p[1],-H]));
 let up=dot(m[2],N)>=0;
 const side=opt.side||clr,ink=opt.texture&&up?opt.texture:null;
 let uvs=points;
 if(ink&&opt.print){
  const [l,t,r,b]=opt.print,[w,d]=opt.uv;
  uvs=points.map(([x,y])=>[x*(r-l)+w*(l+r-1)*.5,y*(b-t)+d*(1-b-t)*.5]);
 }
 faces.push([up?top:bot,tris,m[2],up?clr:opt.under||clr,ink,opt.eps,uvs,opt.uv]);
 for(const ring of rings){
  for(let j=0;j<(ring.length===2?1:ring.length);j++){
   const a=ring[j],b=ring[(j+1)%ring.length],l=sub(top[b],top[a]),normal=cross(l,m[2]),len=Math.hypot(...normal);
   if(len<.00001)continue;
   faces.push([[bot[a],bot[b],top[b],top[a]],quad,mul(normal,1/len),side,null,opt.eps,null,null]);
   if(opt.line){
    let edge=up?top:bot;
    lines.push([edge[a],edge[b],opt.line]);
   }
  }
 }
}
const quad=[[0,1,2],[2,3,0]];
function plate(w,h){
 let key=w+'x'+h,p=cache.get(key);if(!p){p=[[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]],quad,[[0,1,2,3]]];cache.set(key,p)}return p
}
function box(m,x,y,z,w,d,h,c,opt={}){if(opt.texture)opt.uv=[w,d];piece(M(m,x,y,z),plate(w,d),h,c,opt)}
function tag(m,x,y,z,name,s=1,col){labels.push([tr(m,[x,y,z]),name,s,col])}
function stripe(m,x,y,X,Y,t,c=P.fold,th=1.2){
 let length=Math.hypot(X-x,Y-y),n=Math.max(1,Math.round(length/9)),k=rz(M(m,x,y,t),Math.atan2(Y-y,X-x));
 for(let j=0;j<n;j++)box(k,(j+.5)*length/n,0,0,length/n*.62,th,.055,c);
}
function panel(m,id,i,detail){
 let data=CAD[id];piece(m,data.panel[i],1,P.pap,{under:P.ink,side:P.core,line:detail?0x63706d:0x435556});
 if(detail&&st.crease)for(let [x,y,a,b]of data.bond[i]){
  let k=id[0]==='T'||id[0]==='R'?-1:1;
  if(id[0]==='R')k=1;
  box(m,(x+a)/2,(y+b)/2,k*.54,a-x,b-y,.06,P.bond)
 }
}
function wall(m,kind,f,detail=false,single=false){
 const wide=kind==='W1',w=wide?780:195;
 let a=tim(f,.23,.63)*Q,b=tim(f,.54,1)*Q;
 let bridge=rx(m,a),inner=rx(bridge,b,16);
 panel(m,kind,0,detail);panel(bridge,kind,1,detail);panel(inner,kind,2,detail);
 let q=tim(f,0,.24),ep=M(m,0,-64.0+(single?-151:285)*(1-q),8+34*Math.sin(PI*q));
 box(ep,0,0,0,w,127,15,P.eps,{eps:true,line:0x9daaa9});
 if(detail&&st.crease){
  for(let z of [-.545,.545]){
   stripe(bridge,-w/2,0,w/2,0,z,P.fold,2.3);
   stripe(bridge,-w/2,16,w/2,16,z,P.fold,2.3)
  }
 }
 return [m,bridge,inner,ep]
}
function sides(base,f,apart=0,show=false){
 let erect=tim(f,.68,1),fold=tim(f,0,.71);
 for(let s of signs){
  let a=rz(M(base,0,s*(114.5+apart),2+.5*Math.cos(erect*Q)),s>0?0:PI);
  let b=rz(M(base,s*(390.5+apart),0,2+.5*Math.cos(erect*Q)),s>0?-Q:Q);
  let e=wall(M(rx(a,erect*Q),0,127.5,0),'W1',fold,show);
  let g=wall(M(rx(b,erect*Q),0,127.5,0),'W2',fold,show);
  if(show&&s===1){
    tag(e[1],-234,7,0,'W1  긴 벽',-1);
    tag(g[0],0,-70,0,'W2  짧은 벽',1);
    if(f<.47)tag(e[3],166,0,7.5,'EPS  15 mm',1);
  }
 }
}
function support(m,n,f,detail=false){
 const id=kg[n-1],d=103-17*n,wx=278.5,hy=96.5;
 const mark=(m,x,y,u,v)=>{if(detail&&st.crease)for(let z of [-.55,.55])stripe(m,x,y,u,v,z,P.fold,1.3)};
 const a=tim(f,.40,.81)*Q,b=tim(f,.12,.53)*Q,c=tim(f,.72,1)*Q,e=tim(f,0,.34)*Q;
 panel(m,id,0,detail);
 if(!detail||st.reinforce){
  piece(M(m,0,0,-3),CAD.K.panel[0],5,0x735f4a,{under:0xbba986,side:0xa49278,line:0x84775e});
  for(let s of signs)box(m,0,s*92.5,3,542,9,5,0x446560,{line:0x77908b});
 }
 for(let j=0;j<2;j++){
  let s=signs[j],u=rx(m,-s*a,s*hy),v=rx(u,-s*c,s*(hy+d));
  panel(u,id,1+2*j,detail);panel(v,id,2+2*j,detail);
  mark(m,-wx,s*hy,wx,s*hy);mark(u,1-wx,s*(hy+d),wx-1,s*(hy+d));
  let w=ry(m,s*b,s*wx),z=ry(w,s*c,s*(wx+d));
  panel(w,id,5+j*4,detail);panel(z,id,6+j*4,detail);
  mark(m,s*wx,-hy,s*wx,hy);mark(w,s*(wx+d),1-hy,s*(wx+d),hy-1);
  for(let k=0;k<2;k++){
   let t=signs[k],ear=M(rx(w,-t*e,t*hy),0,0,-.01);
   ear[3]=add(ear[3],mul(w[1],-t*1.03*Math.sin(e)));
   panel(ear,id,7+j*4+k,detail);mark(w,s*(wx+8),t*hy,s*(wx+d-3),t*hy)
  }
  if(detail&&j===1){
    tag(w,wx+d*.48,0,0,'옆다리  '+d+' mm',1);
    tag(v,-188,hy+d+8,0,'접는 발  15.5',-1);
  }
 }
 if(detail){
  if(st.reinforce)tag(m,126,30,-5.5,'K  보강판  5',1);
  tag(m,-32,0,0,'인출구  70 × 18',-1);
 }
}
function tray(m,id,f,detail=false){
 let lower=id==='T1',wx=88.5,hy=lower?95.5:63.5,d=lower?45.5:57.5;
 let e=tim(f,0,.38)*Q,a=tim(f,.15,.6)*Q,b=tim(f,.51,1)*Q;
 let mark=(u,x,y,X,Y)=>{if(detail&&st.crease)for(let z of [-.54,.54])stripe(u,x,y,X,Y,z,P.fold,1.35)};
 panel(m,id,0,detail);
 for(let j=0;j<2;j++){
  let s=signs[j],u=rx(m,s*a,s*hy),v=ry(m,-s*b,s*wx);
  panel(u,id,1+j*3,detail);panel(v,id,7+j,detail);
  mark(m,-wx,s*hy,wx,s*hy);mark(m,s*wx,-hy,s*wx,hy);
  for(let k=0;k<2;k++){
   let r=signs[k],ear=ry(u,-r*e,r*wx);ear[3]=add(ear[3],mul(u[0],-r*1.03*Math.sin(e)));
   panel(ear,id,2+j*3+k,detail);mark(u,r*wx,s*(hy+2),r*wx,s*(hy+d))
  }
  if(lower&&(!detail||st.reinforce)){
   box(v,s*(wx+23),0,4,45,154,7,0x476566,{line:0x688887});
   box(v,s*(wx+49.5),40,4,8,12,7,P.gold);
   if(detail&&s===1){tag(v,s*(wx+49.5),40,7,'T4  고정 턱',1);tag(v,s*(wx+25),-40,7,'T3  지지대',1)}
  }
  if(detail&&j===0)tag(u,-50,-hy-d*.6,.5,'높이  '+(d+.5)+' mm',-1);
  if(detail&&j===1&&f<.67)tag(ry(u,-e,wx),wx+8,hy+14,0,'접착 날개',1)
 }
 if(detail)tag(m,-53,22,.5,id+(lower?'  아래 칸':'  윗칸'),-1)
}
// Nominal film gauge for visualization. The upturned rim clears the 526 × 162 opening.
const film=.1;
function liner(m){
 const c=0x327e79;
 box(m,0,0,18+film/2,525,161,film,c);
 for(const s of signs){
  box(m,0,s*(80.5-film/2),22+film,525,film,8,c);
  box(m,s*(262.5-film/2),0,22+film,film,161-2*film,8,c);
 }
}
function stops(m,upper){
 if(!isStock())return;
 const h=upper?20:13,c=upper?0xb3c9c4:0x324c4e;
 // Split the middle stop clear of the air slots at |y| = 27…43 and the finger hole.
 for(const s of signs){
   box(m,s*249,0,h/2,22,122,h,c,{side:upper?0x778f8d:P.ink});
   box(m,0,s*58,h/2,22,22,h,c,{side:upper?0x778f8d:P.ink});
 }
}
function absorbentPad(m){
 box(m,0,0,18.5+film,524,160,1,P.pap);
 stops(M(m,0,0,19+film),false)
}
// Shift each rounded end inwards without shrinking the seals or changing the radii.
const shorter=([points,tris,rings])=>[points.map(([x,y])=>[x-Math.sign(x)*150,y]),tris,rings];
const shortOuter=shorter(CAD.ox),shortInner=shorter(CAD.ix);
function ice(m){
 const split=isStock(),flange=split?shortOuter:CAD.ox,core=split?shortInner:CAD.ix;
 for(const x of split?[-125,125]:[0]){
  const a=M(m,x);
  piece(M(a,0,0,12.5),flange,2,P.ice,{side:0x599aa9,line:0x69afba});
  piece(M(a,0,0,12.45),core,24.9,P.sea,{under:P.ice,side:0x78bcc7,line:0x639ead});
  for(let s of signs)box(a,s*(split?92:240),0,24.94,1.3,115,.08,0x78b0c3);
  box(a,0,0,24.95,136,25,.1,P.sea,{texture:'ice'})
 }
}
function item(m){
 piece(M(m,0,0,8.3),CAD.rx,1.2,P.pack,{side:0xc7b29c,line:0xae9c89});
 piece(M(m,0,0,8.5),CAD.fx,17,P.pack,{side:0xe3c8b4,line:0xbdaa98});
 box(m,0,0,16.985,550,170,.034,P.pack,{texture:'pack'});
 box(m,-222,0,8.5,48,158.5,16.99,P.green)
}

function base(m,extra=0){
 piece(M(m,0,0,9.5),CAD.E3.panel[0],15,P.eps,{eps:true,line:0x9ea9a3});
 piece(M(m,0,0,17.5+extra),CAD.W3.panel[0],1,P.pap,{line:0x516062})
}
function partition(m){
 let v=rx(rz(M(m,189,0,74),Q),-Q);
 for(let j of CAD.D.panel)piece(v,j,6,P.pap,{side:0x5e7871,line:0x6e807c})
}
function assembly(){
 let p=st.f,k=st.level,n=st.n,h=104-17*n;
 let lift=(z,x=0,y=0)=>M(I,x,y,z*p);
 shell(I,false);
 if(k===3){
  // Isolate the floor so the walls do not obscure the water barrier on a phone.
  base(lift(176),96*p);
  const barrier=lift(362,-94),pad=lift(446,-94),packs=lift(549,-94);
  liner(barrier);absorbentPad(pad);ice(M(packs,0,0,19+film));
  tag(packs,-128,0,44,iceAt('하부'),-1);
  if(p>.16){
   tag(pad,163,0,19,'흡수패드',1);
   tag(barrier,-183,-80,25,'방수 필름',-1);
   tag(lift(272),253,0,18,'검은 방습판',1);
   tag(lift(176),-263,-60,15,'스티로폼 15 mm',-1);
   tag(I,286,-117,55,'겉상자',1)
  }
  return
 }
 base(lift(87),22*p);
 const spread=45*tim(p,.795,1);
 sides(lift(109),1,spread);
 partition(lift(147));
 if(p>.32||k>=3){
  tag(I,295,-117,56,'하부 상자',1);
  tag(lift(109),-300,-112-spread,104,'W1  단열벽',-1)
 }
 if(k===4){
   tag(lift(147),189,0,118,'D  분리벽',1);
   tag(lift(87),-140,-92,12,'E3  바닥 단열재',-1);
   return
 }
 let under=lift(284,-94);
 liner(lift(218,-94));absorbentPad(lift(252,-94));
 ice(M(under,0,0,19+film));
 if(p>.35)tag(under,-155,0,44,iceAt('하부'),-1);
 const seat=lift(389,-94);
 support(M(seat,0,0,18+h-.5),n,1);
 if(k===2||p>.34)tag(seat,-105,-76,18+h,'R'+n+'  검은 받침',-1);
 const tubs=lift(389,283),sauce=lift(520,283,-32);
 tray(M(tubs,0,0,18.5),'T1',1);
 box(tubs,0,0,41,161,188,43,P.sauce,{texture:'tubs'});
 if(p>.32||k===2)tag(tubs,80,50,56,'T1  곁들임',1);
 if(k===2)return;
 tray(M(sauce,0,0,64.5),'T2',1);
 box(sauce,0,0,93,175,125,56,P.sauce,{texture:'sauces'});
 if(p>.32||k===1)tag(sauce,80,-28,119,'T2  소스',1);
 let eel=lift(520,-94);
 for(let j=0;j<n;j++)item(M(eel,0,0,18+h+j*(17+4*p)));
 if(k===1||p>.32)tag(eel,-205,-26,122+4*p*(n-1),'장어  '+n+'팩',-1);
 if(k===1)return;
 let cover=lift(635),ring=lift(680),top=lift(727,-94),lid=lift(895);
 piece(M(cover,0,0,137.5),CAD.U1.panel[0],15,P.eps,{eps:true,line:0x8c9e9f});
 stops(M(cover,-94,0,145),true);
 piece(M(ring,0,0,158.5),CAD.U2.panel[0],27,P.eps,{eps:true,line:0x8c9e9f});
 ice(M(top,0,0,145));
 shell(lid,true);
 if(p>.28){
  tag(cover,350,-97,145,'U1  타공판',1);
  tag(top,-205,0,167,iceAt('상부'),-1);
  tag(lid,340,-117,158,'뚜껑',1)
 }
}
function build(){
 P.deep=st.tone==='ivory'?0xeee0ca:0x182444;
 if(opening()){unbox();return}
 let f=st.f;
 if(st.mode==='shell')casePanels(f);
 if(st.mode==='all'){
  assembly();
  if(st.level===5){
   labels.length=0;
   const p=st.f,h=104-17*st.n;
   tag(I,plane,107,74+109*p,'벽 속 EPS 15',-1);
   tag(I,plane,-28,31+284*p,'바닥 냉매',1);
   tag(I,plane,59,15+h+389*p,'받침  '+h, -1);
   tag(I,plane,-45,122-8.5*st.n+520*p,'장어  '+st.n+'팩',1);
   tag(I,plane,8,157+727*p,'상부 냉매',-1);
   tag(I,plane,-40,10+87*p,'바닥 EPS 15',1);
  }
 }
 if(st.mode==='wall'){
  if(st.wall==='four'){
   base(I);sides(I,f,0,true);
   tag(I,-240,-54,18,'W3  바닥판',-1)
  }else{
   let w=st.wall==='W1'?780:195,[m,b,i,e]=wall(I,st.wall,f,true,true);
   tag(m,-w/2-(w===195?13:0),-67,0,w===195?'끝 날개  17.5':'바깥 종이  1',-1);
   tag(b,w*.34,9,0,'윗단  16',1);
   tag(i,-w*.35,102,.5,'안쪽 종이  1',-1);
   tag(e,w*.5,-12,0,'스티로폼  15',1)
  }
 }
 if(st.mode==='stand')support(rx(I,PI),st.n,f,true);
 if(st.mode==='tray')tray(I,st.tray,f,true);
}
const gpu=canvas.getContext('webgl2',{antialias:true,alpha:true,preserveDrawingBuffer:true,premultipliedAlpha:false});
let software,tex={},shader,buf,gltex={},cachePic={},bgLabel='#f2f1ed',fgLabel='#24303e',hair='#73868a';
if(gpu){
 let g=gpu;
 shader=g.createProgram();
 function addshader(type,source){
  let v=g.createShader(type);g.shaderSource(v,source);g.compileShader(v);
  if(!g.getShaderParameter(v,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(v));
  g.attachShader(shader,v)
 }
 addshader(g.VERTEX_SHADER,`#version 300 es
 in vec3 pos;in vec3 tone;in vec2 uv;in float mask;
 out vec3 v;out vec2 t;out float eps;
 void main(){gl_Position=vec4(pos,1.0);v=tone;t=uv;eps=mask;}`);
 addshader(g.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 in vec3 v;in vec2 t;in float eps;uniform sampler2D art;uniform int painted;out vec4 finalCol;
 uniform sampler2D nacre;
 uniform sampler2D stamp;
 uniform vec4 gate;
 uniform int hasType;
 uniform vec4 beam;
 uniform float pearl;
 float sq(float x){return x*x;}
 vec3 finish(vec3 c,vec2 uv,bool side){
  float l=dot(c,vec3(.25,.55,.2));
  float mark=1.-texture(nacre,uv).r;
  float ivory=smoothstep(.17,.53,l);
  float wave=smoothstep(-.02,.135,c.b-c.r)*smoothstep(.33,.48,uv.y);
  float area=side?mix(smoothstep(.15,.48,l)*.81,wave*.75,pearl):mix(mark,ivory*max(mark,wave*.48),pearl);
  float sampleX=uv.x+(uv.y-.5)*beam.y-beam.x;
  float f=sampleX+.018*sin(uv.x*13.+uv.y*6.)+.006*sin(33.*uv.y-uv.x*15.);
  float bright=exp(-sq(f)*42.);
  float rim=exp(-sq(abs(f)-.43)*72.);
  float line=exp(-sq(f)*740.);
  float angle=f*24.+beam.z+1.03*sin(7.5*uv.x+6.*uv.y)+.38*cos(uv.y*21.-uv.x*8.);
  vec3 rainbow=.7+.3*cos(angle-vec3(.0,2.094,4.189));
  vec3 silk=mix(rainbow,vec3(1.,.99,.91),.48*line);
  float w=area*beam.w*(.085+.66*bright+.27*rim);
  vec3 shell=clamp(silk*(.85+.15*l)+.17*line,.0,1.);
  return mix(c,shell,w*mix(1.,.88,pearl));
 }

 void main(){
  vec3 c=v;
  if(painted>0){vec4 col=texture(art,t);c=mix(c,col.rgb,col.a);if(painted>1)c=finish(c,t,painted==3);}
  else if(eps>0.5){
   vec2 u=gl_FragCoord.xy;
   float seed=fract(52.982*fract(dot(u,vec2(0.0671,0.00584))));
   c+=0.045*(seed-.5);
  }
  if(hasType==1){
   vec2 q=(t-gate.xy)/gate.zw;
   vec4 printLayer=texture(stamp,clamp(q,0.,1.));
   c=c*(1.-printLayer.a)+printLayer.rgb;
  }
  finalCol=vec4(c,1.);
 }`);
 g.linkProgram(shader);if(!g.getProgramParameter(shader,g.LINK_STATUS))throw Error('link');
 g.useProgram(shader);buf=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,buf);
 for(let [name,n,i] of [['pos',3,0],['tone',3,3],['uv',2,6],['mask',1,8]]){
  let j=g.getAttribLocation(shader,name);g.enableVertexAttribArray(j);g.vertexAttribPointer(j,n,g.FLOAT,false,36,i*4)
 }
 g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.clearColor(0,0,0,0)
}else software=canvas.getContext('2d');
function upload(key,img){
 tex[key]=img;
 if(gpu){
  let g=gpu,p=gltex[key]=g.createTexture();g.bindTexture(g.TEXTURE_2D,p);
  const overlay=key.includes("ink");
  if(overlay)g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,img);
  if(overlay)g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
  for(let t of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,t,g.CLAMP_TO_EDGE);
  const an=g.getExtension('EXT_texture_filter_anisotropic');
  if(an)g.texParameterf(g.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,g.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  g.generateMipmap(g.TEXTURE_2D)
 }else{
  let q=document.createElement('canvas');q.width=img.width;q.height=img.height;let ctx=q.getContext('2d');ctx.drawImage(img,0,0);
  cachePic[key]=ctx.getImageData(0,0,q.width,q.height)
 }
 request()
}
function printTex(key,w,h,base,fg,lines){
 const q=document.createElement('canvas');q.width=w;q.height=h;let pen=q.getContext('2d');
 pen.fillStyle=base;pen.fillRect(0,0,w,h);pen.textAlign='center';pen.fillStyle=fg;
 for(let [s,y,px]of lines){pen.font='600 '+px+'px "AppleMyungjo", "Batang", serif';pen.fillText(s,w/2,y)}
 upload(key,q)
}
printTex('ice',700,130,'#97d6e2','#245864',[['H A E R I O     /     I C E',82,44]]);
if(!art.lid){
 printTex('lid',1576,472,'#182444','#f4e5c7',[['섬진강  일품장어',245,108],['해 리 오      H A E R I O',339,38]]);
 printTex('front',1576,172,'#182444','#e8d6b4',[['H A E R I O',106,47]]);
 printTex('pack',1100,340,'#f7eadd','#886249',[['장어  진공팩',201,70]]);
 printTex('tubs',322,376,'#7e947a','#fcf4ca',[['생강채   명이나물',51,23]]);
 printTex('sauces',352,252,'#18483e','#fcf4ca',[['소스 · 천일염',139,40]])
}
for(let key of Object.keys(art)){
 const img=new Image();img.onload=()=>upload(key,img);
 img.onerror=()=>{let n=$('[data-fail]');n.hidden=false;n.textContent='일부 이미지를 불러오지 못했어요. 페이지를 새로고침해 주세요.'};
 img.src=art[key]
}
function viewElevation(){
 if(lockedCamera)return st.el;
 if(opening())return st.el+tim(st.f*steps().length,0,.97)*20*D;
 if(st.mode==='all'&&st.level===3)return st.el+(1-tim(st.f,0,.82))*41*D;
 return st.el
}
function lockView(){st.el=viewElevation();lockedCamera=true;viewName=''}
function calc(){
 let a=st.az,b=viewElevation();U=[Math.cos(a),Math.sin(a),0];V=[-Math.sin(a)*Math.sin(b),Math.cos(a)*Math.sin(b),Math.cos(b)];N=cross(U,V);
 faces.length=lines.length=labels.length=0;build();
 let x0=1e7,x1=-1e7,y0=1e7,y1=-1e7;
 for(const [p] of faces)for(let i of p){
  let x=dot(i,U),y=dot(i,V);
  if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y
 }
 if(opening()){
   x0=y0=1e7;x1=y1=-1e7;
   for(let i of signs)for(let j of signs)for(let z of [0,176]){
    let p=[394*i,118*j,z],x=dot(p,U),y=dot(p,V);
    x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
   }
 }
 const margin=opening()?(viewing?12:Math.max(16,.065*rectW)):st.labels&&rectW>=550?(mini?92:123):(rectW>540?40:13),vspace=mini?14:15;
 scale=Math.min((rectW-2*margin)/(x1-x0),(rectH-2*vspace)/(y1-y0))*st.zoom;
 // Leave a graspable part of the model on screen as the silhouette changes.
 const maxX=Math.max(0,(rectW+(x1-x0)*scale)/2-64),maxY=Math.max(0,(rectH+(y1-y0)*scale)/2-64);
 st.dx=cl(st.dx,-maxX,maxX);st.dy=cl(st.dy,-maxY,maxY);
 ox=rectW/2-(x1+x0)*scale/2+st.dx;oy=rectH/2+(y1+y0)*scale/2+st.dy;
 cbounds=[ox+x0*scale,oy-y1*scale,ox+x1*scale,oy-y0*scale];
}
function project(p){return [ox+dot(p,U)*scale,oy-dot(p,V)*scale,dot(p,N)]}
function paintSpec(k){
 const suffix=k.split('river')[1];
 if(!suffix||!panels[suffix])return {material:k};
 const [u,v,u1,v1]=panels[suffix],du=u1-u,dv=v1-v;
 const base=k.startsWith('ivory')?'ivory':'';
 return {material:base+'river',letter:base+'ink'+suffix,rect:[u+du*228/788,v,du*332/788,dv]}
}
function render(){
 calc();
 if(opening()){
  const m=[scale*U[0],-scale*V[0],scale*U[1],-scale*V[1],ox+7,oy+6];
  stage.style.setProperty('--floor',N[2]>.015?'matrix('+m.join(',')+') translate(-50%,-50%)':'scale(0)')
 }
 let batches={flat:[]},wire=[];
 for(let [pts,tris,normal,c,key,ep,uvs,uv] of faces){
  if(st.tone==='ivory'&&(key==='lid'||key?.startsWith('river')))key='ivory'+key;
  if(key&&!tex[paintSpec(key).material])key=null;
  const f=key?(batches[key]||(batches[key]=[])):batches.flat;
  let fi=dot(normal,N)<0?-1:1;
  const shade=cl(.78+.205*Math.abs(normal[2])-.155*fi*dot(normal,U)+.06*fi*dot(normal,V),.57,1.14);
  const r=((c>>16)&255)*shade/255,g=((c>>8)&255)*shade/255,b=(c&255)*shade/255;
  let v=pts.map(project);
  for(let q of tris)for(let i of q){
   let a=v[i];f.push(a[0]*2/rectW-1,1-2*a[1]/rectH,-a[2]/2800,r,g,b,key ? .5+uvs[i][0]/uv[0]:0,key ? .5-uvs[i][1]/uv[1]:0,ep?1:0)
  }
 }
 for(let [a,b,c]of lines){
  for(let p of [a,b]){
   let [x,y,d]=project(p);wire.push(x*2/rectW-1,1-y*2/rectH,-(d+.012)/2800,((c>>16)&255)/255,((c>>8)&255)/255,(c&255)/255,0,0,0)
  }
 }
 if(gpu){
  let g=gpu;g.viewport(0,0,canvas.width,canvas.height);
  g.clear(g.DEPTH_BUFFER_BIT|g.COLOR_BUFFER_BIT);
  g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,gltex.foil||gltex.ice);
  g.uniform1i(g.getUniformLocation(shader,'nacre'),1);
  g.uniform4fv(g.getUniformLocation(shader,'beam'),beam());
  g.uniform1f(g.getUniformLocation(shader,'pearl'),st.tone==='ivory'?1:0);
  g.activeTexture(g.TEXTURE0);
  function draw(data,key,style){
   if(!data.length)return;
   g.uniform1i(g.getUniformLocation(shader,'painted'),key==='flat'?0:!gltex.foil?1:key.includes('lid')?2:(key.includes('front')||key.includes('river'))?3:1);
   const spec=paintSpec(key),type=gltex[spec.letter];
   g.activeTexture(g.TEXTURE2);g.bindTexture(g.TEXTURE_2D,type||gltex.ice);
   g.uniform1i(g.getUniformLocation(shader,'stamp'),2);
   g.uniform1i(g.getUniformLocation(shader,'hasType'),type?1:0);
   if(type)g.uniform4fv(g.getUniformLocation(shader,'gate'),spec.rect);
   g.activeTexture(g.TEXTURE0);
   g.bindTexture(g.TEXTURE_2D,gltex[spec.material]||gltex.ice);
   g.bufferData(g.ARRAY_BUFFER,new Float32Array(data),g.DYNAMIC_DRAW);
   g.drawArrays(style,0,data.length/9)
  }
  for(let [k,data] of Object.entries(batches))draw(data,k,g.TRIANGLES);
  draw(wire,'flat',g.LINES)
 }else raster(batches,wire);
 annotate();
}
function raster(batches,wire){
 const w=canvas.width,h=canvas.height,img=software.createImageData(w,h),pixels=img.data,zbuf=new Float32Array(w*h).fill(8);
 function xy(t,i){return [(1+t[i])*w*.5,(1-t[i+1])*h*.5,t[i+2]]}
 for(let [k,t] of Object.entries(batches)){
  const spec=paintSpec(k),type=cachePic[spec.letter],cut=spec.rect;
  let s=cachePic[spec.material],material=(k.includes('lid')||k.includes('front')||k.includes('river'))&&st.foil,bm=beam();
  for(let j=0;j<t.length;j+=27){
   const [x,y,z]=xy(t,j),[X,Y,Z]=xy(t,j+9),[u,v,l]=xy(t,j+18),ax=X-x,ay=Y-y,bx=u-x,by=v-y,det=ax*by-ay*bx;
   if(Math.abs(det)<.001)continue;
   const x1=Math.max(0,Math.floor(Math.min(x,X,u))),x2=Math.min(w,Math.ceil(Math.max(x,X,u))),y1=Math.max(0,Math.floor(Math.min(y,Y,v))),y2=Math.min(h,Math.ceil(Math.max(y,Y,v)));
   for(let py=y1;py<y2;py++)for(let px=x1;px<x2;px++){
    let a=((px+.5-x)*by-(py+.5-y)*bx)/det,b=((py+.5-y)*ax-(px+.5-x)*ay)/det,c=1-a-b;
    if(a<-.000001||b<-.000001||c<-.000001)continue;
    let depth=a*Z+b*l+c*z,id=py*w+px;if(depth>zbuf[id])continue;
    zbuf[id]=depth;let p=id*4;
    if(s){
     let tx=Math.floor(cl(c*t[j+6]+a*t[j+15]+b*t[j+24],0,.999999)*s.width),ty=Math.floor(cl(c*t[j+7]+a*t[j+16]+b*t[j+25],0,.999999)*s.height),o=(ty*s.width+tx)*4;
     for(let ch=0;ch<3;ch++)pixels[p+ch]=s.data[o+ch];
     if(material)tintCPU(k,s,o,pixels,p,tx,ty,bm);
     if(type){
       const tu=(c*t[j+6]+a*t[j+15]+b*t[j+24]-cut[0])/cut[2],tv=(c*t[j+7]+a*t[j+16]+b*t[j+25]-cut[1])/cut[3];
       if(tu>0&&tu<1&&tv>0&&tv<1){
        // Integrate the printed strokes over a screen pixel on non-WebGL devices.
        const du1=t[j+15]-t[j+6],du2=t[j+24]-t[j+6],dv1=t[j+16]-t[j+7],dv2=t[j+25]-t[j+7];
        const ux=(du1*by-du2*ay)/(det*cut[2]),uy=(du2*ax-du1*bx)/(det*cut[2]);
        const vx=(dv1*by-dv2*ay)/(det*cut[3]),vy=(dv2*ax-dv1*bx)/(det*cut[3]);
        const n=cl(Math.ceil(6/(scale*ratio)),1,5),total=n*n*255;
        let aSum=0,red=0,green=0,blue=0;
        for(let ix=0;ix<n;ix++)for(let iy=0;iy<n;iy++){
          const fx=(ix+.5)/n-.5,fy=(iy+.5)/n-.5;
          let sx=Math.floor((tu+ux*fx+uy*fy)*type.width),sy=Math.floor((tv+vx*fx+vy*fy)*type.height);
          if(sx<0||sx>=type.width||sy<0||sy>=type.height)continue;
          const src=4*(sy*type.width+sx),alpha=type.data[src+3];
          aSum+=alpha;red+=alpha*type.data[src];green+=alpha*type.data[src+1];blue+=alpha*type.data[src+2]
        }
        const remain=1-aSum/total;
        pixels[p]=pixels[p]*remain+red/total;pixels[p+1]=pixels[p+1]*remain+green/total;pixels[p+2]=pixels[p+2]*remain+blue/total;
       }
     }
    }else for(let ch=0;ch<3;ch++)pixels[p+ch]=255*t[j+3+ch];
    pixels[p+3]=255
   }
  }
 }
 for(let j=0;j<wire.length;j+=18){
  let [x,y,z]=xy(wire,j),[X,Y,Z]=xy(wire,j+9),steps=Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y)));
  for(let k=0;k<steps;k++){
   let a=k/steps,px=Math.floor(x+(X-x)*a),py=Math.floor(y+(Y-y)*a),i=px+w*py;if(px<0||px>=w||py<0||py>=h||z+a*(Z-z)>zbuf[i]+.00016)continue;
   for(let ch=0;ch<3;ch++)pixels[i*4+ch]=wire[j+3+ch]*255;pixels[i*4+3]=255
  }
 }
 software.putImageData(img,0,0)
}
function annotate(){
 let w=rectW,h=rectH,ctx=brush;ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
 if(!st.labels||w<550||st.zoom>1.18)return;
 let [left,up,right,bottom]=cbounds,sz=mini||w<750?11:13;
 let list=[];
 for(let [p,name,side]of labels){
  let [x,y]=project(p);if(x<0||x>w||y<0||y>h)continue;
  let dir=Math.abs(x-w/2)>w*.16?(x<w/2?-1:1):side;
  list.push({x,y,name,dir})
 }
 for(let side of signs){
  let group=list.filter(i=>i.dir===side).sort((a,b)=>a.y-b.y);
  let last=13;
  for(let item of group){item.ly=Math.max(last,item.y);last=item.ly+sz+14}
  last=h-14;for(let item of group.reverse()){item.ly=Math.min(last,item.ly);last=item.ly-sz-14}
  for(let {x,y,ly,name} of group){
   let L=side<0, tx=L?Math.max(mini?81:109,left-30):Math.min(w-(mini?81:109),right+30);
   let ex=L?tx+7:tx-7,end=L?Math.min(ex+18,x):Math.max(ex-18,x);
   ctx.lineWidth=1;ctx.strokeStyle=hair;ctx.globalAlpha=.87;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(end,ly);ctx.lineTo(ex,ly);ctx.stroke();
   ctx.globalAlpha=1;ctx.beginPath();ctx.arc(x,y,2.65,0,PI*2);ctx.fillStyle='#b18345';ctx.fill();ctx.strokeStyle=bgLabel;ctx.stroke();
   ctx.textAlign=L?'right':'left';ctx.textBaseline='middle';ctx.font='600 '+sz+'px -apple-system, BlinkMacSystemFont, sans-serif';ctx.fillStyle=fgLabel;ctx.fillText(name,tx,ly+1,mini?77:101)
  }
 }
}
const range=$('[data-range]'),media=window.matchMedia('(prefers-reduced-motion: reduce)');
const guide=$('#cooling-guide');
let currentGuide='';
function syncCooling(){
 const key=st.cooling+st.n;
 if(!guide||currentGuide===key)return;
 currentGuide=key;
 const count=perLayer();
 setText('[data-pack-summary]',(isStock()?'2안':'1안')+' · '+iceName()+' 위 '+count+'개 + 아래 '+count+'개');
 setText('[data-pack-title]','장어 칸 위아래에 '+iceName()+' '+count+'개씩');
 setText('[data-pack-why]',isStock()?'별도 제작 없이 같은 규격의 기성팩 두 개를 나란히 놓아요. 양끝과 가운데에 턱을 두어 쏠림을 줄여요.':'장어 칸 길이에 맞춰 아이스팩을 새로 제작하는 안이에요. 기성팩을 쓰면 2안처럼 위아래에 2개씩 넣을 수 있어요.');
 setText('[data-pack-gap]','장어 '+st.n+'팩  ·  받침 아래 여유 약 '+gap()+'\u00a0mm');
 $('[data-cool-stock]').style.display=isStock()?'':'none';
 $('[data-cool-long]').style.display=isStock()?'none':'';
}
function stepHint(i){
 if(i===1)return isStock()?'두 팩 사이와 양끝에 고정턱이 있어요.':'장어 칸 길이에 맞춰 주문 제작하는 팩이에요.';
 if(i===2)return '구멍이 뚫린 단열판 위에 팩을 놓아요.';
 if(i===5+st.n)return '받침 아래 여유는 약 '+gap()+' mm예요.';
 if(i===6+st.n)return '위와 같은 규격의 팩을 '+perLayer()+'개 깔아요.';
 if(i===7+st.n)return '흡수패드 아래에 방수 필름과 단열재가 있어요.';
 return '상자를 눌러 다음 단계로'
}
function snapshot(){}
function polish(){
 syncCooling();
 const c=steps(),p=st.f*c.length,i=Math.round(p);
 const isOpen=opening(),canLight=(isOpen&&i===0)||(st.mode==='shell')||(st.mode==='all');
 host.classList.toggle('opening',isOpen);
 host.classList.toggle('ivory',st.tone==='ivory');
 visible('.steps',isOpen);visible('.folding',!isOpen);
 visible('.light',canLight);visible('.skins',isOpen||st.mode==='shell'||st.mode==='all');
 visible('.unpacked',isOpen&&!canLight);
 if(!canLight)lamp=false;
 const light=$('[data-light]'),playLight=$('[data-do="shine"]');
 playLight.setAttribute('aria-pressed',String(lamp));setText('[data-do="shine"]',lamp?'조명 정지':'자동 조명');
 light.value=st.light;light.style.setProperty('--fill',st.light+'%');light.setAttribute('aria-valuetext',Math.round(st.light)+'%');
 if(isOpen){
  const prev=$('[data-do="prev"]'),next=$('[data-do="next"]');
  prev.disabled=i===0;next.disabled=i===c.length;
  if(!job&&(i===0||i===c.length))autoReverse=i===c.length;
  visible('[data-do="repack"]',!job&&!autoReverse&&i>0&&i<c.length);
  setText('.unpacked span',job&&!job.manual&&job.to===0?'다시 담는 중':job&&!job.manual&&i>=3&&i<5+st.n?'자동 개봉 중':stepHint(i));
  setText('[data-do="next"]',c[i]||'개봉 완료');
  setText('[data-index]',Math.round(p)+' / '+c.length);
  const r=$('[data-scrub]');r.max=c.length;r.value=p;r.setAttribute('aria-valuetext',openTitle());r.style.setProperty('--fill',st.f*100+'%');
  setText('[data-stat]',i===0?iceName()+' 상하 각 '+perLayer()+'개':i===1?iceAt('상부'):i===2?'타공판 + 냉매 틀':i===5+st.n?'접이식 받침':i===6+st.n?iceAt('하부'):'상하 보냉 구조');
  setText('[data-seq]',job?'정지':autoReverse?'다시 담기':'자동 개봉');
  $('[data-do="sequence"]').setAttribute('aria-pressed',String(!!job));
 }
}
function manualLight(){
 lamp=false;st.foil=true;st.light=+$('[data-light]').value;request()
}
function onLight(){
 lamp=!lamp;
 if(lamp){lastLight=0;phase=Math.asin(cl((st.light-50)/48,-1,1));st.foil=true}
 request()
}
function animateLight(time){
 if(!lamp||document.hidden)return;
 if(lastLight)phase+=(Math.min(time-lastLight,85))*.00079;
 lastLight=time;st.light=50+48*Math.sin(phase);
 request()
}
function stopMotion(){
 lamp=false;glide=null;
 if(job){st.f=opening()?Math.round(st.f*steps().length)/steps().length:st.f;job=null}
 request()
}

function defaultCamera(){
 glide=null;st.zoom=1;st.dx=st.dy=0;lockedCamera=false;viewName='home';
 let v=opening()?[15,37]:st.mode==='shell'?[18,46]:st.mode==='all'&&st.level===5?[-74,14]:st.mode==='all'&&st.level===3?[13,16]:st.mode==='all'?(st.level===0?(st.f>.3?[13,18]:[23,29]):[14,55]):st.mode==='stand'?[16,41]:st.mode==='wall'?(st.wall==='four'?[15,49]:[26,34]):[33,39];
 st.az=D*v[0];st.el=D*v[1]
}
function request(){if(!dirty){dirty=true;requestAnimationFrame(clock)}}
function clock(time){
 dirty=false;animateLight(time);continueTurn(time);coast(time);
 let done=false;
 if(job){
  if(job.start==null)job.start=time;
  let u=cl((time-job.start)/job.ms);
  st.f=job.from+(job.to-job.from)*(job.manual?ease(u):u);
  if(u>=1){job=null;done=true}else request()
 }
 refresh();if(rectW>1&&rectH>1)render();if(done)snapshot()
}
function resize(){
 let r=stage.getBoundingClientRect();rectW=Math.round(r.width);rectH=Math.round(r.height);ratio=gpu?Math.min(2.5,Math.max(1.4,window.devicePixelRatio||1)):Math.min(1.45,window.devicePixelRatio||1);
 for(let c of [canvas,overlay]){c.width=Math.max(1,Math.round(rectW*ratio));c.height=Math.max(1,Math.round(rectH*ratio))}
 if(mini){
  let style=getComputedStyle(host);
  fgLabel=style.color;bgLabel=style.getPropertyValue('--background').trim()||'#eae9e5';hair='#8a979b';
  const channels=fgLabel.match(/[0-9]+/g);const dark=channels&&+channels[0]>150;
  if(dark)Object.assign(P,{pap:0x435a5f,ink:0x365158,deep:0x354967,eps:0xe5e8e0,sea:0x8cc4d1,fold:0xffc169});
  else Object.assign(P,{pap:0x293c40,ink:0x203538,deep:0x182444,eps:0xf1f2e9,sea:0x97d6e2,fold:0xffb144});
  bgLabel=dark?'#24282b':'#f8f8f7'
 }
 request()
}
function note(){
 let f=st.f,n=st.n,all=st.mode==='all',id;
 if(opening()){
  const i=Math.round(st.f*steps().length);
  return [openTitle(),i===1||i===6+n?iceName()+'  '+packSize()+' mm':'788 × 236 × 176 mm','']
 }
 if(st.mode==='shell')return [st.casing==='upper'?'뚜껑':'하부 겉상자','788 × 236 × 88 mm','판 5장을 각각 재단해 맞붙여요. 판 사이 간격은 설명용이에요.'];
 if(all&&st.level===5)return ['장어 칸 단면','상단 여유 8 mm   ·   하단 여유 약 '+gap()+' mm','장어를 가로질러 자른 단면  ·  아이스팩 두께는 25 mm로 가정했어요.'];
 if(all){
  return [['선물 상자','외경  788 × 236 × 176 mm','장어 칸 위아래에 같은 아이스팩을 '+perLayer()+'개씩 넣어요.'],['장어와 곁들임','진공팩  550 × 170 mm','장어는 왼쪽에 포개고, 곁들임은 오른쪽 두 칸에 담아요.'],['장어 받침','R'+n+'   ·   558 × 194 × '+(104-17*n)+' mm','받침과 하부 아이스팩 사이 약 '+gap()+' mm  ·  동결 두께 25 mm 가정'],['바닥 구조',iceAt('하부')+'  ·  '+packSize()+' mm','위에서부터 아이스팩, 흡수패드, 방수 필름, 방습판, 스티로폼 15\u00a0mm, 겉상자 순서예요.'],['단열 몸통','내경  748 × 196 × 112 mm','네 벽과 바닥에 15 mm 스티로폼을 넣어요.']][st.level]
 }
 if(st.mode==='wall'){
  id=st.wall;let b=id==='four';let t=b?tim(f,0,.71):f;
  return [b?'네 면 조립':id==='W1'?'긴 벽':'짧은 벽',b?'몸통  782 × 230 × 128 mm':id+'   ·   '+(id==='W1'?'780':'230')+' × 271 mm',b&&f>.71?'감싼 벽 네 개를 세워 모서리를 맞춰요.':t<.22?'두께 1 mm 종이 한 장으로 스티로폼 15 mm를 감싸요.':t<.55?'바깥쪽 종이에 단열재를 놓고 윗단을 세워요.':t<.94?'16 mm 윗단을 따라 안쪽 종이를 접어 덮어요.':'완성 벽 두께 17 mm  ·  종이 1 + 단열재 15 + 종이 1']
 }
 if(st.mode==='stand'){
  id=kg[n-1];return [id+'  장어 받침','전개  '+CAD[id].dim.join(' × ')+' mm   ·   높이 '+(104-17*n)+' mm',f<.37?'받침 뒷면  ·  네 모서리의 작은 날개부터 접어요.':f<.75?'짧은 다리를 먼저 세우고 바깥에 긴 다리를 붙여요.':'다리 끝 15.5 mm를 안으로 접어 바닥을 받쳐요.']
 }
 id=st.tray;return [id==='T1'?'아래 칸  ·  곁들임':'윗칸  ·  소스','전개  '+CAD[id].dim.join(' × ')+' mm   ·   높이 '+(id==='T1'?46:58)+' mm',f<.55?'앞뒤 날개를 안으로 접고 두 벽을 세워요.':id==='T1'?'양옆 지지대에 윗칸이 놓이고 고정 턱이 밀림을 막아요.':'양옆 벽을 닫아 네 날개를 안쪽에 붙여요.']
}
function setText(q,v){const e=$(q);if(e&&e.textContent!==v)e.textContent=v}
function visible(q,v){const e=$(q);if(e&&e.hidden===v)e.hidden=!v}
function refresh(){
 const all=st.mode==='all',n=st.n,percent=Math.round(st.f*100);
 const [title,dims,msg]=note();setText('[data-title]',title);setText('[data-dims]',dims);setText('[data-detail]',msg);
 setText('[data-left]',all?'조립':'펼침');setText('[data-right]',all?'분해':st.mode==='shell'?'세우기':'접기');setText('[data-amount]',percent+'%');
 let desc=all?'분해 정도':'접힌 정도';
 range.setAttribute('aria-label',desc);range.setAttribute('aria-valuetext',desc+' '+percent+'%');range.value=percent;
 let play=$('[data-do="play"]');let verb=job?'정지':(st.f>.999?(all?'조립':'펼치기'):(all?'분해':st.mode==='shell'?'세우기':'접기'));
 play.setAttribute('aria-label',job?'일시정지':verb+' 자동 재생');play.setAttribute('aria-pressed',String(!!job));setText('[data-play]',job?'정지':'자동 재생');
 for(let e of $$('[data-pick]')){
  const prop=e.dataset.pick;
  if(e.tagName==='SELECT'){if(e.value!==String(st[prop]))e.value=String(st[prop])}
  else if(e.tagName==='INPUT')e.checked=!!st[prop];
  else e.setAttribute('aria-pressed',String(e.dataset.v===String(st[prop])))
 }
 for(let e of $$('[data-show]')){
  let v=e.dataset.show.split(' ').includes(st.mode);
  
  if(e.dataset.show==='core')v=st.mode==='stand'||st.mode==='tray'&&st.tray==='T1';
  if(e.dataset.show==='count')v=opening()||st.mode==='stand'||all&&(st.level<3||st.level===5);
  if(e.hidden===v)e.hidden=!v
 }
 setText('[data-reinf]',st.mode==='stand'?'보강판·가이드':'지지대·고정 턱');
 if(!mini){
  setText('[data-angle]',Math.round(((st.az/D)%360+360)%360)%360+'°   /   '+Math.round(viewElevation()/D)+'°');
  setText('[data-mag]',Math.round(st.zoom*100)+'%');
  markCamera();
  setText('[data-stat]',all?(st.level===5?'가로 단면':st.level===0?'상하판 88 + 88':st.level===1?'장어 '+n+'팩':st.level===2?'받침 높이 '+(104-17*n):st.level===3?'장어 칸 전용':'네 벽과 바닥'):st.mode==='wall'?'벽 두께 17':st.mode==='stand'?'장어 '+n+'팩용':st.tray);
  range.style.setProperty('--fill',percent+'%');polish();
 }
}
function go(to,manual=true){
 if((media.matches&&manual)||Math.abs(to-st.f)<.0004){job=null;st.f=to;snapshot()}
 else job={to,from:st.f,ms:opening()?Math.max(225,steps().length*(manual?925:1510)*Math.abs(to-st.f)):Math.max(180,(manual?940:4200)*Math.abs(to-st.f)),manual,start:null};
 request()
}
function change(k,v){
 if(k==='tone'||k==='foil'||k==='labels'||k==='cooling'){st[k]=v;if(k==='foil'&&!v)lamp=false;request();return}
 if(k==='n'&&opening()){
  const a=Math.round(st.f*steps().length),oldN=st.n;
  st.n=+v;st.f=(a>=5+oldN?a-oldN+st.n:Math.min(a,5+st.n))/steps().length;
  job=null;request();return
 }
 job=null;
 if(k==='n'||k==='level')v=+v;
 if(st[k]===v)return request();
 st[k]=v;
 if(k==='mode'||k==='casing'||k==='wall'||k==='level'||k==='tray'){
  if(k==='mode'&&v==='all')st.level=0;
  st.f=opening()?0:st.mode==='shell'?.48:st.mode==='all'?st.level&&st.level!==3?0:1:st.mode==='wall'?st.wall==='four'?.47:.54:st.mode==='stand'?.58:.46;
  defaultCamera()
 }
 request();snapshot()
}
function zoom(f,x=rectW/2,y=rectH/2){
 let prev=st.zoom;st.zoom=cl(prev*f,.52,5.8);
 let a=st.zoom/prev;
 st.dx=(st.dx+rectW/2-x)*a+x-rectW/2;
 st.dy=(st.dy+rectH/2-y)*a+y-rectH/2;
 if(st.zoom<=1){st.dx=st.dy=0}
}
const viewButtons=$$('.views button'),arrows=$$('[data-orbit]'),viewPanel=$('.panel'),sizeButton=$('.view-size');
const axes={west:[-1,0],east:[1,0],up:[0,1],down:[0,-1]};
const keyTurns={ArrowLeft:'west',ArrowRight:'east',ArrowUp:'up',ArrowDown:'down'};
const faceViews={front:[0,0],back:[PI,0],leftEnd:[-Q,0],end:[Q,0],top:[0,Q],under:[0,-Q]};
let hold=null,blockedClick=null,muted=[],oldScroll=0,glide=null;
const tilt=$('[data-tilt]');
if(tilt)tilt.oninput=()=>{
 glide=null;lockView();st.el=Number(tilt.value)*D;request()
};
function setAttributeIfChanged(e,k,v){
 if(e&&e.getAttribute(k)!==String(v))e.setAttribute(k,String(v))
}
function atLimit(dir){
 return (dir==='up'&&viewElevation()>=Q-1e-6)||(dir==='down'&&viewElevation()<=-Q+1e-6)
}
function markCamera(){
 if(tilt){
  const deg=Math.round(viewElevation()/D);
  if(tilt.value!==String(deg))tilt.value=String(deg);
  if(tilt.dataset.degree!==String(deg)){
   tilt.dataset.degree=deg;tilt.style.setProperty('--fill',(deg+90)/1.8+'%');
   tilt.setAttribute('aria-valuetext',deg===0?'정면 높이':(deg>0?'위쪽 ':'아래쪽 ')+Math.abs(deg)+'도');
   setText('[data-tilt-deg]',deg+'°')
  }
 }
 for(const b of viewButtons)setAttributeIfChanged(b,'aria-pressed',b.dataset.do===viewName);
 for(const b of arrows)setAttributeIfChanged(b,'aria-disabled',atLimit(b.dataset.orbit));
 setAttributeIfChanged($('[data-do="fit"]'),'aria-label',Math.round(st.zoom*100)+'%, 기본 배율로 맞추기');
 setAttributeIfChanged($('[data-do="in"]'),'aria-disabled',st.zoom>=5.8);
 setAttributeIfChanged($('[data-do="out"]'),'aria-disabled',st.zoom<=.52)
}
function rotateBy(x,y){
 lockView();st.az=(st.az+x)%(2*PI);st.el=cl(st.el+y,-Q,Q);request()
}
function turnView(dir,amount){
 glide=null;
 if(atLimit(dir))return;
 const [x,y]=axes[dir];rotateBy(x*amount*D,y*amount*D)
}
// A short press is one precise step. A held arrow keeps turning until released.
function continueTurn(time){
 if(!hold||!hold.running)return;
 const delta=cl(time-hold.last,0,55);hold.last=time;
 if(atLimit(hold.dir))return;
 if(!delta){request();return}
 turnView(hold.dir,delta*.082)
}
function endHold(e){
 if(!hold||(e?.pointerId!=null&&hold.id!==e.pointerId))return;
 clearTimeout(hold.timer);
 if(hold.running||e?.type!=='pointerup')blockedClick=hold.button;
 hold.button.classList.remove('turning');hold=null
}
for(const button of arrows){
 const dir=button.dataset.orbit;
 button.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary||atLimit(dir))return;
  endHold();blockedClick=null;
  button.setPointerCapture(e.pointerId);
  hold={button,dir,id:e.pointerId,running:false};
  hold.timer=setTimeout(()=>{
   if(!hold||hold.button!==button)return;
   hold.running=true;hold.last=performance.now();button.classList.add('turning');
   turnView(dir,15)
  },300)
 });
 button.addEventListener('pointermove',e=>{
  if(hold?.id!==e.pointerId)return;
  const r=button.getBoundingClientRect();
  if(e.clientX<r.left-10||e.clientX>r.right+10||e.clientY<r.top-12||e.clientY>r.bottom+12)endHold(e)
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,endHold);
 button.addEventListener('contextmenu',e=>e.preventDefault());
 button.addEventListener('click',e=>{
  if(e.detail&&blockedClick===button){blockedClick=null;return}
  turnView(dir,15)
 })
}
function setViewing(active){
 if(active===viewing||!sizeButton)return;
 endHold();clearGestures();
 if(active){
  stopMotion();oldScroll=window.scrollY;
  muted=[...host.children].filter(el=>el!==viewPanel&&!el.inert);
  for(const el of muted)el.inert=true;
  viewPanel.setAttribute('role','dialog');viewPanel.setAttribute('aria-modal','true');viewPanel.setAttribute('aria-label','3D 크게 보기')
 }else{
  for(const el of muted)el.inert=false;
  muted=[];for(const name of ['role','aria-modal','aria-label'])viewPanel.removeAttribute(name)
 }
 viewing=active;host.classList.toggle('viewing',active);
 const label=active?'크게 보기 닫기':'크게 보기';
 setText('.view-size span',active?'닫기':label);
 sizeButton.setAttribute('aria-pressed',String(active));sizeButton.setAttribute('aria-label',label);sizeButton.title=label;
 if(!active)window.scrollTo(0,oldScroll);
 sizeButton.focus({preventScroll:true});request()
}
function action(act){
 glide=null;
 if(act==='focusView'){setViewing(!viewing);return}
 if(act==='fit'){st.dx=st.dy=0;st.zoom=1;request();return}
 if(Object.hasOwn(faceViews,act)){
  endHold();viewName=act;lockedCamera=true;
  [st.az,st.el]=faceViews[act];st.zoom=1;st.dx=st.dy=0;request();return
 }
 if(act==='cool-guide'){
  if(viewing)setViewing(false);
  stopMotion();syncCooling();if(!guide.open)guide.showModal();guide.scrollTop=0;return
 }
 if(act==='dismiss'){guide.close();return}
 if(['see-top','see-bottom','see-stack'].includes(act)){
  stopMotion();guide.close();autoReverse=false;
  const floor=act==='see-stack';
  st.mode=floor?'all':'unbox';st.level=floor?3:0;
  st.f=floor?1:(act==='see-top'?1:6+st.n)/steps().length;
  defaultCamera();request();canvas.focus({preventScroll:true});return
 }
 if(act==='shine'){onLight();return}
 if(act==='repack'){autoReverse=true;go(0,false);return}
 if(act==='start'){job=null;st.f=0;autoReverse=false;defaultCamera();request();return}
 if(act==='prev'||act==='next'){advance(act==='prev'?-1:1);return}
 if(act==='sequence'){if(job)stopMotion();else go(autoReverse?0:1,false);return}
 if(act==='play'){if(job){job=null;snapshot();request()}else go(st.f>=.999?0:1,false);return}
 if(act==='left'||act==='right'){go(+(act==='right'));return}
 if(act==='home'){endHold();defaultCamera()}
 if(act==='in')zoom(1.23);if(act==='out')zoom(1/1.23);
 if(act==='save'){
  const c=document.createElement('canvas');c.width=canvas.width;c.height=canvas.height;let q=c.getContext('2d');
  q.fillStyle='#f3f2ee';q.fillRect(0,0,c.width,c.height);q.drawImage(canvas,0,0);q.drawImage(overlay,0,0);
  let a=document.createElement('a');a.download='HAERIO_A46_'+st.tone+'_'+st.cooling+'_'+st.mode+'_'+Math.round(st.f*100)+'.png';a.href=c.toDataURL('image/png');a.click()
 }
 request();snapshot()
}
if(guide)guide.addEventListener('click',e=>{
 if(e.target!==guide)return;
 const r=guide.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)guide.close()
});
host.addEventListener('click',event=>{
 let v=event.target.closest('button');if(!v)return;
 if(v.getAttribute('aria-disabled')==='true')return;
 if(v.dataset.pick)change(v.dataset.pick,v.dataset.v);
 if(v.dataset.do)action(v.dataset.do)
});
host.addEventListener('change',event=>{let e=event.target;if(e.dataset.pick)change(e.dataset.pick,e.tagName==='SELECT'?e.value:e.checked)});
$('[data-scrub]').oninput=e=>{job=null;autoReverse=false;st.f=+e.target.value/steps().length;request()};
$('[data-scrub]').onchange=e=>{job=null;st.f=Math.round(+e.target.value)/steps().length;request()};
$('[data-scrub]').onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();advance(['ArrowLeft','ArrowDown'].includes(e.key)?-1:1)}};
$('[data-light]').oninput=manualLight;
media.addEventListener('change',stopMotion);document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMotion();else request()});
range.oninput=()=>{job=null;st.f=+range.value/100;request()};range.onchange=snapshot;
const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
function point(e){const r=stage.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
const contacts=new Map();
let inputKind='',startPoint=null,pinched=false,lastSample=0,vx=0,vy=0;
function clearGestures(){
 contacts.clear();inputKind='';startPoint=null;pinched=false;vx=vy=0;
 canvas.style.cursor='grab';host.classList.remove('model-touch')
}
function stopInput(){endHold();glide=null;clearGestures()}
function begin(id,p,e,isFinger){
 const interrupted=!!glide;
 glide=null;endHold();
 if(contacts.size){
  pinched=true;startPoint=null;vx=vy=0
 }else{
  const allowTap=!interrupted&&!viewing&&!job&&!e.shiftKey&&(isFinger||e.button===0);
  startPoint={...p,at:e.timeStamp,limit:isFinger?4:3,allowTap};
  lastSample=e.timeStamp;vx=vy=0;pinched=false;
  if(isFinger)host.classList.add('model-touch');
  canvas.style.cursor='grabbing'
 }
 contacts.set(id,p)
}
function drag(id,q,e,isFinger){
 const p=contacts.get(id);if(!p)return;
 if(startPoint&&distance(q,startPoint)<=startPoint.limit)return;
 startPoint=null;contacts.set(id,q);
 const dx=q.x-p.x,dy=q.y-p.y;
 if(!dx&&!dy)return;
 if(pinched){
  // Once two fingers have been down, the last one cannot accidentally rotate or tap.
  if(contacts.size!==2)return;
  const other=[...contacts.entries()].find(entry=>entry[0]!==id)[1];
  pinch(p,other,q,other)
 }else if(!isFinger&&(e.shiftKey||e.buttons===2)){
  st.dx+=dx;st.dy+=dy;request()
 }else{
  const precision=Math.sqrt(Math.max(1,st.zoom));
  const yaw=-dx*(isFinger?cl(3.6/rectW,.006,.012):.009)/precision;
  const pitch=dy*(isFinger?.008:.009)/precision;
  rotateBy(yaw,pitch);
  // Track only recent motion. Holding still before letting go gives a precise stop.
  const dt=cl(e.timeStamp-lastSample,8,96),weight=1-Math.exp(-dt/21);
  vx+=weight*(yaw/dt-vx);vy+=weight*(pitch/dt-vy);lastSample=e.timeStamp
 }
}
function pinch(a,b,c,d){
 const before=distance(a,b),after=distance(c,d);
 if(before<8||after<8)return;
 zoom(after/before,(a.x+b.x)/2,(a.y+b.y)/2);
 if(st.zoom>1){st.dx+=(c.x+d.x-a.x-b.x)/2;st.dy+=(c.y+d.y-a.y-b.y)/2}
 request()
}
function finish(id,p,e,isFinger,cancelled){
 if(!contacts.delete(id))return;
 if(!cancelled&&!pinched&&!contacts.size){
  if(startPoint){
   const o=startPoint;
   if(o.allowTap&&!job&&opening()&&!viewing&&cbounds&&e.timeStamp-o.at<400&&distance(p,o)<=o.limit
      &&o.x>=cbounds[0]&&o.x<=cbounds[2]&&o.y>=cbounds[1]&&o.y<=cbounds[3])advance(1)
  }else if(isFinger&&!media.matches&&e.timeStamp-lastSample<65&&Math.hypot(vx,vy)>.0025){
   // A short flick coasts a little, with much less travel about the vertical limits.
   glide={at:performance.now(),x:cl(vx*79,-.78,.78),y:cl(vy*38,-.19,.19),progress:0};request()
  }
 }
 if(!contacts.size){clearGestures();snapshot()}
}
function coast(time){
 if(!glide)return;
 const t=cl((time-glide.at)/300),progress=1-(1-t)**4;
 const step=progress-glide.progress;
 glide.progress=progress;rotateBy(glide.x*step,glide.y*step);
 if(t>=1)glide=null
}
// Touch identifiers stay tied to the canvas even when an embedded browser drops
// pointer capture. If both event streams fire, only Touch Events drive fingers.
function onTouch(e){
 if(e.cancelable)e.preventDefault();
 if(e.type==='touchcancel'){stopInput();return}
 if(e.type==='touchstart'){
  // The same finger may already have stopped a flick on pointerdown.
  const stopped=inputKind==='pointer'&&startPoint?.allowTap===false;
  if(inputKind!=='touch')clearGestures();
  inputKind='touch';
  for(const t of e.changedTouches)begin(t.identifier,point(t),e,true);
  if(stopped&&startPoint)startPoint.allowTap=false;
  return
 }
 if(inputKind!=='touch')return;
 if(e.type==='touchend'){
  for(const t of e.changedTouches)finish(t.identifier,point(t),e,true,false);
  if(!e.targetTouches.length)clearGestures();
  return
 }
 if(pinched&&e.targetTouches.length===2){
  const [a,b]=e.targetTouches,oldA=contacts.get(a.identifier),oldB=contacts.get(b.identifier);
  const u=point(a),v=point(b);
  if(oldA&&oldB)pinch(oldA,oldB,u,v);
  contacts.set(a.identifier,u);contacts.set(b.identifier,v)
 }else if(!pinched){
  for(const t of e.changedTouches)drag(t.identifier,point(t),e,true)
 }
}
for(const type of ['touchstart','touchmove','touchend','touchcancel']){
 canvas.addEventListener(type,onTouch,{passive:false,capture:true})
}
for(const type of ['gesturestart','gesturechange']){
 canvas.addEventListener(type,e=>{if(e.cancelable)e.preventDefault()},{passive:false})
}
// Mouse, stylus, and browsers that expose pointer input only.
canvas.onpointerdown=e=>{
 if(inputKind==='touch'||(e.pointerType==='mouse'&&e.button!==0&&e.button!==2))return;
 inputKind='pointer';begin(e.pointerId,point(e),e,e.pointerType==='touch');
 if(e.pointerType!=='touch'&&canvas.setPointerCapture){
  try{canvas.setPointerCapture(e.pointerId)}catch{/* A cancelled contact may already be gone. */}
 }
};
canvas.onpointermove=e=>{
 if(inputKind==='pointer'&&contacts.has(e.pointerId))drag(e.pointerId,point(e),e,e.pointerType==='touch')
};
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{
 if(inputKind==='pointer')finish(e.pointerId,point(e),e,e.pointerType==='touch',e.type!=='pointerup')
};
function interruptGlide(e){if(!stage.contains(e.target))glide=null}
host.addEventListener('pointerdown',interruptGlide,true);
host.addEventListener('touchstart',interruptGlide,{capture:true,passive:true});
host.addEventListener('keydown',()=>{glide=null},true);
window.addEventListener('blur',stopInput);
window.addEventListener('pagehide',stopInput);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopInput()});
canvas.oncontextmenu=e=>e.preventDefault();canvas.ondblclick=()=>{if(!opening())action('home')};
let later;
canvas.addEventListener('wheel',e=>{
 if(mini&&!e.ctrlKey&&!e.metaKey&&!e.altKey)return;
 glide=null;e.preventDefault();let q=point(e);zoom(Math.exp(-cl(e.deltaY*(e.ctrlKey?.012:.002),-.6,.6)),q.x,q.y);
 request();clearTimeout(later);later=setTimeout(snapshot,300)
},{passive:false});
host.addEventListener('keydown',e=>{
 if(guide?.open||e.ctrlKey||e.metaKey||e.altKey)return;
 if(viewing&&e.key==='Escape'){e.preventDefault();setViewing(false);return}
 if(viewing&&e.key==='Tab'){
  const list=[...viewPanel.querySelectorAll('button,canvas[tabindex],input')].filter(el=>el.getClientRects().length);
  const first=list[0],last=list[list.length-1];
  if(e.shiftKey&&e.target===first){e.preventDefault();last.focus()}
  else if(!e.shiftKey&&e.target===last){e.preventDefault();first.focus()}
  return
 }
 if(e.target.matches('input,select,button')||e.defaultPrevented)return;
 if(keyTurns[e.key])turnView(keyTurns[e.key],8);
 else if(e.key==='0')action('home');
 else if(e.key==='+'||e.key==='=')action('in');
 else if(e.key==='-')action('out');
 else if(!viewing&&(e.key===' '||e.key==='Enter'))action(opening()?'next':'play');
 else if(!viewing&&e.key==='Backspace'&&opening())action('prev');else return;
 e.preventDefault();request();snapshot()
});
new ResizeObserver(resize).observe(stage);resize();
if(guide){
 const followLink=()=>{if(location.hash==='#cooling')action('cool-guide')};
 window.addEventListener('hashchange',followLink);
 followLink()
}
}
