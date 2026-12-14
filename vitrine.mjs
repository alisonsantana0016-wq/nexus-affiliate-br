import fs from "node:fs";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {fingerprint} from "./schedule.mjs";
import {queue} from "./docs/core.mjs";
export const site="https://alisonsantana0016-wq.github.io/nexus-affiliate-br/vitrine/";
const file="docs/vitrine/ofertas.json";
const remote="https://github.com/alisonsantana0016-wq/nexus-affiliate-br.git";
export function matches(url){
  try{
    const u=new URL(url);
    return !u.username&&!u.password&&u.origin+u.pathname.replace(/\/?$/,"/")===site;
  }catch{return false}
}
export function cards(state,previous,now=Date.now()){
  const seen=new Set(),result=[];
  for(const p of queue(state.products)){
    const old=previous.find(x=>x.url===p.url&&x.name===p.name&&x.price===p.price&&x.original===p.original&&x.store===p.store&&x.expires===p.expires);
    const auth=state.approved?.find(a=>a.key===fingerprint(p)&&a.until>now);
    if((!auth&&!old)||seen.has(p.url))continue;
    seen.add(p.url);
    const {name,store,price,original,url,expires}=p;
    result.push({name,store,price,original,url,until:auth?.until??old.until,expires,image:old?.image});
  }
  return result.sort((a,b)=>b.until-a.until);
}
const run=promisify(execFile);
async function git(...args){
  return (await run("git",args,{windowsHide:true,timeout:25000,env:{...process.env,GIT_TERMINAL_PROMPT:"0"}})).stdout.trim();
}
export async function sync(state){
  const raw=fs.readFileSync(file,"utf8");
  const next=JSON.stringify(cards(state,JSON.parse(raw)),null,2)+"\n";
  if(next===raw.replaceAll("\r\n","\n"))return;
  if(await git("branch","--show-current")!=="main"||await git("remote","get-url","--push","origin")!==remote||
    await git("status","--porcelain","--",file))throw Error("Verifique o repositório da vitrine");
  const head=await git("rev-parse","HEAD");
  if(!(await git("ls-remote",remote,"refs/heads/main")).startsWith(head+"\t"))throw Error("Sincronize a versão do repositório");
  fs.writeFileSync(file,next);
  await git("-c","user.name=NEXUS Commerce","-c","user.email=codex@users.noreply.github.com","commit","--only","-m","Atualizar ofertas confirmadas da vitrine","--",file);
  const id=await git("rev-parse","HEAD");
  if(await git("rev-parse",id+"^")!==head||await git("diff","--name-only",head,id)!==file)throw Error("Alteração concorrente");
  await git("push",remote,id+":refs/heads/main");
}
export async function online(){
  const r=await fetch(site+"ofertas.json",{redirect:"error",signal:AbortSignal.timeout(12000),cache:"no-store"});
  if(!r.ok)throw Error("Vitrine indisponível");
  return r.json();
}
export async function bioReady(client){
  const data=await client.graph("17841473413380381?fields=username,website");
  return data.username==="nexusachadosbr"&&matches(data.website);
}
