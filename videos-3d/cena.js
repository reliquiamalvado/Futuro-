// Cena 3D low-poly do vídeo "metal no micro-ondas".
// Tudo é função do tempo t (determinístico): window.renderFrame(t) desenha o quadro t.
import * as THREE from "three";

const W = 720, H = 1280;
const params = new URLSearchParams(location.search);
const timeline = await (await fetch(params.get("timeline"))).json();

// ---------- utilidades ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, x) => a + (b - a) * x;
const k = (x, a, b) => clamp((x - a) / (b - a));
const suave = (x) => x * x * (3 - 2 * x);
const pop = (x) => { x = clamp(x); const c = 1.70158 + 1; return 1 + c * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2); };
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const lerpV = (a, b, x) => a.clone().lerp(b, x);

// ---------- renderizador ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById("palco").prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color("#9fd8ff");
const camera = new THREE.PerspectiveCamera(50, W / H, 0.02, 60);

scene.add(new THREE.HemisphereLight("#ffffff", "#c98f6a", 1.5));
scene.add(new THREE.AmbientLight("#ffffff", 0.35));
const sol = new THREE.DirectionalLight("#fff4e0", 2.0);
sol.position.set(2.5, 5, 4);
sol.castShadow = true;
sol.shadow.mapSize.set(1024, 1024);
Object.assign(sol.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 15 });
sol.shadow.bias = -0.0008;
scene.add(sol);

const mat = (c, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, flatShading: true, ...extra });
const caixa = (w, h, d, m, x = 0, y = 0, z = 0, pai = scene) => {
  const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  me.position.set(x, y, z); me.castShadow = true; me.receiveShadow = true; pai.add(me); return me;
};
const canvasTex = (w, h, desenha, rep) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  desenha(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  t.anisotropy = 4; return t;
};

// ---------- cozinha ----------
{
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({
    roughness: 0.9, map: canvasTex(128, 128, (g) => { g.fillStyle = "#f6e3c4"; g.fillRect(0, 0, 128, 128); g.fillStyle = "#e9b98a"; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64); }, [14, 14]) }));
  piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; scene.add(piso);

  const parede = new THREE.Mesh(new THREE.PlaneGeometry(14, 4.5), mat("#7fd3c2"));
  parede.position.set(0, 2.25, -0.66); parede.receiveShadow = true; scene.add(parede);
  const lateral = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.5), mat("#ffd98a"));
  lateral.rotation.y = Math.PI / 2; lateral.position.set(-3.4, 2.25, 3); scene.add(lateral);

  // azulejos atrás da bancada
  const azulejo = new THREE.Mesh(new THREE.PlaneGeometry(5, 0.7), new THREE.MeshStandardMaterial({ roughness: 0.6,
    map: canvasTex(256, 64, (g) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, 256, 64); g.strokeStyle = "#bfe3e8"; g.lineWidth = 3;
      for (let x = 0; x <= 256; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 64); g.stroke(); }
      for (let y = 0; y <= 64; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); } }, [2, 1]) }));
  azulejo.position.set(0, 1.27, -0.655); scene.add(azulejo);

  // bancada
  const armario = mat("#ef5d48"), escuro = mat("#c8432f"), madeira = mat("#f4cf98"), puxador = mat("#3b3b3b");
  caixa(4.8, 0.86, 0.62, armario, 0, 0.43, -0.34);
  caixa(4.9, 0.05, 0.7, madeira, 0, 0.885, -0.31);
  for (let i = -2; i < 2; i++) {
    caixa(1.1, 0.66, 0.02, escuro, i * 1.2 + 0.6, 0.43, -0.02);
    caixa(0.18, 0.04, 0.04, puxador, i * 1.2 + 0.6, 0.68, 0.0);
  }
  // armários de cima
  for (const x of [-1.65, 1.65]) {
    caixa(1.6, 0.62, 0.36, armario, x, 2.05, -0.47);
    caixa(0.7, 0.52, 0.02, escuro, x - 0.39, 2.05, -0.28); caixa(0.7, 0.52, 0.02, escuro, x + 0.39, 2.05, -0.28);
  }
  // janela
  const ceu = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.8), new THREE.MeshBasicMaterial({
    map: canvasTex(256, 160, (g) => { const gr = g.createLinearGradient(0, 0, 0, 160); gr.addColorStop(0, "#4fb3ff"); gr.addColorStop(1, "#bfe6ff");
      g.fillStyle = gr; g.fillRect(0, 0, 256, 160); g.fillStyle = "#fff";
      for (const [x, y, r] of [[60, 50, 20], [85, 45, 26], [110, 55, 18], [190, 95, 16], [210, 88, 22], [232, 98, 15]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
      g.fillStyle = "#6ccf5f"; g.fillRect(0, 130, 256, 30); }) }));
  ceu.position.set(0, 1.98, -0.65); scene.add(ceu);
  const branco = mat("#ffffff");
  caixa(1.42, 0.07, 0.08, branco, 0, 2.41, -0.63); caixa(1.42, 0.07, 0.08, branco, 0, 1.55, -0.63);
  caixa(0.07, 0.86, 0.08, branco, -0.68, 1.98, -0.63); caixa(0.07, 0.86, 0.08, branco, 0.68, 1.98, -0.63);
  caixa(0.05, 0.86, 0.06, branco, 0, 1.98, -0.63);
  // geladeira
  caixa(0.85, 2.0, 0.75, mat("#f4f7fb"), 2.95, 1.0, -0.25);
  caixa(0.04, 0.5, 0.05, puxador, 2.6, 1.35, 0.14);
  // planta e pote de utensílios
  const vaso = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.2, 7), mat("#d9773f"));
  vaso.position.set(-1.7, 1.01, -0.4); vaso.castShadow = true; scene.add(vaso);
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11 + 0.03 * hash(i), 0), mat(i % 2 ? "#3fbf58" : "#2e9e48"));
    f.position.set(-1.7 + (hash(i + 3) - 0.5) * 0.16, 1.2 + i * 0.06, -0.4 + (hash(i + 9) - 0.5) * 0.12); f.castShadow = true; scene.add(f);
  }
  const pote = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.18, 8), mat("#4a7bd1"));
  pote.position.set(1.45, 0.99, -0.45); scene.add(pote);
  for (let i = 0; i < 3; i++) caixa(0.025, 0.25, 0.025, mat("#8b5a2b"), 1.43 + i * 0.03, 1.12, -0.45 + (i - 1) * 0.02).rotation.z = (i - 1) * 0.2;
  caixa(0.45, 0.03, 0.3, madeira, -0.95, 0.925, -0.4);
}

// ---------- micro-ondas ----------
const MW = new THREE.Group(); MW.position.set(0, 0.91, -0.33); scene.add(MW);
const casco = mat("#e9edf2", { transparent: true });
const cavMat = new THREE.MeshStandardMaterial({ color: "#a9b2be", roughness: 0.7, side: THREE.DoubleSide, emissive: "#ffcf6b", emissiveIntensity: 0 });
const LX0 = -0.42, LX1 = 0.2, CY0 = 0.03, CY1 = 0.47, CZ0 = -0.25, CZ1 = 0.25; // cavidade (local)
caixa(0.92, 0.03, 0.56, casco, 0.015, 0.515, 0, MW);   // topo
caixa(0.92, 0.03, 0.56, casco, 0.015, 0.015, 0, MW);   // base
caixa(0.03, 0.5, 0.56, casco, -0.43, 0.265, 0, MW);    // lado esq
caixa(0.03, 0.5, 0.56, casco, 0.46, 0.265, 0, MW);     // lado dir
caixa(0.92, 0.5, 0.03, casco, 0.015, 0.265, -0.265, MW); // fundo
// faces internas da cavidade (claras e iluminadas quando liga)
const cavidade = new THREE.Group(); MW.add(cavidade);
for (const [w, h, d, x, y, z] of [[0.62, 0.005, 0.5, -0.11, CY1, 0], [0.62, 0.005, 0.5, -0.11, CY0, 0], [0.005, 0.44, 0.5, LX0, 0.25, 0], [0.62, 0.44, 0.005, -0.11, 0.25, CZ0]])
  caixa(w, h, d, cavMat, x, y, z, cavidade);
const divMat = mat("#c9ced6", { transparent: true });
const divisoria = caixa(0.02, 0.44, 0.5, divMat, LX1 + 0.01, 0.25, 0, MW);
// painel de controle
const painel = new THREE.Group(); MW.add(painel);
caixa(0.24, 0.48, 0.02, mat("#2f3640"), 0.335, 0.265, 0.27, painel);
const visor = caixa(0.16, 0.06, 0.01, new THREE.MeshBasicMaterial({ color: "#163d1e" }), 0.335, 0.43, 0.285, painel);
for (let i = 0; i < 9; i++) caixa(0.04, 0.03, 0.01, mat("#9aa4b2"), 0.285 + (i % 3) * 0.05, 0.34 - Math.floor(i / 3) * 0.05, 0.285, painel);
caixa(0.14, 0.05, 0.012, mat("#e74c3c"), 0.335, 0.13, 0.285, painel);
// magnetron (atrás da divisória, aparece no raio-X)
const magMat = new THREE.MeshStandardMaterial({ color: "#5b616b", roughness: 0.5, metalness: 0.3, emissive: "#ff7a1a", emissiveIntensity: 0 });
const magnetron = new THREE.Group(); MW.add(magnetron); magnetron.position.set(0.33, 0.36, -0.02);
caixa(0.14, 0.12, 0.14, magMat, 0, 0, 0, magnetron);
for (let i = 0; i < 4; i++) caixa(0.16, 0.012, 0.16, mat("#b87333"), 0, -0.045 + i * 0.03, 0, magnetron);
caixa(0.1, 0.06, 0.08, mat("#7c838e"), -0.1, 0.02, 0, magnetron); // guia de onda
// porta com grade
const gradeTex = canvasTex(256, 192, (g, w, h) => {
  g.fillStyle = "#1c2027"; g.fillRect(0, 0, w, h); g.clearRect(0, 0, 0, 0);
  g.globalCompositeOperation = "destination-out";
  for (let y = 6; y < h; y += 11) for (let x = 6 + ((y / 11) % 2) * 5; x < w; x += 11) { g.beginPath(); g.arc(x, y, 3.6, 0, 7); g.fill(); }
});
const porta = new THREE.Group(); porta.position.set(-0.445, 0.265, 0.285); MW.add(porta);
const portaMat = mat("#e9edf2");
caixa(0.66, 0.06, 0.03, portaMat, 0.33, 0.215, 0, porta); caixa(0.66, 0.06, 0.03, portaMat, 0.33, -0.215, 0, porta);
caixa(0.06, 0.49, 0.03, portaMat, 0.03, 0, 0, porta); caixa(0.07, 0.49, 0.03, portaMat, 0.625, 0, 0, porta);
const vidroMat = new THREE.MeshStandardMaterial({ map: gradeTex, transparent: true, opacity: 0.9, roughness: 0.3, side: THREE.DoubleSide, depthWrite: false });
const vidro = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.38), vidroMat); vidro.position.set(0.33, 0, 0.0); porta.add(vidro);
const vidroFundo = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.38), new THREE.MeshBasicMaterial({ color: "#10151c", transparent: true, opacity: 0.55, depthWrite: false }));
vidroFundo.position.set(0.33, 0, -0.004); porta.add(vidroFundo);
caixa(0.03, 0.3, 0.05, mat("#9aa4b2"), 0.6, 0, 0.035, porta);
// prato giratório e luz interna
const prato = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.012, 20), new THREE.MeshStandardMaterial({ color: "#b9dde8", transparent: true, opacity: 0.5, roughness: 0.2 }));
prato.position.set(-0.11, CY0 + 0.012, 0); MW.add(prato);
const luzInterna = new THREE.PointLight("#ffd27a", 0, 1.2, 1.5); luzInterna.position.set(-0.11, 0.4, 0.05); MW.add(luzInterna);
const luzFaisca = new THREE.PointLight("#a8d8ff", 0, 2.5, 1.2); luzFaisca.position.set(-0.05, 0.2, 0.1); MW.add(luzFaisca);
const luzFogo = new THREE.PointLight("#ff8a2a", 0, 2.5, 1.2); luzFogo.position.set(-0.15, 0.12, 0.05); MW.add(luzFogo);

// conteúdos (no espaço local do micro-ondas, sobre o prato)
const conteudo = new THREE.Group(); conteudo.position.set(-0.11, CY0 + 0.018, 0); MW.add(conteudo);
const aluminio = new THREE.MeshStandardMaterial({ color: "#d8dde3", roughness: 0.35, metalness: 0.6, flatShading: true });
const marmita = new THREE.Group();
caixa(0.26, 0.07, 0.19, aluminio, 0, 0.035, 0, marmita); caixa(0.29, 0.012, 0.22, aluminio, 0, 0.072, 0, marmita);
scene.add(marmita);
const tigela = new THREE.Group(); conteudo.add(tigela);
const tigelaMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.075, 0.08, 10), mat("#ffffff")); tigelaMesh.position.y = 0.04; tigela.add(tigelaMesh);
const comidaMat = mat("#c98b4a", { emissive: "#ff3d00", emissiveIntensity: 0 });
const comida = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 10), comidaMat); comida.position.y = 0.078; tigela.add(comida);
for (let i = 0; i < 5; i++) caixa(0.03, 0.02, 0.03, mat(i % 2 ? "#4caf50" : "#e74c3c"), Math.cos(i * 1.3) * 0.05, 0.09, Math.sin(i * 1.3) * 0.05, tigela);
const garfo = new THREE.Group(); conteudo.add(garfo);
caixa(0.2, 0.012, 0.03, aluminio, -0.06, 0.01, 0, garfo);
caixa(0.05, 0.012, 0.05, aluminio, 0.065, 0.01, 0, garfo);
const PONTAS = [];
for (let i = 0; i < 4; i++) { caixa(0.08, 0.01, 0.008, aluminio, 0.13, 0.01, -0.0195 + i * 0.013, garfo); PONTAS.push(v3(0.17, 0.012, -0.0195 + i * 0.013)); }
const guardanapo = caixa(0.12, 0.006, 0.1, mat("#ffffff"), 0.02, 0.004, 0.11, conteudo);
const vidroPote = new THREE.Group(); scene.add(vidroPote);
const vp = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.1, 12), new THREE.MeshStandardMaterial({ color: "#9fe7ff", transparent: true, opacity: 0.55, roughness: 0.1 }));
vp.position.y = 0.05; vidroPote.add(vp);
const vpComida = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 12), mat("#f0a04b")); vpComida.position.y = 0.06; vidroPote.add(vpComida);

// moléculas de água (H2O estilizadas)
const moleculas = [];
for (let i = 0; i < 6; i++) {
  const m = new THREE.Group();
  const o = new THREE.Mesh(new THREE.IcosahedronGeometry(0.03, 1), mat("#ff4a4a")); m.add(o);
  for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.IcosahedronGeometry(0.019, 1), mat("#ffffff")); h.position.set(s * 0.028, -0.022, 0.006); m.add(h); }
  conteudo.add(m); moleculas.push(m);
}

// fogo
const fogo = new THREE.Group(); conteudo.add(fogo); fogo.position.set(0.02, 0.005, 0.11);
const chamas = [];
for (let i = 0; i < 7; i++) {
  const c = new THREE.Mesh(new THREE.ConeGeometry(0.035 - (i % 3) * 0.008, 0.14, 6), new THREE.MeshBasicMaterial({ color: ["#ff3b1f", "#ff8c1a", "#ffd21f"][i % 3], transparent: true, opacity: 0.95 }));
  c.userData = { x: (hash(i) - 0.5) * 0.08, z: (hash(i + 5) - 0.5) * 0.06, f: 1 - (i % 3) * 0.25 };
  fogo.add(c); chamas.push(c);
}

// pontos (ondas, elétrons, partículas) — um InstancedMesh só
const MAXP = 400;
const pontos = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), MAXP);
pontos.frustumCulled = false; scene.add(pontos);
const _m = new THREE.Matrix4(), _c = new THREE.Color(), _q = new THREE.Quaternion();
let np = 0;
const ponto = (pos, r, cor) => { if (np >= MAXP) return; _m.compose(pos, _q, v3(r, r, r)); pontos.setMatrixAt(np, _m); pontos.setColorAt(np, _c.set(cor)); np++; };
for (let i = 0; i < MAXP; i++) pontos.setColorAt(i, _c.set("#fff"));

// fumaça / vapor
const fumacas = [];
for (let i = 0; i < 14; i++) { const f = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.6, depthWrite: false })); scene.add(f); fumacas.push(f); }

// raios (faíscas)
const raioMat = new THREE.MeshBasicMaterial({ color: "#e8f6ff", toneMapped: false });
const raioMat2 = new THREE.MeshBasicMaterial({ color: "#6fc3ff", transparent: true, opacity: 0.35, toneMapped: false });
const raios = [];
for (let i = 0; i < 6; i++) { const a = new THREE.Mesh(new THREE.BufferGeometry(), raioMat), b = new THREE.Mesh(new THREE.BufferGeometry(), raioMat2); a.add(b); MW.add(a); raios.push(a); }
function raio(i, de, ate, semente) {
  const pts = [de.clone()];
  const n = 7;
  for (let j = 1; j < n; j++) {
    const p = lerpV(de, ate, j / n);
    p.x += (hash(semente * 13 + j) - 0.5) * 0.06; p.y += (hash(semente * 7 + j * 3) - 0.5) * 0.06; p.z += (hash(semente * 3 + j * 5) - 0.5) * 0.06;
    pts.push(p);
  }
  pts.push(ate.clone());
  const curva = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.05);
  const r = raios[i];
  r.geometry.dispose(); r.geometry = new THREE.TubeGeometry(curva, 28, 0.004, 5);
  r.children[0].geometry.dispose(); r.children[0].geometry = new THREE.TubeGeometry(curva, 28, 0.007, 5);
  r.visible = true;
}

// ---------- personagens ----------
function rosto(pele) {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d");
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  let ultimo = "";
  function desenha(exp, olho, boca, sujo = 0) {
    const chave = exp + olho + boca + sujo; if (chave === ultimo) return; ultimo = chave;
    g.fillStyle = pele; g.fillRect(0, 0, 256, 256);
    g.fillStyle = "rgba(255,90,110,0.35)"; g.beginPath(); g.arc(58, 165, 22, 0, 7); g.arc(198, 165, 22, 0, 7); g.fill();
    // sobrancelhas
    g.strokeStyle = "#2a1a12"; g.lineWidth = 11; g.lineCap = "round";
    const sob = exp === "susto" ? -14 : 0;
    g.beginPath(); g.moveTo(58, 70 + sob + (exp === "bravo" ? -6 : 4)); g.lineTo(102, 66 + sob + (exp === "bravo" ? 8 : 0)); g.stroke();
    g.beginPath(); g.moveTo(154, 66 + sob + (exp === "bravo" ? 8 : 0)); g.lineTo(198, 70 + sob + (exp === "bravo" ? -6 : 4)); g.stroke();
    // olhos
    for (const [x, fechado] of [[80, olho === "fechado"], [176, olho === "fechado" || olho === "piscada"]]) {
      if (fechado) { g.lineWidth = 8; g.beginPath(); g.arc(x, 112, 16, Math.PI * 0.15, Math.PI * 0.85); g.stroke(); continue; }
      if (exp === "susto") { g.fillStyle = "#fff"; g.beginPath(); g.ellipse(x, 110, 22, 26, 0, 0, 7); g.fill(); g.fillStyle = "#1a1a1a"; g.beginPath(); g.arc(x, 112, 9, 0, 7); g.fill(); continue; }
      g.fillStyle = "#1a1a1a"; g.beginPath(); g.ellipse(x, 112, 15, 21, 0, 0, 7); g.fill();
      g.fillStyle = "#fff"; g.beginPath(); g.arc(x + 5, 104, 5.5, 0, 7); g.fill();
    }
    // boca
    g.fillStyle = "#8e1b2b"; g.strokeStyle = "#5a0f1a";
    if (boca === "fechada") { g.lineWidth = 8; g.beginPath(); g.arc(128, 170, 26, Math.PI * 0.2, Math.PI * 0.8); g.stroke(); }
    else if (boca === "aberta") { g.beginPath(); g.ellipse(128, 190, 28, 20, 0, 0, 7); g.fill(); g.fillStyle = "#ff7a8a"; g.beginPath(); g.ellipse(128, 200, 15, 7, 0, 0, 7); g.fill(); }
    else if (boca === "sorriso") { g.beginPath(); g.moveTo(88, 172); g.quadraticCurveTo(128, 240, 168, 172); g.closePath(); g.fill(); g.fillStyle = "#fff"; g.fillRect(98, 172, 60, 11); }
    else if (boca === "o") { g.beginPath(); g.ellipse(128, 192, 16, 23, 0, 0, 7); g.fill(); }
    if (sujo) { // respingos de ovo
      for (let i = 0; i < 9; i++) { const x = 30 + hash(i) * 196, y = 30 + hash(i + 20) * 200, r = 10 + hash(i + 40) * 26;
        g.fillStyle = i % 3 ? "#ffd21f" : "#fffbe8"; g.beginPath(); g.arc(x, y, r, 0, 7); g.arc(x + r * 0.7, y + r * 0.4, r * 0.6, 0, 7); g.fill(); }
    }
    tex.needsUpdate = true;
  }
  return { tex, desenha };
}

function personagem(o) {
  const g = new THREE.Group(); scene.add(g);
  const m = (c) => mat(c);
  const pele = m(o.pele), camisa = m(o.camisa), calca = m(o.calca), sapato = m("#4a2c1d");
  const pernas = [-0.11, 0.11].map((x) => {
    const p = new THREE.Group(); p.position.set(x, 0.74, 0); g.add(p);
    caixa(0.19, 0.66, 0.21, calca, 0, -0.33, 0, p); caixa(0.21, 0.1, 0.3, sapato, 0, -0.69, 0.04, p); return p;
  });
  const tronco = new THREE.Group(); tronco.position.y = 0.74; g.add(tronco);
  caixa(0.52, 0.62, 0.3, camisa, 0, 0.31, 0, tronco);
  if (o.macacao) { caixa(0.36, 0.3, 0.02, calca, 0, 0.2, 0.155, tronco); caixa(0.06, 0.3, 0.02, calca, -0.15, 0.45, 0.155, tronco); caixa(0.06, 0.3, 0.02, calca, 0.15, 0.45, 0.155, tronco); caixa(0.53, 0.18, 0.31, calca, 0, 0.06, 0, tronco); }
  if (o.listras) for (let i = 0; i < 4; i++) caixa(0.53, 0.05, 0.31, m(o.listras), 0, 0.1 + i * 0.14, 0, tronco);
  const bracos = [-1, 1].map((s) => {
    const b = new THREE.Group(); b.position.set(s * 0.33, 0.57, 0); tronco.add(b);
    caixa(0.16, 0.24, 0.18, camisa, 0, -0.1, 0, b); caixa(0.13, 0.32, 0.14, pele, 0, -0.36, 0, b); caixa(0.15, 0.14, 0.16, o.luva ? m(o.luva) : pele, 0, -0.57, 0, b);
    return b;
  });
  const cabeca = new THREE.Group(); cabeca.position.y = 0.64; tronco.add(cabeca);
  const r = rosto(o.peleHex || o.pele);
  const mats = [pele, pele, pele, pele, new THREE.MeshStandardMaterial({ map: r.tex, roughness: 0.85 }), pele];
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.58, 0.56), mats); cab.position.y = 0.3; cab.castShadow = true; cabeca.add(cab);
  caixa(0.08, 0.11, 0.08, pele, 0, 0.26, 0.31, cabeca);
  caixa(0.06, 0.14, 0.1, pele, -0.31, 0.3, 0, cabeca); caixa(0.06, 0.14, 0.1, pele, 0.31, 0.3, 0, cabeca);
  if (o.bone) { caixa(0.62, 0.16, 0.6, m(o.bone), 0, 0.64, -0.01, cabeca); caixa(0.5, 0.04, 0.24, m(o.bone), 0, 0.57, 0.38, cabeca); caixa(0.2, 0.12, 0.02, m("#ffffff"), 0, 0.64, 0.295, cabeca); }
  if (o.cabelo) {
    const c = m(o.cabelo);
    caixa(0.62, 0.12, 0.6, c, 0, 0.62, 0, cabeca); caixa(0.62, 0.3, 0.1, c, 0, 0.45, -0.25, cabeca);
    for (let i = 0; i < 6; i++) caixa(0.14, 0.14, 0.14, c, -0.22 + i * 0.09, 0.7 + hash(i) * 0.06, -0.1 + (hash(i + 4) - 0.5) * 0.3, cabeca).rotation.set(hash(i) * 0.6, hash(i + 1), hash(i + 2) * 0.6);
  }
  return { g, pernas, bracos, tronco, cabeca, rosto: r };
}

const ze = personagem({ pele: "#c98d5f", camisa: "#ffb627", calca: "#2f6fd6", macacao: true, bone: "#e63946", luva: null });
const tonho = personagem({ pele: "#f1c7a0", camisa: "#8ecdf4", calca: "#8ecdf4", listras: "#ffffff", cabelo: "#5a3a22" });

function posar(p, t, { pose = "parado", exp = "normal", fala = false, piscar = true, olhar = 0, sujo = 0 } = {}) {
  const [be, bd] = p.bracos, [pe, pd] = p.pernas;
  for (const b of [be, bd]) b.rotation.set(0, 0, 0);
  pe.rotation.set(0, 0, 0); pd.rotation.set(0, 0, 0);
  p.tronco.position.y = 0.74 + Math.sin(t * 2.2) * 0.006; p.tronco.rotation.set(0, 0, 0);
  p.cabeca.rotation.set(Math.sin(t * 1.7) * 0.03, olhar, Math.sin(t * 1.1) * 0.03);
  be.rotation.z = -0.07 - Math.sin(t * 2.2) * 0.02; bd.rotation.z = 0.07 + Math.sin(t * 2.2) * 0.02;
  if (pose === "andar") {
    const a = Math.sin(t * 9);
    pe.rotation.x = a * 0.6; pd.rotation.x = -a * 0.6; be.rotation.x = -a * 0.5; bd.rotation.x = a * 0.5;
    p.tronco.position.y = 0.74 + Math.abs(Math.cos(t * 9)) * 0.04;
  } else if (pose === "aponta") {
    bd.rotation.x = -1.45; bd.rotation.z = 0.35 + Math.sin(t * 6) * 0.04; be.rotation.z = -0.12;
  } else if (pose === "maosCabeca") {
    be.rotation.x = -2.75; be.rotation.z = -0.45 + Math.sin(t * 18) * 0.05; bd.rotation.x = -2.75; bd.rotation.z = 0.45 - Math.sin(t * 18) * 0.05;
    p.tronco.rotation.z = Math.sin(t * 14) * 0.03;
  } else if (pose === "segura") {
    be.rotation.x = -1.05; be.rotation.z = 0.28; bd.rotation.x = -1.05; bd.rotation.z = -0.28;
  } else if (pose === "joinha") {
    be.rotation.x = -1.05; be.rotation.z = 0.28; bd.rotation.x = -2.5; bd.rotation.z = 0.25 + Math.sin(t * 5) * 0.05;
  } else if (pose === "acena") {
    bd.rotation.z = 2.5 + Math.sin(t * 10) * 0.35;
  } else if (pose === "colocar") {
    bd.rotation.x = -1.35; be.rotation.x = -1.35; bd.rotation.z = -0.1; be.rotation.z = 0.1;
  }
  if (fala) p.cabeca.rotation.x += Math.sin(t * 7) * 0.05;
  let olho = "aberto";
  if (piscar && (t % 3.1) < 0.12) olho = "fechado";
  if (piscar === "piscada") olho = "piscada";
  let boca = exp === "susto" ? "o" : exp === "feliz" ? "sorriso" : "fechada";
  if (fala) boca = Math.floor(t * 11) % 2 ? "aberta" : (exp === "feliz" ? "sorriso" : "fechada");
  p.rosto.desenha(exp, olho, boca, sujo);
}

// ---------- overlay HTML ----------
const elRotulo = document.getElementById("rotulo"), elLeg = document.getElementById("legenda"), elFlash = document.getElementById("flash");
const elAlerta = document.getElementById("alerta"), elCerto = document.getElementById("certo"), elErrado = document.getElementById("errado");
const norm = (s) => s.toLowerCase().replace(/[^\wà-ÿ]/g, "");

function overlay(t, cena, lt) {
  // rótulo amarelo
  let ini = 0.2;
  if (cena.rotulo_palavra) { const p = cena.palavras.find((w) => norm(w.w).startsWith(norm(cena.rotulo_palavra))); if (p) ini = p.t0 - cena.t0; }
  if (cena.rotulo && lt > ini) {
    elRotulo.textContent = cena.rotulo; elRotulo.style.display = "block";
    elRotulo.style.transform = `scale(${pop(k(lt, ini, ini + 0.35))}) rotate(${-2 + Math.sin(t * 3) * 0.8}deg)`;
  } else elRotulo.style.display = "none";
  // legenda palavra por palavra
  let atual = null;
  for (const p of cena.palavras) if (t >= p.t0 - 0.03) atual = p;
  if (atual && t < cena.fala_t1 + 0.25) {
    const destaque = (cena.destaques || []).map(norm).includes(norm(atual.w));
    elLeg.textContent = atual.w.replace(/[.,:;]+$/, "");
    elLeg.style.color = destaque ? "#ffd21f" : "#ffffff";
    elLeg.style.transform = `scale(${0.75 + 0.25 * pop(k(t, atual.t0 - 0.03, atual.t0 + 0.09))})`;
    elLeg.style.display = "block";
  } else elLeg.style.display = "none";
}

// ---------- camera ----------
const alvoCam = new THREE.Vector3();
function cam(pos, alvo, tremor = 0, t = 0) {
  camera.position.copy(pos);
  alvoCam.copy(alvo);
  if (tremor) { camera.position.x += (hash(Math.floor(t * 30)) - 0.5) * tremor; camera.position.y += (hash(Math.floor(t * 30) + 9) - 0.5) * tremor; }
  camera.lookAt(alvoCam);
}
const mundo = (obj, local) => obj.localToWorld(local.clone());
const naTela = (p) => { const v = p.clone().project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };

// ondas: caminho rebatendo dentro da cavidade (local do micro-ondas)
const SAIDA = v3(0.2, 0.38, -0.02);
const caminho = new THREE.CatmullRomCurve3([SAIDA, v3(-0.4, 0.22, -0.12), v3(-0.05, 0.05, 0.2), v3(0.18, 0.3, -0.2), v3(-0.3, 0.45, 0.18), v3(-0.4, 0.1, -0.2), v3(0.1, 0.05, 0.22), v3(0.18, 0.42, 0.05)], false, "catmullrom", 0);
const caminhoPorta = new THREE.CatmullRomCurve3([SAIDA, v3(-0.1, 0.3, 0.24), v3(-0.35, 0.2, -0.2), v3(-0.2, 0.12, 0.24), v3(0.1, 0.38, -0.2), v3(0.0, 0.25, 0.24), v3(-0.4, 0.4, 0.0)], false, "catmullrom", 0);
function ondas(lt, curva, { n = 70, vel = 0.22, alcance = 1, raio = 0.009, cor1 = "#ffe14a", cor2 = "#ff9f1c" } = {}) {
  const L = curva.getLength();
  for (let i = 0; i < n; i++) {
    const s = (i / n + lt * vel) % 1;
    if (s > alcance) continue;
    const p = curva.getPointAt(s); const tg = curva.getTangentAt(s);
    const lado = v3(-tg.z, 0, tg.x).normalize();
    const w = Math.sin(s * L * 55) * 0.018;
    p.addScaledVector(lado, w); p.y += w * 0.6;
    ponto(mundo(MW, p), raio, i % 2 ? cor1 : cor2);
  }
}

// ---------- estado padrão ----------
function padrao() {
  np = 0;
  for (const r of raios) r.visible = false;
  for (const f of fumacas) f.visible = false;
  casco.opacity = 1; casco.depthWrite = true; divMat.opacity = 1; painel.visible = true; porta.visible = true; porta.rotation.y = 0;
  magMat.emissiveIntensity = 0; magnetron.visible = false;
  cavMat.emissiveIntensity = 0; luzInterna.intensity = 0; luzFaisca.intensity = 0; luzFogo.intensity = 0;
  visor.material.color.set("#163d1e");
  vidroMat.opacity = 0.9; vidroFundo.material.opacity = 0.55;
  marmita.visible = false; tigela.visible = false; garfo.visible = false; guardanapo.visible = false; fogo.visible = false; vidroPote.visible = false;
  for (const m of moleculas) m.visible = false;
  comidaMat.color.set("#c98b4a"); comidaMat.emissiveIntensity = 0;
  prato.rotation.y = 0; conteudo.rotation.y = 0;
  ze.g.visible = false; tonho.g.visible = true;
  tonho.g.position.set(0.95, 0, 0.45); tonho.g.rotation.set(0, -0.35, 0);
  ze.g.position.set(-1.0, 0, 0.45); ze.g.rotation.set(0, 0.3, 0);
  elFlash.style.opacity = 0; elAlerta.style.display = "none"; elCerto.style.display = "none"; elErrado.style.display = "none";
  renderer.domElement.style.filter = "";
  for (const r of resets) r();
}
function ligado(intens = 1) { luzInterna.intensity = 0.7 * intens; cavMat.emissiveIntensity = 0.06 * intens; visor.material.color.set("#3dff6a"); vidroFundo.material.opacity = 0.3; }
function raioX(lt) { porta.visible = false; painel.visible = false; magnetron.visible = true; divMat.opacity = 0.3; casco.opacity = 0.5; casco.depthWrite = false; }
function fumaca(base, lt, { n = 10, sobe = 0.5, tam = 0.06, cor = 1 } = {}) {
  for (let i = 0; i < n && i < fumacas.length; i++) {
    const f = fumacas[i]; const fase = (lt * 0.6 + hash(i)) % 1;
    f.visible = true; f.position.set(base.x + (hash(i + 2) - 0.5) * 0.15 + Math.sin(lt * 2 + i) * 0.03, base.y + fase * sobe, base.z + (hash(i + 7) - 0.5) * 0.1);
    f.scale.setScalar(tam * (0.5 + fase)); f.material.opacity = 0.55 * (1 - fase) * cor;
  }
}
const falando = (cena, t) => t >= cena.fala_t0 && t <= cena.fala_t1 && cena.palavras.some((p) => t >= p.t0 && t <= p.t1 - 0.02);

// ---------- cenas ----------
const CENAS = {
  gancho(t, lt, d, c) {
    const abre = suave(k(lt, 0, 0.35)) * (1 - suave(k(lt, 1.0, 1.3)));
    porta.rotation.y = -1.6 * abre;
    marmita.visible = true;
    const a = mundo(tonho.g, v3(0, 1.08, 0.55)), b = mundo(conteudo, v3(0, 0, 0));
    marmita.position.copy(lerpV(a, b, suave(k(lt, 0.25, 0.95))));
    marmita.rotation.y = lerp(0.6, 0, k(lt, 0.25, 0.95));
    const on = lt > 1.35;
    if (on) { ligado(); conteudo.rotation.y = (lt - 1.35) * 1.2; marmita.rotation.y = conteudo.rotation.y; }
    const faisca = lt > 2.0;
    if (faisca) {
      const s = Math.floor(t * 15);
      const cantos = [v3(0.13, 0.075, 0.1), v3(-0.13, 0.075, -0.1), v3(0.13, 0.075, -0.1), v3(-0.13, 0.075, 0.1)];
      for (let i = 0; i < 3; i++) {
        const c0 = cantos[(s + i) % 4].clone().applyAxisAngle(v3(0, 1, 0), conteudo.rotation.y).add(conteudo.position);
        const alvo = v3(lerp(LX0, LX1, hash(s * 3 + i)), CY1 - 0.02, lerp(-0.2, 0.2, hash(s * 5 + i)));
        if (hash(s * 11 + i) > 0.35) raio(i, c0, alvo, s * 10 + i);
      }
      luzFaisca.intensity = 1 + 1.5 * hash(s);
      elFlash.style.opacity = hash(s + 1) > 0.75 ? 0.25 : 0;
      vidroFundo.material.opacity = 0.1; vidroMat.opacity = 0.5;
    }
    const tp = lt < 0.25 ? "colocar" : lt < 1.1 ? "colocar" : faisca ? "maosCabeca" : "parado";
    posar(tonho, t, { pose: tp, exp: faisca ? "susto" : "feliz" });
    tonho.g.position.x = 0.8 + (faisca ? Math.min(0.12, (lt - 2) * 0.4) : 0);
    elAlerta.style.display = faisca ? "block" : "none";
    elAlerta.style.transform = `scale(${pop(k(lt, 2.0, 2.3))})`;
    const z = suave(k(lt, 0, d));
    cam(v3(lerp(0.5, 0.3, z), lerp(1.5, 1.4, z), lerp(3.4, 2.5, z)), v3(0.38, 1.15, -0.1), faisca ? 0.02 : 0, t);
  },
  ze_entra(t, lt, d, c) {
    ze.g.visible = true;
    const anda = k(lt, 0, 1.5);
    ze.g.position.x = lerp(-2.6, -0.95, anda);
    ze.g.rotation.y = anda < 1 ? Math.PI / 2 : lerp(Math.PI / 2, 0.35, suave(k(lt, 1.5, 1.8)));
    posar(ze, t, { pose: anda < 1 ? "andar" : "aponta", exp: "feliz", fala: falando(c, t) });
    posar(tonho, t, { pose: "maosCabeca", exp: "susto" });
    tonho.g.position.x = 1.15;
    fumaca(mundo(MW, v3(-0.1, 0.55, 0.1)), lt, { n: 10, sobe: 0.6, tam: 0.09, cor: 1 - k(lt, 1.5, 3) });
    const z = suave(k(lt, 0, d));
    cam(v3(lerp(-0.1, -0.3, z), lerp(1.5, 1.45, z), lerp(4.7, 3.9, z)), v3(-0.1, 1.1, 0));
  },
  magnetron(t, lt, d, c) {
    raioX(lt); ligado(); tigela.visible = true;
    conteudo.rotation.y = lt * 0.8;
    magMat.emissiveIntensity = 0.4 + 0.4 * Math.sin(lt * 8);
    ondas(lt, caminho, { alcance: clamp(lt / 2.2) });
    const z = suave(k(lt, 0, d));
    cam(v3(lerp(0.15, -0.02, z), lerp(1.3, 1.24, z), lerp(1.35, 1.0, z)), v3(-0.02, 1.15, -0.33));
  },
  agua(t, lt, d, c) {
    raioX(lt); ligado(); tigela.visible = true;
    conteudo.rotation.y = lt * 0.5;
    ondas(lt, caminho, { n: 45, alcance: 1 });
    const calor = k(lt, d * 0.4, d * 0.85);
    comidaMat.color.lerpColors(new THREE.Color("#c98b4a"), new THREE.Color("#ff7a2a"), calor);
    comidaMat.emissiveIntensity = 0.5 * calor;
    moleculas.forEach((m, i) => {
      const ap = pop(k(lt, 0.3 + i * 0.12, 0.6 + i * 0.12));
      m.visible = ap > 0.01;
      const ang = i / moleculas.length * Math.PI * 2;
      m.position.set(Math.cos(ang) * 0.06, 0.14 + (i % 2) * 0.05 + Math.sin(lt * 50 + i) * 0.004, Math.sin(ang) * 0.06);
      m.rotation.set(0, -conteudo.rotation.y, Math.sin(lt * 38 + i * 2) * 0.9);
      m.scale.setScalar(ap * 0.75);
    });
    if (calor > 0.2) fumaca(mundo(conteudo, v3(0, 0.1, 0)), lt, { n: 8, sobe: 0.25, tam: 0.03, cor: calor });
    const z = suave(k(lt, 0, d));
    cam(v3(lerp(-0.05, -0.1, z), lerp(1.3, 1.26, z), lerp(0.75, 0.6, z)), v3(-0.11, 1.05, -0.33));
  },
  eletrons(t, lt, d, c) {
    raioX(lt); ligado(); garfo.visible = true;
    conteudo.rotation.y = 0.0;
    ondas(lt, caminho, { n: 40 });
    const amp = lerp(0.02, 0.1, k(lt, 0.5, d));
    for (let i = 0; i < 16; i++) {
      const base = -0.15 + (i / 15) * 0.3;
      const x = clamp(base + Math.sin(lt * 9) * amp, -0.15, 0.165);
      ponto(mundo(garfo, v3(x, 0.022, ((i % 3) - 1) * 0.008)), 0.008, "#ffe14a");
    }
    const z = suave(k(lt, 0, d));
    cam(v3(lerp(-0.08, -0.1, z), lerp(1.3, 1.25, z), lerp(0.45, 0.36, z)), v3(-0.11, 0.95, -0.33));
  },
  faisca(t, lt, d, c) {
    raioX(lt); ligado(); garfo.visible = true;
    ondas(lt, caminho, { n: 35 });
    const junta = suave(k(lt, 0.3, d * 0.5));
    for (let i = 0; i < 16; i++) {
      const base = -0.15 + (i / 15) * 0.3;
      const ponta = PONTAS[i % 4];
      const p = lerpV(v3(base + Math.sin(lt * 9) * 0.1 * (1 - junta), 0.022, ((i % 3) - 1) * 0.008), ponta.clone().add(v3(Math.sin(lt * 30 + i) * 0.006, 0.01, 0)), junta);
      ponto(mundo(garfo, p), 0.008 * (1 + junta * 0.4), junta > 0.9 ? "#fff6a0" : "#ffe14a");
    }
    const bum = lt > d * 0.55;
    if (bum) {
      const s = Math.floor(t * 15);
      for (let i = 0; i < 4; i++) {
        if (hash(s * 7 + i) < 0.3) continue;
        const de = PONTAS[i].clone().add(garfo.position).add(conteudo.position);
        const alvo = [v3(LX0 + 0.005, 0.2 + hash(s + i) * 0.2, (hash(s * 3 + i) - 0.5) * 0.3), v3(lerp(LX0, LX1, hash(s * 2 + i)), CY1 - 0.005, (hash(s + i * 9) - 0.5) * 0.3)][i % 2];
        raio(i, de, alvo, s * 13 + i);
      }
      luzFaisca.intensity = 1.2 + 1.8 * hash(s);
      elFlash.style.opacity = lt < d * 0.55 + 0.12 ? 0.85 : (hash(s + 3) > 0.7 ? 0.2 : 0);
    }
    const z = suave(k(lt, 0, d));
    cam(v3(lerp(-0.05, -0.02, z), lerp(1.28, 1.25, z), lerp(0.48, 0.4, z)), v3(-0.06, 0.98, -0.33), bum ? 0.012 : 0, t);
  },
  fogo(t, lt, d, c) {
    ligado(); garfo.visible = true; guardanapo.visible = true;
    const corte = lt > d * 0.6;
    const cresce = suave(k(lt, 0.25, 1.4));
    fogo.visible = cresce > 0;
    chamas.forEach((ch, i) => {
      const f = ch.userData.f * cresce * (0.85 + 0.25 * Math.sin(lt * 23 + i * 3));
      ch.position.set(ch.userData.x, 0.07 * f, ch.userData.z); ch.scale.set(f, f * (1 + 0.2 * Math.sin(lt * 17 + i)), f);
    });
    luzFogo.intensity = 1.8 * cresce * (0.8 + 0.3 * Math.sin(lt * 21));
    if (lt < 0.5) { const s = Math.floor(t * 15); raio(0, PONTAS[1].clone().add(garfo.position).add(conteudo.position), guardanapo.position.clone().add(conteudo.position), s); luzFaisca.intensity = 2; }
    if (!corte) {
      raioX(lt);
      fumaca(mundo(conteudo, v3(0.02, 0.15, 0.11)), lt, { n: 8, sobe: 0.3, tam: 0.04, cor: cresce });
      const z = suave(k(lt, 0, d * 0.6));
      cam(v3(lerp(-0.05, -0.02, z), lerp(1.24, 1.2, z), lerp(0.72, 0.6, z)), v3(-0.06, 1.0, -0.3));
    } else {
      vidroFundo.material.opacity = 0.05; vidroMat.opacity = 0.75;
      posar(tonho, t, { pose: "maosCabeca", exp: "susto" });
      tonho.g.position.set(0.85, 0, 0.55); tonho.g.rotation.y = -0.15;
      fumaca(mundo(MW, v3(-0.1, 0.55, 0.15)), lt, { n: 12, sobe: 0.7, tam: 0.1 });
      const z = suave(k(lt, d * 0.6, d));
      cam(v3(lerp(1.05, 0.95, z), lerp(1.7, 1.65, z), lerp(2.9, 2.6, z)), v3(0.7, 1.35, 0.3), 0.01, t);
    }
  },
  grade(t, lt, d, c) {
    ligado(); tigela.visible = true; conteudo.rotation.y = lt * 0.6;
    vidroMat.opacity = 1; vidroFundo.material.opacity = 0.0;
    ondas(lt, caminhoPorta, { n: 80, vel: 0.18, raio: 0.008 });
    const z = suave(k(lt, 0, d));
    cam(v3(lerp(-0.75, -0.3, z), lerp(1.4, 1.25, z), lerp(1.45, 0.75, z)), v3(lerp(-0.1, -0.12, z), 1.15, -0.05));
  },
  solucao(t, lt, d, c) {
    marmita.visible = true; marmita.position.set(-0.5, 0.91, -0.1); marmita.rotation.y = 0.3;
    vidroPote.visible = true;
    const fim = lt > d * 0.75;
    posar(tonho, t, { pose: fim ? "joinha" : "segura", exp: "feliz" });
    tonho.g.position.set(0.42, 0, 0.5); tonho.g.rotation.y = -0.15; tonho.g.updateMatrixWorld(true);
    vidroPote.position.copy(mundo(tonho.g, v3(fim ? -0.15 : 0, 0.95, 0.5)));
    const z = suave(k(lt, 0, d));
    cam(v3(lerp(0.1, 0.05, z), lerp(1.5, 1.45, z), lerp(3.6, 3.3, z)), v3(0.05, 1.1, 0.0));
    const sc = pop(k(lt, d * 0.3, d * 0.3 + 0.3)), se = pop(k(lt, d * 0.62, d * 0.62 + 0.3));
    if (sc > 0.01) { const [x, y] = naTela(vidroPote.position.clone().add(v3(0, 0.15, 0))); Object.assign(elCerto.style, { display: "block", left: x + "px", top: y + "px", transform: `scale(${sc})` }); }
    if (se > 0.01) { const [x, y] = naTela(marmita.position.clone().add(v3(0, 0.14, 0))); Object.assign(elErrado.style, { display: "block", left: x + "px", top: y + "px", transform: `scale(${se})` }); }
  },
  final(t, lt, d, c) {
    ze.g.visible = true; ze.g.position.set(-0.6, 0, 0.6); ze.g.rotation.y = 0.15;
    tonho.g.position.set(0.75, 0, 0.3);
    posar(tonho, t, { pose: "parado", exp: "feliz" });
    const pisca = lt > d - 1.1;
    posar(ze, t, { pose: lt > d - 1.6 ? "acena" : "aponta", exp: "feliz", fala: falando(c, t), piscar: pisca ? "piscada" : true });
    vidroPote.visible = true; vidroPote.position.set(0.15, 0.91, -0.25);
    const z = suave(k(lt, 0, d));
    cam(v3(lerp(-0.3, -0.45, z), lerp(1.7, 1.72, z), lerp(2.9, 2.3, z)), v3(-0.5, 1.45, 0.4));
  },
};

// ---------- cenas de outros vídeos (roteiro com "cenas_js") ----------
const resets = [];
if (timeline.cenas_js) {
  const ctx = { THREE, scene, camera, renderer, MW, conteudo, porta, painel, prato, vidroMat, vidroFundo, cavMat, magnetron, magMat, luzInterna, luzFaisca, luzFogo,
    ze, tonho, posar, cam, mundo, naTela, ponto, fumaca, fumacas, ligado, raioX, raio, ondas, caminho, falando, caixa, mat, canvasTex,
    k, lerp, suave, pop, hash, v3, lerpV, clamp, elFlash, LX0, LX1, CY0, CY1, CZ0, CZ1 };
  const mod = (await import("./" + timeline.cenas_js)).default(ctx);
  Object.assign(CENAS, mod.cenas);
  if (mod.reset) resets.push(mod.reset);
}

// ---------- API ----------
window.duracao = timeline.duracao;
window.renderFrame = (t) => {
  padrao();
  const cenas = timeline.cenas;
  let c = cenas[cenas.length - 1];
  for (const x of cenas) if (t >= x.t0 && t < x.t1) { c = x; break; }
  const lt = t - c.t0, d = c.t1 - c.t0;
  // personagens em idle por padrão
  posar(tonho, t, { pose: "parado", exp: "normal" });
  scene.updateMatrixWorld(true);
  CENAS[c.id](t, lt, d, c);
  pontos.count = np; pontos.instanceMatrix.needsUpdate = true; if (pontos.instanceColor) pontos.instanceColor.needsUpdate = true;
  overlay(t, c, lt);
  renderer.render(scene, camera);
};
await document.fonts.load('900 60px "Mont"');
window.ready = true;
