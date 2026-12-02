import re, subprocess, sys, random
# Build one looping "template wall" video: 5 columns of template clips, alternate columns scrolling opposite ways.
s = open('src/data/templates.ts').read()
entries = []
for m in re.finditer(r'\{"name": "([^"]+)".*?"type": "(image|video)", "mediaSrc": "([^"]+)"(.*?)\}\s*,\n', s):
    name, typ, src, rest = m.groups()
    if '"width"' in rest:  # off-aspect (portrait/wide) templates don't fit the 1200x630 tiles
        continue
    entries.append((name, typ, src))
for m in re.finditer(r"name: '([^']+)',[^}]*?type: '(image|video)',\s*mediaSrc: '([^']+)'", s, re.S):
    entries.append(m.groups())
vids = [e for e in entries if e[1] == 'video']
imgs = [e for e in entries if e[1] == 'image']
random.seed(7)
random.shuffle(vids); random.shuffle(imgs)
COLS, PER = 5, 7
pool = (vids[:27] + imgs[:8])
random.shuffle(pool)
pool = pool[:COLS * PER]
L, FPS = 16, 24
TW, TH, GAP = 288, 151, 10
P = PER * (TH + GAP)          # column period
VH = COLS * TW + (COLS - 1) * GAP   # square output
COPIES = -(-VH // P) + 1         # stacked copies so the scrolling crop never runs out
args = ['ffmpeg', '-loglevel', 'error', '-y']
for name, typ, src in pool:
    f = 'public' + src
    if typ == 'video':
        args += ['-stream_loop', '-1', '-t', str(L), '-i', f]
    else:
        args += ['-loop', '1', '-framerate', str(FPS), '-t', str(L), '-i', f]
fc = []
for i in range(len(pool)):
    fc.append(f'[{i}:v]fps={FPS},scale={TW}:{TH}:force_original_aspect_ratio=increase,crop={TW}:{TH},setsar=1,'
              f'drawbox=x=0:y=0:w={TW}:h={TH}:color=white@0.14:t=1,pad={TW}:{TH+GAP}:0:0:color=0x0a0a0a,split={COPIES}' + ''.join(f'[t{i}c{k}]' for k in range(COPIES)))
cols = []
for c in range(COLS):
    ids = list(range(c * PER, (c + 1) * PER))
    ins = ''.join(f'[t{i}c{k}]' for k in range(COPIES) for i in ids)
    speed = P / L
    y = f'mod(t*{speed:.4f},{P})' if c % 2 == 0 else f'{P}-mod(t*{speed:.4f},{P})'
    padw = TW + (GAP if c < COLS - 1 else 0)
    fc.append(f'{ins}vstack=inputs={COPIES*PER},crop={TW}:{VH}:0:\'{y}\',pad={padw}:{VH}:0:0:color=0x0a0a0a[c{c}]')
    cols.append(f'[c{c}]')
fc.append(''.join(cols) + f'hstack=inputs={COLS},format=yuv420p[out]')
args += ['-filter_complex', ';'.join(fc), '-map', '[out]', '-t', str(L), '-r', str(FPS),
         '-c:v', 'libx264', '-preset', 'slow', '-crf', '30', '-movflags', '+faststart', '-an', sys.argv[1]]
subprocess.run(args, check=True)
print('tiles', len(pool))
