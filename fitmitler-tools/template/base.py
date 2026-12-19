#!/usr/bin/env python3
"""Compose a background plate with a mascot pose copied from a published image.

usage: base.py post|story <source.jpg> <out.png>
The fitted backgrounds (bg_post.png / bg_story.png) match the published images,
so the mascot region is pasted with a feathered mask and blends seamlessly.
"""
import sys, os
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
kind, src, out = sys.argv[1:4]
if kind == 'post':
    bg = Image.open(os.path.join(HERE, 'bg_post.png')).convert('RGB')
    s = Image.open(src).convert('RGB').resize(bg.size)
    m = Image.new('L', bg.size, 0)
    ImageDraw.Draw(m).rectangle([380, 730, 800, 1235], fill=255)
    m = m.filter(ImageFilter.GaussianBlur(14))
else:
    bg = Image.open(os.path.join(HERE, 'bg_story.png')).convert('RGB')
    s = Image.open(src).convert('RGB').resize(bg.size)
    m = Image.new('L', bg.size, 0)
    ImageDraw.Draw(m).ellipse([540 - 285, 1380 - 285, 540 + 285, 1380 + 285], fill=255)
    m = m.filter(ImageFilter.GaussianBlur(12))
bg.paste(s, (0, 0), m)
bg.save(out)
