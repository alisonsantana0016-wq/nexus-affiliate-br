import fs from "node:fs";
import {meta} from "./ig-reel.mjs";
const count=n=>Number.isSafeInteger(n)&&n>=0?n:null;
export async function measure(client){
  const {data}=await client.graph("17841473413380381/media?fields=id,username,like_count,comments_count,permalink,timestamp&limit=25");
  if(!Array.isArray(data)||data.some(p=>p.username!=="nexusachadosbr"))throw Error("Perfil inesperado");
  return {at:Date.now(),posts:data.map(p=>({
    id:p.id,link:p.permalink,likes:count(p.like_count),comments:count(p.comments_count)
  }))};
}
export function report(root){
  const read=name=>{try{return JSON.parse(fs.readFileSync(root+"/"+name+".json","utf8"))}catch{return null}};
  const daily=read("daily");
  return {period:typeof daily?.period==="string"?daily.period.slice(0,70):null,
    sales:count(daily?.sales),commissionCents:count(daily?.commissionCents),
    candidates:Array.isArray(daily?.candidates)?daily.candidates.filter(x=>typeof x==="string").slice(0,3).map(x=>x.slice(0,200)):[]};
}
export function monitor(root,persist,paused){
  const path=root+"/ig-history.json";
  let history=[],busy=false,failed=false;
  if(fs.existsSync(path))try{history=JSON.parse(fs.readFileSync(path,"utf8"));if(!Array.isArray(history))history=[]}catch{}
  async function run(){
    if(paused()||busy)return;
    busy=true;
    try{
      const snapshot=await measure(meta());
      const next=[...history.slice(-719),snapshot];
      persist(path,JSON.stringify(next));
      history=next;
      failed=false;
    }catch{failed=true}finally{busy=false}
  }
  run();
  const timer=setInterval(run,3600000);
  timer.unref();
  return ()=>({...history.at(-1),failed,...report(root)});
}
