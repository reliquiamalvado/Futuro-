# Gerador de vídeos 3D low-poly (estilo "como funciona")

Gera vídeo vertical 720x1280 com cena 3D, personagens, narração, legenda palavra por palavra, rótulos amarelos, efeitos sonoros e trilha.

## Preparar (uma vez)
```bash
cd videos-3d
npm install
pip install piper-tts numpy
mkdir -p vozes && curl -L https://github.com/rhasspy/piper/releases/download/v0.0.2/voice-pt-br-edresson-low.tar.gz | tar xz -C vozes
```
Também precisa de `ffmpeg` e do Playwright com Chromium.

## Gerar um vídeo
```bash
python3 audio.py roteiros/microondas.json saida/microondas   # narração + sons + linha do tempo
node render.mjs saida/microondas --fotos 3,12,30           # (opcional) fotos para conferir
node render.mjs saida/microondas --workers 4               # vídeo final -> saida/microondas/video.mp4
```

## Como funciona
- `roteiros/*.json`: as falas de cada cena, o rótulo amarelo e as palavras destacadas na legenda.
- `audio.py`: gera a voz (Piper, offline), mede a duração de cada fala e cria `timeline.json` + `audio.wav`.
- `cena.html` / `cena.js`: a cena em Three.js. Cada cena do roteiro (`id`) tem uma função em `CENAS` que posiciona câmera, personagens e efeitos em função do tempo.
- `render.mjs`: abre a cena no Chromium, captura cada quadro e monta o MP4 com o ffmpeg.

Para um tema novo: escreva um roteiro novo e crie as funções de cena (e objetos) correspondentes em `cena.js`.
Para trocar a voz: substitua `audio.wav` por uma narração gravada ou de outra ferramenta; a duração das cenas vem de `timeline.json`.
