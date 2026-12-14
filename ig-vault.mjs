import { spawnSync } from "node:child_process";
import fs from "node:fs";
const file = new URL("./work/instagram.dpapi", import.meta.url);
function protect(value, decrypt = false) {
  const script = "Add-Type -AssemblyName System.Security; $i=[Console]::In.ReadToEnd(); $p=[Security.Cryptography.ProtectedData]; " +
    (decrypt
      ? "[Console]::Write([Text.Encoding]::UTF8.GetString($p::Unprotect([Convert]::FromBase64String($i),$null,'CurrentUser')))"
      : "[Console]::Write([Convert]::ToBase64String($p::Protect([Text.Encoding]::UTF8.GetBytes($i),$null,'CurrentUser')))");
  const r = spawnSync(process.env.SystemRoot + "/System32/WindowsPowerShell/v1.0/powershell.exe",
    ["-NoProfile","-NonInteractive","-Command",script],
    {input:value, encoding:"utf8",windowsHide:true,timeout:15000});
  if (r.status !== 0 || !r.stdout) throw Error("Falha na proteção do Windows.");
  return r.stdout;
}
export function store(token) {
  if (!/^[A-Za-z0-9._~-]{50,4096}$/.test(token)) throw Error("Formato inválido.");
  const cipher = protect(token);
  if (protect(cipher,true) !== token) throw Error("Falha na verificação.");
  fs.writeFileSync(file,cipher,{flag:"wx"});
}
export function load() {
  return fs.existsSync(file) ? protect(fs.readFileSync(file,"utf8"),true) : null;
}
