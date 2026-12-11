// Cenas do vídeo "Por que o ovo explode no micro-ondas?"
export default function (ctx) {
  const { THREE, scene, camera, renderer, MW, conteudo, porta, vidroMat, vidroFundo, ze, tonho, posar, cam, mundo, ponto, fumaca, ligado, raioX, ondas, caminho,
    falando, caixa, mat, k, lerp, suave, pop, hash, v3, lerpV, clamp, elFlash } = ctx;

  // ---------- ovo ----------
  const ovo = new THREE.Group(); scene.add(ovo);
  const cascaMat = new THREE.MeshStandardMaterial({ color: "#fff1dc", roughness: 0.8, flatShading: true, transparent: true });
  const casca = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 9), cascaMat); casca.scale.set(1, 1.3, 1); casca.castShadow = true; ovo.add(casca);
  const claraMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.6, transparent: true, opacity: 0.55, flatShading: true });
  const clara = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), claraMat); clara.scale.set(1, 1.28, 1); ovo.add(clara);
  const gemaMat = new THREE.MeshStandardMaterial({ color: "#ffb21f", roughness: 0.5, flatShading: true, emissive: "#ff3d00", emissiveIntensity: 0 });
  const gema = new THREE.Mesh(new THREE.IcosahedronGeometry(0.026, 1), gemaMat); gema.position.y = -0.004; ovo.add(gema);
  const tremer = (forca, t) => { ovo.position.x += Math.sin(t * 71) * forca; ovo.position.z += Math.cos(t * 53) * forca; ovo.rotation.z = Math.sin(t * 47) * forca * 6; };

  // cacos de casca
  const cacos = [];
  for (let i = 0; i < 16; i++) {
    const c = new THREE.Mesh(new THREE.TetrahedronGeometry(0.018 + hash(i) * 0.01, 0), cascaMat); c.castShadow = true;
    const th = hash(i + 3) * Math.PI * 2, ph = hash(i + 7) * Math.PI * 0.9;
    c.userData = { d: v3(Math.cos(th) * Math.sin(ph), Math.cos(ph) * 0.8 + 0.3, Math.sin(th) * Math.sin(ph)), v: 1.1 + hash(i + 11) * 0.9 };
    scene.add(c); cacos.push(c);
  }

  // garfo na mão do Tonho
  const garfoMao = new THREE.Group(); scene.add(garfoMao);
  const metal = new THREE.MeshStandardMaterial({ color: "#d8dde3", roughness: 0.35, metalness: 0.6, flatShading: true });
  caixa(0.014, 0.012, 0.2, metal, 0, 0, -0.06, garfoMao); caixa(0.04, 0.012, 0.035, metal, 0, 0, 0.055, garfoMao);
  for (let i = 0; i < 4; i++) caixa(0.007, 0.008, 0.06, metal, -0.015 + i * 0.01, 0, 0.1, garfoMao);

  // ---------- overlays ----------
  const palco = document.getElementById("palco");
  const div = (css, html = "") => { const e = document.createElement("div"); e.style.cssText = css; e.innerHTML = html; palco.appendChild(e); return e; };
  const medidor = div("position:absolute;left:34px;top:360px;width:46px;height:420px;border:6px solid #111;border-radius:26px;background:#ffffffcc;overflow:hidden;display:none;box-shadow:0 6px 0 rgba(0,0,0,.35)");
  const enche = document.createElement("div");
  enche.style.cssText = "position:absolute;left:0;right:0;bottom:0;background:linear-gradient(to top,#2ecc40,#ffd21f 55%,#ff2d2d);";
  medidor.appendChild(enche);
  const rotMed = div("position:absolute;left:0px;top:312px;width:120px;text-align:center;font:900 30px Mont;color:#fff;paint-order:stroke fill;-webkit-text-stroke:6px #111;display:none", "PRESSÃO");
  const vinheta = div("position:absolute;inset:0;box-shadow:inset 0 0 220px 90px rgba(0,0,0,.75);display:none");
  const listras = div("position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.07) 0 3px,transparent 3px 9px);display:none");
  const rebob = div("position:absolute;left:50%;top:560px;margin-left:-90px;width:180px;display:none",
    '<svg viewBox="0 0 120 80"><path d="M58 8 L10 40 L58 72 Z M110 8 L62 40 L110 72 Z" fill="#fff" stroke="#111" stroke-width="6" stroke-linejoin="round"/></svg>');
  for (const e of [vinheta, listras]) palco.insertBefore(e, document.getElementById("rotulo"));
  function pressao(v, t) {
    medidor.style.display = rotMed.style.display = "block";
    enche.style.height = (clamp(v) * 100).toFixed(1) + "%";
    const alerta = v > 0.93 && Math.floor(t * 6) % 2;
    medidor.style.borderColor = alerta ? "#ff2d2d" : "#111";
    medidor.style.transform = `translateX(${v > 0.8 ? Math.sin(t * 60) * 3 * (v - 0.8) / 0.2 : 0}px)`;
  }

  // ---------- reset a cada quadro ----------
  function reset() {
    ovo.visible = false; ovo.position.set(0, 0, 0); ovo.rotation.set(0, 0, 0); ovo.scale.setScalar(1);
    cascaMat.opacity = 1; claraMat.opacity = 0.55; clara.visible = false; gema.visible = false; gemaMat.emissiveIntensity = 0; gemaMat.color.set("#ffb21f");
    for (const c of cacos) c.visible = false;
    garfoMao.visible = false;
    medidor.style.display = rotMed.style.display = vinheta.style.display = listras.style.display = rebob.style.display = "none";
  }

  const noMicro = () => mundo(conteudo, v3(0, 0.065, 0));
  const tempoDa = (c, palavra) => { const p = c.palavras.find((w) => w.w.toLowerCase().replace(/[^\wà-ÿ]/g, "").startsWith(palavra)); return p ? p.t0 - c.t0 : 0; };

  // Tonho segurando o ovo (mão esquerda) e o garfo (mão direita). cutuca: 0..1 aproxima o garfo do ovo
  function tonhoComOvo(t, { cutuca = 0, exp = "feliz", sujo = 0, pose = null } = {}) {
    posar(tonho, t, { pose: pose || "segura", exp, sujo });
    if (!pose) {
      const [be, bd] = tonho.bracos;
      be.rotation.set(-1.25, 0, 0.32);
      bd.rotation.set(-1.15 + 0.1 * cutuca, 0, lerp(0.05, -0.32, cutuca));
    }
    tonho.g.updateMatrixWorld(true);
    const maoE = tonho.bracos[0].localToWorld(v3(0, -0.6, 0)), maoD = tonho.bracos[1].localToWorld(v3(0, -0.6, 0));
    ovo.visible = true; ovo.scale.setScalar(1.6); ovo.position.copy(maoE).add(v3(0, 0.1, 0.02));
    garfoMao.visible = true; garfoMao.position.copy(maoD); garfoMao.lookAt(ovo.position);
    return { maoE, maoD };
  }

  // explosão: b = segundos desde o estouro (negativo = antes)
  function explosao(b, centro, t) {
    if (b < 0) return;
    ovo.visible = false;
    for (const c of cacos) {
      const { d, v } = c.userData; c.visible = true;
      c.position.copy(centro).addScaledVector(d, v * b); c.position.y -= 4.9 * b * b * 0.6;
      c.position.y = Math.max(0.02, c.position.y);
      c.rotation.set(b * 9 * d.x, b * 7, b * 11 * d.z);
    }
    for (let i = 0; i < 46; i++) {
      const th = hash(i * 3.1) * Math.PI * 2, ph = hash(i * 5.7) * Math.PI;
      const dir = v3(Math.cos(th) * Math.sin(ph), Math.cos(ph) * 0.7 + 0.25, Math.sin(th) * Math.sin(ph));
      const vel = 0.8 + hash(i * 1.3) * 1.4;
      const p = centro.clone().addScaledVector(dir, vel * Math.min(b, 0.35) + 0.1 * Math.max(0, b - 0.35));
      p.y -= 2.0 * b * b;
      if (p.y < 0.02) continue;
      ponto(p, 0.01 + hash(i) * 0.014, i % 3 ? "#ffc61a" : "#fffbe8");
    }
    fumaca(centro, b + 0.3, { n: 10, sobe: 0.5, tam: 0.09, cor: 1 - k(b, 0.3, 1.6) });
    elFlash.style.opacity = b < 0.06 ? 0.9 : Math.max(0, 0.6 - b * 3);
  }

  const cenas = {
    ovo_gancho(t, lt, d, c) {
      const abre = suave(k(lt, 0, 0.35)) * (1 - suave(k(lt, 1.0, 1.3)));
      porta.rotation.y = -1.6 * abre;
      ovo.visible = true;
      ovo.position.copy(lerpV(mundo(tonho.g, v3(-0.15, 1.08, 0.55)), noMicro(), suave(k(lt, 0.25, 0.95))));
      const on = lt > 1.35;
      if (on) { ligado(); conteudo.rotation.y = (lt - 1.35) * 1.2; vidroMat.opacity = 0.55; vidroFundo.material.opacity = 0.1; tremer(0.0015, t); }
      posar(tonho, t, { pose: lt < 1.1 ? "colocar" : "parado", exp: "feliz", olhar: lt > 1.3 ? 0.3 : 0 });
      tonho.g.position.x = 0.8;
      if (lt > 1.4) pressao(lerp(0, 0.12, k(lt, 1.4, d)), t);
      const z = suave(k(lt, 0, d));
      cam(v3(lerp(0.5, 0.0, z), lerp(1.5, 1.25, z), lerp(3.3, 1.35, z)), v3(lerp(0.38, -0.05, z), lerp(1.15, 1.1, z), -0.2));
    },
    ovo_spoiler(t, lt, d, c) {
      const ida = d * 0.5, volta = d * 0.75;
      if (lt < volta) {
        // "flash-forward": mostra o estouro e depois rebobina
        const BUM = 0.65;
        const b = lt < ida ? lt - BUM : lerp(ida - BUM, -0.4, suave(k(lt, ida, volta)));
        tonho.g.position.set(0.25, 0, 0.6); tonho.g.rotation.y = -0.1;
        const exp = b > 0 ? "susto" : "feliz";
        tonhoComOvo(t, { cutuca: clamp((b + BUM) / BUM), exp, sujo: b > 0.05 ? 1 : 0 });
        explosao(b, ovo.position.clone(), t);
        renderer.domElement.style.filter = lt < ida ? "saturate(1.35) contrast(1.08)" : "grayscale(0.7) contrast(1.25) brightness(1.1)";
        listras.style.display = "block";
        if (lt >= ida) { rebob.style.display = "block"; rebob.style.transform = `scale(${0.9 + 0.1 * Math.sin(lt * 20)})`; elFlash.style.opacity = 0; }
        cam(v3(0.3, 1.5, 2.55), v3(0.22, 1.3, 0.55), b > 0 && b < 0.5 ? 0.03 : 0, t);
      } else {
        ligado(); ovo.visible = true; ovo.position.copy(noMicro()); conteudo.rotation.y = lt; tremer(0.002, t);
        vidroMat.opacity = 0.55; vidroFundo.material.opacity = 0.1;
        pressao(0.14, t);
        const z = suave(k(lt, volta, d));
        cam(v3(0.0, 1.22, lerp(1.2, 1.0, z)), v3(-0.08, 1.1, -0.2));
      }
    },
    ovo_raiox(t, lt, d, c) {
      raioX(lt); ligado();
      conteudo.rotation.y = lt * 0.6;
      ovo.visible = true; ovo.position.copy(noMicro());
      cascaMat.opacity = 0.35; clara.visible = true; gema.visible = true;
      const calor = k(lt, 0, d);
      ondas(lt, caminho, { n: 45 });
      // água dentro do ovo esquentando (azul -> vermelho)
      const cor = new THREE.Color("#3fa9ff").lerp(new THREE.Color("#ff3b1f"), calor);
      for (let i = 0; i < 18; i++) {
        const a = hash(i) * Math.PI * 2, r = 0.02 + hash(i + 5) * 0.018, y = (hash(i + 9) - 0.5) * 0.08;
        const vib = (0.002 + 0.004 * calor);
        ponto(ovo.position.clone().add(v3(Math.cos(a) * r + Math.sin(t * 60 + i) * vib, y + Math.cos(t * 55 + i) * vib, Math.sin(a) * r)), 0.0045, "#" + cor.getHexString());
      }
      // a casca "estufa" com a pressão
      const s = 1 + 0.02 * calor * (1 + Math.sin(t * 20));
      ovo.scale.setScalar(s);
      tremer(0.001 + 0.002 * calor, t);
      pressao(lerp(0.14, 0.45, calor), t);
      const z = suave(k(lt, 0, d));
      cam(v3(lerp(-0.02, -0.09, z), lerp(1.12, 1.08, z), lerp(0.2, 0.06, z)), v3(-0.11, 1.03, -0.33));
    },
    ovo_gema(t, lt, d, c) {
      raioX(lt); ligado();
      conteudo.rotation.y = lt * 0.4;
      ovo.visible = true; ovo.position.copy(noMicro());
      cascaMat.opacity = 0.25; claraMat.opacity = 0.35; clara.visible = true; gema.visible = true; ovo.updateMatrixWorld(true);
      const calor = k(lt, 0, d * 0.7);
      gemaMat.color.lerpColors(new THREE.Color("#ffb21f"), new THREE.Color("#ff5a1f"), calor);
      gemaMat.emissiveIntensity = 0.7 * calor * (0.85 + 0.15 * Math.sin(t * 14));
      gema.scale.setScalar(1 + 0.05 * calor * Math.sin(t * 25));
      // bolsinhas de água superaquecida dentro da gema
      for (let i = 0; i < 7; i++) {
        const ap = pop(k(lt, 0.8 + i * 0.35, 1.1 + i * 0.35));
        if (ap <= 0.01) continue;
        const a = hash(i + 30) * Math.PI * 2, y = (hash(i + 40) - 0.5) * 0.03;
        const p = gema.position.clone().add(v3(Math.cos(a) * 0.014, y, Math.sin(a) * 0.014)).applyMatrix4(ovo.matrixWorld);
        p.x += Math.sin(t * 70 + i) * 0.0012;
        ponto(p, 0.0055 * ap * (1 + 0.15 * Math.sin(t * 30 + i)), "#bff4ff");
      }
      tremer(0.002 + 0.003 * calor, t);
      ovo.updateMatrixWorld(true);
      pressao(lerp(0.45, 0.78, k(lt, 0, d)), t);
      const z = suave(k(lt, 0, d));
      cam(v3(lerp(-0.08, -0.1, z), lerp(1.07, 1.05, z), lerp(0.03, -0.05, z)), v3(-0.11, 1.025, -0.33));
    },
    ovo_detalhe(t, lt, d, c) {
      ze.g.visible = true; ze.g.position.set(-0.4, 0, 0.7); ze.g.rotation.y = 0.05;
      posar(ze, t, { pose: "aponta", exp: "normal", fala: falando(c, t) });
      ze.tronco.rotation.x = 0.18; ze.cabeca.rotation.x = -0.1;
      vinheta.style.display = "block";
      pressao(lerp(0.78, 0.84, k(lt, 0, d)), t);
      renderer.domElement.style.filter = "saturate(0.85)";
      const z = suave(k(lt, 0, d));
      cam(v3(lerp(-0.38, -0.4, z), lerp(1.8, 1.82, z), lerp(3.0, 2.3, z)), v3(-0.4, 1.62, 0.6));
    },
    ovo_tira(t, lt, d, c) {
      tonho.g.position.set(0.55, 0, 0.55); tonho.g.rotation.y = -0.35;
      const pega = k(lt, 0.4, 1.2);
      porta.rotation.y = -1.6 * suave(k(lt, 0, 0.35));
      if (pega < 1) {
        posar(tonho, t, { pose: "colocar", exp: "normal" });
        ovo.visible = true; ovo.position.copy(lerpV(noMicro(), mundo(tonho.g, v3(-0.15, 1.08, 0.55)), suave(pega)));
      } else {
        tonho.g.rotation.y = lerp(-0.35, -0.05, suave(k(lt, 1.2, 1.6)));
        tonhoComOvo(t, { cutuca: 0, exp: "feliz" });
        tremer(0.0008, t);
      }
      pressao(lerp(0.84, 1.0, k(lt, 0.5, d * 0.8)), t);
      const z = suave(k(lt, 0, d));
      cam(v3(lerp(0.25, 0.45, z), lerp(1.5, 1.5, z), lerp(3.2, 2.5, z)), v3(lerp(0.2, 0.42, z), lerp(1.15, 1.25, z), 0.3));
    },
    ovo_bum(t, lt, d, c) {
      const bum = tempoDa(c, "pá") || d * 0.7;
      const b = lt - bum;
      tonho.g.position.set(0.55, 0, 0.55); tonho.g.rotation.y = -0.05;
      const exp = b > 0 ? "susto" : "feliz";
      tonhoComOvo(t, { cutuca: clamp(lt / bum), exp, sujo: b > 0.05 ? 1 : 0 });
      if (b < 0) tremer(0.001 + 0.003 * k(lt, 0, bum), t);
      explosao(b, ovo.position.clone(), t);
      if (b < 0) pressao(1, t);
      const z = suave(k(lt, 0, bum));
      cam(v3(lerp(0.65, 0.55, z), lerp(1.5, 1.48, z), lerp(2.7, 2.15, z)), v3(0.5, 1.3, 0.55), b > 0 && b < 0.6 ? 0.035 : 0, t);
    },
    ovo_final(t, lt, d, c) {
      tonho.g.position.set(0.45, 0, 0.5); tonho.g.rotation.y = -0.25;
      posar(tonho, t, { pose: lt < d * 0.4 ? "maosCabeca" : "parado", exp: lt < d * 0.4 ? "susto" : "normal", sujo: 1 });
      ze.g.visible = true;
      ze.g.position.set(lerp(-1.6, -0.5, suave(k(lt, 0, 0.8))), 0, 0.65); ze.g.rotation.y = lt < 0.8 ? Math.PI / 2 : 0.25;
      const cta = lt > d * 0.62;
      posar(ze, t, { pose: lt < 0.8 ? "andar" : cta ? "aponta" : "parado", exp: "feliz", fala: falando(c, t) });
      if (cta) { ze.g.rotation.y = 0; ze.bracos[1].rotation.set(-1.5, 0, 0.1); }
      // cacos e respingos no chão
      for (const [i, cc] of cacos.entries()) { cc.visible = true; cc.position.set(0.3 + (hash(i) - 0.5) * 0.9, 0.012, 0.6 + (hash(i + 4) - 0.5) * 0.6); cc.rotation.set(hash(i) * 3, hash(i + 1) * 3, 0); }
      const z = suave(k(lt, 0, d));
      cam(v3(lerp(-0.05, -0.1, z), lerp(1.55, 1.55, z), lerp(4.1, 3.7, z)), v3(-0.08, 1.2, 0.5));
    },
  };
  return { cenas, reset };
}
