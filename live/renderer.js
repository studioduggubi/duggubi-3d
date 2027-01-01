import {inkVertex,inkFragment,backFragment,opalBackFragment,inkSurface,makePaper,plateVertex,plateFragment} from './ink.js?v=opal1';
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
  attribute(0,positions);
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
    for(const name of ['view','scale','color','axis','light','detail','contrast','kind','flow','grain','size','paper','frameSize','fit','backPlate','clarity','clearAlpha','haze','seedShift','iridescence','bend','plateScale','plateCenter','sheet','hasBacking'])
      u[name]=gl.getUniformLocation(shader,name==='color'?'color[0]':name);
    return {shader,u};
  }
  
  const ink=program(inkVertex,inkFragment);
  attribute(3,inkSurface(normals,indices,read(2,Uint8Array,4)),4);
  const paper=makePaper(gl);
  const back=program(inkVertex,backFragment);
  const opalBack=program(inkVertex,opalBackFragment);
  const underlay=program(plateVertex,plateFragment);
  const sheet=gl.createTexture();
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D,sheet);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
  let priorSheet=null,depthView='';
  function bindSheet(source){
    // A photo is not uploaded or re-decoded as the light moves.
    if(priorSheet===source)return;
    gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,sheet);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,source);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.generateMipmap(gl.TEXTURE_2D);
    priorSheet=source;
  }
  const backPlate=gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D,backPlate);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  const fbo=gl.createFramebuffer(),depth=gl.createRenderbuffer();
  let bw=0,bh=0;
  function storage(w,h){
    if(bw===w&&bh===h)return;
    bw=w;bh=h;
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D,backPlate);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,backPlate,0);
    gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Glass framebuffer incomplete');
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  }
  storage(1,1);
  const type=indices.BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT;
  return (s,width,height,transparent=false)=>{
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
    const {pitch,yaw,zoom}=s;
    const cp=Math.cos(pitch),sp=Math.sin(pitch),ca=Math.cos(yaw),sa=Math.sin(yaw);
    const view=[ca,-sa*sp,sa*cp, 0,cp,sp, -sa,-ca*sp,ca*cp];
    const headroom=.346*Math.abs(cp)+.544*Math.abs(sp);
    const fit=Math.min(width*.858,height*Math.min(1.024,.451/headroom))*zoom;
    const angle=s.angle*Math.PI/180;
    function use({shader,u}){
      gl.useProgram(shader);
      gl.uniformMatrix3fv(u.view,false,view);
      gl.uniform2f(u.scale,2*fit/width,2*fit/height);
    }
    gl.bindVertexArray(surface);
    gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);
    // Reuse the rear surface during grain animation and ink edits.
    const camera=[s.kind,width,height,yaw,pitch,zoom].join('/');
    const glass=s.kind===9||s.kind===10;
    if(glass&&camera!==depthView){
      depthView=camera;
      const r=Math.min(.6,1024/Math.max(width,height));
      storage(Math.max(1,Math.round(width*r)), Math.max(1,Math.round(height*r)));
      gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.viewport(0,0,bw,bh);
      const polished=s.kind===10;
      if(polished)gl.clearColor(0,0,0,0);else gl.clearColor(.5,.5,0,0);gl.clearDepth(0);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.depthFunc(gl.GREATER);gl.cullFace(gl.FRONT);
      use(polished?opalBack:back);gl.drawElements(gl.TRIANGLES,indices.length,type,0);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,backPlate);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,polished?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
      if(polished)gl.generateMipmap(gl.TEXTURE_2D);
    }
    gl.viewport(0,0,width,height);
    gl.clearColor(...(transparent?[0,0,0,0]:[1,1,1,1]));
    gl.clearDepth(1);gl.depthFunc(gl.LESS);gl.cullFace(gl.BACK);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const layer=glass&&!transparent?s.sheet:null;
    let rx=1,ry=1,cy=.5;
    function sheetCoords(u){
      gl.uniform1i(u.sheet,2);
      gl.uniform2f(u.frameSize,width,height);
      gl.uniform2f(u.plateScale,rx,ry);
      gl.uniform2f(u.plateCenter,.5,cy);
    }
    if(layer){
      bindSheet(layer);
      const aspect=layer.width/layer.height,ratio=width/height;
      if(s.plate==='photo'){
        rx=Math.min(1,ratio/aspect);
        ry=Math.min(1,aspect/ratio);
      }else{
        const w=Math.min(width,height*1.67);
        rx=width/w;ry=height*aspect/w;
        cy=.5+(.5-(s.level??50)*.01)*.73;
      }
      gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.bindVertexArray(null);
      gl.useProgram(underlay.shader);sheetCoords(underlay.u);
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.bindVertexArray(surface);
    }
    use(ink);
    const u=ink.u;
    gl.uniform3fv(u.color,s.colors.flatMap(rgb));
    gl.uniform2f(u.axis,Math.cos(angle),Math.sin(angle));
    gl.uniform1i(u.kind,s.kind);
    sheetCoords(u);
    gl.uniform1i(u.hasBacking,layer?1:0);
    const t=(s.tick||0)%4096;
    gl.uniform3f(u.seedShift,(t*.754877666)%1,(t*.569840296)%1,(t*.438579025)%1);
    gl.uniform1f(u.fit,fit);
    gl.uniform1i(u.clearAlpha,transparent?1:0);
    for(const name of ['detail','contrast','light','flow','grain','size','clarity','haze','iridescence','bend'])
      gl.uniform1f(u[name],s[name]??0);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,backPlate);
    gl.uniform1i(u.backPlate,1);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_3D,paper);
    gl.uniform1i(u.paper,0);
    gl.drawElements(gl.TRIANGLES,indices.length,type,0);
    gl.bindVertexArray(null);
  };
}
