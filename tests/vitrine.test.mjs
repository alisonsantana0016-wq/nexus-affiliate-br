import test from 'node:test';
import assert from 'node:assert/strict';
import {cards,matches,site,bioReady} from '../vitrine.mjs';
import {product} from '../docs/core.mjs';
import {permissions,captionFor} from '../schedule.mjs';
const p=product({name:'Produto',store:'Loja',price:50,original:100,verified:true,commission:12,url:'https://example.com/offer',notes:'Detalhes'});
test('A bio deve apontar para a vitrine da marca',async()=>{
  assert.ok(matches(site+'?utm_source=ig'));
  assert.ok(matches(site.slice(0,-1)));
  for(const url of [null,'',site+'outra/',site.replace('https:','http:'),site.replace('github.io','github.io.example.com')])assert.equal(matches(url),false);
  assert.equal(await bioReady({graph:async()=>({username:'outra',website:site})}),false);
});
test('Somente os campos públicos de produtos autorizados vão para a vitrine',()=>{
  const products=[p],approved=permissions([],products,[p.id]);
  assert.deepEqual(cards({products},[]),[]);
  const published=cards({products,approved},[]);
  assert.equal(published.length,1);
  for(const field of ['notes','commission','id','updatedAt'])assert.ok(!(field in published[0]));
  assert.deepEqual(cards({products:[{...p,verified:false}]},published),[]);
  assert.deepEqual(cards({products:[]},published),[]);
  assert.deepEqual(cards({products:[{...p,price:100}]},published),[]);
  assert.match(captionFor(p),/link da bio/);
  assert.ok(!captionFor(p).includes(p.url));
});
