import {inkVertex,inkFragment,inkSurface,makePaper} from './ink.js?v=grain2';
// Studio Duggubi · Array buffers point at the packed, self-contained glTF mesh.
const vertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 pigment;
uniform mat3 view;
uniform vec2 scale;
out vec3 p;
out vec3 n;
out vec3 w;
out float occ;
void main(){
  p=position; n=view*normal; w=view*p; occ=pigment.r;
  gl_Position=vec4(w.xy*scale, -w.z, 1.);
}`;
const fragment = `#version 300 es
precision highp float;
in vec3 p;
in vec3 n;
in vec3 w;
in float occ;
out vec4 pixel;
uniform vec3 color[4];
uniform vec2 axis;
uniform float detail, light, contrast, flow, eye;
uniform int kind;
uniform mat3 view;
#define PI 3.14159265
float sat(float x){return clamp(x,0.,1.);}
float hash(vec3 p) {
 p=fract(p*vec3(.1031,.1030,.0973));
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float grain(vec3 d) {
 vec3 i=floor(d), t=fract(d);
 t=t*t*(3.-2.*t);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),t.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),t.x),t.y),
 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),t.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1)),t.x),t.y),t.z);
}
vec3 gradient(float f){
 float k=clamp(f,0.,1.)*3.;
 vec3 lo=mix(color[0],color[1],smoothstep(0.,1.,k));
 vec3 hi=mix(color[2],color[3],smoothstep(2.,3.,k));
 return mix(lo,hi,smoothstep(1.,2.,k));
}
vec3 wave(float u){return gradient(.5-.5*cos(3.14159265*u));}
float lobe(vec3 a,vec3 b,float t){return pow(max(dot(a,normalize(b)),0.),t);}
float band(float x,float r,float k){return 1.-smoothstep(r-k,r+k,abs(x));}
float plane(float x,float edge,float width){return smoothstep(edge-width,edge+width,x);}
void main(){
 vec3 N=normalize(n);
 float face=max(0.,N.z);
 vec3 R=reflect(vec3(0,0,-1),N);
 float rim=pow(1.-face,2.3);
 float ao=clamp(occ*1.10,.11,1.);
 float amp=contrast*.01;
 float k=detail*.01;
 float ori=light*PI/180.;
 vec3 L=normalize(vec3(cos(ori),sin(ori),.52));
 vec3 F=normalize(vec3(-L.xy,.1));
 float a=dot(N,L), b=dot(N,F);
 float along=dot(p.xy,axis)+p.z*.15+.16*sin(flow);
 float t=dot(w.xy,axis);
 float shift=dot(N.xy,axis);
 float body=sat(.49+along*.99+.28*shift+.12*sin(4.*along+flow));
 float illumination=sat(.45+.51*a+.08*face);
 float ndl=mix(.47,illumination,.44+.74*amp);
 float top=pow(sat(.5+.5*dot(R,L)),9.);
 float side=lobe(R,vec3(-.92,.02,.2),18.);
 float edge=lobe(R,vec3(.61,.75,-.3),36.);
 float ir=lobe(R,vec3(.2,-.95,.1),15.);
 float textureNoise=hash(vec3(floor(gl_FragCoord.xy),2.41))-.5;
 float base= .46*(body)+.54*illumination;
 vec3 c;
 if(kind==0){
   // Thin film. The apparent wavelength travels over both the curvature and light vector.
   float warp=grain(p*vec3(2.4,3.,2.4))-.5;
   float v= .32 + along*.59 + shift*.11 + .23*a + (.35+k*.74)*(1.-face) +.065*warp;
   float film=v*(.92+.84*k)+.068*sin(7.*t+.6*flow)+flow*.12;
   vec3 enamel=gradient(1.-abs(mod(film,2.)-1.));
   float sweep=dot(R,normalize(vec3(L.xy,.38)));
   float cut=band(sweep-.37,.145,.065);
   vec3 colored=wave(film+.49);
   vec3 bounce=wave(.18+.6*b+film);
   c=enamel*(.54+.52*ndl+.11*top)+colored*(.58*rim+.17*cut*amp)+bounce*(.34*side+.20*ir);
   c=mix(c,color[3],sat(.26*pow(top,1.6)+.31*edge+.1*cut)*amp);
   c+=(.08+.44*amp)*lobe(R,vec3(L.xy,.28),49.)+.16*rim;
   c*=ao*(.9+.17*ao);
   c+=.039*textureNoise;
 }else if(kind==1){
   // Soft short pile with grazing highlights.
   float weave=grain(p*vec3(472.,801.,636.)*(.43+k));
   float nap=grain(p*vec3(85.,158.,120.));
   float lum=.51+.42*a+.14*rim+.08*nap;
   c=gradient(.97*mix(lum,body,.45)+.035*sin(7.*along+flow));
   c*=.28+.68*ndl+.24*rim+.12*max(0.,b);
   c+=gradient(.84)*(.42*rim+.045*top);
   c*=ao*(.81+.28*weave+.09*nap+.19*textureNoise);
 }else if(kind==2){
   // Brushed metal with strip lights and deep negative fill.
   float q=dot(R.xy,L.xy)+.17*sin(flow);
   float q2=dot(R.xy,vec2(-L.y,L.x));
   float aniso=grain(vec3(dot(p.xy,axis)*1640.,p.z*19.,along*10.)*(.25+1.5*k))-.5;
   float fill=.33+.28*q-.23*band(q+.12,.17,.11)+.38*band(q-.69,.13,.13);
   float bar=band(q2+.62,.135,.075)*plane(R.z,-.5,.22)+band(q+.6,.074,.065)*.82;
   float shine=fill+.64*bar+.23*rim+.33*edge+.25*lobe(R,L,17.)+.055*aniso;
   vec3 tint=wave(.42+along*.92+shift*.25+flow*.16);
   c=mix(vec3(.88,.91,.96),tint,.47)*(.06+.93*shine)+.05*tint;
   c+=.13*rim+tint*.17*side;
   c=mix(vec3(.41),c,.48+.95*amp)*ao+.014*textureNoise;
 }else if(kind==3){
   // Fixed-volume contour slices. Isolines stay attached when orbiting.
   float h=along+.56*abs(p.z)+.105*sin(7.5*p.x+3.2*p.z+flow)+.09*sin(4.*p.y-3.*p.x+2.3*p.z);
   float phase=h*(8.+65.*k)-.26*flow;
   float aa=min(.28,fwidth(phase)*.56);
   float line=band(fract(phase)-.5,.072+.17*amp,aa+.002);
   float edgeLight=smoothstep(.6,.98,rim);
   vec3 under=color[0]*.48+gradient(base)*.14;
   c=mix(under,gradient(.21+sat(.17+.53*base+.2*shift+.15*ndl)*.78)*(1.05+.29*ndl),line);
   c+=gradient(.8)*(.23*rim+edgeLight*.21);
   c*=ao*(.62+.46*ndl);
 }else if(kind==4){
   // Halftone screen, ink density follows the lit volume.
   vec2 uv=mat2(.924,-.383,.383,.924)*w.xy*(34.+106.*k);
   float cell=length(fract(uv)-.5);
   float f=sat(.75*illumination+.18*face+.29*rim-.15*(1.-ao));
   float r=mix(.065,.668,pow(f,1.25-.68*amp));
   float aa=min(.15,.45*fwidth(uv.x));
   float dotMask=band(cell,r,max(.017,aa));
   vec3 ink=wave(.65+along*.89+shift*.22-.1*face+.12*sin(flow-.6));
   c=mix(color[0]*.42,ink*(1.08+rim*.3),dotMask)*ao+.016*textureNoise;
 }else{
   // Fans of counter-rotating reflected rays, centred below the shoulder.
   vec3 D=vec3(p.x+.08,p.y+.11,p.z*.54);
   float angle=atan(D.y+.035*sin(15.*D.z)+.016*N.y,D.x+.026*cos(D.z*22.));
   float wavefront=angle/6.2831853*floor(10.+k*63.)+.67*length(D)*sin(7.*D.z-3.*D.x)+.37*flow;
   float streak=pow(sat(.5+.5*cos(6.2831853*wavefront)),.95+3.1*amp);
   float peak=pow(sat(.5+.5*cos(12.56637*wavefront-.5)),6.);
   float tone=.33+.49*body+.14*a+.12*peak;
   c=mix(gradient(base)*(.28+.41*ndl),wave(tone+.25*streak)*(1.1+.25*rim),streak);
   c+=.2*peak*gradient(tone+.45)+.13*rim;
   c*=ao*(.5+.69*ndl);
 }
 // The sculpted inset eye has a dark horizontal pupil beneath a curved iris.
 if(eye>.5){
   vec3 d=vec3(p.x-.310,p.y-.267,abs(p.z)-.158);
   vec2 uv=vec2(.966*d.x-.258*d.z,d.y-.06*d.x);
   float lens=length(uv/vec2(.049,.038));
   float vis=(1.-smoothstep(.92,1.04,lens))*smoothstep(.031,.045,d.x*.258+d.z*.966);
   float pupil=length(uv/vec2(.029,.011));
   float iris=band(lens-.61,.26,.085)*smoothstep(.91,1.14,pupil);
   float streak=.21+.076*sin(atan(uv.y,uv.x)*77.)+.04*textureNoise+.14*band(lens-.72,.036,.03);
   vec3 bulb=color[1]*.034+iris*mix(color[2],color[3],.55)*streak;
   bulb+=vec3(.87,.97,1.)*(.93*lobe(R,vec3(-.42,.8,.47),83.)+.14*top+.28*side);
   c=mix(c,bulb,(kind==4?.54:.95)*vis);
 }
 pixel=vec4(clamp(c,0.,1.),1.);
}`;

const hairVertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 tuft;
uniform mat3 view;
uniform vec2 scale, axis;
uniform vec3 color[4];
uniform float detail,light,flow;
out vec4 c;
void main(){
 float end=float(gl_VertexID%2);
 vec3 N=view*normal;
 vec3 d=view*(pos+tuft*(end*(.004+.000084*detail)-.0009));
 gl_Position=vec4(d.xy*scale,-d.z,1.);
 float a=light*.01745329;
 float f=dot(N,normalize(vec3(cos(a),sin(a),.52)));
 float tint=clamp(.46+.56*dot(axis,pos.xy)+.4*f+.12*sin(flow+6.*pos.y)+.09*sin(flow),0.,1.);
 vec3 l=mix(mix(color[0],color[1],smoothstep(0.,.4,tint)),mix(color[2],color[3],smoothstep(.65,1.,tint)),smoothstep(.36,.68,tint));
 c=vec4(l*(.63+.33*f+.31*end+.12*(1.-N.z)),(.18+end*.24)*smoothstep(-.16,.1,N.z));
}`;
const hairFrag=`#version 300 es
precision highp float;
in vec4 c; out vec4 pixel;
void main(){pixel=c;}`;
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
export function makeRenderer(canvas, data){
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:true,preserveDrawingBuffer:false,powerPreference:'low-power'});
  if (!gl) throw Error('WebGL 2 unavailable');
  const info=new DataView(data);
  if(info.getUint32(0,true)!==0x46546c67)throw Error('GLB');
  const length=info.getUint32(12,true), offset=28+length;
  const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,length)));
  const read=(i,C,size)=>{
    const spec=meta.accessors[i], v=meta.bufferViews[spec.bufferView];
    return new C(data,offset+(v.byteOffset||0)+(spec.byteOffset||0),spec.count*size);
  };
  const positions=read(0,Float32Array,3),normals=read(1,Float32Array,3);
  const indices=read(3,meta.accessors[3].componentType===5123?Uint16Array:Uint32Array,1);
  const surface=gl.createVertexArray();
  function attribute(index,buf,size=3) {
    const packed=buf instanceof Uint8Array;
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,buf,gl.STATIC_DRAW);
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index,size,packed?gl.UNSIGNED_BYTE:gl.FLOAT,packed,0,0);
  }
  gl.bindVertexArray(surface);
  attribute(0,positions);attribute(1,normals);attribute(2,read(2,Uint8Array,4),4);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  function program(v,f) {
    const shader=gl.createProgram();
    for(const [type,code] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
      const obj=gl.createShader(type);gl.shaderSource(obj,code);gl.compileShader(obj);
      if(!gl.getShaderParameter(obj,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(obj));
      gl.attachShader(shader,obj);gl.deleteShader(obj);
    }
    gl.linkProgram(shader);
    if(!gl.getProgramParameter(shader,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(shader));
    const u={};
    for(const name of ['view','scale','color','axis','light','detail','contrast','kind','flow','eye','grain','size','paper'])
      u[name]=gl.getUniformLocation(shader,name==='color'?'color[0]':name);
    return {shader,u};
  }
  let form,ink,paper,pile,hairs;
  function printProgram(){
    if(!ink){
      ink=program(inkVertex,inkFragment);
      gl.bindVertexArray(surface);
      attribute(3,inkSurface(normals,indices,read(2,Uint8Array,4)),4);
      paper=makePaper(gl);
    }
    return ink;
  }
  const count=116000;
  function fibers(){
    pile=program(hairVertex,hairFrag);
    hairs=gl.createVertexArray();gl.bindVertexArray(hairs);
    const buf=[0,1,2].map(()=>new Float32Array(count*3));
    let seed=233701;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    for(let i=0;i<count;i++){
      const j=Math.floor(rnd()*indices.length/3)*3;
      let a=rnd(),b=rnd();if(a+b>1){a=1-a;b=1-b;}
      const length=.32+rnd()*.65;
      for(let k=0;k<3;k++){
        const idx=i*3+k, i0=indices[j]*3+k, i1=indices[j+1]*3+k, i2=indices[j+2]*3+k;
        buf[0][idx]=a*positions[i0]+b*positions[i1]+(1-a-b)*positions[i2];
        buf[1][idx]=a*normals[i0]+b*normals[i1]+(1-a-b)*normals[i2];
        buf[2][idx]=length*(buf[1][idx]+.67*(rnd()-.5));
      }
    }
    buf.forEach((b,i)=>{attribute(i,b);gl.vertexAttribDivisor(i,1);});
  }
  return (s,width,height,transparent=false,thumb=false)=>{
    if (canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
    gl.viewport(0,0,width,height);
    gl.clearColor(...(transparent?[0,0,0,0]:[...rgb(s.bg),1]));
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);
    const {pitch,yaw,zoom}=s;
    const cp=Math.cos(pitch),sp=Math.sin(pitch),ca=Math.cos(yaw),sa=Math.sin(yaw);
    const view=[ca,-sa*sp,sa*cp, 0,cp,sp, -sa,-ca*sp,ca*cp];
    const headroom=.346*Math.abs(cp)+.544*Math.abs(sp);
    const fit=Math.min(width*.858,height*Math.min(1.024,.451/headroom))*zoom;
    const angle=s.angle*Math.PI/180;
    function use({shader,u},mesh){
      gl.useProgram(shader);gl.bindVertexArray(mesh);
      gl.uniformMatrix3fv(u.view,false,view);
      gl.uniform2f(u.scale,2*fit/width,2*fit/height);
      gl.uniform3fv(u.color,s.colors.flatMap(rgb));
      gl.uniform2f(u.axis,Math.cos(angle),Math.sin(angle));
      gl.uniform1i(u.kind,s.kind);
      for(const name of ['detail','contrast','light','flow','eye'])gl.uniform1f(u[name],s[name]??0);
    }
    if(s.kind>=6){
      use(printProgram(),surface);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_3D,paper);
      gl.uniform1i(ink.u.paper,0);
      gl.uniform1f(ink.u.grain,s.grain??82);
      gl.uniform1f(ink.u.size,s.size??42);
    }else{
      form??=program(vertex,fragment);
      use(form,surface);
    }
    gl.drawElements(gl.TRIANGLES,indices.length,indices.BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,0);
    if(s.kind===1&&!thumb){
      if(!hairs)fibers();
      use(pile,hairs);
      gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);gl.drawArraysInstanced(gl.LINES,0,2,count);
      gl.depthMask(true);gl.disable(gl.BLEND);
    }
    gl.bindVertexArray(null);
  };
}
