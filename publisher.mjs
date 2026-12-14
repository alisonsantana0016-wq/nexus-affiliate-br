import {root,identity,jobs,pack,persist} from "./agents.mjs";
import {meta,sendReel} from "./ig-reel.mjs";
import {allowed,captionFor,claim,slot,urlKey,fingerprint} from "./schedule.mjs";
import fs from "node:fs";
import {bioReady,sync,online} from "./vitrine.mjs";
let bio=false,listed=[],checked=0,revision=-1;
const visible=p=>listed.some(x=>x.url===p.url&&x.price===p.price&&x.name===p.name&&x.store===p.store&&x.until>Date.now());
const record=p=>root+"/ig-"+identity(p)+".json";
const linkLock=p=>root+"/link-"+urlKey(p)+".lock";
let busy=false,lastCheck=0,connection="Verificando Instagram",active="";
const history=root+"/last-post.json";
function receipt(file){
  try{return JSON.parse(fs.readFileSync(file,"utf8"))}
  catch{return {phase:"verificar"}}
}
function available(p){
  return !fs.existsSync(record(p))&&!fs.existsSync(linkLock(p))&&!!pack(p);
}
export function summary(state,list){
  const status=list.map(p=>{
    if(fs.existsSync(record(p)))return {...receipt(record(p)),id:p.id};
    if(fs.existsSync(linkLock(p)))return {id:p.id,phase:"link bloqueado contra repetição"};
    const auth=state.approved?.find(a=>a.key===fingerprint(p)&&a.until>Date.now());
    if(!auth)
      return {id:p.id,phase:"fora da agenda"};
    try{captionFor(p)}catch{return {id:p.id,phase:"legenda muito longa"}}
    const missed=auth.slot&&Date.now()>=Date.parse(auth.slot.slice(0,10)+"T"+auth.slot.slice(-2)+":10:00-03:00");
    return {id:p.id,scheduledFor:auth.slot,phase:missed?"janela encerrada sem envio":state.paused?"pausado":!bio?"aguardando link na bio":!visible(p)?"aguardando vitrine":"agendado"};
  });
  const last=fs.existsSync(history)?receipt(history):fs.existsSync(root+"/ig-welcome.json")?receipt(root+"/ig-welcome.json"):null;
  return {connection,active,status,last};
}
export async function publishCycle(getState){
  if(busy||getState().paused)return;
  busy=true;
  try{
    if(Date.now()-lastCheck>=3600000){
      lastCheck=Date.now();
      try{await meta().check();connection="Instagram conectado · @nexusachadosbr"}
      catch{connection="Falha na verificação do Instagram"}
    }
    const window=slot(new Date());
    if(getState().paused)return;
    if(revision!==getState().revision||Date.now()-checked>= (window?25000:120000)){
      const state=getState();
      checked=Date.now();
      revision=state.revision;
      bio=false;listed=[];
      try{
        await sync(state);
        listed=await online();
        bio=await bioReady(meta());
        connection=bio?"Instagram · vitrine vinculada":"Instagram · aguardando o link da vitrine na bio";
      }catch{connection="Não foi possível validar a vitrine e a bio. Envio suspenso.";return}
    }
    if(!bio)return;
    if(!window||getState().paused)return;
    const lock=root+"/slot-"+window+".lock";
    if(fs.existsSync(lock))return;
    const p=jobs(getState().products).find(x=>{
      if(!visible(x)||!allowed(getState(),x)||!available(x))return false;
      try{captionFor(x);return true}catch{return false}
    });
    if(!p||!await bioReady(meta())||!claim(lock))return;
    const valid=()=>slot(new Date())===window&&allowed(getState(),p)&&
      getState().products.some(x=>x.id===p.id&&fingerprint(x)===fingerprint(p)&&x.verified&&!x.done);
    if(!valid()||!claim(linkLock(p)))return;
    active="Enviando "+p.name;
    let result;
    try{
      result=await sendReel({file:root+"/"+identity(p)+".mp4",caption:captionFor(p),record:record(p),valid});
    }catch{
      result=receipt(record(p));
      if(!fs.existsSync(record(p)))result={phase:"falha antes do envio"};
    }
    persist(history,JSON.stringify({...result,name:p.name,time:Date.now()}));
  }catch{connection="Falha na agenda. Verifique os registros locais."}
  finally{busy=false;active=""}
}
