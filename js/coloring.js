// Все данные страниц встроены как PNG в обычные скрипты, включая карты областей.
// Так Canvas остаётся доступным для экспорта и при открытии через file://.
const BOOK=[],Paint=(()=>{
 const W=1600,H=1200,cache=new Map();
 const canvas=(w=W,h=H)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
 async function raster(url){const im=new Image();im.src=url;await im.decode();return im}
 async function page(story,edition=2){
  const id=story;
  if(!cache.has(id))cache.set(id,(async()=>{
   const [outline,mask]=await Promise.all([raster(BOOK[id].ink),raster(BOOK[id].areas)]);
   const c=canvas(),ctx=c.getContext('2d',{willReadFrequently:true});
   ctx.drawImage(outline,0,0,W,H);const line=ctx.getImageData(0,0,W,H).data;
   ctx.drawImage(mask,0,0);const data=ctx.getImageData(0,0,W,H).data;
   const ids=new Uint8Array(W*H),paths={};
   // Непересекающиеся горизонтальные отрезки покрывают все пиксели до середины контура.
   for(let y=0;y<H;y++){
    let last=0,x0=0;
    for(let x=0;x<=W;x++){
     const p=y*W+x,m=x===W?0:data[p*4];
     if(x<W)ids[p]=line[p*4]>165?m:0;
     if(m!==last){
      if(last)(paths[last]??=new Path2D()).rect(x0,y,x-x0,1);
      last=m;x0=x
     }
    }
   }
   return {outline,ids,paths}
  })());
  return cache.get(id)
 }
 function draw(ctx,pg,action){
  if(action.clear){ctx.fillStyle='#ffffff';ctx.fillRect(0,0,W,H);return}
  const path=pg.paths[action.id];if(!path)return;
  ctx.fillStyle=action.color;
  if(!action.pts){ctx.fill(path);return}
  ctx.save();ctx.clip(path);
  const [x,y,...rest]=action.pts;
  ctx.strokeStyle=action.color;ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=action.size;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+.01,y);
  for(let i=0;i<rest.length;i+=2)ctx.lineTo(rest[i],rest[i+1]);
  ctx.stroke();ctx.restore()
 }
 function replay(ctx,pg,actions){
  let start=actions.findLastIndex?.(a=>a.clear)??-1;
  draw(ctx,pg,{clear:true});
  for(let i=start+1;i<actions.length;i++)draw(ctx,pg,actions[i])
 }
 function compose(layer,pg,width){
  const out=canvas(width,width*3/4),ctx=out.getContext('2d');
  ctx.imageSmoothingQuality='high';ctx.drawImage(layer,0,0,out.width,out.height);
  ctx.globalCompositeOperation='multiply';ctx.drawImage(pg.outline,0,0,out.width,out.height);
  return out
 }
 async function preview(id,actions,width,edition=2){
  let pg=await page(id,edition),base=canvas();
  replay(base.getContext('2d'),pg,actions);return compose(base,pg,width)
 }
 async function create(container,id,initial=[],edition=2){
  const pg=await page(id,edition),base=canvas(),ctx=base.getContext('2d'),anim=canvas(),fx=anim.getContext('2d');
  const ink=pg.outline.cloneNode();ink.className='ink';ink.draggable=false;ink.alt=STORIES[id];
  base.className='paint';anim.className='paint fade';
  container.replaceChildren(base,anim,ink);
  let active=false,mode='fill',color=PAINTS[0],size=40,history=initial.slice(),future=[],drag=null,fade,lastBrush=0;
  replay(ctx,pg,history);
  function update(){
   const el=container.closest('.game');
   if(!el)return;
   el.querySelector('[data-act="undo"]').disabled=!history.length;
   el.querySelector('[data-act="redo"]').disabled=!future.length
  }
  function commit(a){history.push(a);future=[];update()}
  function finishFade(){if(fade){fade.cancel();fade=null}anim.style.opacity=0}
  function fill(a){
   finishFade();fx.clearRect(0,0,W,H);fx.save();fx.clip(pg.paths[a.id]);fx.drawImage(base,0,0);fx.restore();
   draw(ctx,pg,a);commit(a);
   fade=anim.animate([{opacity:1},{opacity:0}],{duration:230,easing:'ease-out'});
   AudioFX.play('fill')
  }
  function point(e){
   const r=container.getBoundingClientRect();
   return [Math.round((e.clientX-r.left)*W/r.width),Math.round((e.clientY-r.top)*H/r.height)]
  }
  base.onpointerdown=e=>{
   if(!active||drag||e.button!==0)return;
   const [x,y]=point(e),area=pg.ids[Math.min(H-1,y)*W+Math.min(W-1,x)];
   if(!area)return;
   if(mode==='fill'){fill({id:area,color});return}
   base.setPointerCapture(e.pointerId);finishFade();
   drag={pointer:e.pointerId,a:{id:area,color:mode==='erase'?'#ffffff':color,size,pts:[x,y]},moved:false};
   if(mode==='brush')draw(ctx,pg,drag.a)
  };
  base.onpointermove=e=>{
   if(!drag||drag.pointer!==e.pointerId)return;
   const [x,y]=point(e),a=drag.a,p=a.pts,last=p.slice(-2);
   if(Math.hypot(last[0]-x,last[1]-y)<(drag.moved?1:5))return;
   drag.moved=true;p.push(x,y);draw(ctx,pg,{...a,pts:[...last,x,y]});
   if(performance.now()-lastBrush>105){AudioFX.play('brush');lastBrush=performance.now()}
  };
  function up(e){
   if(!drag||drag.pointer!==e.pointerId)return;
   const {a,moved}=drag;drag=null;
   if(!moved&&mode==='erase')fill({id:a.id,color:'#ffffff'});
   else{commit(a);if(!moved)AudioFX.play('brush')}
  }
  base.onpointerup=base.onpointercancel=base.onlostpointercapture=up;
  return {get actions(){return history.slice()},get mode(){return mode},get size(){return size},get color(){return color},
   start(){active=true;update()},
   set(tool,paint=color,diameter=size){if(drag)return;mode=tool;color=paint;size=diameter;base.style.cursor=tool==='fill'?'pointer':'crosshair'},
   edit(type){
    if(drag)return;finishFade();
    if(type==='undo'&&history.length)future.push(history.pop());
    if(type==='redo'&&future.length)history.push(future.pop());
    if(type==='clear')commit({clear:true});
    replay(ctx,pg,history);update();AudioFX.play('undo')
   },
   snapshot(width=2560){return compose(base,pg,width)}
  }
 }
 return {create,page,preview}
})();
function download(canvas){
 const a=document.createElement('a');a.download='lora.png';a.href=canvas.toDataURL('image/png');document.body.append(a);a.click();a.remove()
}
