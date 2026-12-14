import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {slot,allowed,permissions,claim,urlKey,captionFor} from "../schedule.mjs";
import {sendReel} from "../ig-reel.mjs";
import {product} from "../docs/core.mjs";
const p=product({name:"Teste",store:"Loja",price:50,original:100,commission:19,url:"https://example.org/p",verified:true});
const now=Date.parse("2026-12-14T15:00:00Z");
test("Oferta com horário reservado não ocupa outra janela",()=>{
  const approved=permissions([], [p],[p.id],now);
  approved[0].slot="2026-12-14-19";
  assert.ok(!allowed({approved},p,now));
  assert.ok(allowed({approved},p,now+7*3600000));
  assert.ok(!allowed({approved},p,now+7*3600000+600000));
});
test("Horários de Brasília e tolerância sem compensação",()=>{
  for(const [time,expected] of [["14:59",null],["15:00","2026-12-14-12"],["15:09","2026-12-14-12"],["15:10",null],["22:00","2026-12-14-19"],["23:00",null]]){
    assert.equal(slot(new Date("2026-12-14T"+time+":00Z")),expected);
  }
});
test("Somente cadastro confirmado, inalterado, dentro de 24h e sem pausa",()=>{
  assert.deepEqual(permissions([], [p]),[]);
  const state={approved:permissions([], [p],[p.id],now)};
  assert.ok(allowed(state,p,now+100));
  assert.ok(!allowed(state,p,now+86400000));
  assert.ok(!allowed({...state,paused:true},p,now));
  for(const patch of [{price:22},{done:true},{verified:false},{url:"https://example.org/y"},{notes:"outro"},{expires:"2000-01-01"}])
    assert.ok(!allowed(state,{...p,...patch},now));
  assert.deepEqual(permissions(state.approved,[],[],now),[]);
  assert.equal(urlKey(p),urlKey({...p,url:p.url+"#test"}));
  assert.match(captionFor(p),/^Publicidade/);
  assert.doesNotMatch(captionFor(p),/comissão/i);
});
function fixture(t){
  const d=fs.mkdtempSync(join(tmpdir(),"nexus-reel-"));
  t.after(()=>fs.rmSync(d,{recursive:true,force:true}));
  const file=join(d,"test.mp4"),record=join(d,"receipt.json");
  fs.writeFileSync(file,"test");
  const calls=[];
  const client={check:async()=>{},upload:async()=>{},graph:async path=>{
    calls.push(path);
    if(path.includes("status_code"))return {status_code:"FINISHED"};
    if(path.endsWith("media_publish"))return {id:"42"};
    return {id:"12"};
  }};
  return {calls,client,file,record,caption:"Publicidade",valid:()=>true,wait:async()=>{}};
}
test("Um único envio mesmo após reinício",async t=>{
  const data=fixture(t);
  assert.equal(claim(data.file+".lock"),true);
  assert.equal(claim(data.file+".lock"),false);
  assert.equal((await sendReel(data)).phase,"publicado");
  await assert.rejects(sendReel(data));
  assert.equal(data.calls.filter(s=>s.endsWith("media_publish")).length,1);
});
test("Pausa durante o processamento impede a publicação",async t=>{
  const data=fixture(t);
  data.wait=async()=>{data.active=false};
  data.valid=()=>data.active!==false;
  await assert.rejects(sendReel(data));
  assert.equal(data.calls.some(x=>x.endsWith("media_publish")),false);
});
test("Resposta incerta da publicação bloqueia nova tentativa",async t=>{
  const data=fixture(t),graph=data.client.graph;
  data.client.graph=async path=>{if(path.endsWith("media_publish"))throw Error("timeout");return graph(path)};
  await assert.rejects(sendReel(data));
  assert.equal(JSON.parse(fs.readFileSync(data.record)).phase,"verificar");
  await assert.rejects(sendReel(data));
});
