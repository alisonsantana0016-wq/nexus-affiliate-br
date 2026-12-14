import ffmpeg from "@ffmpeg-installer/ffmpeg";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { getLlama, LlamaChatSession } from "node-llama-cpp";
import { createCanvas } from "@napi-rs/canvas";
import { queue, content, rank, money, stage } from "./docs/core.mjs";
import { createHash } from "node:crypto";
import {
  existsSync,
  readFileSync,
  writeFileSync,
  renameSync,
  mkdirSync,
  createReadStream,
} from "node:fs";
import { resolve } from "node:path";
export const root = resolve("work");
mkdirSync(root, { recursive: true });
export function persist(path, data) {
  writeFileSync(path + ".tmp", data);
  renameSync(path + ".tmp", path);
}
const digest = (v) =>
  createHash("sha256").update(JSON.stringify(v)).digest("hex");
export const identity = (p) =>
  digest([
    "creative-v3",
    p.name,
    p.store,
    p.price,
    p.original,
    p.category,
    p.notes,
    p.expires,
    p.url,
  ]);
let model;
export async function load() {
  if (model) return model;
  const path = root + "/model.gguf";
  const hash = createHash("sha256");
  for await (const buf of createReadStream(path)) hash.update(buf);
  if (
    hash.digest("hex") !==
    "6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e"
  )
    throw Error("Modelo incompleto");
  const llama = await getLlama({ gpu: false, build: "never" });
  model = await llama.loadModel({ modelPath: path });
  return model;
}
export async function writeIntro(p) {
  const context = await (
    await load()
  ).createContext({ contextSize: 1024, threads: 3 });
  try {
    const chat = new LlamaChatSession({
      contextSequence: context.getSequence(),
    });
    const text = (
      await chat.prompt(
        "Escreva uma pergunta curta em português sobre " +
          JSON.stringify(p.name) +
          ". Apenas a pergunta.",
        { maxTokens: 50, temperature: 0, signal: AbortSignal.timeout(90000) },
      )
    ).trim();
    if (
      !/^[\p{L} ,çã-]{5,120}\?$/u.test(text) ||
      /garant|grátis|desconto|melhor|únic|promoção/i.test(text)
    )
      return "";
    return text;
  } finally {
    await context.dispose();
  }
}
function art(p) {
  const canvas = createCanvas(1080, 1350),
    c = canvas.getContext("2d");
  c.fillStyle = "#102d27";
  c.fillRect(0, 0, 1080, 1350);
  function line(t, y, size, color = "white") {
    c.fillStyle = color;
    c.font = "bold " + size + "px Arial";
    c.fillText(t, 78, y, 920);
  }
  c.fillStyle="#bcf38a";
  c.fillRect(78,78,78,78);
  c.fillStyle="#102d27"; c.font="bold 55px Arial"; c.fillText("N",97,137);
  c.fillStyle="#bcf38a";
  c.font="bold 45px Arial";
  c.fillText("NEXUS ACHADOS BR",183,137);
  c.fillStyle="#326051";
  c.fillRect(78,205,924,3);
  line(p.store,298,40,"#bcf38a");
  const parts=[];
  for (const word of p.name.split(/\s+/)) {
    if(!parts.length || (parts.at(-1)+" "+word).length>25)parts.push(word);
    else parts[parts.length-1]+=" "+word;
  }
  const step=Math.min(90,360/parts.length);
  parts.forEach((t,i)=>line(t,406+i*step,step*.83));
  if(parts.length<=3){
    c.fillStyle="#326051";
    c.fillRect(78,653,924,3);
    line("Preço anunciado",730,34,"#bcf38a");
  }
  const discount=Math.floor(rank(p).discount+1e-8);
  if(p.original>p.price)line("De "+money(p.original)+(discount?"    •    "+discount+"% de desconto":""),790,44);
  line(money(p.price),935,128,"#bcf38a");
  const code=p.store==="Mercado Livre"&&p.notes.match(/\b[A-Z0-9]{6}-[A-Z0-9]{4}\b/)?.[0];
  c.fillStyle="#1c473b";
  c.fillRect(78,985,924,106);
  line(code?"  Busca no Mercado Livre: "+code:"  Confira o link na legenda",1055,42);
  if(p.expires)line("Até "+p.expires.split("-").reverse().join("/"),1150,36);
  line("Publicidade",1210,32);
  line("Confira preço e disponibilidade na loja.",1265,32);
  return canvas.toBuffer("image/png");
}
export const channels = ["WhatsApp", "Telegram", "Instagram", "Roteiro curto"];
export function jobs(items) {
  const links = new Set();
  return queue(items).filter((p) => {
    if (links.has(p.url)) return false;
    links.add(p.url);
    return true;
  });
}
export function pack(p) {
  const path = root + "/" + identity(p);
  if (
    !existsSync(path + ".mp4") ||
    !existsSync(path + ".json") ||
    !existsSync(path + ".png")
  )
    return null;
  return JSON.parse(readFileSync(path + ".json", "utf8"));
}
export async function prepare(p) {
  const path = root + "/" + identity(p);
  const intro = await writeIntro(p);
  if (stage(p) !== "Pronta") return;
  persist(path + ".png", art(p));
  await promisify(execFile)(
    ffmpeg.path,
    [
      "-nostdin",
      "-loglevel",
      "error",
      "-y",
      "-i",
      path + ".png",
      "-vf",
      "scale=1440:1800,pad=1440:2560:0:380:color=0x102d27,zoompan=z='1+0.04*on/240':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=240:s=720x1280:fps=24,fade=in:0:10,fade=out:228:12",
      "-threads",
      "2",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      path + ".mp4",
    ],
    { windowsHide: true, timeout: 90000 },
  );
  const texts = Object.fromEntries(
    channels.map((ch) => [ch, content(p, ch).replace("Publicidade • ", () => "Publicidade • " + (intro ? intro + "\n\n" : ""))]),
  );
  persist(
    path + ".json",
    JSON.stringify({ texts, intro, score: rank(p).score, created: Date.now() }),
  );
}
