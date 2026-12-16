function makeWheel(root){
 root.innerHTML='<div class="disk">'+COLORS.map((c,i)=>'<i style="--h:'+c+';transform:rotate('+i*90+'deg)"></i>').join('')+'</div><div class="bulbs">'+Array.from({length:16},(_,i)=>'<b style="--i:'+i+'"></b>').join('')+'</div><div class="pointer"></div><div class="hub">'+icon('spin')+'</div>';
 const disk=root.querySelector('.disk');
 let angle=315,frame,locked=false;disk.style.transform='rotate(315deg)';
 function spin(available,done){
  if(locked||!available.length)return;
  locked=true;root.classList.add('spinning');root.classList.remove('ready');
  const c=available[Math.floor(Math.random()*available.length)],target=(315-c*90+360)%360;
  const delta=1440+(target-angle+360)%360,t0=performance.now();
  let last=-1;
  function draw(t){
   const u=Math.max(0,Math.min(1,(t-t0)/2940)),ease=1-(1+3*u)*Math.pow(1-u,3);
   const a=angle+delta*ease;
   disk.style.transform='rotate('+a+'deg)';
   const tooth=Math.floor(a/30);
   if(tooth!==last){AudioFX.play('tick');last=tooth}
   if(u<1)frame=requestAnimationFrame(draw);
   else{
    angle=target;root.classList.remove('spinning');disk.children[c].classList.add('selected');
    AudioFX.play('ding');done(c)
   }
  }
  frame=requestAnimationFrame(draw)
 }
 function unlock(){locked=false;root.classList.add('ready');disk.querySelector('.selected')?.classList.remove('selected')}
 unlock();return {spin,unlock,stop(){cancelAnimationFrame(frame)}}
}
