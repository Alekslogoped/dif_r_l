// В галерее сохраняются только номер страницы, миниатюра и последовательность действий.
const Gallery=(()=>{
 const memory=new Map();let offline=false;
 const connected=new Promise(resolve=>{
  try{
   const req=indexedDB.open('Lora-R-L',1);
   req.onupgradeneeded=()=>req.result.createObjectStore('pictures',{keyPath:'id'});
   req.onsuccess=()=>resolve(req.result);
   req.onerror=req.onblocked=()=>resolve(null)
  }catch{resolve(null)}
 });
 async function run(method,arg){
  try{
   const db=await connected;if(!db)throw Error();
   return await new Promise((resolve,reject)=>{
    const tx=db.transaction('pictures',method==='getAll'?'readonly':'readwrite'),store=tx.objectStore('pictures');
    const r=method==='getAll'?store.getAll():store[method](arg);
    tx.oncomplete=()=>resolve(r.result);
    tx.onabort=tx.onerror=()=>reject()
   })
  }catch{offline=true;return null}
 }
 return {get temporary(){return offline},
 async save(pic){memory.set(pic.id,pic);return (await run('put',pic))!=null},
 async list(){
  let stored=await run('getAll');if(stored)for(let pic of stored)if(!memory.has(pic.id)||memory.get(pic.id).time<pic.time)memory.set(pic.id,pic);
  return [...memory.values()].sort((a,b)=>b.time-a.time)
 },
 async remove(id){memory.delete(id);await run('delete',id)}
 }
})();
