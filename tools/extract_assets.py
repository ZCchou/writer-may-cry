"""Rebuild local review assets from the downloaded references; no network access."""
from pathlib import Path
import hashlib
import html
import json
import sys
import wave

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / '.tools'))
import miniaudio

ASSETS = ROOT / 'assets'
REF = ASSETS / 'references'
OUT = ASSETS / 'extracted'
OUT.mkdir(exist_ok=True)
records = []


def record(path, source, status, **extra):
    records.append(dict(file=path.relative_to(ASSETS).as_posix(), source=source,
                        status=status, sha256=hashlib.sha256(path.read_bytes()).hexdigest(), **extra))


# Preserve the real alpha channel: this image contains only A and B, not seven ranks.
sheet = Image.open(REF / 'rank-sheet.png').convert('RGBA')
for name, box in [('A', (0, 0, 600, sheet.height)),
                  ('B', (600, 0, sheet.width, sheet.height))]:
    im = sheet.crop(box)
    im = im.crop(im.getbbox())
    dest = OUT / f'letter-{name}.png'
    im.save(dest)
    record(dest, 'https://www.pngitem.com/pimgs/b/303-3034951_devil-may-cry-png.png',
           'original alpha preserved; third-party image, not a verified game-file extraction',
           width=im.width, height=im.height, transparent=True)

# JPEG previews have a baked-in checkerboard. These are explicitly marked as drafts.
drafts = OUT / 'preview-cutouts'
drafts.mkdir(exist_ok=True)
for source in sorted(REF.glob('render-*.jpg')):
    rgb = np.asarray(Image.open(source).convert('RGB')).astype(np.float32)
    height, width, _ = rgb.shape
    # Infer checkerboard phases from the top row and left column.
    xp = rgb[0].mean(axis=1) > 238
    yp = rgb[:, 0].mean(axis=1) > 238
    white = xp[None, :] == yp[:, None]
    background = np.where(white, 255., 221.)
    diff = np.max(np.abs(rgb - background[..., None]), axis=2)
    foreground = diff > 25
    labels, n = ndimage.label(foreground)
    sizes = np.bincount(labels.ravel())
    keep = sizes > 30
    keep[0] = False
    foreground = keep[labels]
    # Close tiny JPEG gaps, retaining the silhouette without inventing missing detail.
    foreground = ndimage.binary_closing(foreground, iterations=1)
    alpha = (foreground * 255).astype(np.uint8)
    im = Image.fromarray(np.dstack([rgb.astype(np.uint8), alpha]))
    bbox = im.getbbox()
    if bbox:
        im = im.crop(bbox)
        name = source.stem.removeprefix('render-devil-may-cry-5-').removesuffix('-png-clipart')
        dest = drafts / f'{name}.png'
        im.save(dest)
        record(dest, source.relative_to(ASSETS).as_posix(),
               'DRAFT: checkerboard removed from lossy JPEG preview; edge/highlight defects possible',
               width=im.width, height=im.height, transparent=True)

# Decode every audio file completely and export portable PCM WAV at source sample rate.
audio_out = ASSETS / 'audio' / 'wav-candidates'
audio_out.mkdir(exist_ok=True)
audio_sources = json.loads((ASSETS / 'audio/candidates/sources.json').read_text(encoding='utf-8'))
for item in sorted(audio_sources, key=lambda x: x['rank']):
    src = ROOT / item['file']
    info = miniaudio.mp3_get_file_info(str(src))
    decoded = miniaudio.decode_file(str(src), nchannels=info.nchannels,
                                    sample_rate=info.sample_rate,
                                    output_format=miniaudio.SampleFormat.SIGNED16)
    samples = np.asarray(decoded.samples, dtype=np.int16)
    assert samples.size and np.any(samples), f'Empty/silent audio: {src}'
    dest = audio_out / f"{item['rank']}.wav"
    with wave.open(str(dest), 'wb') as w:
        w.setnchannels(decoded.nchannels)
        w.setsampwidth(2)
        w.setframerate(decoded.sample_rate)
        w.writeframes(samples.astype('<i2').tobytes())
    frames = samples.size // decoded.nchannels
    with wave.open(str(dest), 'rb') as w:
        assert w.getnframes() == frames and w.readframes(frames)
    record(dest, item['url'], 'community-labelled audio; decoded successfully; game version/voice not aurally verified',
           rank=item['rank'], seconds=round(frames / decoded.sample_rate, 3),
           sample_rate=decoded.sample_rate, channels=decoded.nchannels,
           peak=round(float(np.max(np.abs(samples.astype(np.int32)))) / 32768, 4))

manifest = ASSETS / 'manifest.json'
manifest.write_text(json.dumps(records, ensure_ascii=False, indent=2), encoding='utf-8')

# Compact visual contact sheet, displayed over a dark surface to reveal alpha defects.
images = list(OUT.glob('letter-*.png')) + list(drafts.glob('*.png'))
canvas = Image.new('RGB', (1080, 260 * ((len(images) + 2) // 3)), '#181c26')
draw = ImageDraw.Draw(canvas)
for i, p in enumerate(images):
    im = Image.open(p).convert('RGBA')
    im.thumbnail((320, 205))
    x, y = (i % 3) * 360, (i // 3) * 260
    canvas.paste(im, (x + (360 - im.width) // 2, y + 20), im)
    draw.text((x + 12, y + 235), p.stem[:44], fill='white')
canvas.save(ASSETS / 'contact-sheet.png')

cards = []
for p in images:
    rel = p.relative_to(ASSETS).as_posix()
    note = 'PNG 原有透明通道' if p.parent == OUT else 'JPEG 预览抠图草稿'
    cards.append(f'<article><img src="{rel}"><p>{html.escape(p.stem)}</p><small>{note}</small></article>')
audio_cards = []
for r in records:
    if r['file'].endswith('.wav'):
        audio_cards.append(f'<article><h3>{r["rank"]}</h3><audio controls preload="metadata" src="{r["file"]}"></audio><p>{r["seconds"]} 秒 / {r["sample_rate"]} Hz</p><small>社区标注，待听辨确认版本与人声</small></article>')
screens = ''.join(f'<article><img src="references/game-hud-{r}.jpg"><p>{r.upper()} — 游戏截图，仅供参考</p></article>' for r in ['d','c','b','a','s','ss','sss'])
page = '''<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>Writer May Cry 素材检查</title>
<style>body{background:#10131a;color:#e5eaf3;font:16px system-ui;margin:36px auto;max-width:1160px;padding:0 24px}h1{font-size:30px}h2{margin-top:40px}p{line-height:1.7}small{color:#a5b0c4}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:18px}article{background:#1a2030;padding:18px;border:1px solid #303b52;border-radius:12px}img{width:100%;height:210px;object-fit:contain}audio{width:100%}a{color:#8fc7ff}</style>
<h1>Writer May Cry · 已收集素材</h1><p>这是素材检查页。来源为第三方图片站、游戏攻略截图与社区音效站，并非已完成验证的原版资源包。</p>
<h2>透明图片</h2><p>A / B 保留来源 PNG 的透明通道。其余是 JPEG 预览去棋盘格的草稿，边缘和高光可能受损，不应视为原始透明贴图。</p><div class="grid">'''+''.join(cards)+'''</div><h2>报幕候选音频</h2><p>已完整解码为 PCM WAV，保留原 MP3。七档各有一个候选，另有 SSS 备选；需播放确认人声及版本。</p><div class="grid">'''+''.join(audio_cards)+'''</div><h2>七档游戏截图</h2><p>121 × 121 像素，含游戏背景；SS 截图还有额外遮挡。仅用于核对评级外观。</p><div class="grid">'''+screens+'''</div><p><a href="manifest.json">文件清单与校验值</a> · <a href="README.txt">来源、缺项与使用说明</a></p></html>'''
(ASSETS / 'review.html').write_text(page, encoding='utf-8')
print(json.dumps(dict(exported_images=len(images), decoded_audio=len(audio_cards), manifest=str(manifest)), ensure_ascii=False))
