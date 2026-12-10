# -*- coding: utf-8 -*-
"""生成记账本 PWA 的应用图标（512/192 + maskable）"""
import os
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ICON_DIR = os.path.normpath(os.path.join(HERE, '..', 'icons'))
os.makedirs(ICON_DIR, exist_ok=True)

BG_TOP = (52, 211, 153)   # #34d399
BG_BOT = (5, 150, 105)    # #059669


def gradient_base(size):
    img = Image.new('RGB', (size, size))
    dr = ImageDraw.Draw(img)
    for y in range(size):
        t = y / (size - 1)
        col = tuple(int(BG_TOP[i] + (BG_BOT[i] - BG_TOP[i]) * t) for i in range(3))
        dr.line([(0, y), (size, y)], fill=col)
    return img.convert('RGBA')


def make_icon(size, maskable=False):
    img = gradient_base(size)
    # 装饰圆
    deco = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    dd = ImageDraw.Draw(deco)
    s = size / 100.0
    dd.ellipse([68 * s, -28 * s, 136 * s, 40 * s], fill=(255, 255, 255, 26))
    dd.ellipse([-22 * s, 74 * s, 44 * s, 140 * s], fill=(255, 255, 255, 22))
    img = Image.alpha_composite(img, deco)
    dr = ImageDraw.Draw(img)
    # 白色圆币
    pad = 0.20 * size if maskable else 0.12 * size
    cx = cy = size / 2.0
    r = size / 2.0 - pad
    dr.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 255, 255, 240))
    # ¥ 符号
    font = None
    for fp in (r'C:\Windows\Fonts\msyhbd.ttc', r'C:\Windows\Fonts\arialbd.ttf', r'C:\Windows\Fonts\msyh.ttc'):
        if os.path.exists(fp):
            try:
                font = ImageFont.truetype(fp, int(r * 1.05))
                break
            except Exception:
                continue
    dr.text((cx, cy - r * 0.02), '¥', font=font, fill=(5, 150, 105, 255), anchor='mm')
    return img


make_icon(512).save(os.path.join(ICON_DIR, 'icon-512.png'))
make_icon(192).save(os.path.join(ICON_DIR, 'icon-192.png'))
make_icon(512, maskable=True).save(os.path.join(ICON_DIR, 'icon-512-maskable.png'))
print('icons written to', ICON_DIR)
