export const money = (n) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    n,
  );
export function safeUrl(value) {
  if (!value) return "";
  let u;
  try {
    u = new URL(value);
  } catch {
    throw Error("Endereço inválido. Cole o link completo com https://.");
  }
  if (
    u.href.length > 4096 ||
    /[\u0000-\u001f]/.test(value) ||
    /(?:token|secret|password|authorization|api[_-]?key)=/i.test(u.hash)
  )
    throw Error("Confira o tamanho e os parâmetros do link.");
  if (u.protocol !== "https:" || u.username || u.password)
    throw Error("Use um link HTTPS sem usuário ou senha.");
  if (
    [...u.searchParams.keys()].some((k) =>
      /token|secret|password|api.?key|authorization/i.test(k),
    )
  )
    throw Error("O link parece conter credenciais. Remova-as antes de salvar.");
  return u.href;
}
export function product(input) {
  if (!input || typeof input !== "object") throw Error("Produto inválido.");
  const p = {
    id: String(input.id || crypto.randomUUID()),
    name: String(input.name || "").trim(),
    store: String(input.store || "").trim(),
    category: String(input.category || "Outros").trim(),
    price: Number(input.price),
    original: Number(input.original),
    commission: Number(input.commission),
    url: safeUrl(String(input.url || "").trim()),
    notes: String(input.notes || "").trim(),
    verified: input.verified === true,
    updatedAt: input.updatedAt || new Date().toISOString(),
  };
  if (
    !p.name ||
    p.name.length > 160 ||
    !p.store ||
    p.store.length > 80 ||
    p.category.length > 80 ||
    p.notes.length > 1000
  )
    throw Error("Confira nome, loja, categoria e descrição.");
  if (
    ![p.price, p.original, p.commission].every(Number.isFinite) ||
    p.price <= 0 ||
    p.original < p.price ||
    p.commission < 0 ||
    p.commission > 100
  )
    throw Error(
      "Preço deve ser positivo; preço anterior deve ser igual ou maior; comissão deve estar entre 0 e 100%.",
    );
  if (
    p.price > 999999999 ||
    p.original > 999999999 ||
    !Number.isFinite(Date.parse(p.updatedAt))
  )
    throw Error("Preço ou data fora do intervalo.");
  if (input.expires) {
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(input.expires) ||
      !Number.isFinite(Date.parse(input.expires)) ||
      new Date(input.expires).toISOString().slice(0, 10) !== input.expires
    )
      throw Error("Validade inválida.");
    p.expires = input.expires;
  }
  if (input.done === true) p.done = true;
  if (!p.url) p.verified = false;
  return p;
}
export function rank(p) {
  const discount = Math.max(0, (1 - p.price / p.original) * 100);
  const score = Math.round(
    Math.min(discount, 50) +
      Math.min(p.commission, 20) * 1.5 +
      (p.url && p.verified ? 20 : 0),
  );
  return {
    discount,
    score,
    label:
      score >= 70 ? "Destaque" : score >= 40 ? "Boa oportunidade" : "Revisar",
    estimate: (p.price * p.commission) / 100,
  };
}
export function content(p, channel = "WhatsApp") {
  if (expired(p))
    throw Error("Oferta vencida. Atualize a validade e confira o preço.");
  if (!p.url || !p.verified)
    throw Error(
      "Adicione o link de afiliado e confirme sua verificação antes de gerar conteúdo.",
    );
  const r = rank(p);
  const title =
    channel === "Telegram"
      ? "📌 " + p.name
      : channel === "Instagram"
        ? `Uma oferta para conhecer: ${p.name}`
        : channel === "Roteiro curto"
          ? `Abertura: Conheça ${p.name}.`
          : p.name;
  return `${title}\n\n${p.notes ? p.notes + "\n\n" : ""}${r.discount >= 1 - 1e-8 ? `De ${money(p.original)} por ${money(p.price)} (${Math.floor(r.discount + 1e-8)}% de desconto informado).` : `Preço informado: ${money(p.price)}.`}\nLoja: ${p.store}.\n\n${channel === "Roteiro curto" ? "Encerramento: Confira os detalhes no link.\n" : ""}${p.url}\n\nPublicidade • Link de afiliado: posso receber comissão pela compra. Preço e disponibilidade podem mudar; confirme as condições na loja.${channel === "Instagram" ? "\n#Publicidade #Oferta" : ""}`;
}
export function parseBackup(text) {
  const data = JSON.parse(text);
  if (
    data.version !== 1 ||
    !Array.isArray(data.products) ||
    data.products.length > 1000
  )
    throw Error("Backup inválido (versão 1, até 1.000 produtos).");
  const items = data.products.map(product);
  if (new Set(items.map((p) => p.id)).size !== items.length)
    throw Error("Backup contém identificadores repetidos.");
  return items;
}

export function expired(p, now = new Date()) {
  if (!p.expires) return false;
  const d = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return p.expires < d.toISOString().slice(0, 10);
}
export function stage(p) {
  return expired(p)
    ? "Vencida"
    : !p.url
      ? "Sem link"
      : !p.verified
        ? "Conferir link"
        : p.done
          ? "Divulgada"
          : "Pronta";
}
export function queue(items) {
  return items
    .filter((p) => stage(p) === "Pronta")
    .sort(
      (a, b) =>
        rank(b).score - rank(a).score || rank(b).estimate - rank(a).estimate,
    );
}
function decimal(raw) {
  const v = raw
    .trim()
    .replace(/^R\$\s*/, "")
    .replace(/%$/, "");
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$|^\d+\.\d{1,2}$/.test(v))
    throw Error("Use valores como 99,90.");
  return Number(
    v.includes(",") || /\.\d{3}$/.test(v)
      ? v.replaceAll(".", "").replace(",", ".")
      : v,
  );
}
export function batch(text, items, verified) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length || lines.length + items.length > 1000)
    throw Error("Inclua pelo menos uma linha e até 1.000 produtos no total.");
  const seen = new Set(items.map((p) => p.url).filter(Boolean));
  return lines.map((l, i) => {
    try {
      const fields = l
        .split(l.includes("\t") ? "\t" : ";")
        .map((x) => x.trim());
      if (fields.length < 6 || fields.length > 8)
        throw Error("São necessárias de 6 a 8 colunas.");
      const [name, store, price, original, commission, url, category, expires] =
        fields;
      const p = product({
        name,
        store,
        price: decimal(price),
        original: decimal(original || price),
        commission: decimal(commission || "0"),
        url,
        category,
        expires,
        verified,
      });
      if (p.url && seen.has(p.url))
        throw Error("Link repetido no catálogo ou no lote.");
      if (p.url) seen.add(p.url);
      return p;
    } catch (e) {
      throw Error("Linha " + (i + 1) + " — " + e.message);
    }
  });
}
