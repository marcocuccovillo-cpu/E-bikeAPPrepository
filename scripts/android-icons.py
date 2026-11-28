# Genera icone launcher e splash Android dalle icone della PWA
import os, glob
from PIL import Image, ImageDraw
R = 'android/app/src/main/res'
mask = Image.open('icon-maskable-512.png').convert('RGBA')
icon = Image.open('icon-512.png').convert('RGBA')
dens = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
for d, k in dens.items():
    out = f'{R}/mipmap-{d}'; os.makedirs(out, exist_ok=True)
    s = round(48 * k); fg = round(108 * k)
    mask.resize((fg, fg), Image.LANCZOS).save(f'{out}/ic_launcher_foreground.png')
    sq = mask.resize((s, s), Image.LANCZOS)
    m = Image.new('L', (s, s), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, s - 1, s - 1), radius=round(s * .18), fill=255)
    a = Image.new('RGBA', (s, s), (0, 0, 0, 0)); a.paste(sq, (0, 0), m); a.save(f'{out}/ic_launcher.png')
    m = Image.new('L', (s, s), 0); ImageDraw.Draw(m).ellipse((0, 0, s - 1, s - 1), fill=255)
    a = Image.new('RGBA', (s, s), (0, 0, 0, 0)); a.paste(sq, (0, 0), m); a.save(f'{out}/ic_launcher_round.png')
for p in glob.glob(f'{R}/drawable*/splash.png'):
    w, h = Image.open(p).size
    bg = Image.new('RGBA', (w, h), (10, 12, 15, 255))
    n = round(min(w, h) * .38); ic = icon.resize((n, n), Image.LANCZOS)
    bg.paste(ic, ((w - n) // 2, (h - n) // 2), ic); bg.convert('RGB').save(p)
print('ok')
