"""Pior pixel sob o texto, com o véu aplicado (a captura já traz o véu).
Para texto escuro, o pior pixel é o MAIS ESCURO dentro da caixa. Mínimo da skill: 3.5.
Uso: python3 -I tests/site-tdah/audit/contrast.py <pasta-com-manifesto>"""
import json, sys
from PIL import Image

TEXTO = (0x17, 0x20, 0x3A)

def lum(rgb):
    f = lambda v: (v / 255) / 12.92 if v / 255 <= 0.03928 else ((v / 255 + 0.055) / 1.055) ** 2.4
    r, g, b = rgb[:3]
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)

def audit_shot(shot_path, box, text_rgb=TEXTO):
    im = Image.open(shot_path).convert('RGB')
    x, y, w, h = box
    reg = im.crop((max(0, x), max(0, y), min(im.width, x + w), min(im.height, y + h)))
    pior = min(lum(p) for p in reg.get_flattened_data())
    lt = lum(text_rgb)
    alto, baixo = max(lt, pior), min(lt, pior)
    return (alto + 0.05) / (baixo + 0.05)

if __name__ == '__main__':
    if sys.argv[1] == '--one':
        x, y, w, h, r, g, b = map(int, sys.argv[3:10])
        print(f'{audit_shot(sys.argv[2], (x, y, w, h), (r, g, b)):.3f}')
        sys.exit(0)
    pasta = sys.argv[1]
    man = json.load(open(pasta + '/manifesto.json'))
    por_faixa = {}
    for m in man:
        for campo in ('titulo', 'linha'):
            for caixa in m[campo]:
                r = audit_shot(m['arq'], caixa)
                chave = (m['faixa'], campo)
                por_faixa[chave] = min(r, por_faixa.get(chave, 99))
    falhou = False
    for (faixa, campo), r in sorted(por_faixa.items()):
        ok = r >= 3.5
        falhou |= not ok
        print(f'faixa {faixa} {campo:6s} pior contraste {r:5.2f} {"ok" if ok else "FALHOU"}')
    sys.exit(1 if falhou else 0)
