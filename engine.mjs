import http from "node:http";
import {monitor} from "./monitor.mjs";
import {publishCycle,summary} from "./publisher.mjs";
import {permissions,captionFor} from "./schedule.mjs";
process.env.TZ="America/Sao_Paulo";
import { existsSync, readFileSync } from "node:fs";
import {
  jobs,
  root,
  persist,
  load,
  pack,
  prepare,
  identity,
} from "./agents.mjs";
import { parseBackup } from "./docs/core.mjs";
const host = "127.0.0.1:4387",
  path = root + "/catalog.json";
let state = existsSync(path)
  ? JSON.parse(readFileSync(path, "utf8"))
  : { version: 1, revision: 0, products: [], paused: false };
state.products = parseBackup(JSON.stringify(state));
const metrics=monitor(root,persist,()=>state.paused);
let busy = false,
  ai = false,
  activity = "Iniciando",
  last = 0,
  error = false;
const retry = new Map();
async function cycle() {
  if (busy) return;
  busy = true;
  try {
    last = Date.now();
    if (state.paused) {
      activity = "Pausado";
      return;
    }
    if (!ai) {
      activity = "Carregando IA local";
      await load();
      ai = true;
    }
    const list = jobs(state.products);
    const p = list.find(
      (x) =>
        !pack(x) &&
        !(retry.get(identity(x)) > Date.now()),
    );
    activity = list.length
      ? "Fila processada"
      : "Aguardando ofertas conferidas";
    if (p) {
      activity = "Preparando " + p.name;
      retry.set(identity(p), Date.now() + 300000);
      await prepare(p);
      retry.delete(identity(p));
      activity = "Material preparado";
    }
    error = retry.size > 0;
  } catch {
    error = true;
    activity = ai
      ? "Falha no preparo. Nova tentativa em 5 minutos."
      : "IA indisponível. Confira o modelo local.";
  } finally {
    busy = false;
    last = Date.now();
    if (!error && !state.paused && activity === "Material preparado")
      setTimeout(cycle, 250);
  }
}
const files = {
  "/mark.svg":"mark.svg",
  "/vitrine/ofertas.json":"vitrine/ofertas.json",
  ...Object.fromEntries(["kappa","esteira","luz","ducha"].map(k=>["/vitrine/"+k+".webp","vitrine/"+k+".webp"])),
  "/": "index.html",
  "/index.html": "index.html",
  "/style.css": "style.css",
  "/app.mjs": "app.mjs",
  "/core.mjs": "core.mjs",
};
http
  .createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    res.setHeader("X-Content-Type-Options", "nosniff");
    const fail = (code) => res.writeHead(code).end();
    if (
      req.headers.host !== host ||
      (req.headers.origin && req.headers.origin !== "http://" + host)
    )
      return fail(403);
    const url = req.url;
    try {
      if (Object.hasOwn(files, url) && req.method === "GET") {
        res.setHeader(
          "Content-Type",
          url.endsWith(".svg")?"image/svg+xml":url.endsWith(".webp")?"image/webp":url.endsWith(".json")?"application/json":url.endsWith("mjs")
            ? "text/javascript"
            : url.endsWith("css")
              ? "text/css"
              : "text/html;charset=utf-8",
        );
        return res.end(readFileSync("docs/" + files[url]));
      }
      if (req.headers["x-nexus"] !== "local") return fail(403);
      res.setHeader("Content-Type", "application/json");
      if (url === "/api" && req.method === "POST") {
        if(req.headers.origin!=="http://"+host)return fail(403);
        let raw = "";
        req.setEncoding("utf8");
        for await (const chunk of req) {
          raw += chunk;
          if (raw.length > 2100000) return fail(413);
        }
        const data = JSON.parse(raw);
        if (state.revision !== data.revision) return fail(409);
        const next = {
          version: 1,
          revision: state.revision + 1,
          products: parseBackup(raw),
          paused: data.paused === true,
        };
        next.approved=permissions(data.imported?[]:state.approved,next.products,data.confirmed);
        if (existsSync(path))
          persist(path + ".previous", JSON.stringify(state));
        persist(path, JSON.stringify(next));
        state = next;
        setImmediate(cycle);
        return res.end(JSON.stringify({ revision: state.revision }));
      }
      if (req.method !== "GET") return fail(405);
      if (url === "/api") return res.end(JSON.stringify(state));
      const list = jobs(state.products);
      if (url === "/status") {
        const ready = list
          .filter((p) => pack(p))
          .map((p) => p.id);
        return res.end(
          JSON.stringify({
            last,
            activity,
            ai,
            error,
            ready,
            waiting: list.length - ready.length,
            instagram:summary(state,list),
            metrics:metrics(),
            revision: state.revision,
          }),
        );
      }
      if (url.startsWith("/kit/")) {
        const p = list.find((x) => x.id === decodeURIComponent(url.slice(5)));
        if (p && pack(p))
          return res.end(
            JSON.stringify({
              ...pack(p),
              scheduledCaption:captionForSafe(p),
              mp4: readFileSync(root + "/" + identity(p) + ".mp4", "base64"),
              png: readFileSync(root + "/" + identity(p) + ".png", "base64"),
            }),
          );
      }
      fail(404);
    } catch {
      fail(400);
    }
  })
  .listen(4387, "127.0.0.1", () => {
    cycle();
    setInterval(cycle, 30000);
    const tick=()=>publishCycle(()=>state);
    tick();
    setInterval(tick,30000);
  });
function captionForSafe(p){
  try{return captionFor(p)}catch{return null}
}
