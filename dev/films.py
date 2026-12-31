# Puts Nikhil's service pictures and films on the website: py -3 dev/films.py
import os, shutil, time
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
S = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); N = os.path.normpath(os.path.join(S, '../../nikhil/2026-12-31-web-3d/out')); P = S + '/public/img/svc/'; M = S + '/public/media/'
os.makedirs(P, exist_ok=True); os.makedirs(M, exist_ok=True)
SLUGS = 'web-development-seo social-media-management meta-ads google-ads google-business-profile digital-branding ai-automation geo-aeo'.split()
new = lambda a, b: not os.path.exists(b) or os.path.getmtime(a) > os.path.getmtime(b)
def one(s):
    out = []; png = f'{N}/{s}.png'
    if os.path.exists(png) and new(png, f'{P}{s}-1200.avif'):
        im = Image.open(png).convert('RGB')
        for w in (600, 1200):
            z = im.resize((w, w), Image.LANCZOS) if im.width != w else im
            z.save(f'{P}{s}-{w}.webp', quality=82, method=5); z.save(f'{P}{s}-{w}.avif', quality=74, speed=4); out.append(os.path.getsize(f'{P}{s}-{w}.avif') // 1024)
    f = [f'{N}/{s}.{e}' for e in ('webm', 'mp4')]
    if all(os.path.exists(a) and os.path.getsize(a) > 50000 and time.time() - os.path.getmtime(a) > 15 for a in f):  # finished films only
        for a in f:
            b = M + os.path.basename(a)
            if new(a, b): shutil.copy2(a, b); out.append(os.path.basename(a) + f' {os.path.getsize(a) // 1024} KB')
    return s, out, os.path.exists(f'{P}{s}-1200.avif'), os.path.exists(f'{M}{s}.webm')
with ThreadPoolExecutor(3) as e:
    for r in e.map(one, SLUGS): print(*r)
