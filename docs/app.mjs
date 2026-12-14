import {
  product,
  rank,
  content,
  parseBackup,
  money,
  batch,
  stage,
  queue,
  expired,
} from "./core.mjs";
const $ = (s) => document.querySelector(s),
  key = "nexus-commerce-v1";
const local = location.origin === "http://127.0.0.1:4387";
let live=null,featured=0,photos=[];
let state,
  pending = Promise.resolve(),
  failed = false,
  requests = 0;
async function api(route, body) {
  const res = await fetch("/" + route, {
    headers: { "X-Nexus": "local", "Content-Type": "application/json" },
    method: body ? "POST" : "GET",
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok)
    throw Error("A central não respondeu ou o catálogo mudou em outra aba.");
  return res.json();
}
function syncServer(items, confirmed=[], imported=false) {
  if (!local) return;
  requests++;
  $("#pulse").textContent = "Salvando na central…";
  pending = pending
    .then(async () => {
      if (failed) return;
      const result = await api("api", {
        version: 1,
        revision: state.revision,
        products: items,
        confirmed,
        imported,
        paused: state.paused,
      });
      state.revision = result.revision;
      if (requests === 1) localStorage.removeItem(key + "-pending");
    })
    .catch(() => {
      failed = true;
      $("#pulse").textContent =
        "Alterações não sincronizadas. Exporte um backup antes de recarregar.";
    })
    .finally(() => {
      requests--;
      if (!requests) status();
    });
}
let snapshot = null;
let products = [],
  storageFailed = false;
function notify(message) {
  $("#toast").textContent = message;
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => ($("#toast").textContent = ""), 6500);
}
try {
  const raw = localStorage.getItem(key);
  snapshot = raw;
  if (local) {
    state = await api("api");
    products = parseBackup(JSON.stringify(state));
    if (raw && localStorage.getItem(key + "-pending")) {
      products = parseBackup(raw);
      failed = true;
      $("#pulse").textContent =
        "Backup local pendente. Exporte os dados e recarregue para comparar antes de importar.";
      localStorage.removeItem(key + "-pending");
    }
  } else if (raw) products = parseBackup(raw);
} catch {
  storageFailed = true;
  notify("Falha ao carregar os dados. Os dados existentes foram preservados.");
}
const backup = (items) =>
  JSON.stringify({ version: 1, products: items }, null, 2);
function save(next, confirmed=[], imported=false) {
  if (storageFailed || failed)
    throw Error(
      "Armazenamento indisponível ou corrompido. Preserve os dados existentes antes de continuar.",
    );
  if (localStorage.getItem(key) !== snapshot)
    throw Error(
      "Catálogo alterado em outra aba. Recarregue antes de continuar.",
    );
  const json = backup(next);
  if (next.length > 1000 || new Blob([json]).size > 2000000)
    throw Error(
      "Limite de 1.000 produtos ou 2 MB atingido. Exporte um backup.",
    );
  localStorage.setItem(key, json);
  snapshot = json;
  if (local) {
    localStorage.setItem(key + "-pending", "1");
    syncServer(next,confirmed,imported);
  }
  products = next;
  render();
}
const el = (tag, text, cls) => {
  const n = document.createElement(tag);
  n.textContent = text;
  if (cls) n.className = cls;
  return n;
};
function button(text, action) {
  const n = el("button", text);
  n.addEventListener("click", action);
  return n;
}
function edit(p) {
  $("#form").reset();
  $("#form-error").textContent = "";
  $("#form-title").textContent = p ? "Editar produto" : "Cadastrar produto";
  $("#form").elements.id.value = "";
  if (p)
    for (const [k, v] of Object.entries(p)) {
      const field = $("#form").elements.namedItem(k);
      if (field) {
        if (field.type === "checkbox") field.checked = v;
        else field.value = v;
      }
    }
  $("#editor").showModal();
}

function render() {
  overview();
  const ready = queue(products);
  const done = products.filter((p) => stage(p) === "Divulgada").length;
  $("#next-title").textContent = ready.length
    ? "A seguir · " + ready[0].name
    : "Nenhuma oferta pronta";
  $("#summary").textContent =
    ready.length +
    " na fila · " +
    (products.length - ready.length - done) +
    " para revisar · " +
    done +
    " divulgadas";
  $("#next").disabled = $("#bundle").disabled = !ready.length;

  $("#count").textContent = products.length;
  $("#highlights").textContent = ready.filter(
    (p) => rank(p).score >= 70,
  ).length;
  $("#discount").textContent =
    (products.length
      ? products.reduce((s, p) => s + rank(p).discount, 0) / products.length
      : 0
    ).toFixed(0) + "%";
  const search = $("#search").value.toLocaleLowerCase("pt-BR"),
    filter = $("#filter").value,
    sort = $("#sort").value;
  const visible = products
    .filter(
      (p) =>
        [p.name, p.store, p.category]
          .join(" ")
          .toLocaleLowerCase("pt-BR")
          .includes(search) &&
        (!$("#stage").value || stage(p) === $("#stage").value) &&
        (!filter || rank(p).label === filter),
    )
    .sort((a, b) =>
      sort === "price"
        ? a.price - b.price
        : sort === "name"
          ? a.name.localeCompare(b.name, "pt-BR")
          : rank(b).score - rank(a).score,
    );
  $("#products").replaceChildren();
  if (!visible.length) {
    const empty = el("div", "", "empty");
    empty.append(
      el(
        "h3",
        products.length
          ? "Nenhum resultado encontrado"
          : "Seu catálogo começa aqui.",
      ),
      el(
        "p",
        products.length
          ? "Experimente outra busca ou classificação."
          : "Cadastre seu primeiro produto com os dados e o link do programa de afiliados.",
      ),
    );
    if (!products.length)
      empty.append(button("Cadastrar primeiro produto", () => edit()));
    $("#products").append(empty);
  }
  for (const p of visible) {
    const r = rank(p),
      card = el("article", "", "card"),
      top = el("div", "", "card-top");
    top.append(
      el("span", p.category + " · " + stage(p), "category"),
      el("span", `${r.label} · ${r.score}/100`, "badge"),
    );
    const price = el("div", money(p.price), "price");
    if (r.discount > 0) price.append(el("del", money(p.original)));
    card.append(
      photo(p),top,
      el("h3", p.name),
      el("span", p.store, "category"),
      price,
      el(
        "p",
        `${Math.floor(r.discount + 1e-8)}% de desconto informado · ${p.commission}% de comissão`,
      ),
      el(
        "p",
        `Estimativa por venda: ${money(r.estimate)}. Não é receita realizada.`,
      ),
    );
    if (p.expires)
      card.append(
        el("p", "Validade: " + p.expires.split("-").reverse().join("/")),
      );
    if (p.url) {
      const link = el(
        "a",
        p.verified
          ? "Abrir link conferido por você"
          : "Abrir link não verificado",
      );
      link.href = p.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer sponsored";
      card.append(link);
    } else card.append(el("p", "Sem link de afiliado."));
    const actions = el("div", "", "actions");
    actions.append(
      button("Editar", () => edit(p)),
      button(p.done ? "Recolocar na fila" : "Criar conteúdo", () => {
        if (p.done) {
          try {
            save(
              products.map((x) => (x.id === p.id ? { ...x, done: false } : x)),
            );
          } catch (e) {
            notify(e.message);
          }
        } else prepare(p);
      }),
      button("Excluir", () => {
        if (confirm(`Excluir “${p.name}”?`))
          try {
            save(products.filter((x) => x.id !== p.id));
            notify("Produto excluído.");
          } catch (e) {
            notify(e.message);
          }
      }),
    );
    card.append(actions);
    $("#products").append(card);
  }
  const selected = $("#content-product").value;
  $("#content-product").replaceChildren();
  if (!products.length) {
    const opt = el("option", "Cadastre um produto");
    opt.value = "";
    $("#content-product").append(opt);
  }
  for (const p of products) {
    const opt = el("option", p.name);
    opt.value = p.id;
    $("#content-product").append(opt);
  }
  if (products.some((p) => p.id === selected))
    $("#content-product").value = selected;
  $("#generate").disabled = !products.length;
  sync();
}
let active = null;
function sync() {
  const p = current();
  studioPreview(p);
  if (active !== p) {
    active = p;
    $("#draft").value = "";
    $("#hint").textContent = "";
  }
  $("#finish").disabled = !p || stage(p) !== "Pronta";
  $("#art").disabled = !p || !p.verified || expired(p);
  $("#draft").disabled = !pIsUsable();
  $("#copy").disabled = !pIsUsable() || !$("#draft").value;
}
function current() {
  return products.find((p) => p.id === $("#content-product").value);
}
function prepare(p) {
  if (!p) return;
  $("#content-product").value = p.id;
  generate();
  location.hash="studio";navigation();
}
function generate() {
  sync();
  try {
    const p = products.find((x) => x.id === $("#content-product").value);
    if (!p) throw Error("Cadastre um produto primeiro.");
    $("#draft").value = content(p, $("#channel").value);
    $("#hint").textContent =
      "Confira preço e disponibilidade antes de publicar.";
  } catch (e) {
    $("#draft").value = "";
    $("#hint").textContent = e.message;
  }
  sync();
}
$("#new").onclick = () => edit();
$("#close").onclick = () => $("#editor").close();
$("#form").onsubmit = (event) => {
  event.preventDefault();
  try {
    const data = Object.fromEntries(new FormData(event.target));
    data.verified = event.target.elements.verified.checked;
    const p = product(data);
    if (data.verified && !p.url)
      throw Error("Informe o link antes de marcá-lo como verificado.");
    if (p.url && products.some((x) => x.id !== p.id && x.url === p.url))
      throw Error("Esse link já está cadastrado. Edite o produto existente.");
    save(
      products.some((x) => x.id === p.id)
        ? products.map((x) => (x.id === p.id ? p : x))
          : [...products, p],
      p.verified?[p.id]:[],
    );
    $("#editor").close();
    notify(local&&p.verified?"Oferta conferida. Consulte a agenda na central.":"Produto salvo.");
  } catch (e) {
    $("#form-error").textContent = e.message;
  }
};
for (const id of ["search", "filter", "sort", "stage"])
  $("#" + id).addEventListener(id === "search" ? "input" : "change", render);
$("#generate").onclick = generate;
$("#copy").onclick = async () => {
  if (!current() || expired(current())) return notify("Oferta vencida.");
  if (!$("#draft").value.trim()) return notify("Gere um texto primeiro.");
  try {
    await navigator.clipboard.writeText($("#draft").value);
    notify("Texto copiado.");
  } catch {
    $("#draft").focus();
    $("#draft").select();
    notify("Copie o texto selecionado manualmente (Ctrl+C).");
  }
};
$("#export").onclick = () => {
  const blob = new Blob([backup(products)], { type: "application/json" }),
    url = URL.createObjectURL(blob),
    a = el("a", "");
  a.href = url;
  a.download = "nexus-commerce-backup.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  notify("Backup exportado. Guarde-o em um local seguro.");
};
$("#import").onchange = async (event) => {
  try {
    const file = event.target.files[0];
    if (!file) return;
    if (file.size > 2_000_000) throw Error("O limite para backup é 2 MB.");
    const incoming = parseBackup(await file.text());
    if (
      confirm(
        `Substituir o catálogo atual por ${incoming.length} produtos do backup? Exporte os dados atuais antes de continuar.`,
      )
    ) {
      save(incoming,[],true);
      $("#draft").value = "";
      notify("Backup importado.");
    }
  } catch (e) {
    notify("Importação não realizada: " + e.message);
  } finally {
    event.target.value = "";
  }
};
const importLabel = $("#import").parentElement;
importLabel.tabIndex = 0;
importLabel.setAttribute("role", "button");
importLabel.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    $("#import").click();
  }
});
// Inicialização após os controles da fila.

function download(blob, name) {
  const a = el("a", "");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
$("#form").elements.url.oninput = () =>
  ($("#form").elements.verified.checked = false);
$("#bulk").onclick = () => $("#lot").showModal();
$("#dismiss").onclick = () => $("#lot").close();
$("#rows").oninput = () => ($("#checked").checked = false);
$("#add").onclick = () => {
  try {
    const incoming = batch($("#rows").value, products, $("#checked").checked);
    save([...products, ...incoming],incoming.filter(p=>p.verified).map(p=>p.id));
    $("#lot").close();
    $("#rows").value = "";
    $("#checked").checked = false;
    $("#batch-error").textContent = "";
    notify(incoming.length + " produto(s) adicionado(s).");
  } catch (e) {
    $("#batch-error").textContent = e.message;
  }
};
$("#next").onclick = () => prepare(queue(products)[0]);
$("#channel").onchange = () => {
  $("#batch-channel").value = $("#channel").value;
  generate();
};
$("#batch-channel").onchange = () => {
  $("#channel").value = $("#batch-channel").value;
  if (current()) generate();
};
$("#content-product").onchange = generate;
$("#draft").oninput = sync;
$("#draft").disabled = !pIsUsable();
function pIsUsable() {
  return current()?.verified && !expired(current());
}
$("#bundle").onclick = () => {
  const ready = queue(products);
  if (!ready.length) return render();
  const channel = $("#batch-channel").value;
  const texts = ready
    .map((p) => content(p, channel))
    .join("\n\n────────────────────\n\n");
  download(
    new Blob([texts], { type: "text/plain;charset=utf-8" }),
    "NEXUS-" + channel + ".txt",
  );
  notify("Textos gerados no formato " + channel + ". A fila foi mantida.");
};
$("#finish").onclick = () => {
  const p = current();
  if (!p || stage(p) !== "Pronta") return render();
  try {
    save(products.map((x) => (x === p ? { ...x, done: true } : x)));
    const next = queue(products)[0];
    if (next) prepare(next);
    notify(next ? "Registro salvo. Próximo texto pronto." : "Fila concluída.");
  } catch (e) {
    notify(e.message);
  }
};
$("#art").onclick = () => {
  const p = current();
  if (!p || !p.verified || expired(p)) return render();
  const canvas = el("canvas", "");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#102d27";
  ctx.fillRect(0, 0, 1080, 1350);
  const draw = (text, y, size, color = "#ffffff") => {
    ctx.fillStyle = color;
    ctx.font = "bold " + size + "px system-ui";
    ctx.fillText(text, 80, y, 920);
  };
  const lime = "#c7f793";
  draw("NEXUS   /   COMMERCE", 120, 38, lime);
  draw(p.store, 235, 42);
  let lines = [],
    size = 88;
  do {
    ctx.font = "bold " + size + "px system-ui";
    lines = [""];
    for (const word of p.name.split(/\s+/)) {
      let i = lines.length - 1;
      const candidate = (lines[i] + " " + word).trim();
      if (lines[i] && ctx.measureText(candidate).width > 920) lines.push(word);
      else lines[i] = candidate;
    }
    if (lines.length * size * 1.2 <= 480) break;
    size -= 4;
  } while (size > 28);
  lines.forEach((line, i) => draw(line, 355 + i * size * 1.2, size));
  if (p.original > p.price) draw("De " + money(p.original), 880, 46);
  draw(money(p.price), 1020, 126, lime);
  if (p.expires)
    draw("Válida até " + p.expires.split("-").reverse().join("/"), 1110, 38);
  draw("Publicidade", 1220, 32);
  draw("Confirme preço e disponibilidade na loja.", 1275, 32);
  canvas.toBlob((blob) =>
    blob
      ? download(blob, "NEXUS-oferta.png")
      : notify("Não foi possível gerar a imagem."),
  );
};
const reviewMedia=new Set();
let reviewRun=0, reviewKey="";
function clearReview(){
  reviewRun++;
  reviewKey="";
  for(const url of reviewMedia)URL.revokeObjectURL(url);
  reviewMedia.clear();
  $("#review")?.replaceChildren();
}
async function showReview(){
  if(!local||document.body.dataset.page!=="review")return;
  const box=$("#review");
  if(!live||failed){
    clearReview();
    box.append(el("p",failed?"Catálogo atualizado. Reabra a tela para carregar os vídeos.":"Consultando os vídeos locais…"));
    return;
  }
  const pendingIds=new Set(live.instagram.status.filter(x=>x.phase==="fora da agenda").map(x=>x.id));
  const items=products.filter(p=>pendingIds.has(p.id)&&live.ready.includes(p.id));
  const key=JSON.stringify([live.revision,items.map(p=>p.id)]);
  if(key===reviewKey)return;
  clearReview();
  reviewKey=key;
  const run=reviewRun;
  const grid=el("div","","screenings");
  box.append(el("p",items.length?"Vídeos privados fora da agenda. Assistir não libera a publicação.":"Nenhum vídeo pronto fora da agenda."),grid);
  for(const p of items){
    const tile=el("article","","screening");
    const title=el("h2",p.name);
    const msg=el("p","Carregando prévia…");
    tile.append(title,msg);grid.append(tile);
    try{
      const kit=await api("kit/"+encodeURIComponent(p.id));
      if(run!==reviewRun)return;
      const video=el("video","");
      const url=URL.createObjectURL(new Blob([Uint8Array.from(atob(kit.mp4),s=>s.charCodeAt(0))],{type:"video/mp4"}));
      reviewMedia.add(url);
      video.setAttribute("aria-label",p.name);
      video.controls=true;video.playsInline=true;video.preload="metadata";video.src=url;
      video.addEventListener("play",()=>{for(const v of grid.querySelectorAll("video"))if(v!==video)v.pause()});
      const details=el("details","");
      details.append(el("summary","Legendas por canal"));
      for(const channel of ["Instagram","Facebook","TikTok"]){
        const caption=kit.texts[channel];
        if(caption)details.append(el("h3",channel),el("p",caption));
      }
      msg.textContent=kit.review||"Fora da agenda";
      tile.prepend(video);
      tile.append(el("strong",money(p.price)+" · "+p.commission+"% indicados"),details);
    }catch{
      if(run!==reviewRun)return;
      msg.textContent="Vídeo indisponível.";
      tile.append(button("Tentar novamente",()=>{clearReview();showReview()}));
    }
  }
}
if(local){
  const nav=el("a","","nav");
  nav.href="#review";
  nav.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="2" y="4" width="20" height="16" rx="4"/><path d="M10 9l5 3-5 3z"/></svg><span>Prévias</span>';
  $("nav").append(nav);
  const page=el("section","");page.id="review";$("#studio").after(page);
  window.addEventListener("pagehide",clearReview);
  window.addEventListener("pageshow",showReview);
}
function navigation() {
  const pages=["agents","studio","integrations","catalog"];
  if(local)pages.push("review");
  const page=pages.includes(location.hash.slice(1))?location.hash.slice(1):"home";
  document.body.dataset.page=page;
  if(page==="review")showReview();else if(reviewKey)clearReview();
  $("#page").textContent=document.querySelector('.nav[href="#'+page+'"] span').textContent;
  window.scrollTo(0,0);
  for (const link of document.querySelectorAll(".nav"))
    link.classList.toggle(
      "active",
      link.hash === "#"+page,
    );
}
document.body.append($("#social"));
$("#studio").after($(".pipeline"));
for(const item of document.querySelectorAll(".nav")){
  item.title=item.textContent.trim();
  item.setAttribute("aria-label",item.title);
}
window.addEventListener("hashchange", navigation);
navigation();
async function openPost(p, name) {
  const ig = name === "Instagram",
    dialog = $("#social"),
    feedback = $("#social-feedback");
  try {
    const kit = await api("kit/" + encodeURIComponent(p.id));
    if (expired(p) || !products.includes(p) || failed || requests)
      throw Error();
    const video = new Blob(
      [Uint8Array.from(atob(kit.mp4), (c) => c.charCodeAt(0))],
      { type: "video/mp4" },
    );
    const src = URL.createObjectURL(video);
    const valid = () =>
      !expired(p) && products.includes(p) && !failed && !requests;
    $("#network").textContent = name;
    $("#post-name").textContent = p.name;
    $("#post-account").textContent = ig
      ? "@nexusachadosbr • Prévia da legenda automática. Edições aqui valem só para a cópia manual."
      : "@nexus.achados.br • Revise no TikTok Studio antes de postar.";
    $("#preview").src = src;
    $("#caption").value = ig
      ? kit.scheduledCaption || kit.texts.Instagram
      : kit.texts.TikTok || "Publicidade • " +
        (kit.intro ? kit.intro + "\n" : "") +
        p.name +
        " • " +
        money(p.price) +
        " na " +
        p.store +
        "\nConfira preço e disponibilidade na loja.\n" +
        p.url +
        "\n#Achados";
    feedback.textContent = "";
    const link = $("#open-network");
    link.href = ig
      ? "https://www.instagram.com/nexusachadosbr/"
      : "https://www.tiktok.com/tiktokstudio/upload?lang=pt-BR";
    link.textContent = ig ? "Abrir Instagram" : "Abrir TikTok Studio";
    link.onclick = (event) => {
      if (!valid()) {
        event.preventDefault();
        feedback.textContent = "Oferta alterada ou vencida. Reabra o kit.";
      }
    };
    $("#get-video").onclick = () => {
      if (valid())
        download(
          video,
          name +
            "-" +
            p.name.replace(/[^a-zA-Z0-9-]+/g, "-").slice(0, 48) +
            ".mp4",
        );
      else feedback.textContent = "Revise a oferta.";
    };
    $("#copy-caption").onclick = async () => {
      if (!valid()) {
        feedback.textContent = "Revise a oferta.";
        return;
      }
      try {
        await navigator.clipboard.writeText($("#caption").value);
        feedback.textContent = "Legenda copiada.";
      } catch {
        $("#caption").select();
        feedback.textContent = "Use Ctrl+C para copiar.";
      }
    };
    $("#back-social").onclick = () => dialog.close();
    dialog.onclose = () => {
      $("#preview").pause();
      $("#preview").removeAttribute("src");
      URL.revokeObjectURL(src);
    };
    dialog.showModal();
  } catch {
    notify("Não foi possível abrir o kit. Atualize a fila.");
  }
}
async function status() {
  if (failed || requests || !state) return;
  try {
    const data = await api("status");
    if (requests || failed) return;
    if (data.revision !== state.revision) {
      failed = true;
      showReview();
      $("#pulse").textContent =
        "Catálogo atualizado em outra aba. Recarregue para continuar.";
      return;
    }
    $("#pause").textContent = state.paused
      ? "Retomar agentes"
      : "Pausar agentes";
    $("#pulse").textContent = [
      state.paused ? "Pausado" : data.activity,
      data.ai ? "IA local carregada" : "IA em inicialização",
      data.ready.length === 1 ? "1 kit pronto" : data.ready.length + " kits prontos",
      data.waiting + " na fila",
      "Último ciclo " + new Date(data.last).toLocaleTimeString("pt-BR"),
    ].join(" · ");
    const box = $("#kits");
    live=data;agenda();showReview();
    const ig=data.instagram;
    if(ig){
      const report=$("#ig-report");
      report.replaceChildren(el("p",[ig.connection,ig.active,
        ig.status.filter(x=>x.phase==="agendado").length+" na agenda",
        ].filter(Boolean).join(" · ")));
      const m=data.metrics;
      if(m?.failed)report.append(el("p","Falha na última atualização das métricas do Instagram."));
      if(m?.at){
        report.append(el("p","Instagram · "+m.posts.length+" publicações recentes · "+new Date(m.at).toLocaleString("pt-BR")));
        for(const post of m.posts){
          const row=el("p",(post.likes??"—")+" curtidas · "+(post.comments??"—")+" comentários · ");
          if(/^https:\/\/www\.instagram\.com\/(reel|p)\/[\w-]+\/?$/.test(post.link)){
            const a=el("a","Ver publicação");
            a.href=post.link;a.target="_blank";a.rel="noopener noreferrer";row.append(a);
          }
          report.append(row);
        }
      }
      report.append(el("p",m?.period?"Mercado Livre · "+m.period+" · Vendas confirmadas "+(m.sales??"—")+" · Comissão confirmada "+(m.commissionCents==null?"—":money(m.commissionCents/100)):"Mercado Livre · vendas ainda sem relatório"));
      for(const item of m?.candidates||[])report.append(el("p","Em análise · "+item));
      if(ig.last){
        const row=el("p","Último envio · "+(ig.last.name||"Apresentação")+" · "+ig.last.phase+" ");
        if(/^https:\/\/www\.instagram\.com\/(reel|p)\/[\w-]+\/?$/.test(ig.last.link)){
          const link=el("a","Ver no Instagram");
          link.href=ig.last.link;link.target="_blank";link.rel="noopener noreferrer";row.append(link);
        }
        report.append(row);
      }
    }
    box.replaceChildren();
    for (const p of queue(products).filter((x) => data.ready.includes(x.id))) {
      const row = el("div", "", "integration");
      row.append(photo(p));
      row.append(el("p", p.name));
      const delivery=ig?.status.find(x=>x.id===p.id);
      if(delivery){
        const when=delivery.scheduledFor?.split("-");
        row.append(el("p","Instagram · "+delivery.phase+(when?" · "+when[2]+"/"+when[1]+" às "+when[3]+"h (Brasília)":"")));
      }
      const actions = el("div", "", "actions");
      for (const type of ["Textos", "Arte PNG", "Vídeo MP4"])
        actions.append(
          button(type, async () => {
            try {
              const kit = await api("kit/" + encodeURIComponent(p.id));
              if (type === "Textos")
                download(
                  new Blob([
                    Object.entries(kit.texts)
                      .map(([ch, s]) => ch + "\n" + s)
                      .join("\n\n"),
                  ]),
                  "NEXUS-textos.txt",
                );
              else {
                const a = el("a", "");
                const video = type === "Vídeo MP4";
                a.href = video
                  ? "data:video/mp4;base64," + kit.mp4
                  : "data:image/png;base64," + kit.png;
                a.download = video ? "NEXUS-video.mp4" : "NEXUS-arte.png";
                a.click();
              }
              notify(
                kit.intro
                  ? "Abertura por IA. Revise antes de usar."
                  : "Texto padrão usado após revisão automática.",
              );
            } catch {
              notify("Kit indisponível. Atualize a fila.");
            }
          }),
        );
      for (const name of ["Instagram", "TikTok"])
        actions.append(button(name, () => openPost(p, name)));
      row.append(actions);
      box.append(row);
    }
  } catch {
    live=null;agenda();showReview();$("#pulse").textContent = "Sem resposta do serviço local.";
  }
}
if (local) {
  for(const field of [$("#form").elements.verified,$("#checked")])
    field.parentElement.append(" Ao salvar, autorizo a vitrine pública a exibir nome, loja, preços, validade e link da oferta e autorizo um Reel no @nexusachadosbr nas próximas 24 horas.");
  $("#mode").textContent="Painel privado";
  $("#local-link").hidden = true;
  $(".notice").textContent =
    "Painel privado • Os dados ficam neste PC. A fila roda com o navegador fechado enquanto o serviço estiver ativo. Revise o texto da IA antes de publicar.";
  $("#integrations")
    .querySelectorAll("p")
    .forEach((p) => {
      if (p.textContent.includes("servidor"))
        p.textContent =
          "O serviço grava o catálogo e os materiais em disco neste PC. Exporte um backup regularmente.";
    });
  $("#studio p:not(.eyebrow)").textContent =
    "Edite a legenda ou abra o vídeo do kit. Alterações no rascunho não afetam os envios agendados.";
  if (state) {
    try{
      const r=await fetch("/vitrine/ofertas.json");
      if(r.ok){const list=await r.json();if(Array.isArray(list))photos=list}
    }catch{}
    $("#controls").hidden = false;
    $("#refresh").onclick = status;
    $("#pause").onclick = () => {
      if (!failed) {
        state.paused = !state.paused;
        syncServer(products);
      }
    };
    await status();
    setInterval(status, 10000);
  } else
    $("#pulse").textContent = "Falha ao abrir a central. Recarregue a página.";
}
function photo(p){
  const wrap=el("div","","shot");
  const item=photos.find(x=>x.url===p.url&&x.name===p.name);
  if(item&&/^(kappa|ducha|esteira|luz)\.webp$/.test(item.image)){
    const image=el("img","");
    image.alt=p.name;
    image.src="vitrine/"+item.image;
    image.onerror=()=>wrap.replaceChildren(el("span",p.category));
    wrap.append(image);
  }else wrap.append(el("span",p.category));
  return wrap;
}
function studioPreview(p){
  const box=$("#visual");
  if(!p){box.replaceChildren(el("h3","Escolha uma oferta"));return}
  if(box.dataset.key===p.id+p.updatedAt+String(live?.ready.includes(p.id))&&box.children.length>1)return;
  box.dataset.key=p.id+p.updatedAt+String(live?.ready.includes(p.id));
  box.replaceChildren(photo(p),el("small",p.store+"  /  "+p.category),el("h2",p.name),el("strong",money(p.price),"price"));
  if(live?.ready.includes(p.id))box.append(button("▷  Assistir ao Reel",()=>openPost(p,"Instagram")));
}
function agenda(){
  const list=$("#lineup");
  const ig=live?.instagram;
  const rows=(ig?.status||[]).filter(x=>x.phase==="agendado").sort((a,b)=>(a.scheduledFor||"z").localeCompare(b.scheduledFor||"z"));
  const signal=failed||storageFailed?"Confira a sincronização na agenda":!local?"Demonstração no navegador":!live?"Serviço sem conexão":state.paused?"Agentes pausados":live.error?"Verifique a central de agentes":"Serviço local ativo";
  $("#health").textContent=signal;
  $("#alert").hidden=!(failed||storageFailed||local&&(!live||live.error));
  $("#alert").textContent=signal;
  $("#zone").textContent=local?"Instagram  ·  Horário de Brasília":"Modo de demonstração";
  list.replaceChildren();
  for(const entry of rows.slice(0,4)){
    const p=products.find(p=>p.id===entry.id);
    if(!p)continue;
    const parts=entry.scheduledFor?.split("-");
    const row=button("",()=>openPost(p,"Instagram"));
    row.append(photo(p),el("span",p.name.split(" • ")[0]),el("time",parts?parts[2]+"/"+parts[1]+"  ·  "+parts[3]+"h":"Na fila"));
    list.append(row);
  }
  if(!list.children.length)list.append(el("p",local?state?.paused?"A fila local está pausada.":ig?.connection||"Aguardando a central local.":"As publicações automáticas ficam no aplicativo deste PC."),el("small",local?"Sem horários confirmados.":"Explore o catálogo ou crie um rascunho."));
  $("#networks").replaceChildren(el("p",ig?.connection||"Instagram · sem conexão verificada"));
  if(current())studioPreview(current());
}
function overview(){
  $("#date").textContent=new Intl.DateTimeFormat("pt-BR",{weekday:"long",day:"numeric",month:"long",timeZone:"America/Sao_Paulo"}).format(new Date());
  const offers=queue(products);
  $("#ready-total").textContent=offers.length;
  const slots=new Map(live?.instagram?.status.filter(x=>x.phase==="agendado"&&x.scheduledFor).map(x=>[x.id,x.scheduledFor]));
  const picks=[...offers].sort((a,b)=>(slots.get(a.id)||"z").localeCompare(slots.get(b.id)||"z"));
  const hero=$("#spot"),grid=$("#selection");
  grid.replaceChildren();
  const p=picks[featured%picks.length];
  const info=el("div","","spot-info");
  hero.replaceChildren(info);
  if(p){
    const art=photo(p);
    hero.append(art);
    info.append(el("small","Oferta selecionada","eyebrow"),el("h2",p.name.split(" • ")[0]),el("b",money(p.price)+(p.name.includes("Pix")?" no Pix":"")),button("Criar conteúdo  →",()=>prepare(p)));
    if(picks.length>1){
      const pager=el("div","","pager");
      for(const [name,dir] of [["Anterior",-1],["Próxima",1]]){
        const step=button(dir<0?"‹":"›",()=>{featured=(featured+dir+picks.length)%picks.length;overview()});
        step.setAttribute("aria-label",dir<0?"Oferta anterior":"Próxima oferta");pager.append(step);
      }
      hero.append(pager);
    }
  }else{
    info.append(el("small","Nexus Commerce","eyebrow"),el("h2","Monte sua seleção de produtos"),button("Adicionar produto →",()=>edit()));
    grid.append(el("p","As ofertas com links conferidos aparecerão aqui."));
  }
  for(const item of offers.slice(0,4)){
    const card=button("",()=>prepare(item)),amount=el("div",money(item.price),"price"),img=photo(item);
    card.className="mini";
    if(item.original>item.price)img.append(el("b","−"+Math.floor(rank(item).discount+1e-8)+"%"));
    card.append(img,el("small",item.store),el("strong",item.name),amount,el("small",item.commission+"% de comissão informada"));
    grid.append(card);
  }
  agenda();
}
$("#visual").replaceChildren();
let day = new Date().toDateString();
setInterval(() => {
  const today = new Date().toDateString();
  if (day !== today) {
    day = today;
    render();
  }
}, 30000);
render();
