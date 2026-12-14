import {createHash} from "node:crypto";
import fs from "node:fs";
import {stage,content,money} from "./docs/core.mjs";
const clock = new Intl.DateTimeFormat("sv-SE",{
  timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit",
  hour:"2-digit",minute:"2-digit",hourCycle:"h23"
});
export function slot(now){
  const [date,hour]=clock.format(now).split(" ");
  return /^(12|19):0\d$/.test(hour)?date+"-"+hour.slice(0,2):null;
}
export function fingerprint(p){
  return createHash("sha256").update(JSON.stringify([p.id,p.name,p.store,p.price,p.original,p.category,p.notes,p.url,p.expires,p.commission,p.updatedAt])).digest("hex");
}
export function permissions(old,products,ids=[],now=Date.now()){
  const add=new Set(ids);
  return products.filter(p=>stage(p)==="Pronta").flatMap(p=>{
    const key=fingerprint(p);
    if(add.has(p.id))return [{key,until:now+86400000}];
    return (old||[]).filter(a=>a.key===key&&a.until>now);
  });
}
export function allowed(state,p,now=Date.now()){
  return !state.paused && stage(p)==="Pronta" && state.approved?.some(a=>
    a.key===fingerprint(p)&&a.until>now&&(a.slot===undefined||a.slot===slot(new Date(now))&&!!a.slot));
}
export function captionFor(p){
  content(p,"Instagram");
  const text=[
    "Publicidade • "+p.name+" por "+money(p.price),
    p.notes,
    "Gostou? Toque no link da bio de @nexusachadosbr e escolha o produto na vitrine.",
    "Confira preço e disponibilidade "+(p.store==="Mercado Livre"?"no Mercado Livre.":"na loja.")
  ].filter(Boolean).join("\n\n");
  if(text.length>2200)throw Error("Legenda acima de 2.200 caracteres");
  return text;
}
export function claim(path){
  try{fs.writeFileSync(path,String(Date.now()),{flag:"wx"});return true}
  catch(e){if(e.code==="EEXIST")return false;throw e}
}
export function urlKey(p){
  const url=new URL(p.url);
  url.hash="";
  url.searchParams.sort();
  return createHash("sha256").update(url.href).digest("hex");
}
