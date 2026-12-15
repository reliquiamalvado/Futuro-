"""Caixa para a placa LC "ESP32 Relay X2" (2 relés, entrada 7-60 V).

Uso:  python gerar_caixa_relay_x2.py   (precisa de: pip install manifold3d trimesh numpy)

Medidas em milímetros. A placa tem uns 72-77 x 47-54 mm (medida por foto) e uns 18 mm de
altura até o topo dos relés. Como a distância exata entre os furos não foi medida, os
pezinhos são peças separadas: parafusa os 4 pezinhos na placa e cola a base deles no fundo
da caixa. Assim a placa fica firme, qualquer que seja a posição dos furos.

Saída dos fios: um prensa-cabo PG7 na parede da direita, do lado dos bornes verdes.
"""
from manifold3d import Manifold

from gerar_caixa import SEG, cilindro, retangulo, salvar

# ---- caixa ----
IN_X, IN_Y, IN_Z = 112.0, 76.0, 36.0   # espaço interno (placa + 25 mm para os fios dobrarem)
PAREDE = 2.4
R_FORA = 6.0
EXT_X, EXT_Y = IN_X + 2 * PAREDE, IN_Y + 2 * PAREDE
ALTURA = IN_Z + PAREDE

POSTE_R, POSTE_FURO = 3.6, 1.25        # 4 postes da tampa (parafuso M3 x 10)
POSTE_DX, POSTE_DY = IN_X / 2 - POSTE_R, IN_Y / 2 - POSTE_R

ORELHA_L, ORELHA_C, ORELHA_E = 14.0, 44.0, 4.0   # orelhas de fixação (em cima e embaixo)
FURO_FIX = 2.4                                    # furo de 4,8 mm

PG7 = 12.6 / 2
PG7_Z = PAREDE + 16.0                  # altura do prensa-cabo (meio da caixa)

# área onde a placa fica (marcada no fundo), um pouco para a esquerda
AREA_X, AREA_Y, AREA_CX = 80.0, 58.0, -12.0

TAMPA_E, FOLGA = 2.6, 0.35

# ---- pezinho ----
PE_BASE_R, PE_BASE_H = 6.0, 1.6        # base larga, que vai colada
PE_R, PE_H = 3.2, 7.0                  # coluna: a placa fica 8,6 mm acima do fundo
PE_FURO = 1.25                         # 2,5 mm: parafuso M3 entra direto no plástico


def corpo():
    fora = retangulo(EXT_X, EXT_Y, R_FORA).extrude(ALTURA)
    dentro = retangulo(IN_X, IN_Y, R_FORA - PAREDE).extrude(IN_Z + 1).translate((0, 0, PAREDE))
    caixa = fora - dentro

    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * POSTE_DX, sy * POSTE_DY
            caixa = caixa + cilindro(POSTE_R, IN_Z, x, y, PAREDE)
            caixa = caixa - cilindro(POSTE_FURO, 14, x, y, ALTURA - 13.5)

    # orelhas na parte de cima e de baixo (a direita tem o prensa-cabo)
    for sy in (-1, 1):
        orelha = retangulo(ORELHA_C, ORELHA_L + R_FORA, 4.0).extrude(ORELHA_E)
        caixa = caixa + orelha.translate((0, sy * (EXT_Y / 2 + ORELHA_L / 2 - R_FORA / 2 + 0.01), 0))
        for x in (-ORELHA_C / 2 + 9, ORELHA_C / 2 - 9):
            caixa = caixa - cilindro(FURO_FIX, ORELHA_E + 2, x, sy * (EXT_Y / 2 + ORELHA_L / 2 - 1), -1)

    furo = Manifold.cylinder(PAREDE * 3, PG7, PG7, SEG).rotate((0, 90, 0))
    caixa = caixa - furo.translate((EXT_X / 2 - PAREDE * 1.5, 0, PG7_Z))

    # contorno em relevo no fundo: mostra onde a placa vai
    borda = retangulo(AREA_X + 1.6, AREA_Y + 1.6, 2.0) - retangulo(AREA_X, AREA_Y, 1.5)
    caixa = caixa + borda.extrude(0.8).translate((AREA_CX, 0, PAREDE))
    return caixa


def tampa():
    placa = retangulo(EXT_X, EXT_Y, R_FORA).extrude(TAMPA_E)
    aba = (retangulo(IN_X - 2 * FOLGA, IN_Y - 2 * FOLGA, R_FORA - PAREDE)
           - retangulo(IN_X - 2 * FOLGA - 3.2, IN_Y - 2 * FOLGA - 3.2, 1.0)).extrude(3.0).translate((0, 0, -3.0))
    for sx in (-1, 1):
        for sy in (-1, 1):
            aba = aba - cilindro(POSTE_R + 0.8, 5, sx * POSTE_DX, sy * POSTE_DY, -4)
    t = placa + aba
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * POSTE_DX, sy * POSTE_DY
            t = t - cilindro(1.7, TAMPA_E + 8, x, y, -5)
            t = t - Manifold.cylinder(1.6, 1.7, 3.2, SEG).translate((x, y, TAMPA_E - 1.6))
    return t.rotate((180, 0, 0)).translate((0, 0, TAMPA_E))


def pezinho():
    p = cilindro(PE_BASE_R, PE_BASE_H) + cilindro(PE_R, PE_H, 0, 0, PE_BASE_H - 0.01)
    return p - cilindro(PE_FURO, PE_H + PE_BASE_H, 0, 0, 0.8)


def quatro_pezinhos():
    pecas = Manifold()
    for i, (x, y) in enumerate([(-9, -9), (9, -9), (-9, 9), (9, 9)]):
        pecas = pecas + pezinho().translate((x, y, 0))
    return pecas


if __name__ == "__main__":
    salvar(corpo(), "caixa-relay-x2.stl")
    salvar(tampa(), "tampa-relay-x2.stl")
    salvar(quatro_pezinhos(), "pezinhos-relay-x2.stl")
