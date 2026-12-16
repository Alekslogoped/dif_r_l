'use strict';
const $=(s,r=document)=>r.querySelector(s),all=(s,r=document)=>Array.from(r.querySelectorAll(s));
const stage=$('#stage'),screenEl=$('#screen'),overlay=$('#overlay'),effects=$('#effects');
let scale=1,screenName,level=1,count=20,phase,story,lastStory=Number(pref('story',-1)),cards=[],wheel,chosen,painting,pictureId,edition=2,afterClose,turn=0,hintTimer,reactionTimer,toastTimer,pageIndex=0;
const image=(src,cl='')=>`<img class="${cl}" draggable="false" alt="" src="${src}">`;
const art=(l,n)=>image(MATERIAL[l-1][n-1].image);
const hero=(pose=0)=>`<button data-act="hero" class="hero" aria-label="Лора" data-base="${pose}">${image('assets/characters/'+pose+'.webp')}</button>`;
const btn=(act,label,glyph,cl='')=>`<button class="round ${cl}" data-act="${act}" aria-label="${label}" title="${label}">${icon(glyph)}</button>`;
const pill=(act,label,glyph,cl='')=>`<button class="pill ${cl}" data-act="${act}">${glyph?icon(glyph):''}${label}</button>`;
const frame=content=>`<div class="easel"><div class="legs"></div><div class="rim"></div><div class="clip"></div><div class="tray"></div><div class="sheet">${content}</div></div>`;
const controls=(home=true)=>`<nav>${home?btn('home','Домой','home'):''}${btn('full','Во весь экран','full')+btn('audio','Звук','sound')}</nav>`;
function fit(){scale=Math.min(innerWidth/1920,innerHeight/1080);stage.style.transform='translate(-50%,-50%) scale('+scale+')'}
addEventListener('resize',fit);fit();
function sync(){
 let fs=!!(document.fullscreenElement||document.webkitFullscreenElement);
 for(let [act,glyph,title] of [['full',fs?'exit':'full',fs?'Выйти из полноэкранного режима':'Во весь экран'],['audio',AudioFX.enabled?'sound':'mute',AudioFX.enabled?'Выключить звук':'Включить звук']]){
  const b=$('[data-act="'+act+'"]');if(b){b.innerHTML=icon(glyph);b.title=title;b.setAttribute('aria-label',title)}
 }
 let music=$('.music');if(music){music.classList.toggle('on',AudioFX.music);music.setAttribute('aria-pressed',AudioFX.music)}
 fit()
}
document.addEventListener('fullscreenchange',sync);document.addEventListener('webkitfullscreenchange',sync);
async function fullscreen(){
 try{
  if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
  else{
   let el=document.documentElement;await (el.requestFullscreen||el.webkitRequestFullscreen).call(el)
  }
 }catch{toast('Браузер ограничил полноэкранный режим. Откройте игру в отдельной вкладке.')}
 sync()
}
function toast(msg){let t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),4100)}
function view(name,html){
 turn++;wheel?.stop();wheel=null;clearTimeout(hintTimer);clearTimeout(reactionTimer);effects.replaceChildren();closeModal();
 screenName=name;screenEl.className=name;screenEl.innerHTML=html;sync()
}
function pose(n,ms=0,jump=false){
 let b=$('.hero');if(!b)return;
 clearTimeout(reactionTimer);let pic=$('img',b);
 if(!ms)b.dataset.base=n;
 pic.src='assets/characters/'+n+'.webp';
 if(jump)b.animate([{translate:'0 0'},{translate:'0 -29px',rotate:'-4deg'},{translate:'0 0'},{translate:'0 -12px',rotate:'3deg'},{translate:'0 0'}],{duration:640});
 if(ms)reactionTimer=setTimeout(()=>pic.src='assets/characters/'+b.dataset.base+'.webp',ms)
}

function burst(x,y,many=false){
 const hues=[...COLORS,'#f76cce','#ad76ff','#38e9cd','#fff8b4'];
 for(let i=0;i<(many?108:24);i++){
  let p=document.createElement('i'),angle=i*2.4,r=63+Math.random()*160;
  p.className=many?'confetti':i%3?'dot':'star';
  p.style.cssText=`left:${many?Math.random()*1920:x}px;top:${many?-42:y}px;background:${hues[i%8]}`;
  effects.append(p);
  let dx=many?(Math.random()-.5)*510:Math.sin(angle)*r,dy=many?1200:Math.cos(angle)*r;
  p.animate([{opacity:1,transform:'scale(1)'},{opacity:1,offset:.63},{opacity:0,transform:`translate(${dx}px,${dy}px) rotate(${many?880:235}deg) scale(${many?1:.3})`}],{duration:many?2000+Math.random()*1500:520+Math.random()*320,delay:many?Math.random()*1240:0,easing:many?'linear':'ease-out',fill:'backwards'}).onfinish=()=>p.remove()
 }
}
function modal(content,cls=''){
 overlay.innerHTML=`<div class="shade ${cls}"><div role="dialog" aria-modal="true" class="panel">${content}</div></div>`;
 screenEl.inert=true
}
function closeModal(){overlay.replaceChildren();screenEl.inert=false;afterClose=null}
function confirmDialog(question,action){
 modal(`<h2>${question}</h2><div class="options">${pill('yes','Да','','lime')+pill('close','Продолжить','','blue')}</div>`,'confirm');
 afterClose=action
}
function rules(){
 let texts=['Покрути барабан.','Выбери карточку выпавшего цвета.','Назови предмет. На втором уровне опиши его.','Нажми на галочку, чтобы открыть часть рисунка.','Открой все карточки этого цвета и крути снова!','Когда откроется весь рисунок, раскрась его.'];
 let pics=['<i class="miniWheel">'+icon('spin')+'</i>','<i class="tile" style="--h:#ffdb34">'+art(1,3)+'</i>',icon('say'),icon('check'),art(1,12),icon('brush')];
 modal(btn('close','Закрыть','close')+'<h2>Помоги Лоре открыть секретную раскраску!</h2>'+texts.map((t,i)=>`<div class="step"><span>${pics[i]}</span>${i+1}. ${t}</div>`).join('')+'<h3>На первом уровне нажми «?», чтобы увидеть слово.</h3>','rules')
}
function cover(){
 view('cover',`<div class="sunbeams"></div><div class="foam" aria-hidden="true">${[[140,220,112],[795,96,56],[1050,503,61],[1790,300,70],[1550,85,39],[980,805,58],[132,750,66],[780,894,95],[1810,584,62],[840,55,70],[345,103,37]].map(([x,y,d],i)=>'<i style="left:'+x+'px;top:'+y+'px;width:'+d+'px;animation-delay:-'+i*.84+'s"></i>').join('')}</div>
 <div class="welcome"><h1><b>Секретная</b><b>раскраска</b></h1>
 <p class="subtitle">Подводные приключения Лоры</p>
 ${pill('menu','Играть','play','play')}</div>
 <div class="medal red">Р</div><div class="medal blue">Л</div>
 <button class="hero" data-act="hero" aria-label="Лора" data-base="cover">${image('assets/characters/cover.webp')}</button>`);
}
function menu(){
 view('menu',controls(false)+`<button class="music" data-act="music">${icon('music')}Музыка<i></i></button><h1>Выбери уровень</h1>
 <div class="levels">${['Слова','Словосочетания'].map((t,i)=>`<button class="level" data-act="level" data-l="${i+1}"><em>Уровень ${i+1}</em><div>${i?art(2,3)+art(2,28):art(1,2)+art(1,3)+art(1,1)}</div><strong>${t}</strong></button>`).join('')}</div>
 <div class="count">Карточек ${[12,16,20].map(n=>`<button data-act="count" aria-pressed="${count===n}">${n}</button>`).join('')}</div>
 <div class="options">${pill('rules','Правила','help','blue')+pill('gallery','Моя галерея','gallery','purple')}</div>`)
}
function tools(){
 const spots=[[21,24],[40,19],[60,19],[79,24],[12,45],[31,41],[50,40],[69,41],[88,45],[21,64],[40,62],[60,62],[79,64],[31,82],[50,84],[69,82]];
 const buttons=[['fill','Заливка'],['brush','Кисточка'],['erase','Ластик'],['undo','Отменить'],['redo','Вернуть'],['clear','Очистить'],['save','Сохранить PNG']];
 return `<div class="tools" inert><div class="palette">${PAINTS.map((c,i)=>`<button class="drop" data-act="color" data-i="${i}" aria-label="${NAMES[i]}" title="${NAMES[i]}" style="left:${spots[i][0]}%;top:${spots[i][1]}%;--h:${c}"></button>`).join('')}</div>
 <div class="toolrow">${buttons.map(([a,b])=>btn(a,b,a)).join('')}</div><div class="sizes">${[18,40,78].map(s=>`<button data-act="size" aria-label="Размер кисти ${s}" data-size="${s}"><i style="width:${s*.5+6}px"></i></button>`).join('')}</div>
 ${pill('done','Готово','check','lime')}</div>`
}
function toolsState(){
 all('.drop').forEach((b,i)=>b.setAttribute('aria-pressed',PAINTS[i]===painting.color));
 all('.toolrow button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.act===painting.mode));
 $('.sizes').classList.toggle('visible',painting.mode!=='fill');
 all('.sizes button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.size===painting.size))
}
async function start(pic){
 phase='loading';chosen=null;edition=pic?(pic.edition??1):2;
 if(pic){level=pic.level;count=pic.count;story=pic.story;pictureId=pic.id}
 else{
  story=shuffled(STORIES.map((_,i)=>i).filter(i=>i!==lastStory))[0];pictureId=Date.now();
  cards=deck(level,count)
 }
 lastStory=story;remember('story',story);
 const grid=pic?'':`<div class="grid" style="--cols:${count===20?5:4};--rows:${count===12?3:4}">${cards.map((c,i)=>`<div class="cell"><button class="tile" disabled data-act="card" data-i="${i}" aria-label="${COLORNAMES[c.color]}, ${i+1}" style="--h:${COLORS[c.color]}">${image(c.image)}</button></div>`).join('')}</div>`;
 view('game',controls()+frame('<div class="page"></div>'+grid)+'<button class="wheel" data-act="spin" aria-label="Покрутить колесо"></button>'+hero(pic?4:0)+tools());
 const epoch=turn;
 wheel=makeWheel($('.wheel'));
 if(pic)screenEl.classList.add('coloring');
 let editor=await Paint.create($('.page'),story,pic?.actions,edition);
 if(epoch!==turn)return;
 painting=editor;
 if(pic)beginPainting();else phase='ready'
}
function spin(){
 if(phase!=='ready')return;
 phase='spinning';pose(1);
 wheel.spin([...new Set(all('.cell:not(.opened) .tile').map(b=>cards[b.dataset.i].color))],c=>{
  chosen=c;pose(1);awaitCard()
 })
}
function awaitCard(){
 const remaining=all('.cell:not(.opened) .tile');
 const matches=remaining.filter(b=>cards[b.dataset.i].color===chosen);
 if(!matches.length){
  chosen=null;phase='ready';wheel.unlock();return
 }
 phase='choose';
 remaining.forEach(b=>b.disabled=false);
 hintTimer=setTimeout(()=>matches.forEach(b=>b.classList.add('hint')),8000)
}
let activeCard,zoom;
function choose(b){
 if(phase!=='choose')return;
 const info=cards[b.dataset.i];
 if(info.color!==chosen){
  b.animate([0,-5,5,-3,0].map(r=>({rotate:r+'deg'})),{duration:350});AudioFX.play('oops');return
 }
 clearTimeout(hintTimer);all('.cell .tile').forEach(tile=>{tile.disabled=true;tile.classList.remove('hint')});
 AudioFX.play('pop');phase='focus';activeCard=b;
 const r=b.getBoundingClientRect(),s=stage.getBoundingClientRect();
 zoom=`translate(${(r.left+r.width/2-s.left)/scale-960}px,${(r.top+r.height/2-s.top)/scale-420}px) scale(${r.width/scale/820},${r.height/scale/680})`;
 const showPhrase=info.level===2;
 modal(`<div class="tile big" style="--h:${COLORS[chosen]}">${image(info.image)}${showPhrase?'':btn('hint','Подсказка для педагога','help','blue')}</div><span class="answer"${showPhrase?'':' hidden'}>${info.name}</span>${btn('ok','Открыть рисунок','check','lime')}`,'focus');
 b.style.visibility='hidden';AudioFX.play('swoosh');
 $('.big').animate([{transform:zoom},{transform:'none'}],{duration:415,easing:'cubic-bezier(.18,.8,.2,1)'})
}
function accept(){
 if(phase!=='focus')return;phase='return';
 const b=activeCard,epoch=turn;
 $('.focus .lime').style.visibility='hidden';$('.answer').hidden=true;
 $('.big').animate([{transform:'none'},{transform:zoom}],{duration:330,easing:'ease-in',fill:'forwards'}).onfinish=()=>{
  if(epoch!==turn)return;
  closeModal();let cell=b.parentElement,r=cell.getBoundingClientRect(),s=stage.getBoundingClientRect();
  burst((r.left+r.width/2-s.left)/scale,(r.top+r.height/2-s.top)/scale);AudioFX.play('stars');
  b.style.visibility='visible';cell.animate([{opacity:1},{opacity:0}],{duration:250,fill:'forwards'}).onfinish=()=>cell.replaceChildren();
  cell.classList.add('opened');b.animate([{scale:1},{scale:.15}],{duration:250,fill:'forwards'});
  pose(0);pose(2,1050,true);
  if($('.cell:not(.opened)'))awaitCard();
  else{
   chosen=null;phase='transition';screenEl.classList.add('coloring');burst(0,0,true);AudioFX.play('open');
   setTimeout(()=>{if(epoch===turn){pose(4);AudioFX.play('palette')}},950);
   setTimeout(()=>{if(epoch===turn)beginPainting()},1650)
  }
 }
}
function beginPainting(){$(".tools").inert=false;phase='paint';$('.grid')?.remove();$('.wheel').hidden=true;screenEl.classList.add('painting');painting.start();toolsState()}


function finish(){
 if(phase!=='paint')return;
 phase='finished';
 const item={id:pictureId,time:Date.now(),level,count,story,edition,actions:painting.actions,thumb:painting.snapshot(480).toDataURL('image/jpeg',.86)};
 Gallery.save(item).then(ok=>{if(!ok)toast('Хранилище недоступно. Скачайте рисунок, чтобы сохранить его.')});
 displayPicture(item,painting.snapshot(1440),false);
 AudioFX.play('finish');burst(0,0,true)
}
let currentPic,items=[];
function displayPicture(pic,canvas,fromGallery){
 currentPic=pic;
 view(fromGallery?'detail':'final',`<h1>${fromGallery?STORIES[pic.story]:'Отличная работа!'}</h1><div class="portrait"></div>${hero(fromGallery?4:3)}
 <div class="options">${pill('save','Сохранить рисунок','save','blue')+pill('continue','Продолжить раскрашивать','brush','lime')+(fromGallery?pill('delete','Удалить','clear','coral')+pill('gallery','Моя галерея','gallery','purple'):pill('again','Играть ещё','spin','gold')+pill('menu','Домой','home','purple'))}</div>`);
 $('.portrait').append(canvas);
 if(!fromGallery)pose(3,1200,true)
}
async function gallery(){
 const epoch=turn;items=await Gallery.list();if(epoch!==turn)return;
 pageIndex=Math.max(0,Math.min(Math.ceil(items.length/6)-1,pageIndex));
 view('gallery',controls()+`<h1>Моя галерея</h1><div class="wall">${items.slice(pageIndex*6,pageIndex*6+6).map((p,i)=>`<button class="portrait" data-act="picture" data-i="${pageIndex*6+i}" aria-label="${STORIES[p.story]}">${image(p.thumb)}</button>`).join('')}</div>`+
 (!items.length?hero(5)+'<div class="empty">Здесь появятся твои рисунки!</div>':'')+
 `<div class="options">${pageIndex?btn('prev','Назад','back'):''}${pill('menu','К уровням','back','blue')}${(pageIndex+1)*6<items.length?btn('next','Дальше','next'):''}</div>`);
 if(Gallery.temporary)toast('Галерея доступна до закрытия игры. Скачайте рисунки в PNG.')
}
stage.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 const a=b.dataset.act,i=+b.dataset.i;
 if(!['spin','card','hero','color','audio','undo','redo'].includes(a))AudioFX.play('click');
 switch(a){
  case 'menu':menu();break;
  case 'home':if(screenName==='game')confirmDialog('Вернуться в меню?',menu);else menu();break;
  case 'audio':AudioFX.toggle();sync();AudioFX.play('click');break;
  case 'music':AudioFX.toggleMusic();sync();if(AudioFX.music&&!AudioFX.enabled)toast('Включите звук, чтобы услышать музыку');break;
  case 'full':fullscreen();break;
  case 'hero':pose(shuffled([2,3,5])[0],1000,true);AudioFX.play('laugh');break;
  case 'rules':rules();break;
  case 'close':closeModal();break;
  case 'yes':{const run=afterClose;closeModal();run?.();break}
  case 'count':count=Number(b.textContent);all('.count button').forEach(v=>v.setAttribute('aria-pressed',v===b));break;
  case 'level':level=+b.dataset.l;start();break;
  case 'spin':spin();break;
  case 'card':choose(b);break;
  case 'hint':$('.answer').hidden=!$('.answer').hidden;break;
  case 'ok':accept();break;
  case 'color':painting.set(painting.mode==='erase'?'fill':painting.mode,PAINTS[i]);toolsState();AudioFX.play('drop');break;
  case 'fill':case 'brush':case 'erase':painting.set(a);toolsState();break;
  case 'size':painting.set(painting.mode,painting.color,+b.dataset.size);toolsState();break;
  case 'undo':case 'redo':painting.edit(a);break;
  case 'clear':confirmDialog('Начать раскрашивать заново?',()=>painting.edit('clear'));break;
  case 'save':download(screenName==='game'?painting.snapshot():await Paint.preview(currentPic.story,currentPic.actions,2560,currentPic.edition??1));break;
  case 'done':finish();break;
  case 'continue':start(currentPic);break;
  case 'again':start();break;
  case 'gallery':if(screenName==='menu')pageIndex=0;gallery();break;
  case 'next':pageIndex++;gallery();break;
  case 'prev':pageIndex--;gallery();break;
  case 'picture':{const p=items[i],epoch=turn,canvas=await Paint.preview(p.story,p.actions,1440,p.edition??1);if(epoch===turn)displayPicture(p,canvas,true);break}
  case 'delete':confirmDialog('Удалить рисунок?',async()=>{await Gallery.remove(currentPic.id);gallery()});break
 }
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('.rules,.confirm'))closeModal()});
document.addEventListener('contextmenu',e=>e.preventDefault());
cover();
for(let n=0;n<6;n++)new Image().src='assets/characters/'+n+'.webp';

