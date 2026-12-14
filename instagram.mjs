// Executado somente pelo operador local. Nenhuma credencial é entregue ao navegador.
import fs from "node:fs";
import { setTimeout as wait } from "node:timers/promises";
import { jobs, pack, identity, root, persist } from "./agents.mjs";
import { parseBackup } from "./docs/core.mjs";
import { load } from "./ig-vault.mjs";
const unified = !process.env.NEXUS_IG_TOKEN;
const account = "17841473413380381";
const {
  NEXUS_IG_TOKEN: token = load(),
  NEXUS_IG_VERSION: version = "v27.0",
  NEXUS_IG_VIDEO: video,
} = process.env;
async function graph(path, params) {
  const res = await fetch(
    (unified ? "https://graph.facebook.com/" : "https://graph.instagram.com/") + version + "/" + path,
    {
      method: params ? "POST" : "GET",
      headers: { Authorization: "Bearer " + token },
      body: params ? new URLSearchParams(params) : undefined,
      redirect: "error",
      signal: AbortSignal.timeout(30000),
    },
  );
  if (!res.ok) {
    const code = (await res.json().catch(()=>null))?.error?.code;
    console.error("Meta HTTP",res.status,"código",Number(code)||0);
    throw Error();
  }
  return res.json();
}
async function run() {
  const [, , command, key] = process.argv;
  if (!token || !/^v\d+\.\d+$/.test(version || ""))
    return "Desconectado. Configure a versão da API e o acesso autorizado da Meta.";
  const me = await graph(unified ? account+"?fields=id,username" : "me?fields=user_id,username");
  if (unified) {
    if (me.id !== account) throw Error();
    me.user_id = me.id;
  }
  if (me.username !== "nexusachadosbr" || !/^\d+$/.test(me.user_id))
    return "A conta retornada não corresponde ao perfil da marca.";
  if (command === "check" && unified) {
    console.log("Identidade confirmada @nexusachadosbr.");
    const limit = await graph(account+"/content_publishing_limit?fields=quota_usage");
    if (!Number.isInteger(limit.data?.[0]?.quota_usage)) throw Error();
    return "Consulta de limite de publicação confirmada. Nenhuma mídia enviada.";
  }
  if (command === "check")
    return "Identidade confirmada @nexusachadosbr. Permissão para publicação ainda não testada.";
  function current() {
    const raw = fs.readFileSync(root + "/catalog.json", "utf8");
    return JSON.parse(raw).paused
      ? []
      : jobs(parseBackup(raw)).filter((p) => pack(p));
  }
  if (command === "list")
    return (
      current()
        .map((p) => identity(p) + " " + p.name)
        .join("\n") || "Fila vazia."
    );
  const item = current().find((p) => identity(p) === key);
  if (!item || command !== "publish-approved" || !video)
    return "É necessário selecionar uma oferta pronta e informar o endereço HTTPS do vídeo aprovado.";
  const url = new URL(video);
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.hash ||
    url.search ||
    !url.pathname.endsWith(".mp4")
  )
    return "Informe URL HTTPS direta do MP4 sem parâmetros.";
  const receipt = root + "/ig-" + key + ".json";
  const caption = pack(item).texts.Instagram;
  if (caption.length > 2200 || fs.existsSync(receipt))
    return "Legenda muito longa ou envio já iniciado. Confira o histórico antes de continuar.";
  fs.writeFileSync(
    receipt,
    JSON.stringify({ phase: "preparando", time: Date.now() }),
    { flag: "wx" },
  );
  const container = await graph(me.user_id + "/media", {
    media_type: "REELS",
    video_url: url.href,
    caption,
  });
  if (!/^\d+$/.test(container.id)) throw Error();
  persist(
    receipt,
    JSON.stringify({ phase: "processando", container: container.id }),
  );
  for (let i = 0; i < 5; i++) {
    await wait(60000);
    const info = await graph(container.id + "?fields=status_code");
    if (info.status_code === "IN_PROGRESS") continue;
    if (
      info.status_code !== "FINISHED" ||
      !current().some((p) => identity(p) === key) ||
      pack(item).texts.Instagram !== caption
    )
      throw Error();
    persist(
      receipt,
      JSON.stringify({ phase: "enviando", container: container.id }),
    );
    const result = await graph(me.user_id + "/media_publish", {
      creation_id: container.id,
    });
    if (!result.id) throw Error();
    persist(
      receipt,
      JSON.stringify({ phase: "publicado", id: result.id, time: Date.now() }),
    );
    return "Reel publicado com ID " + result.id;
  }
  throw Error();
}
run()
  .then(console.log)
  .catch(() => {
    process.exitCode = 1;
    console.error(
      "Não foi possível confirmar a operação. Confira a Meta e o registro privado antes de repetir.",
    );
  });
