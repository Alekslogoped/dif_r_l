const AudioFX=(()=>{
 let ctx,bus,noise,musicTimer,beat=0,enabled=pref('audio','on')==='on',music=pref('music','off')==='on';
 function start(){
  if(!enabled)return;
  try{
   if(!ctx){
    ctx=new (window.AudioContext||window.webkitAudioContext)();
    noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
    const f=noise.getChannelData(0);for(let i=0;i<f.length;i++)f[i]=2*Math.random()-1
   }
   if(ctx.state==='suspended')ctx.resume().catch(()=>{});
   if(!bus){bus=ctx.createGain();bus.gain.value=.5;bus.connect(ctx.destination)}
   if(music&&!musicTimer)musicTimer=setInterval(song,390)
  }catch{}
 }
 function note(hz,d=.2,v=.14,delay=0,end=hz,type='sine',attack=.009){
  if(!bus)return;
  let t=ctx.currentTime+delay,g=ctx.createGain(),source;
  if(type==='noise'){
   source=ctx.createBufferSource();source.buffer=noise;
   let f=ctx.createBiquadFilter();f.type='bandpass';f.Q.value=1;f.frequency.value=hz;source.connect(f);f.connect(g)
  }else{
   source=ctx.createOscillator();source.type=type;source.frequency.setValueAtTime(hz,t);source.frequency.exponentialRampToValueAtTime(end,t+d*.8);source.connect(g)
  }
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+attack);g.gain.exponentialRampToValueAtTime(.00005,t+d);g.connect(bus);source.start(t);source.stop(t+d+.01)
 }
 function bell(h,t=0,v=.14,d=.62){note(h,d,v,t);note(h*2.01,d*.64,v*.18,t);note(h*3,d*.25,v*.06,t)}
 function melody(notes,gap=.082,v=.11){notes.forEach((h,i)=>h&&bell(h,i*gap,v))}
 function song(){
  const m=[784,0,988,1175,0,988,880,0,659,0,784,988,0,880,784,0,587,0,784,880,0,1175,1319,0,1175,0,988,880,784,0,0,0];
  if(m[beat])bell(m[beat]/2,0,.053,.8);
  if(beat%4===0)note([196,147,165,131,147,165,147,196][beat/4],1.25,.05);
  beat=(beat+1)%m.length
 }
 const effects={
  click(){note(650,.105,.18,0,250);note(1300,.06,.04,0,800,'noise')},
  tick(){note(760,.046,.082,0,480,'triangle',.002);note(2050,.035,.082,0,1200,'noise',.002)},
  ding(){melody([880,1319],.075)},
  pop(){[395,542,730].forEach((v,i)=>note(v,.14,.17,i*.085,v*2.1))},
  swoosh(){note(970,.43,.12,0,850,'noise',.14)},
  stars(){melody([1047,1319,1568,2093],.071,.085)},
  oops(){note(400,.24,.2,0,175);note(245,.17,.13,.14,360)},
  open(){melody([523,659,784,1047,1319,1568,2093],.1)},
  palette(){melody([784,1047,1175,1568])},
  drop(){note(330,.18,.2,0,920);note(560,.13,.09,.092,1460)},
  fill(){note(400,.32,.15,0,750);note(730,.32,.093,.055,920);note(800,.3,.06,0,870,'noise',.05)},
  brush(){note(2400,.16,.038,0,1800,'noise',.04)},
  undo(){note(290,.126,.16,0,680,'triangle')},
  laugh(){[0,.14,.27].forEach((t,i)=>{note(555+90*i,.17,.16,t,350+60*i,'triangle',.035);note(1090+i*180,.15,.037,t,770+i*80)})},
  finish(){
   for(let i=0;i<153;i++)note(830+Math.random()*1300,.09+Math.random()*.12,.04+Math.random()*.05,Math.random()*3.15,600,'noise',.002);
   melody([523,659,784,0,1047,988,880,784,698,880,1047,0,1175,1047,988,0,784,988,1175,1319,1047],.176,.15);
   [262,349,392,262].forEach((h,i)=>bell(h,[0,1.408,2.112,3.52][i],.12,.94))
  }
 };
 function reset(){clearInterval(musicTimer);musicTimer=null;if(bus)bus.disconnect();bus=null;start()}
 return {start,play(name){if(bus&&enabled)effects[name]?.()},get enabled(){return enabled},get music(){return music},
 toggle(){enabled=!enabled;remember('audio',enabled?'on':'off');reset()},
 toggleMusic(){music=!music;remember('music',music?'on':'off');reset()}}
})();
document.addEventListener('pointerdown',AudioFX.start,true);
document.addEventListener('keydown',AudioFX.start,true);
