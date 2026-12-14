import {test} from "node:test";
import assert from "node:assert/strict";
import {measure,report} from "../monitor.mjs";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
test("Distingue zero de dados indisponíveis e rejeita perfil diferente",async()=>{
 const mock=username=>({graph:async()=>({data:[{username,like_count:0}]})});
 const r=await measure(mock("nexusachadosbr"));
 assert.equal(r.posts[0].likes,0);
 assert.equal(r.posts[0].comments,null);
 await assert.rejects(measure(mock("outra")));
});
test("Relatório privado preserva ausência de vendas verificadas e limita sugestões",()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"nexus-report-"));
 const file=path.join(dir,"daily.json");
 try{
 assert.equal(report(dir).sales,null);
 fs.writeFileSync(file,JSON.stringify({sales:0,commissionCents:-2,candidates:["a","b","c","d"]}));
 assert.equal(report(dir).sales,0);
 assert.equal(report(dir).commissionCents,null);
 assert.equal(report(dir).candidates.length,3);
 }finally{if(fs.existsSync(file))fs.unlinkSync(file);fs.rmdirSync(dir)}
});
