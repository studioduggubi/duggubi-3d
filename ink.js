// Diffuse normals and baked visibility over the triangle graph. Unlike a spatial
// blur this never jumps across the gap from the foreleg to the chest. Keep the
// original positions and the unfiltered attributes for the other six materials.
export function inkSurface(normals,indices,pigment){
  const count=normals.length/3;
  const row=new Uint32Array(count+1);
  for(const v of indices)row[v+1]++;
  for(let i=1;i<=count;i++)row[i]+=row[i-1];
  const cursor=row.slice(),adj=new Uint32Array(indices.length);
  // The closed mesh has two opposite half-edges per edge.
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2];
    adj[cursor[a]++]=b*4;
    adj[cursor[b]++]=c*4;
    adj[cursor[c]++]=a*4;
  }
  let field=new Float32Array(4*count),temp=new Float32Array(field.length);
  for(let i=0;i<count;i++){
    field[4*i]=normals[3*i];field[4*i+1]=normals[3*i+1];
    field[4*i+2]=normals[3*i+2];field[4*i+3]=pigment[4*i]/255;
  }
  for(let pass=0;pass<61;pass++){
    for(let i=0;i<count;i++){
      const v=i*4,end=row[i+1];
      let x=field[v],y=field[v+1],z=field[v+2],light=field[v+3];
      for(let j=row[i];j<end;j++){
        const u=adj[j];
        x+=field[u];y+=field[u+1];z+=field[u+2];light+=field[u+3];
      }
      const a=1/(1+end-row[i]);
      temp[v]=x*a;temp[v+1]=y*a;temp[v+2]=z*a;temp[v+3]=light*a;
    }
    const swap=field;field=temp;temp=swap;
  }
  return field;
}

export const inkVertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=3) in vec4 mass;
uniform mat3 view;
uniform vec2 scale;
out vec3 p;
out vec3 n;
out vec3 w;
out float openness;
void main(){
  p=position; n=view*mass.xyz; w=view*p;
  openness=mass.w;
  gl_Position=vec4(w.xy*scale, -w.z, 1.);
}`;

export const inkFragment=`#version 300 es
precision highp float;
in vec3 p;
in vec3 n;
in vec3 w;
in float openness;
out vec4 pixel;
uniform highp sampler3D paper;
uniform vec3 color[4];
uniform vec2 axis;
uniform float detail, light, contrast, flow, grain, size;
uniform int kind;
float sat(float t){return clamp(t,0.,1.);}
vec3 ramp(float v){
  float t=sat(v)*3.;
  vec3 a=mix(color[0],color[1],smoothstep(0.,1.,t));
  vec3 b=mix(color[2],color[3],smoothstep(2.,3.,t));
  return mix(a,b,smoothstep(1.,2.,t));
}
void main(){
  // All pigment is sampled in object space. Turning the sculpture reveals
  // another patch of the same fine grain. Only the light is in camera space.
  float amount=.01*grain;
  float k=detail*.01;
  float volume=1.6*k/(.6+k);
  float surface=smoothstep(0.,.31,k);
  vec3 pos=mix(vec3(w.xy,0.),p,surface);
  vec3 uv=p*(755.*exp2(-2.75*size*.01)/80.);
  vec4 dots=texture(paper,uv+.5)-.5;
  vec4 dust=texture(paper,uv.zxy*2.35+.31)-.5;
  float pulp=texture(paper,uv.yzx*5.39-.22).r-.5;
  float fleck=dots.r*1.08+dots.g*.54+dust.r*.87+dust.b*.5+.59*pulp;
  float grit=amount*fleck;

  float a=light*.0174532925;
  vec3 N=n/max(length(n),.24);
  vec3 L=normalize(vec3(cos(a),sin(a),.63));
  float diffuse=dot(N,L);
  float facing=sat(N.z);
  float turn=1.-facing;
  float back=dot(N,normalize(vec3(.81,-.49,-.25)));
  float bounce=smoothstep(.27,1.,back)*turn;
  float contact=1.-smoothstep(.24,.86,openness);
  float lightness=volume*(diffuse-.15);
  float t=dot(pos.xy,axis)+.046*pos.z;
  float u=dot(pos.xy,vec2(-axis.y,axis.x))-.21*abs(pos.z);
  float shift=.125*sin(flow);
  float relief=volume*(.392*(diffuse-.14)+.39*w.z-.33*contact+.21*bounce);
  float amp=.52+contrast*.0105;
  float v;
  vec3 c;
  if(kind==6){
    v=.487+amp*(t*.635+.056*sin(7.2*u+flow)+relief*.95+shift);
    float edge=1.-smoothstep(.14,.61,abs(v-.5));
    vec3 dye=ramp(v+grit*(.20+.27*edge));
    c=mix(ramp(v),dye,.86);
    c+=amount*((dots.b+.72*dust.g)*.24+.08*dots.a+.2*pulp);
  }else if(kind==7){
    float shape=cos(7.2*u+1.2+flow)*.085+.052*sin(8.*t+4.*u+flow);
    v=.416+amp*(.26*u+.24*t+shape+shift+relief*.94);
    float d=mix(.086,.016,contrast*.01);
    float lo=smoothstep(.155-d,.155+d,v+grit*.38);
    float mid=smoothstep(.49-d,.49+d,v+amount*(dots.b+dust.a*.79)*.53);
    float hi=smoothstep(.82-d,.82+d,v+amount*(dots.g+dust.g)*.50);
    c=mix(color[0],color[1],lo);
    c=mix(c,color[2],mid);
    c=mix(c,color[3],hi);
    c=mix(c,color[1],.15*(1.-lo));
    c+=amount*.15*(dots.r+dust.g+pulp);
  }else{
    float bend=.7*sin(6.2*u+flow+1.35)+.25*cos(9.*t+3.*u+flow*.7);
    float field=10.7*t+3.23*bend+.76+relief*2.6+.33*lightness+1.5*sin(flow);
    v=.47+amp*(.36*sin(field)+.084*cos(5.4*u-flow)+relief*.60);
    c=ramp(v+.411*grit);
    c+=amount*.17*(dots.a+dust.b+pulp);
  }
  // A diffuse second pass describes the planes even with a custom single ink.
  c*=1.+volume*(.30*(diffuse-.28)+.17*(facing-.55)-.45*contact);
  c+=volume*(color[1]*.32+color[2]*.18)*bounce;
  pixel=vec4(clamp(c,0.,1.),1.);
}`;

// A seamless seeded volume shared between the three printed finishes. Mipmaps
// filter the flecks at grazing angles without any per-frame random jitter.
export function makePaper(gl){
  const side=80;
  const tile=new Uint8Array(side*side*side*4);
  let seed=0x88a213bf;
  for(let i=0;i<tile.length;i++){
    seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
    tile[i]=seed>>>24;
  }
  const texture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_3D,texture);
  gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,side,side,side,0,gl.RGBA,gl.UNSIGNED_BYTE,tile);
  gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.generateMipmap(gl.TEXTURE_3D);
  return texture;
}
