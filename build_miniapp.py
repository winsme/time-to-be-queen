#!/usr/bin/env python3
"""미니앱용 빌드 — index.html 의 에셋 팩 일부를 형제 파일로 덜어 낸다.

피클 미니앱의 '페이지'는 20,480KB, 폴더의 파일 하나는 5,120KB 까지만 올릴 수
있는데, 단일 파일 빌드는 24.8MB 라 그대로는 올릴 수 없다. 그래서 그림·음악이
담긴 팩(DATA)에서 **약 4.4MB 분량의 항목만** `pack_extra.js` 로 덜어 내고,
페이지에서는 그 파일을 먼저 불러 DATA 에 합친다. 화면·소리·동작은 같다.
(서버 GitHub Pages 쪽은 지금처럼 단일 파일 유지 — 여기서 만드는 건 미니앱용)

사용: python3 build_miniapp.py [<out dir>]      기본 /workspace/mini-apps/raising
"""
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'index.html')
OUT = sys.argv[1] if len(sys.argv) > 1 else '/workspace/mini-apps/raising'

PAGE_LIMIT = 20480 * 1024          # 페이지 한도
FILE_LIMIT = 5120 * 1024           # 형제 파일 하나의 한도
TARGET = 4450000                   # 덜어 낼 글자 수 (≈4.25MB) 기본값
if os.environ.get('MOVE_BYTES'):    # 페이지가 커지면 env 로 조절
    TARGET = int(os.environ['MOVE_BYTES'])

s = open(SRC, encoding='utf-8').read()
i_data = s.find('var DATA = {')
if i_data < 0:
    sys.exit('DATA block not found')
i_body = i_data + len('var DATA = {')
i_end = s.find('\n  };', i_body)
if i_end < 0:
    sys.exit('DATA block end not found')
body = s[i_body:i_end]

entry_re = re.compile(r'\s*"([^"]+\.(?:webp|mp3|m4a|png|ogg))"\s*:\s*((?:"(?:[^"\\]|\\.)*"\s*\+?\s*)+),?')
entries = [(m.start(), m.end(), m.group(1), m.group(2), m.group(0)) for m in entry_re.finditer(body)]
if not entries:
    sys.exit('no entries parsed')
total = sum(len(e[3]) for e in entries)
print('entries %d, %.2f MB of value text' % (len(entries), total / 1048576))

# 뒤에서부터 덜어 낸다 (순서는 상관없다 — DATA 객체에 합쳐지므로)
picked, acc = [], 0
for e in reversed(entries):
    if acc >= TARGET:
        break
    picked.append(e)
    acc += len(e[3])
picked.sort(key=lambda e: e[0])
print('moved %d entries, %.2f MB' % (len(picked), acc / 1048576))

rest = body
for a, b, k, v, _ in sorted(picked, key=lambda e: e[0], reverse=True):
    rest = rest[:a] + rest[b:]
rest = rest.strip().strip(',').strip()

# 형제 파일 하나는 5MB 까지 — 넘치면 여러 팩으로 나눈다
CHUNK = 4700000
chunks, cur, acc2 = [], [], 0
for e in picked:
    if cur and acc2 + len(e[3]) > CHUNK:
        chunks.append(cur); cur = []; acc2 = 0
    cur.append(e); acc2 += len(e[3])
if cur:
    chunks.append(cur)
extras = []
for i, ch in enumerate(chunks):
    nm = 'pack_extra.js' if i == 0 else 'pack_extra%d.js' % (i + 1)
    head = "/* mini-app build: 에셋 팩의 일부 항목 %d/%d (페이지 20MB 한도 때문에 분리) */\n" % (i + 1, len(chunks))
    head += "window.RG_PACK_EXTRA = window.RG_PACK_EXTRA || {};\n"
    head += "Object.assign(window.RG_PACK_EXTRA, {\n"
    txt = head + ',\n'.join('"%s":%s' % (e[2], e[3]) for e in ch) + "\n});\n"
    extras.append((nm, txt))

merge = ("\n  if (window.RG_PACK_EXTRA) { for (var _pk in window.RG_PACK_EXTRA) "
         "DATA[_pk] = window.RG_PACK_EXTRA[_pk]; }")

CLOSE = '\n  };'
page = s[:i_body] + '\n' + rest + CLOSE + merge + s[i_end + len(CLOSE):]

# 팩 스크립트보다 먼저 형제 파일을 부른다
st = page.find('/* Single-file build')
if st < 0:
    sys.exit('pack script comment not found')
st = page.rfind('<script', 0, st)
tags = ''.join('<script src="%s"></script>\n' % nm for nm, _ in extras)
page = page[:st] + tags + page[st:]

os.makedirs(OUT, exist_ok=True)
for f in os.listdir(OUT):
    if f.startswith('pack_') and f.endswith('.js'):
        os.remove(os.path.join(OUT, f))
pb = page.encode()
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(page)
tot = len(pb)
print('index.html     %d bytes (%.2f MB)  limit %.2f MB' % (len(pb), len(pb) / 1048576, PAGE_LIMIT / 1048576))
for nm, txt in extras:
    xb = txt.encode()
    open(os.path.join(OUT, nm), 'w', encoding='utf-8').write(txt)
    tot += len(xb)
    print('%-15s %d bytes (%.2f MB)  limit %.2f MB' % (nm, len(xb), len(xb) / 1048576, FILE_LIMIT / 1048576))
    if len(xb) > FILE_LIMIT:
        sys.exit(nm + ' over the per-file limit')
print('sum            %d bytes (%.2f MB)' % (tot, tot / 1048576))
if len(pb) > PAGE_LIMIT:
    sys.exit('page still over the limit')
