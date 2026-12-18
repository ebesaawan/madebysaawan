#!/usr/bin/env python3
"""Build a clean static site from the Pages CMS collections in dist/."""
from pathlib import Path
from html import escape
import json, re, shutil, hashlib
from datetime import date
from urllib.parse import urlsplit
ROOT = Path(__file__).resolve().parent
DIST = ROOT / 'dist'
if DIST.exists(): shutil.rmtree(DIST)
DIST.mkdir()
shutil.copytree(ROOT / 'assets', DIST / 'assets')
(DIST / '.nojekyll').touch()
def load_collection(name):
    items = []
    for p in (ROOT / 'content' / name).glob('*.json'):
        item = json.loads(p.read_text())
        item['slug'] = p.stem
        if not re.fullmatch(r'[a-zA-Z0-9_-]+', p.stem):
            raise ValueError(f'Invalid URL slug: {p.name}')
        items.append(item)
    return items
work = sorted(load_collection('work'), key=lambda e: (float(e['order']) if e.get('order') is not None else 100, e['title']))
essays = sorted(load_collection('thoughts'), key=lambda e: (date.fromisoformat(e['date']), e['slug']), reverse=True)
def date_label(value):
    d = date.fromisoformat(value)
    return f'{d:%b} {d.day}, {d.year}'
def asset_url(value, prefix):
    if not value: return ''
    if urlsplit(value).scheme in ('http', 'https'): return value
    return prefix + value.lstrip('/')
def article_body(value, prefix='../../'):
    # Rewrite CMS site-root image URLs into paths relative to the individual post.
    return re.sub(r'(?i)(\b(?:src|href)=["\'])(?:/)?(assets/[^"\']+)(["\'])', lambda m: m[1] + prefix + m[2] + m[3], value)

def asset_version(name):
    return hashlib.sha256((ROOT / 'assets' / name).read_bytes()).hexdigest()[:12]
CSS_VERSION, JS_VERSION = asset_version('site.css'), asset_version('site.js')

# Reveal the exact logo outlines with a hand-traced, sequential ink mask.
# The original SVG remains the single source of the lettering geometry.
def animated_logo():
    source = (ROOT / 'assets' / 'logo.svg').read_text()
    saawan, made_by = re.findall(r'<g\b[^>]*>.*?</g>', source, re.S)
    strokes = [
        ('M .5 14 C 4 7 9 3 13 3.5 C 17 4 19 9 20 15 L 21 23 C 20.5 18 22 14 25 14 Q 27 14 28 18 L 28 23 Q 28.5 18 30.5 17.5 Q 32 18 33 21 Q 33.5 24 36 22.5', 200, 360),
        ('M 41 17.5 C 38 14.5 35.5 18.5 36.5 21.5 C 38 24 40.5 20.5 42 15.5 C 40.5 20.5 41.5 24 45.5 24 C 48 24 50 21 51 18', 560, 220),
        ('M 51 17 C 48 15 45 18 46.5 20.5 Q 48 22 51 18.5 C 50.5 12 53 5 57 3.5 Q 62 1 60.5 7.5 C 59.5 12 55 17 51 19.5 Q 52 23 54.5 25.5', 780, 300),
        ('M 55.5 21 Q 59 21 62 18 Q 65.5 15 64.5 20 Q 63 22 59 21.5 Q 58.5 25 62.5 25 Q 65.5 25 67 21', 1080, 185),
        ('M 72 24.5 C 78 24 84 19 88 12 C 91 6 90.5 3 86.5 3 Q 82 3 80 10 C 77.5 17 81 21 84.5 23 Q 89.5 26 90.5 21 Q 91 18 87 19.5', 1265, 300),
        ('M 90 20 Q 93 18 94 16.5 L 93 21.5 Q 94 24 97 20 Q 100 16.5 100 15 Q 103 20 99.5 27 C 97 31.5 90 35 87 33 Q 84 32 87 28.5 C 90 25 96 22 101 22.5 L 107 23', 1565, 350),
    ]
    ink = ''.join(f'<path class="logo-ink-stroke" d="{d}" pathLength="1" style="--ink-delay:{delay}ms;--ink-duration:{duration}ms"/>' for d, delay, duration in strokes)
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 37" width="200" height="37" aria-hidden="true" focusable="false">
<defs><mask id="logo-ink-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="110" height="37"><g fill="none" stroke="white" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round">{ink}</g><rect class="logo-mask-final" x="0" y="0" width="110" height="37" fill="white"/></mask><clipPath id="logo-slide-clip"><rect x="110" y="0" width="90" height="37"/></clipPath></defs>
<g mask="url(#logo-ink-mask)">{made_by}</g><g clip-path="url(#logo-slide-clip)"><g class="logo-saawan">{saawan}</g></g></svg>'''
LOGO_MARKUP = animated_logo()
# Run before first paint, once per tab session; keep the static logo without JS.
LOGO_INTRO = """<script>try{if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!sessionStorage.getItem('madebysaawan-logo-intro')){sessionStorage.setItem('madebysaawan-logo-intro','1');document.documentElement.classList.add('logo-intro')}}catch(e){}</script>"""

def esc(x): return escape(str(x),quote=True)
def shell(title, body, prefix='', active=None, article=False):
    nav = f'''<header class="site-header">
<a class="logo" href="{prefix}" aria-label="Made by Saawan">{LOGO_MARKUP}</a>
<button class="menu-toggle" type="button" aria-expanded="false" aria-controls="nav" aria-label="Toggle menu"><span></span><span></span></button>
<nav id="nav" aria-label="Main navigation">
<a href="{prefix}" {'aria-current="page"' if active=='work' else ''}>Work</a>
<a href="{prefix}thoughts/" {'class="article-parent"' if article else ('aria-current="page"' if active=='thoughts' else '')}>Thoughts</a>
<span class="unavailable" aria-disabled="true">About</span>
</nav></header>'''
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>{esc(title)} | Made by Saawan</title><meta name="description" content="Art, illustration, design and thoughts by Saawan Ebe.">{LOGO_INTRO}<link rel="stylesheet" href="{prefix}assets/site.css?v={CSS_VERSION}"><script src="{prefix}assets/site.js?v={JS_VERSION}" defer></script></head><body>{nav}{body}</body></html>'''
def put(path, content):
    p=DIST/path;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(content)
def gallery(prefix):
    items, projects = [], []
    for i,w in enumerate(work):
        slug=esc(w['slug'])
        title=esc(w['title'])
        image=esc(asset_url(w["image"],prefix))
        alt=esc(w.get("alt") or w["title"])
        desc=esc(w.get("description") or "")
        category=esc(w.get("category") or "")
        subtitle=f'<span class="work-category">{category}</span>' if category else ""
        items.append(f'<a class="work-tile tile-{i+1}" href="{prefix}work/{slug}/" data-project="{slug}" aria-label="{title}" aria-haspopup="dialog"><img src="{image}" alt="{alt}" loading="lazy"><span class="overlay"><span class="work-title">{title}</span>{subtitle}</span></a>')
        # The rich content may place artwork and text in any order. Without it,
        # show the existing thumbnail at full project width.
        body=article_body(w.get('body') or '',prefix).strip()
        if not body or re.fullmatch(r'(?:<p>\s*(?:<br\s*/?>)?\s*</p>\s*)+',body,re.I):
            body=f'<img src="{image}" alt="{alt}">'
        intro=f'<p class="project-intro">{desc}</p>' if desc else ''
        category_label=f'<p class="project-category">{category}</p>' if category else ''
        projects.append(f'<template id="project-{slug}"><header class="project-heading"><h1 id="project-title" tabindex="-1">{title}</h1>{category_label}</header><div class="project-body">{intro}{body}</div></template>')
    return f'<main class="gallery" aria-label="Selected work" data-home="{prefix}">'+''.join(items)+'</main>'+''.join(projects)+f'<dialog class="project-dialog" aria-labelledby="project-title"><button class="project-close" type="button" aria-label="Close project"><img src="{prefix}assets/close_icon.svg" width="29" height="28" alt=""></button><div class="project-scroll" tabindex="0"><div class="project-content"></div></div></dialog>'
put('index.html',shell('Work',gallery('./'),'./','work'))
put('work/index.html',shell('Work',gallery('../'),'../','work'))
for w in work:
    put(f'work/{w["slug"]}/index.html',shell(w['title'],gallery('../../'),'../../','work'))
listing=[]
for e in essays:
    listing.append(f'''<a class="thought" href="{esc(e['slug'])}/"><time>{esc(date_label(e['date']))}</time><h2>{esc(e['title'])}</h2><p>{esc(e['blurb'])}</p></a>''')
put('thoughts/index.html',shell('Thoughts','<main class="thoughts" aria-label="Thoughts">'+''.join(listing)+'</main>','../','thoughts'))
for i,e in enumerate(essays):
    body=article_body(e.get('body',''))
    banner=f'<img class="banner" src="{esc(asset_url(e.get("image"),"../../"))}" alt="{esc(e.get("alt") or "")}">' if e.get("image") else '' 
    prev= f'<a href="../{esc(essays[i-1]["slug"])}/">‹ {esc(essays[i-1]["title"])}</a>' if i>0 else '<span></span>'
    next= f'<a href="../{esc(essays[i+1]["slug"])}/">{esc(essays[i+1]["title"])} ›</a>' if i+1<len(essays) else '<span></span>'
    article=f'''<main class="essay"><div class="essay-head"><a class="back" href="../" aria-label="Back to Thoughts"><img src="../../assets/back.svg" width="31" height="28" alt=""></a><time>{esc(date_label(e['date']))}</time><h1>{esc(e['title'])}</h1></div>{banner}<div class="essay-body">{body}</div><nav class="essay-nav" aria-label="Other essays">{prev}{next}</nav></main>'''
    put(f'thoughts/{e["slug"]}/index.html',shell(e['title'],article,'../../','thoughts',article=True))
