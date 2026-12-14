import {load} from "./ig-vault.mjs";
import fs from "node:fs";
import {setTimeout as sleep} from "node:timers/promises";
const account="17841473413380381";
const version="v27.0";
export function meta(token=load()){
  if (!token) throw Error("Credencial ausente");
  async function graph(path,params){
    const r=await fetch("https://graph.facebook.com/"+version+"/"+path,{
      redirect:"error",signal:AbortSignal.timeout(45000),
      method:params?"POST":"GET",headers:{Authorization:"Bearer "+token},
      body:params?new URLSearchParams(params):undefined
    });
    const data=await r.json();
    if(!r.ok||data.error) throw Error("Meta HTTP "+r.status+" / "+Number(data.error?.code)+" / "+Number(data.error?.error_subcode||0));
    return data;
  }
  async function check(){
    const me=await graph(account+"?fields=id,username");
    if(me.id!==account||me.username!=="nexusachadosbr")throw Error("Conta divergente");
    const limit=await graph(account+"/content_publishing_limit?fields=quota_usage");
    if(!Number.isInteger(limit.data?.[0]?.quota_usage))throw Error("Limite indisponível");
    return me.username;
  }
  async function upload(id,bytes){
    const r=await fetch("https://rupload.facebook.com/ig-api-upload/"+version+"/"+id,{
      method:"POST",redirect:"error",signal:AbortSignal.timeout(120000),
      headers:{Authorization:"OAuth "+token,offset:"0",file_size:String(bytes.length),"Content-Type":"application/octet-stream"},
      body:bytes
    });
    const result=await r.json();
    if(!r.ok||result.success!==true)throw Error("Envio HTTP "+r.status+" / "+Number(result.error?.code||0));
  }
  return {check,graph,upload};
}
export async function sendReel({file,caption,record,valid,client=meta(),wait=sleep}){
  if(!caption?.trim()||caption.length>2200||!valid())throw Error("Revise a oferta");
  const bytes=fs.readFileSync(file);
  if(!bytes.length||bytes.length>100000000)throw Error("Vídeo inválido");
  await client.check();
  if(!valid())throw Error("Cancelado");
  let state={phase:"preparando",time:Date.now()};
  fs.writeFileSync(record,JSON.stringify(state),{flag:"wx"});
  function update(changes){
    state={...state,...changes,time:Date.now()};
    fs.writeFileSync(record+".tmp",JSON.stringify(state));
    fs.renameSync(record+".tmp",record);
  }
  try{
    const {id}=await client.graph(account+"/media",{media_type:"REELS",upload_type:"resumable",share_to_feed:"true",caption});
    if(!/^\d+$/.test(id))throw Error("Resposta inválida");
    update({phase:"processando",container:id});
    if(!valid())throw Error("Cancelado");
    await client.upload(id,bytes);
    for(let n=0;n<30;n++){
      await wait(10000);
      if(!valid())throw Error("Cancelado");
      const {status_code:code}=await client.graph(id+"?fields=status_code");
      if(code==="IN_PROGRESS")continue;
      if(code!=="FINISHED"||!valid())throw Error("Processamento incompleto");
      update({phase:"enviando"});
      const result=await client.graph(account+"/media_publish",{creation_id:id});
      if(!/^\d+$/.test(result.id))throw Error("Sem confirmação");
      update({phase:"publicado",id:result.id});
      const info=await client.graph(result.id+"?fields=permalink,username").catch(()=>null);
      if(info?.username==="nexusachadosbr"&&/^https:\/\/www\.instagram\.com\/(reel|p)\/[\w-]+\/?$/.test(info.permalink))update({link:info.permalink});
      return state;
    }
    throw Error("Tempo excedido");
  }catch(e){
    if(state.phase!=="publicado")update({phase:state.phase==="enviando"?"verificar":"interrompido"});
    throw e;
  }
}
