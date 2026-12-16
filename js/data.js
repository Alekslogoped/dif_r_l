const WORDS = ['Мармелад', 'Зеркало', 'Крокодил', 'Фломастер', 'Журнал', 'Берлога', 'Крыло', 'Скорлупа', 'Коралл', 'Рыболов', 'Рулон', 'Лора', 'Проволока', 'Раскладушка', 'Кларнет', 'Лабрадор', 'Русалка', 'Штурвал', 'Орлан', 'Сверло', 'Роллы', 'Лавр', 'Планёр', 'Рыбалка'];
const PHRASES = ['Проворная галка', 'Горный орёл', 'Рыжая белка', 'Ароматное масло', 'Румяные яблоки', 'Сладкий мармелад', 'Смелый воробей', 'Розовый коралл', 'Толстая тетрадь', 'Шёлковый веер', 'Полосатая зебра', 'Тёплые рукавицы', 'Фарфоровая кукла', 'Красная лопата', 'Серый волк', 'Огромный слон', 'Быстрая лодка', 'Яркая лампа', 'Чёрная акула', 'Мокрый плащ', 'Коралловый замок', 'Красный флаг', 'Рыжий клоун', 'Порванное одеяло', 'Белая ромашка', 'Жёлтый шар', 'Белый парус', 'Золотая рыбка', 'Голубой трактор', 'Спелая груша', 'Алый барабан', 'Полосатый тигр', 'Весёлый робот', 'Холодное мороженое', 'Тяжёлый грузовик', 'Лохматый баран'];
const MATERIAL = [WORDS,PHRASES].map((items,l)=>items.map((name,i)=>({
 id:(l?'p':'w')+(i+1),name,level:l+1,
 image:!l && i===11?'assets/characters/0.webp':'assets/'+(l?'phrases':'words')+'/'+(i+1)+'.webp?v=3'
})));
const COLORS=['#ff4543','#228bf9','#ffda25','#6acb35'];
const COLORNAMES=['Красный','Синий','Жёлтый','Зелёный'];
const PAINTS=['#fb383e','#ff8826','#ffde28','#abeb3e','#30bb59','#62cbff','#2262e9','#7a39db','#c49afb','#ff81bd','#965335','#f2cc99','#9faabd','#202134','#ffffff','#18d2bc'];
const NAMES=['Красный','Оранжевый','Жёлтый','Салатовый','Зелёный','Голубой','Синий','Фиолетовый','Сиреневый','Розовый','Коричневый','Бежевый','Серый','Чёрный','Белый','Бирюзовый'];
const STORIES=['Сундук с сокровищами','Коралловый сад','Затонувший корабль','Морской праздник','Друзья Лоры','Жемчужный дворец'];
function shuffled(arr){
 let a=arr.slice();
 for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
function deck(level,n){
 const pool=MATERIAL[level-1],items=shuffled(pool).slice(0,n);
 const cols=n===20?5:4,left=Array(4).fill(n/4),list=[];
 function place(i){
   if(i===n)return true;
   for(let c of shuffled([0,1,2,3]).sort((a,b)=>left[b]-left[a])){
     if(!left[c]||list[i-cols]===c||(i%cols&&list[i-1]===c))continue;
     list[i]=c;left[c]--;if(place(i+1))return true;left[c]++
   }
 }
 place(0);return items.map((item,i)=>({...item,color:list[i]}))
}
function pref(key,fallback){try{return localStorage.getItem('lora.rl.'+key)??fallback}catch{return fallback}}
function remember(key,value){try{localStorage.setItem('lora.rl.'+key,value)}catch{}}
