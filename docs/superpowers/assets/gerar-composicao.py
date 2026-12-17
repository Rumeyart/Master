"""Recorta a composição completa da marca (símbolo + E + "ncaixou.ia") que o Caio montou, de fundo branco,
para PNG/WebP transparente, sem redesenhar nada (marca-composicao-original.webp, 2000x1125, 17/12/2026).

Uso: python3 -I docs/superpowers/assets/gerar-composicao.py
As letras são brancas e o fundo também, então não dá para "tirar o branco" por cor. O fundo é achado por
preenchimento a partir da borda da imagem: só o branco ligado à borda sai; o branco de dentro das letras,
cercado pelo contorno sombreado delas, fica. Na beirada, uma rampa curta de alfa evita serrilhado.
Saídas em site-encaixou/assets/img/: encaixou-marca.png e .webp (1200 de largura) e encaixou-marca-640.png e .webp.
"""
import os
from collections import deque
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
SAIDA = os.path.join(AQUI, '..', '..', '..', 'site-encaixou', 'assets', 'img')
ORIGINAL = os.path.join(AQUI, 'marca-composicao-original.webp')
CAIXA = (36, 128, 1894, 896)   # contorno medido: x 52 a 1878, y 144 a 880, com folga
LIMIAR = 0.016                 # o fundo é branco puro; o branco das letras é levemente azulado (247,251,254)


def principal():
    im = Image.open(ORIGINAL).convert('RGB').crop(CAIXA)
    w, h = im.size
    px = im.load()
    escuro = [[max(255 - c for c in px[x, y]) / 255 for x in range(w)] for y in range(h)]
    fundo = [[False] * w for _ in range(h)]
    fila = deque()
    for x in range(w):
        fila.append((x, 0)); fila.append((x, h - 1))
    for y in range(h):
        fila.append((0, y)); fila.append((w - 1, y))
    while fila:
        x, y = fila.popleft()
        if fundo[y][x] or escuro[y][x] >= LIMIAR:
            continue
        fundo[y][x] = True
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and not fundo[ny][nx]:
                fila.append((nx, ny))
    out = Image.new('RGBA', (w, h))
    o = out.load()
    for y in range(h):
        for x in range(w):
            if fundo[y][x]:
                o[x, y] = (255, 255, 255, 0)
                continue
            # a primeira linha de pixels da marca ainda leva branco do fundo misturado: fica meio transparente,
            # para não aparecer um fio claro em volta sobre o azul-marinho do site
            beira = any(0 <= x + dx < w and 0 <= y + dy < h and fundo[y + dy][x + dx]
                        for dx in (-1, 0, 1) for dy in (-1, 0, 1))
            o[x, y] = px[x, y] + ((110 if beira else 255),)
    for nome, largura in (('encaixou-marca', 1200), ('encaixou-marca-640', 640)):
        r = out.resize((largura, round(h * largura / w)), Image.LANCZOS)
        r.save(os.path.join(SAIDA, nome + '.png'), optimize=True)
        r.save(os.path.join(SAIDA, nome + '.webp'), quality=90, method=6)


if __name__ == '__main__':
    principal()
