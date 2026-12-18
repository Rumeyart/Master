"""Gera os arquivos web da marca a partir do logo E do Caio (logo-e-original.jpg, 2000x2000, Gemini, 17/12/2026).

Uso: python3 -I docs/superpowers/assets/gerar-marca.py
Saídas em site-encaixou/assets/img/:
  encaixou-icone.png (512), encaixou-icone-128.png: o E com fundo transparente
  favicon.png (64): o E numa placa #050914 de cantos redondos, legível em aba clara ou escura
  apple-touch-icon.png (180): o E sobre o #050914, porque o iPhone não aceita transparência
  e, aqui mesmo em docs/: encaixou-icone-e.png (1024), a versão grande, usada para montar o logo horizontal e a imagem de
  compartilhamento (gerar-marca-composicao.js, que escreve o nome com a fonte do site)

Fundo transparente sem perder o brilho: o fundo da arte é um azul-marinho com vinheta suave. O degradê
do fundo é medido fora do losango, por distância ao centro, e cada pixel é "desmisturado" dele
(alfa = quanto se afasta do fundo; cor = o que sobra). Sobre o #050914 do site fica igual à arte.
Nada é redesenhado nem esticado: só recorte e redução.
"""
import os
from PIL import Image, ImageDraw

AQUI = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(AQUI, '..', '..', '..'))
SAIDA = os.path.join(REPO, 'site-encaixou', 'assets', 'img')
ORIGINAL = os.path.join(AQUI, 'logo-e-original.jpg')

CX, CY = 998, 988          # centro do losango (contorno medido: x 236 a 1760, y 244 a 1732)
FORA = 1060                # |dx| + |dy| acima disso é só fundo
PISO = 0.035               # variação do próprio fundo, vira transparente
PAGINA = (5, 9, 20)        # --color-paper


def perfil_do_fundo(arte):
    """Cor média do fundo por faixa de distância ao centro, medida só fora do losango."""
    px = arte.load()
    w, h = arte.size
    somas = {}
    for y in range(0, h, 3):
        for x in range(0, w, 3):
            dx, dy = x - CX, y - CY
            if abs(dx) + abs(dy) <= FORA:
                continue
            r = int((dx * dx + dy * dy) ** 0.5 // 20)
            s = somas.setdefault(r, [0, 0, 0, 0])
            c = px[x, y]
            s[0] += c[0]; s[1] += c[1]; s[2] += c[2]; s[3] += 1
    perfil = {r: tuple(s[i] / s[3] for i in range(3)) for r, s in somas.items() if s[3] > 20}
    menor = min(perfil)

    def fundo(x, y):
        r = int(((x - CX) ** 2 + (y - CY) ** 2) ** 0.5 // 20)
        while r not in perfil and r > menor:
            r -= 1
        return perfil.get(r, perfil[menor])
    return fundo


def desmisturar(arte, caixa, fundo, borda):
    x0, y0, x1, y1 = caixa
    src = arte.load()
    w, h = x1 - x0, y1 - y0
    out = Image.new('RGBA', (w, h))
    dst = out.load()
    for y in range(h):
        for x in range(w):
            c = src[x0 + x, y0 + y]
            f = fundo(x0 + x, y0 + y)
            a = max(max(0, c[i] - f[i]) / max(1, 255 - f[i]) for i in range(3))
            a = max(0.0, min(1.0, (a - PISO) / (1 - PISO)))
            a *= min(1.0, min(x, y, w - 1 - x, h - 1 - y) / borda)
            if a <= 0:
                dst[x, y] = (0, 0, 0, 0)
                continue
            # desmistura de verdade: onde a arte é opaca a cor fica idêntica; no brilho, o fundo dela sai
            cor = tuple(max(0, min(255, round((c[i] - (1 - a) * f[i]) / a))) for i in range(3))
            dst[x, y] = cor + (round(a * 255),)
    return out


def principal():
    arte = Image.open(ORIGINAL).convert('RGB')
    assert arte.size == (2000, 2000), arte.size
    fundo = perfil_do_fundo(arte)
    meio = 800  # metade do lado do recorte quadrado, com folga para o brilho
    e = desmisturar(arte, (CX - meio, CY - meio, CX + meio, CY + meio), fundo, borda=40)
    e.resize((1024, 1024), Image.LANCZOS).save(os.path.join(AQUI, 'encaixou-icone-e.png'), optimize=True)  # fora do site: só para a composição
    for nome, lado in (('encaixou-icone', 512), ('encaixou-icone-128', 128)):
        e.resize((lado, lado), Image.LANCZOS).save(os.path.join(SAIDA, nome + '.png'), optimize=True)
    # na aba do navegador o fundo pode ser claro: o favicon leva a placa #050914 de cantos redondos
    L = 256
    placa = Image.new('RGBA', (L, L), (0, 0, 0, 0))
    ImageDraw.Draw(placa).rounded_rectangle((0, 0, L - 1, L - 1), radius=round(L * 0.22), fill=PAGINA + (255,))
    placa.alpha_composite(e.resize((L, L), Image.LANCZOS))
    placa.resize((64, 64), Image.LANCZOS).save(os.path.join(SAIDA, 'favicon.png'), optimize=True)
    toque = Image.new('RGBA', (180, 180), PAGINA + (255,))
    toque.alpha_composite(e.resize((168, 168), Image.LANCZOS), (6, 6))
    toque.convert('RGB').save(os.path.join(SAIDA, 'apple-touch-icon.png'), optimize=True)


if __name__ == '__main__':
    principal()
