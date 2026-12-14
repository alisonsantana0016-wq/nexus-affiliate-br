import { test } from "node:test";
import assert from "node:assert/strict";
import { product, rank, content, parseBackup, safeUrl } from "../docs/core.mjs";
const base = {
  name: "Produto de teste",
  store: "Loja de teste",
  price: 50,
  original: 100,
  commission: 20,
  url: "https://example.com/oferta",
  verified: true,
};
test("normaliza produto e calcula ranking e estimativa", () => {
  const p = product(base);
  assert.equal(rank(p).score, 100);
  assert.equal(rank(p).estimate, 10);
  assert.equal(rank(p).label, "Destaque");
  assert.ok(p.id);
});
test("preços e comissões inválidos são rejeitados", () => {
  for (const patch of [
    { price: 0 },
    { price: -1 },
    { original: 1 },
    { commission: 101 },
    { price: "x" },
    { commission: -1 },
    { name: "" },
  ])
    assert.throws(() => product({ ...base, ...patch }));
});
test("links inseguros e credenciais são rejeitados", () => {
  for (const url of [
    "javascript:alert(1)",
    "http://example.com",
    "https://user:pass@example.com",
    "https://example.com/?access_token=private",
  ])
    assert.throws(() => safeUrl(url));
  assert.equal(
    safeUrl("https://example.com/?affiliate_id=123"),
    "https://example.com/?affiliate_id=123",
  );
});
test("ranking não concede pontos de link sem conferência", () => {
  assert.equal(rank(product({ ...base, verified: false })).score, 80);
  assert.equal(
    rank(
      product({ ...base, price: 100, commission: 0, url: "", verified: false }),
    ).label,
    "Revisar",
  );
});
test("conteúdo exige link conferido e identifica publicidade", () => {
  for (const channel of ["WhatsApp", "Instagram", "Roteiro curto"]) {
    const text = content(product(base), channel);
    assert.match(text, /Publicidade/);
    assert.match(text, /^Publicidade/); assert.doesNotMatch(text, /comissão/i);
    assert.match(text, /https:\/\/example.com/);
  }
  assert.throws(() => content(product({ ...base, verified: false })));
  assert.throws(() => content(product({ ...base, url: "" })));
});
test("backup mantém dados e rejeita estrutura ou IDs duplicados", () => {
  const p = product(base);
  assert.deepEqual(parseBackup(JSON.stringify({ version: 1, products: [p] })), [
    p,
  ]);
  assert.throws(() => parseBackup("{"));
  assert.throws(() =>
    parseBackup(JSON.stringify({ version: 2, products: [] })),
  );
  assert.throws(() =>
    parseBackup(JSON.stringify({ version: 1, products: [p, p] })),
  );
});

import { batch, stage, queue, expired } from "../docs/core.mjs";
test("lote aceita planilha brasileira e rejeita duplicações sem alterar catálogo", () => {
  const row = "Item;Loja;1.234,56;1500;5%;https://example.com/p";
  const list = batch(row, [], true);
  assert.equal(list[0].price, 1234.56);
  assert.equal(stage(list[0]), "Pronta");
  assert.throws(() => batch(row, list, true), /repetido/);
  assert.throws(() => batch(row + "\nIncompleto", [], true), /Linha 2/);
  assert.equal(list.length, 1);
  assert.equal(
    stage(batch(row.replaceAll(";", "\t"), [], false)[0]),
    "Conferir link",
  );
});
test("validade inclusiva, exclusão de vencidas e divulgadas e prioridade", () => {
  const past = product({ ...base, expires: "2000-01-01" });
  assert.equal(expired(past, new Date(2000, 0, 1, 23, 59)), false);
  assert.throws(() => content(past));
  assert.throws(() => product({ ...base, expires: "2026-02-30" }));
  const best = product(base),
    other = product({ ...base, price: 99 });
  assert.deepEqual(
    queue([
      past,
      other,
      product({ ...base, done: true }),
      best,
      product({ ...base, verified: false }),
    ]),
    [best, other],
  );
});
test("backup preserva validade e situação", () => {
  const item = product({ ...base, expires: "2035-10-01", done: true });
  assert.deepEqual(
    parseBackup(JSON.stringify({ version: 1, products: [item] })),
    [item],
  );
});
test("rejeita credenciais em fragmentos e impede desconto de 100% por arredondamento", () => {
  assert.throws(() => safeUrl("https://example.com/#access_token=example"));
  assert.doesNotMatch(
    content(product({ ...base, price: 0.01 }), "Telegram"),
    /100%/,
  );
});
