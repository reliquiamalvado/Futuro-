"""Gera narração (Piper TTS), efeitos sonoros e trilha, e escreve a linha do tempo.

Uso: python3 audio.py roteiros/microondas.json saida/microondas
Saída: <dir>/audio.wav e <dir>/timeline.json
"""
import json, os, re, subprocess, sys, wave
import numpy as np

SR = 44100
AQUI = os.path.dirname(os.path.abspath(__file__))
VOZ = os.path.join(AQUI, "vozes", "pt-br-edresson-low.onnx")
INICIO = 0.25      # silêncio antes da primeira fala
PAUSA = 0.30       # respiro entre cenas
CAUDA = 0.9        # depois da última fala
rng = np.random.default_rng(7)


def ler_wav(caminho):
    """Lê qualquer wav e devolve float32 mono em SR."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", caminho, "-ac", "1", "-ar", str(SR),
                          "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def sintetizar(texto, destino):
    subprocess.run([sys.executable, "-m", "piper", "-m", VOZ, "-f", destino,
                    "--length-scale", "0.88", "--noise-scale", "0.6", "--sentence-silence", "0.12"],
                   input=texto.encode(), check=True, capture_output=True)
    voz = ler_wav(destino)
    # corta silêncio das pontas
    ativo = np.where(np.abs(voz) > 0.02)[0]
    if len(ativo):
        voz = voz[max(0, ativo[0] - 400): ativo[-1] + 2000]
    return voz


def tempos_das_palavras(texto, inicio, dur):
    """Distribui as palavras pela duração da fala, proporcional ao tamanho + pausas de pontuação."""
    palavras = texto.split()
    pesos = []
    for p in palavras:
        letras = len(re.sub(r"[^\wÀ-ÿ]", "", p)) or 1
        pausa = 3.5 if re.search(r"[.!?]$", p) else (2.0 if re.search(r"[,:;]$", p) else 0)
        pesos.append((letras + 1.5, pausa))
    total = sum(a + b for a, b in pesos)
    t, out = inicio, []
    for p, (a, b) in zip(palavras, pesos):
        d = dur * a / total
        out.append({"w": p, "t0": round(t, 3), "t1": round(t + d, 3)})
        t += d + dur * b / total
    return out


# ---------- efeitos sintetizados ----------
def env(n, ataque=0.005, queda=0.1):
    t = np.arange(n) / SR
    return np.minimum(1, t / ataque) * np.exp(-t / queda)


def sfx_pop():
    n = int(0.12 * SR); t = np.arange(n) / SR
    f = 500 + 900 * t / t[-1]
    return 0.5 * np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.03)


def sfx_whoosh():
    n = int(0.35 * SR)
    ruido = rng.standard_normal(n)
    # passa-baixa variável simples
    y = np.zeros(n); a = 0
    for i in range(n):
        k = 0.02 + 0.25 * np.sin(np.pi * i / n)
        a += k * (ruido[i] - a); y[i] = a
    return 0.35 * y * np.sin(np.pi * np.arange(n) / n)


def sfx_faisca(dur=1.2):
    n = int(dur * SR); y = np.zeros(n)
    for _ in range(int(dur * 28)):
        i = rng.integers(0, n - 3000); m = rng.integers(300, 2500)
        y[i:i + m] += rng.standard_normal(m) * env(m, 0.0005, 0.006) * rng.uniform(0.3, 1)
    zumbido = 0.08 * np.sign(np.sin(2 * np.pi * 120 * np.arange(n) / SR))
    return 0.55 * (y + zumbido) * np.minimum(1, (n - np.arange(n)) / (0.1 * SR))


def sfx_fogo(dur=3.0):
    n = int(dur * SR)
    marrom = np.cumsum(rng.standard_normal(n)); marrom -= np.convolve(marrom, np.ones(2000) / 2000, "same")
    marrom /= np.abs(marrom).max() + 1e-9
    estalos = np.zeros(n)
    for _ in range(int(dur * 10)):
        i = rng.integers(0, n - 800); estalos[i:i + 600] += rng.standard_normal(600) * env(600, 0.0003, 0.003)
    f = np.minimum(1, np.arange(n) / (0.3 * SR)) * np.minimum(1, (n - np.arange(n)) / (0.4 * SR))
    return 0.4 * (0.6 * marrom + 0.5 * estalos) * f


def sfx_ding():
    n = int(0.9 * SR); t = np.arange(n) / SR
    return 0.35 * (np.sin(2 * np.pi * 1318 * t) + 0.5 * np.sin(2 * np.pi * 1976 * t)) * env(n, 0.002, 0.25)


def sfx_erro():
    n = int(0.35 * SR); t = np.arange(n) / SR
    return 0.25 * np.sign(np.sin(2 * np.pi * 180 * t)) * env(n, 0.002, 0.15)


def sfx_bip():
    n = int(0.15 * SR); t = np.arange(n) / SR
    return 0.25 * np.sin(2 * np.pi * 1600 * t) * env(n, 0.002, 0.06)


def sfx_zumbido(dur):
    n = int(dur * SR); t = np.arange(n) / SR
    y = 0.06 * (np.sin(2 * np.pi * 60 * t) + 0.5 * np.sin(2 * np.pi * 120 * t))
    return y * np.minimum(1, np.minimum(t / 0.2, (dur - t) / 0.2))


def sfx_bum():
    n = int(1.6 * SR); t = np.arange(n) / SR
    grave = np.sin(2 * np.pi * (70 - 30 * t) * t) * np.exp(-t / 0.35)
    ruido = rng.standard_normal(n) * np.exp(-t / 0.12)
    estalo = np.zeros(n); estalo[:600] = rng.standard_normal(600) * env(600, 0.0002, 0.004) * 2
    return 0.9 * np.tanh(1.5 * (grave + 0.6 * ruido + estalo))


def sfx_rebobina(dur=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    f = 900 + 1400 * np.sin(np.pi * t / dur)
    s = 2 * ((np.cumsum(f) / SR) % 1) - 1
    return 0.13 * (s + 0.3 * rng.standard_normal(n)) * np.minimum(1, np.minimum(t / 0.05, (dur - t) / 0.1))


def sfx_coracao(dur, bpm=80):
    n = int(dur * SR); y = np.zeros(n); per = 60 / bpm
    bat = lambda: (lambda m: np.sin(2 * np.pi * 55 * np.arange(m) / SR) * env(m, 0.003, 0.05))(int(0.25 * SR))
    t = 0.0
    while t < dur - 0.4:
        for off, g in ((0, 1.0), (0.22, 0.7)):
            i = int((t + off) * SR); s = bat(); y[i:i + len(s)] += g * s[: n - i]
        t += per
    return 0.6 * y


def sfx_borbulha(dur, densidade=12):
    n = int(dur * SR); y = np.zeros(n)
    for _ in range(int(dur * densidade)):
        m = int(0.05 * SR); i = rng.integers(0, max(1, n - m)); tt = np.arange(m) / SR
        f0 = rng.uniform(300, 700)
        y[i:i + m] += np.sin(2 * np.pi * (f0 + 3000 * tt) * tt) * env(m, 0.002, 0.015)
    return 0.15 * y


def sfx_tensao(dur):
    n = int(dur * SR); t = np.arange(n) / SR
    f = 110 * 2 ** (t / dur)
    return 0.07 * np.sin(2 * np.pi * np.cumsum(f) / SR) * (t / dur)


# ---------- trilha: ukulele sintetizado (Karplus-Strong) ----------
def pluck(freq, dur, brilho=0.996):
    n = int(dur * SR); p = int(SR / freq)
    buf = rng.uniform(-1, 1, p); y = np.zeros(n)
    for i in range(n):
        y[i] = buf[i % p]
        buf[i % p] = brilho * 0.5 * (buf[i % p] + buf[(i + 1) % p])
    return y


def trilha(dur):
    bpm = 112; batida = 60 / bpm
    nota = lambda m: 440 * 2 ** ((m - 69) / 12)
    acordes = [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]]  # C Am F G
    ritmo = [0, 1, 1.5, 2.5, 3]  # batidas dentro do compasso
    compasso = 4 * batida
    # pré-calcula cada acorde arpejado
    cache = {}
    y = np.zeros(int((dur + 2) * SR))
    c = 0; t = 0.0
    while t < dur:
        ac = acordes[c % 4]
        for j, b in enumerate(ritmo):
            chave = (c % 4, j)
            if chave not in cache:
                s = sum(pluck(nota(m), 0.6) * 0.25 for m in ac)
                s += pluck(nota(ac[0] - 12), 0.6) * 0.35 if j in (0, 3) else 0
                cache[chave] = s
            i = int((t + b * batida) * SR)
            s = cache[chave]; y[i:i + len(s)] += s[: len(y) - i]
        c += 1; t += compasso
    y = y[: int(dur * SR)]
    y /= np.abs(y).max() + 1e-9
    fade = np.minimum(1, (len(y) - np.arange(len(y))) / (1.0 * SR))
    return 0.10 * y * fade


def bum_t(c):
    for p in c["palavras"]:
        if re.sub(r"[^\wà-ÿ]", "", p["w"].lower()).startswith("pá"):
            return p["t0"]
    return c["t0"] + (c["t1"] - c["t0"]) * 0.7


def main():
    roteiro, saida = sys.argv[1], sys.argv[2]
    os.makedirs(saida, exist_ok=True)
    dados = json.load(open(roteiro, encoding="utf-8"))
    falas, cenas = [], []
    t = INICIO
    for i, c in enumerate(dados["cenas"]):
        voz = sintetizar(c["fala"], os.path.join(saida, f"fala_{i:02d}.wav"))
        dur = len(voz) / SR
        ini = t - (0.15 if i else INICIO)  # a cena começa um pouco antes da fala
        cenas.append({**c, "t0": round(ini, 3), "fala_t0": round(t, 3), "fala_t1": round(t + dur, 3),
                      "palavras": tempos_das_palavras(c["fala"], t, dur)})
        falas.append((t, voz))
        t += dur + PAUSA
    total = t - PAUSA + CAUDA
    for i, c in enumerate(cenas):
        c["t1"] = cenas[i + 1]["t0"] if i + 1 < len(cenas) else round(total, 3)

    mix = np.zeros(int((total + 1) * SR))
    def por(t0, som, ganho=1.0):
        i = int(t0 * SR); mix[i:i + len(som)] += ganho * som[: len(mix) - i]

    for t0, voz in falas:
        por(t0, voz / (np.abs(voz).max() + 1e-9) * 0.85)
    for i, c in enumerate(cenas):
        if i: por(c["t0"] - 0.12, sfx_whoosh())
        if c.get("rotulo"): por(c["t0"] + 0.2, sfx_pop())
        d = c["t1"] - c["t0"]
        efeitos = {
            "gancho": lambda: (por(c["t0"] + 1.3, sfx_bip()), por(c["t0"] + 1.35, sfx_zumbido(d - 1.4)), por(c["t0"] + 2.0, sfx_faisca(d - 2.1))),
            "magnetron": lambda: por(c["t0"], sfx_zumbido(d)),
            "agua": lambda: por(c["t0"], sfx_zumbido(d), 0.7),
            "eletrons": lambda: por(c["t0"], sfx_zumbido(d), 0.7),
            "faisca": lambda: por(c["t0"] + d * 0.55, sfx_faisca(d * 0.45)),
            "fogo": lambda: (por(c["t0"], sfx_faisca(0.6)), por(c["t0"] + 0.3, sfx_fogo(d - 0.3))),
            "solucao": lambda: (por(c["t0"] + d * 0.62, sfx_erro()), por(c["t0"] + d * 0.3, sfx_ding())),
            "final": lambda: por(c["t0"] + 0.3, sfx_ding(), 0.6),
            # vídeo do ovo
            "ovo_gancho": lambda: (por(c["t0"] + 1.3, sfx_bip()), por(c["t0"] + 1.35, sfx_zumbido(d - 1.4))),
            "ovo_spoiler": lambda: (por(c["t0"] + 0.65, sfx_bum(), 0.8), por(c["t0"] + d * 0.5, sfx_rebobina(d * 0.25 + 0.1)), por(c["t0"] + d * 0.75, sfx_zumbido(d * 0.25))),
            "ovo_raiox": lambda: (por(c["t0"], sfx_zumbido(d)), por(c["t0"], sfx_borbulha(d, 6))),
            "ovo_gema": lambda: (por(c["t0"], sfx_zumbido(d)), por(c["t0"], sfx_borbulha(d, 16)), por(c["t0"], sfx_tensao(d))),
            "ovo_detalhe": lambda: por(c["t0"], sfx_coracao(d, 70)),
            "ovo_tira": lambda: (por(c["t0"], sfx_bip()), por(c["t0"] + 0.2, sfx_bip()), por(c["t0"] + 0.4, sfx_bip()), por(c["t0"] + 0.5, sfx_coracao(d - 0.5, 100))),
            "ovo_bum": lambda: (por(c["t0"], sfx_coracao(max(0.3, bum_t(c) - c["t0"]), 130)), por(bum_t(c), sfx_bum())),
        }
        if c["id"] in efeitos: efeitos[c["id"]]()
    musica = trilha(total + 1)
    # abaixa a trilha nos momentos de tensão
    vol = np.ones(len(musica))
    for c in cenas:
        if c.get("tensao"):
            i0, i1 = int(c["t0"] * SR), int(c["t1"] * SR)
            vol[i0:i1] = 0.2
    vol = np.convolve(vol, np.ones(4410) / 4410, "same")
    musica = musica * vol
    mix[: len(musica)] += musica[: len(mix)]
    mix = np.tanh(mix * 1.1) * 0.9
    with wave.open(os.path.join(saida, "audio.wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((mix * 32767).astype(np.int16).tobytes())
    json.dump({"titulo": dados["titulo"], "cenas_js": dados.get("cenas_js"), "duracao": round(total, 3), "cenas": cenas},
              open(os.path.join(saida, "timeline.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"ok: {total:.1f}s, {len(cenas)} cenas")


if __name__ == "__main__":
    main()
