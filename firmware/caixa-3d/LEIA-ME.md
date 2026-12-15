# Caixa do AuggeControl para impressão 3D

![Por dentro](caixa-por-dentro.png)
![Fechada no motor](caixa-no-motor.png)

## Arquivos

| Arquivo | O que é |
|---|---|
| `caixa-auggecontrol.stl` | Corpo da caixa, com orelhas de fixação e furo do prensa-cabo |
| `tampa-auggecontrol.stl` | Tampa com aba de vedação e 4 furos escareados |
| `gerar_caixa.py` | Gera os STL de novo se precisar mudar alguma medida |

## Medidas

- Por fora: **108,8 × 78,8 × 42,4 mm** (140,8 mm de largura contando as orelhas). A tampa soma 2,6 mm.
- Por dentro: 104 × 74 × 40 mm.
- O fundo tem marcas em relevo mostrando onde colar o ESP32, o relé e o conversor.

## Como imprimir (para quem for imprimir)

| Ajuste | Valor |
|---|---|
| Material | **PETG** ou **ASA** (aguentam sol e calor). Evite PLA: deforma ao sol |
| Camada | 0,2 mm |
| Paredes | 3 perímetros |
| Preenchimento | 25 % |
| Suporte | Não precisa (o furo do prensa-cabo é pequeno) |
| Posição | Caixa com o fundo na mesa; tampa com a face lisa na mesa (já vem virada no arquivo) |

## O que comprar junto

- **Prensa-cabo PG7** (para cabos de 3 a 6,5 mm): rosqueia no furo da frente e veda os 4 fios.
- **4 parafusos M3 × 10 mm** para a tampa (entram direto no plástico).
- Para fixar no motor:
  - **com parafusos:** 4 parafusos de 4 mm (autoatarraxantes de chapa, ou com bucha 6 se for em parede);
  - **ou colada:** fita dupla face VHB (3M) ou cola PU/silicone no fundo reto.
- Fita dupla face grossa para prender as 3 placas dentro.

## Dica

Não prenda a caixa em cima da tampa do motor que precisa ser aberta para manutenção:
prefira a lateral fixa do motor, o pilar ou a parede ao lado.

---

# Caixa para a placa ESP32 Relay X2 (2 relés)

![Por dentro](relay-x2-por-dentro.png)
![Fechada](relay-x2-fechada.png)

| Arquivo | O que é |
|---|---|
| `caixa-relay-x2.stl` | Corpo: 117 × 81 × 38 mm, 4 postes da tampa, prensa-cabo PG7 na direita, orelhas em cima e embaixo |
| `tampa-relay-x2.stl` | Tampa com aba de vedação e 4 furos escareados (M3 × 10) |
| `pezinhos-relay-x2.stl` | 4 pezinhos que seguram a placa 8,6 mm acima do fundo |
| `gerar_caixa_relay_x2.py` | Gera os 3 STL de novo se precisar mudar alguma medida |

Medidas da placa tiradas por foto (uns 72–77 × 47–54 mm, 18 mm de altura). Por dentro a caixa
tem 112 × 76 × 36 mm, com folga.

## Como montar (a placa não fica solta)

1. Parafuse os 4 pezinhos nos 4 furos dos cantos da placa: parafuso **M3 × 6** por cima da placa,
   entrando no furo do pezinho.
2. Passe **cola epóxi** (ou cola PU) na base redonda dos pezinhos.
3. Encaixe a placa dentro do contorno em relevo do fundo, com os bornes verdes virados para o
   lado do prensa-cabo, e deixe a cola secar.

Assim os pezinhos ficam exatamente onde estão os furos da placa, sem precisar medir.
Impressão: mesmas configurações da caixa acima (PETG/ASA, 0,2 mm, 3 perímetros, 25 %).
