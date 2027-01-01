// Make a sharp object behind the sculpture. Refraction is performed by WebGL,
// not baked into these original, unblurred sheets.
export function typeSheet(logo){
  const sheet=document.createElement('canvas');
  sheet.width=2048;sheet.height=512;
  const ctx=sheet.getContext('2d');
  ctx.fillStyle='white';ctx.fillRect(0,0,2048,512);
  if(logo){
    const w=1992,h=w*45.05/547.97;
    ctx.clearRect(0,0,2048,512);
    ctx.drawImage(logo,(2048-w)/2,(512-h)/2,w,h);
    ctx.globalCompositeOperation='source-in';
    ctx.fillStyle='#101010';ctx.fillRect(0,0,2048,512);
    ctx.globalCompositeOperation='destination-over';
    ctx.fillStyle='#fff';ctx.fillRect(0,0,2048,512);
  }else{
    const letters='DUGGUBI';
    ctx.font='900 436px "Helvetica Neue", Arial, sans-serif';
    ctx.fillStyle='#101010';
    const widths=[...letters].map(ch=>ctx.measureText(ch).width);
    const gap=-21;
    const fullWidth=widths.reduce((a,b)=>a+b,0)+gap*(letters.length-1);
    ctx.translate(13,0);ctx.scale(2022/fullWidth,1);
    let pen=0;
    for(let i=0;i<letters.length;i++){
      ctx.fillText(letters[i],pen,412);
      pen+=widths[i]+gap;
    }
  }
  return sheet;
}

// Limit decoded input to one poster-sized texture. No URL or bytes from a
// photo are persisted, sent to a server, or included in the settings link.
export async function photoSheet(file){
  if(!file||file.size>45*1024*1024||!/^image\/(png|webp|jpe?g|heic|heif|avif)$/i.test(file.type))
    throw Error('45MB 이내의 JPG, PNG 또는 WebP 사진을 골라주세요.');
  const url=URL.createObjectURL(file);
  try{
    const img=new Image();img.src=url;
    await img.decode();
    const factor=Math.min(1,2048/Math.max(img.naturalWidth,img.naturalHeight));
    const sheet=document.createElement('canvas');
    sheet.width=Math.max(1,Math.round(img.naturalWidth*factor));
    sheet.height=Math.max(1,Math.round(img.naturalHeight*factor));
    const ctx=sheet.getContext('2d');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,sheet.width,sheet.height);
    ctx.drawImage(img,0,0,sheet.width,sheet.height);
    return sheet;
  }catch{
    throw Error('사진을 열 수 없어요. JPG나 PNG로 다시 시도해 주세요.');
  }finally{URL.revokeObjectURL(url);}
}
