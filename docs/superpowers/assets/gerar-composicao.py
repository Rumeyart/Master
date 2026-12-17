"""Prepara a composição completa da marca (símbolo + E + "ncaixou.ia") que o Caio montou para o site.

Fonte: marca-composicao-transparente.png (3840x2160), que o Caio mandou já sem fundo em 17/12/2026, para
substituir o recorte antigo feito de uma versão com fundo branco (aquele deixava manchas brancas em volta das
letras e o nome ficava difícil de ler). Aqui não há recorte nem retoque: só corta a área vazia em volta, com
uma folga, e reduz para os tamanhos do site.

Uso: python3 -I docs/superpowers/assets/gerar-composicao.py
Saídas em site-encaixou/assets/img/: encaixou-marca.png e .webp (1200 de largura) e encaixou-marca-640.png e .webp.
"""
import os
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
SAIDA = os.path.join(AQUI, '..', '..', '..', 'site-encaixou', 'assets', 'img')
ORIGINAL = os.path.join(AQUI, 'marca-composicao-transparente.png')
FOLGA = 24


def principal():
    im = Image.open(ORIGINAL).convert('RGBA')
    x0, y0, x1, y1 = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
    im = im.crop((max(0, x0 - FOLGA), max(0, y0 - FOLGA), min(im.width, x1 + FOLGA), min(im.height, y1 + FOLGA)))
    w, h = im.size
    print('área da marca', w, 'x', h)
    for nome, largura in (('encaixou-marca', 1200), ('encaixou-marca-640', 640)):
        r = im.resize((largura, round(h * largura / w)), Image.LANCZOS)
        print(nome, r.size)
        r.save(os.path.join(SAIDA, nome + '.png'), optimize=True)
        r.save(os.path.join(SAIDA, nome + '.webp'), quality=92, method=6)


if __name__ == '__main__':
    principal()
