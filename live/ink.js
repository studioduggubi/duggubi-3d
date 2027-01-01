// Diffuse normals and baked visibility over the triangle graph. Unlike a spatial
// blur this never jumps across the gap from the foreleg to the chest. Keep the
// original positions to preserve the outline at every angle.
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

// The furthest surface seen at each pixel. Output view-space normals and Z,
// so no lit surroundings or picture have to be baked into the transparent PNG.
export const backFragment=`#version 300 es
precision highp float;
in vec3 n;
in vec3 w;
out vec4 back;
void main(){back=vec4(.5+.5*normalize(n),.5+.5*w.z);}`;

// Store back-facing XY and depth with separate coverage. Minified samples
// can then be divided by coverage without black leaking in from open air.
export const opalBackFragment=`#version 300 es
precision highp float;
in vec3 n;
in vec3 w;
out vec4 back;
void main(){back=vec4(.5+.5*normalize(n).xy,.5+.5*w.z,1.);}`;

// The sharp background and glass use the very same texture and camera crop.
export const plateVertex=`#version 300 es
void main(){
  vec2 xy=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
  gl_Position=vec4(xy,0.,1.);
}`;
const plateSource=`
uniform highp sampler2D sheet;
uniform vec2 plateScale,plateCenter;
vec2 plateUV(vec2 at){return (at-plateCenter)*plateScale+.5;}
`;
export const plateFragment=`#version 300 es
precision highp float;
uniform vec2 frameSize;
${plateSource}
out vec4 pixel;
void main(){pixel=vec4(texture(sheet,plateUV(gl_FragCoord.xy/frameSize)).rgb,1.);}
`;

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
uniform highp sampler2D backPlate;
uniform float clarity,fit;
uniform vec2 frameSize;
uniform bool clearAlpha,hasBacking;
uniform vec3 seedShift;
uniform float haze,iridescence,bend;
${plateSource}
vec3 exitField(vec2 coord,float lod,vec2 stepSize,vec3 fallback){
  // Integrate four staggered taps to soften transitions between distant legs.
  vec4 d=textureLod(backPlate,coord+vec2(.35,.83)*stepSize,lod)
        +textureLod(backPlate,coord+vec2(-.83,.35)*stepSize,lod)
        +textureLod(backPlate,coord+vec2(-.35,-.83)*stepSize,lod)
        +textureLod(backPlate,coord+vec2(.83,-.35)*stepSize,lod);
  return mix(fallback,d.xyz*(2./max(.025,d.a))-1.,smoothstep(.08,.98,d.a));
}
float sat(float t){return clamp(t,0.,1.);}
vec3 ramp(float v){
  float t=sat(v)*3.;
  vec3 a=mix(color[0],color[1],smoothstep(0.,1.,t));
  vec3 b=mix(color[2],color[3],smoothstep(2.,3.,t));
  // Remain saturated where two opposing inks would otherwise turn grey.
  float q=smoothstep(1.,2.,t);
  vec3 dye=mix(a,b,q);
  vec3 crossed=a-b;
  float purity=length(crossed)*.69;
  float centre=4.*q*(1.-q);
  vec3 prismatic=vec3(crossed.y-crossed.z,crossed.z-crossed.x,crossed.x-crossed.y);
  return dye+prismatic*.113*centre*smoothstep(.81,1.18,purity);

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
  // A deterministic tiny print at each exposure. The form and lighting
  // never depend on this clock. The footprint of a grain follows the model.
  vec4 dots=texture(paper,uv+.5+seedShift)-.5;
  vec4 dust=texture(paper,uv.zxy*2.35+.31+seedShift.yzx)-.5;
  float pulp=texture(paper,uv.yzx*5.39-.22+seedShift.zxy).r-.5;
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
  if(kind==10){
    // Satin resin. The chrome of the interface and the paper behind the
    // sculpture stay sharp. All optical computations are in the lens itself.
    vec3 V=normalize(n);
    vec2 screen=gl_FragCoord.xy/frameSize;
    vec2 scale2=fit/frameSize;
    vec3 I=vec3(0.,0.,-1.);
    vec3 T=refract(I,V,.687);
    vec3 R=reflect(I,V);
    vec2 key=vec2(cos(a),sin(a));
    vec2 side=vec2(-key.y,key.x);
    // Trace to the far wall, then average a cone of outgoing directions.
    // Filter at constant object-space width across zoom and PNG resolution.
    vec2 step0=T.xy/max(.63,-T.z);
    float backSize=scale2.x*float(textureSize(backPlate,0).x);
    float mip=log2(max(1.,backSize*.033));
    vec3 nearest=exitField(screen,mip,scale2*.018,vec3(0.,0.,w.z));
    float d0=max(0.,w.z-nearest.z);
    vec2 hit=screen+scale2*step0*min(.76,d0)*.59;
    vec3 farWall=exitField(hit,mip+.21,scale2*.022,nearest);
    vec3 E=normalize(vec3(farWall.xy,-sqrt(max(.002,1.-dot(farWall.xy,farWall.xy)))));
    float depth=min(.90,max(0.,w.z-mix(nearest.z,farWall.z,.58)));
    float thick=smoothstep(.018,.87,depth);
    float rough=haze*.01;
    float clearPart=clarity*.01;
    float strength=iridescence*.01;
    float lens=bend*.01;
    float f=sat(V.z);
    float edge=1.-f;
    float wide=smoothstep(.1,1.,edge);
    float fresnel=.027+.973*edge*edge*edge*edge;
    float lightIn=dot(-E,L);
    float lightOut=dot(V,L);
    float facingKey=dot(V.xy,key);
    float around=dot(V.xy,side);
    float exitAngle=dot(E,T);
    float roll=dot(R.xy,key);
    float lateral=dot(R.xy,side);
    float sweep=dot(w.xy,axis);
    float inner=smoothstep(.25,.79,1.-abs(exitAngle));
    float lift=smoothstep(-.71,.80,lightOut-.33*contact);
    vec3 flecks=texture(paper,uv.zxy*.93+.46+seedShift.xzy,-.45).rgb-.5;
    float stipple=amount*(dot(flecks,vec3(.88,.67,.48))+.21*fleck);
    float dusting=amount*(.56*fleck+.19*dust.g+.18*dots.b)+.22*stipple;
    // Split a saturated dye from a milky, lit one. Which plane sees each
    // colour depends on both the controls and the optical path through it.
    vec3 A=color[1],B=color[2];
    vec3 lum=vec3(.2126,.7152,.0722);
    float la=dot(A,lum),lb=dot(B,lum);
    // Cross the shadow through a tinted intermediate rather than grey.
    vec3 vivid=mix(B,A,smoothstep(-.28,.28,la-lb));
    vec3 dusk=mix(A,B,smoothstep(-.28,.28,la-lb));
    vec3 chroma=vec3(vivid.b-vivid.g,vivid.r-vivid.b,vivid.g-vivid.r);
    vec3 sea=clamp(vivid*.66+chroma*.49+dusk*.41,0.,1.);
    float slope=.46*sweep+.235*(lightOut-.18)+.095*lightIn
                +.072*dot(E.xy,axis)+.045*sin(5.1*u+flow)+.065*sin(flow);
    float melt=.585+amp*(.57*sweep+volume*(slope-.46*sweep-.155*contact))
               +.108*dusting;
    float grade=smoothstep(.10,.89,melt);
    vec3 dark=dusk*.76+sea*.045;
    float arc=4.*grade*(1.-grade)*smoothstep(.36,1.17,length(A-B));
    vec3 dye=mix(mix(B,A,grade),sea,arc*.73);
    // Secondary scattering softens broad planes. The low light stays
    // coloured even with two close or identical inks.
    float basin=volume*sat(.38*thick+.44*contact+.29*(1.-lift)+.23*inner);
    vec3 milk=mix(vec3(1.),mix(A,B,.21),.32);
    float bleed=sat(.16+.39*lift+.18*lightIn-.23*basin-.22*wide+.068*dusting);
    vec3 resin=mix(dye,milk,bleed*.61);
    resin*=1.-(.22*basin+.08*contact+.08*wide)*volume;
    resin=mix(resin,dark,sat(.14*basin+.34*contact+.2*wide)*volume);
    // Indirect light is caught just inside the wall opposite the key.
    float knee=roll+.42+.265*R.z-.13*lateral;
    float catchLight=exp(-10.*abs(knee))*(.22+.78*smoothstep(.06,.73,edge));
    float boundary=exp(-12.*abs(exitAngle-.70+.079*around))*(.25+.75*thick);
    float returnRay=sat(.53*catchLight+.41*boundary+.24*inner*wide);
    vec3 pool=mix(B,A,.73+.24*sin(6.*sweep+3.2*around));
    resin=mix(resin,pool,volume*returnRay);
    // Interference is coupled to incidence and the opposing wall, never to
    // the grain clock. Only a small part of the curved meniscus catches it.
    float phase=4.1*f+.72*dot(E.xy,side)+1.61*facingKey+1.24*depth;
    phase+=.33*dot(A-B,vec3(.73,.52,-.34));
    vec3 wheel=.5+.5*cos(vec3(phase*1.78)+vec3(.32,2.32,4.48));
    vec3 glint=pow(max(wheel,vec3(0.)),vec3(.74));
    glint=mix(glint,mix(A,B,.5),.125)+.173;
    float field=dot(p,vec3(4.13,2.56,3.84))+.74*dot(V.xy,axis)+1.7*E.x;
    float aperture=.19+.81*smoothstep(-.83,.66,sin(field*1.63+2.1*f));
    float horizon=f-.31+.105*dot(E.xy,key)-.083*around;
    float rimArc=exp(-15.*abs(horizon))*(.12+.88*smoothstep(-.35,.87,abs(around)-.3*facingKey));
    float slot=exp(-10.*abs(roll-.51+.25*lateral+.11*R.z))*
               smoothstep(-.68,.32,R.z)*smoothstep(-.28,.74,lateral);
    float gate=smoothstep(.05,.78,abs(around)+.26*lightIn-.27*facingKey);
    float spectrum=sat(.94*rimArc+.52*slot+.56*boundary*gate+.61*catchLight);
    float film=volume*strength*sat(1.7*spectrum)*(.35+.65*aperture);
    // The deeper fold traps the darker dye; the rim picks up the second
    // bounce from its neighbour. Both follow material thickness on rotation.
    float foldInk=sat(.45*contact+.57*basin-.30*lift+.23*wide);
    resin=mix(resin,dusk,.35*foldInk*volume);
    resin=mix(resin,glint,film);
    float reflected=smoothstep(.27,.87,-facingKey-.32*around)*smoothstep(-.37,.13,lightIn+.19*around);
    float fillet=exp(-25.*abs(knee+.065))*reflected;
    resin=mix(resin,mix(vivid,glint,film),volume*sat(.25*reflected+.68*fillet));
    // Two studio sources: a frosted roof light and a fine polished slit.
    float panel=smoothstep(.55,.97,roll+.18*R.z)*smoothstep(-.56,.28,R.z);
    float slitDist=abs(roll-.865+.09*R.z+.11*lateral);
    float slit=exp(-21.*slitDist)*smoothstep(-.12,.33,R.z)*smoothstep(.38,.86,-lateral);
    float highlight=exp(-28.*abs(f-.42+.07*around))*smoothstep(.32,.99,facingKey)*aperture;
    float hair=exp(-36.*abs(f-.205-.046*around))*(.27+.73*lift);
    float grazing=exp(-16.*abs(1.-f-.713-.086*lightIn));
    float polished=pow(max(0.,dot(R,normalize(vec3(key*.69,.724)))),14.);
    float sheen=volume*sat(.41*panel+.30*slit+.76*hair+.37*fresnel+.18*catchLight+
                            .57*highlight+.19*polished+.17*grazing*aperture);
    resin=mix(resin,vec3(1.),sheen);
    // A soft internal return at the boundary between coated and clear glass.
    float vein=exp(-18.*abs(roll+.43*R.z+.54+.12*lateral))*gate;
    resin+=vec3(.32,.275,.246)*volume*vein*aperture*strength;
    float mid=1.-abs(2.*dot(resin,lum)-1.);
    resin+=stipple*(.026+.074*mid);
    resin+=amount*(.115*dots.a+.077*dust.b+.092*pulp)+.091*dusting;
    // Absorption rises through the belly. The meniscus is darker and
    // catches a sharper reflection; a narrow path preserves the wordmark.
    float absorption=.275+volume*(.32*basin+.27*wide+.23*contact+.25*inner+.34*fresnel);
    float opacity=1.-clearPart*sat(1.23*(1.-absorption));
    opacity+=clearPart*(.23*film+.32*sheen+.20*returnRay+.285*dusting);
    opacity=sat(opacity);
    resin=clamp(resin,0.,1.);
    if(hasBacking){
      float optical=volume*lens;
      vec2 deflect=step0*.30+E.xy*.070;
      vec2 delta=deflect*(depth+.024)*optical;
      vec2 scattering=vec2(dots.r+.48*dust.b,dots.g+.46*dust.g);
      float spread=rough*rough*(.009+.034*thick);
      vec2 beam=screen+(delta+spread*scattering*amount)*scale2;
      vec2 coord=plateUV(beam);
      vec2 prism=(V.xy+.31*E.xy)*scale2*plateScale*optical*strength*(.004+.011*spectrum);
      vec2 texels=vec2(textureSize(sheet,0))*plateScale/frameSize;
      float pixels=fit*rough*rough*(.006+.034*thick);
      float lod=log2(max(1.,pixels*texels.x));
      vec3 under=vec3(textureLod(sheet,coord+prism,lod).r,
                      textureLod(sheet,coord,lod).g,textureLod(sheet,coord-prism,lod).b);
      under=mix(under,vec3(1.),rough*rough*(.06+.14*thick));
      pixel=vec4(mix(under,resin,opacity),1.);
    }else{
      pixel=clearAlpha?vec4(resin*opacity,opacity):vec4(mix(vec3(1.),resin,opacity),1.);
    }

    return;
  }
  if(kind==9){
    // Back surface data is sampled along the refracted ray. Keep the polished
    // edge thin and let the back of a limb show through the sandblasted face.
    vec3 V=normalize(n);
    vec2 screen=gl_FragCoord.xy/frameSize;
    vec4 exitPoint=texture(backPlate,screen);
    float depth=max(.0,w.z-(exitPoint.a*2.-1.));
    vec3 ray=refract(vec3(0.,0.,-1.),V,.725);
    vec2 offset=ray.xy*depth*.68*fit/frameSize;
    // Blur the transmitted surface in a small, stable disk.
    vec4 soft=vec4(0.);
    for(int i=0;i<8;i++){
      float a2=float(i)*2.39996;
      vec2 delta=vec2(cos(a2),sin(a2))*sqrt(float(i)+.5)*.009*fit/frameSize;
      soft+=texture(backPlate,clamp(screen+offset+delta,0.,1.));
    }
    vec3 exitNormal=normalize(soft.rgb*.25-1.);
    vec4 farPoint=soft*.125;
    float thickness=sat(.5*depth+.58*max(.0,w.z-(farPoint.a*2.-1.)));
    float backlit=dot(-exitNormal,L);
    float frost=grit*.50+amount*(.13*dust.g+.07*dots.b);
    float clarity01=.01*clarity;
    float f=sat(V.z);
    float rim=pow(1.-f,1.25);
    float wide=pow(1.-f,.55);
    float foot=pow(sat(dot(V,normalize(vec3(.21,-.92,.25)))),1.7);
    float fold=.25*contact+.36*abs(backlit)+.25*thickness;
    vec3 R=reflect(vec3(0.,0.,-1.),V);
    vec2 key=vec2(cos(a),sin(a));
    float along=dot(key,R.xy)+.22*R.z;
    float across=dot(vec2(-key.y,key.x),R.xy);
    // Reflected strip lights and a fine internal secondary edge.
    float strip=exp(-19.*abs(along-.64+.07*across+.11*frost))
               *smoothstep(-.35,.35,R.z);
    float windowLight=smoothstep(.52,.88,along)*smoothstep(-.15,.47,R.z);
    float caustic=exp(-24.*abs(along+.58+.24*R.z+.16*frost));
    float foil=exp(-21.*abs(f-.22-.035*frost));
    float innerEdge=smoothstep(.49,.95,1.-abs(exitNormal.z));
    float bend=.115*backlit+.08*dot(ray.xy,axis)+.068*sin(flow+u*6.2+1.3*exitNormal.y);
    float sweep=dot(w.xy,axis);
    float cut=volume*(.266*diffuse+.14*foot+.1*rim-.18*contact+bend);
    v=.462+amp*(.43*sweep+cut+.067*sin(flow)+frost*.32);
    vec3 stain=ramp(v);
    vec3 lip=ramp(.53+.36*sin(.7+7.*sweep+.8*flow+1.6*V.y+1.56*V.x)+.06*frost);
    c=mix(stain,lip,volume*(.055+.45*wide));
    float edgeInk=sat(.56*wide+.49*rim+.38*contact+.19*foot+.38*innerEdge);
    // The far inner reflection breaks into colour just inside grazing angles.
    float spectrum=sin(10.5*V.z+1.7*exitNormal.y+.41*flow+.97*frost);
    float ribbon=sat(1.25*wide*volume)*smoothstep(-.6,.87,spectrum);
    float refraction=dot(V.xy,axis)+.45*backlit;
    vec3 band=ramp(.50+.24*refraction+.22*spectrum+.08*frost);
    c=mix(c,band,ribbon*.74);
    float cutLight=exp(-12.*abs(f-.45+.07*exitNormal.x+.053*frost));
    c=mix(c,color[0],sat(.65*rim+.18*contact+.06*fold));
    c=mix(c,color[2],volume*(.76*caustic+.55*cutLight));
    c=mix(c,color[1],volume*.45*innerEdge*wide);
    c*=1.+.08*diffuse-.17*contact;
    // Preserve the parent ink under the jaw and in the inside folds.
    float under=volume*smoothstep(.10,.6,contact-.51*diffuse+.29*foot+.25*rim);
    c=mix(c,color[1],.42*under*(1.-.69*caustic));
    c=mix(c,color[2],.14*wide*volume*smoothstep(.23,.63,diffuse));
    // Scatter light through the volume, not the image behind the silhouette.
    float mist=sat(.30-.39*edgeInk+.14*diffuse+.08*backlit+.25*frost);
    c=mix(c,vec3(1.),mist*.61);
    float gleam=sat(volume*(.75*strip+.39*windowLight+1.08*foil+.12*caustic));
    c=mix(c,vec3(1.),gleam);
    c+=amount*(.18*dots.a+.11*dust.b+.13*pulp);
    float core=sat(.085+.24*volume*fold+.08*thickness-.09*diffuse);
    float opacity=sat(core+volume*(edgeInk*.55+.13*under+rim*.57+.19*caustic+.16*ribbon+.11*cutLight)+frost*.89);
    opacity=mix(1.,opacity,clarity01);
    opacity=sat(opacity+clarity01*(-.19*(1.-edgeInk)+.46*gleam+.16*frost));
    opacity*=1.-.52*clarity01*clarity01*(1.-rim)*(.45+.55*(1.-gleam));
    c=clamp(c,0.,1.);
    if(hasBacking){
      // Refraction depends on the front surface and the distance to the exit.
      // A rough glass samples a wider cone as the light travels farther.
      float rough=haze*.01;
      vec2 normalField=ray.xy*.20+exitNormal.xy*.029;
      vec2 parallax=normalField*min(.83,depth+.073)*volume;
      vec2 scatter=vec2(dots.r+.56*dust.b,dots.g+.63*dust.g);
      float spread=(.003+.038*rough*rough)*(.37+.91*thickness);
      vec2 beam=screen+(parallax+scatter*amount*spread*.93)*fit/frameSize;
      vec2 coord=plateUV(beam);
      vec2 texels=vec2(textureSize(sheet,0))*plateScale/frameSize;
      float pixels=fit*rough*rough*(.011+.026*thickness);
      float lod=log2(max(1.,pixels*texels.x));
      vec2 prism=(V.xy+.17*exitNormal.xy)*fit/frameSize*plateScale*.0028*volume;
      vec3 behind=vec3(textureLod(sheet,coord+prism,lod).r,
                       textureLod(sheet,coord,lod).g,textureLod(sheet,coord-prism,lod).b);
      // Preserve a crisp silhouette and let ink in the folds catch more light.
      float veil=sat(.072*rough+.17*rough*rough);
      float transmission=sat(1.-opacity);
      behind=mix(behind,vec3(1.),veil);
      vec3 scattered=mix(c,behind,transmission);
      scattered+=.06*transmission*amount*(dust.r+dots.b);
      pixel=vec4(clamp(scattered,0.,1.),1.);
      return;
    }
    // The WebGL drawing buffer uses premultiplied alpha. This also makes the
    // white preview match the exported layer composited over white.
    pixel=clearAlpha ? vec4(c*opacity,opacity) : vec4(mix(vec3(1.),c,opacity),1.);
    return;
  }else if(kind==6){
    vec3 V=normalize(n);
    float lightSide=dot(V,normalize(vec3(cos(a),sin(a),.34)));
    float open=smoothstep(.29,.92,openness);
    float edge=pow(1.-sat(V.z),1.63);
    float sweep=dot(vec2(w.x,w.y),axis);
    float broad=.59*sweep+.081*sin(5.7*u+flow+.71)+.068*sin(flow);
    float density=.499+amp*(broad+volume*(.253*lightSide-.207*contact+.11*w.z+.04*(open-.5)));
    float lip=edge*sat(.15+.71*V.x-.56*V.y);
    float printDot=grit*.193+amount*(.038*pulp+.062*dust.g);
    float sparkle=amount*(.094*dots.a+.077*dust.g+.051*pulp+.051*dots.b);
    density+=volume*(.046*edge+.03*bounce);
    float tint=density+printDot*(.94-.36*smoothstep(.23,.46,abs(density-.49)));
    c=mix(ramp(density),ramp(tint),.78);
    c+=volume*(.085*edge*(.31+open)+.032*bounce)*color[3];
    c*=1.+volume*(.13*(diffuse-.22)-.35*contact);
    // A low, broad return from the print under the jaw. No body-part masks.
    float returnLight=smoothstep(.35,1.,dot(V,normalize(vec3(.36,-.88,.27))));
    float reflected=volume*open*(.48*lip+.17*edge+.48*returnLight);
    vec3 returnColour=mix(color[2],color[3],.24+.56*lip);
    c=mix(c,returnColour,clamp(reflected*(1.-smoothstep(.32,.7,density))+grit*.077*returnLight,0.,.89));
    c+=sparkle+amount*.056*(dust.r+dots.b);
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
  if(kind!=6)c*=1.+volume*(.30*(diffuse-.28)+.17*(facing-.55)-.45*contact);
  if(kind!=6)c+=volume*(color[1]*.32+color[2]*.18)*bounce;
  pixel=vec4(clamp(c,0.,1.),1.);
}`;

// A seamless seeded volume shared between grain, riso, aurora and glass. Mipmaps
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
