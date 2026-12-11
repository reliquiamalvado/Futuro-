// Renderiza a cena quadro a quadro no Chromium e monta o MP4 com o áudio.
// Uso:
//   node render.mjs saida/microondas                 -> saida/microondas/video.mp4
//   node render.mjs saida/microondas --fotos 1,9,20  -> PNGs para conferir
//   node render.mjs saida/microondas --de 10 --ate 20 (trecho)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const RAIZ = path.dirname(new URL(import.meta.url).pathname);
const dir = path.resolve(process.argv[2]);
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const FPS = Number(arg("--fps", 30));
const WORKERS = Number(arg("--workers", 3));

const tipos = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".woff2": "font/woff2" };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split("?")[0]);
  const arq = url.startsWith("/saida-abs/") ? url.slice("/saida-abs".length) : path.join(RAIZ, url);
  fs.readFile(arq, (err, data) => {
    if (err) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "Content-Type": tipos[path.extname(arq)] || "application/octet-stream" }); res.end(data);
  });
});
await new Promise((r) => server.listen(0, r));
const porta = server.address().port;
const URL_CENA = `http://localhost:${porta}/cena.html?timeline=/saida-abs${encodeURIComponent(path.join(dir, "timeline.json"))}`;

const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
async function abrir() {
  const page = await browser.newPage({ viewport: { width: 720, height: 1280 } });
  page.on("pageerror", (e) => console.error("ERRO NA PÁGINA:", e.message));
  page.on("console", (m) => m.type() === "error" && console.error("console:", m.text()));
  await page.goto(URL_CENA);
  await page.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
  return page;
}

const fotos = arg("--fotos");
if (fotos) {
  const page = await abrir();
  for (const t of fotos.split(",").map(Number)) {
    await page.evaluate((t) => window.renderFrame(t), t);
    await page.screenshot({ path: path.join(dir, `foto_${t.toFixed(2)}.png`) });
  }
  console.log("fotos ok");
} else {
  const page0 = await abrir();
  const dur = await page0.evaluate(() => window.duracao); await page0.close();
  const de = Number(arg("--de", 0)), ate = Math.min(Number(arg("--ate", dur)), dur);
  const total = Math.round((ate - de) * FPS);
  const fatia = Math.ceil(total / WORKERS);
  const t0 = Date.now();
  let feitos = 0;
  await Promise.all(Array.from({ length: WORKERS }, async (_, w) => {
    const ini = w * fatia, fim = Math.min(total, ini + fatia);
    const ff = spawn("ffmpeg", ["-y", "-v", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-",
      "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", path.join(dir, `parte_${w}.mp4`)], { stdio: ["pipe", "inherit", "inherit"] });
    const page = await abrir();
    for (let f = ini; f < fim; f++) {
      await page.evaluate((t) => window.renderFrame(t), de + f / FPS);
      const buf = await page.screenshot({ type: "jpeg", quality: 92 });
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
      if (++feitos % 150 === 0) console.log(`${feitos}/${total} quadros, ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    ff.stdin.end(); await new Promise((r) => ff.on("close", r)); await page.close();
  }));
  const lista = path.join(dir, "partes.txt");
  fs.writeFileSync(lista, Array.from({ length: WORKERS }, (_, w) => `file '${path.join(dir, `parte_${w}.mp4`)}'`).join("\n"));
  const saida = path.join(dir, "video.mp4");
  await new Promise((r, j) => spawn("ffmpeg", ["-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lista, "-ss", String(de), "-t", String(ate - de), "-i", path.join(dir, "audio.wav"),
    "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", saida], { stdio: "inherit" }).on("close", (c) => c ? j(c) : r()));
  for (let w = 0; w < WORKERS; w++) fs.unlinkSync(path.join(dir, `parte_${w}.mp4`));
  fs.unlinkSync(lista);
  console.log(`vídeo: ${saida} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
}
await browser.close(); server.close();
