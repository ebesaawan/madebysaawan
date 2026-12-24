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
def gallery_order(items):
    """Use the saved drag-and-drop order; unlisted projects appear first."""
    order_file = ROOT / 'content' / 'gallery-order.json'
    paths = json.loads(order_file.read_text()).get('artworks', []) if order_file.exists() else []
    by_path = {f"content/work/{item['slug']}.json": item for item in items}
    ordered = []
    for path in paths:
        # Ignore stale references and duplicates without hiding any artwork.
        if isinstance(path, str) and path in by_path:
            ordered.append(by_path.pop(path))
    unlisted = sorted(by_path.values(), key=lambda e: (e['title'].casefold(), e['slug']))
    return unlisted + ordered

work = gallery_order(load_collection('work'))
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
FAVICON_VERSION = hashlib.sha256(b''.join((ROOT / 'assets' / name).read_bytes() for name in ('favicon.png', 'favicon-large.png', 'favicon-dark.png', 'favicon-dark-large.png'))).hexdigest()[:12]
LOGO_MARKUP = (ROOT / 'assets' / 'logo-intro.svg').read_text()
# A menu-link navigation reveals the destination without replaying the logo.
# Fresh tabs and explicit reloads retain the full entrance sequence.
LOGO_BOOT = '''<script>(function(){try{var nav=performance.getEntriesByType('navigation')[0];var key='madebysaawan-logo-seen';var navKey='madebysaawan-nav-target';var menuNavigation=sessionStorage.getItem(navKey)===location.href;sessionStorage.removeItem(navKey);var first=!sessionStorage.getItem(key)||(nav&&nav.type==='reload');sessionStorage.setItem(key,'1');if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;if(menuNavigation){document.documentElement.classList.add('page-intro');}else if(first){document.documentElement.classList.add('logo-intro','page-intro');}}catch(e){/* Static content remains available. */}})();</script>'''

def esc(x): return escape(str(x),quote=True)
def shell(title, body, prefix='', active=None, article=False):
    nav = f'''<header class="site-header">
<a class="logo" href="{prefix}" aria-label="Made by Saawan — Work">{LOGO_MARKUP}</a>
<button class="menu-toggle" type="button" aria-expanded="false" aria-controls="nav" aria-label="Toggle menu"><span></span><span></span></button>
<nav id="nav" aria-label="Main navigation">
<a href="{prefix}" {'aria-current="page"' if active=='work' else ''}>Work</a>
<a href="{prefix}thoughts/" {'class="article-parent"' if article else ('aria-current="page"' if active=='thoughts' else '')}>Thoughts</a>
<span class="unavailable" aria-disabled="true">About</span>
</nav></header>'''
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>{esc(title)} | Made by Saawan</title><meta name="description" content="Art, illustration, design and thoughts by Saawan Ebe."><link rel="icon" type="image/png" sizes="32x32" href="{prefix}assets/favicon.png?v={FAVICON_VERSION}"><link rel="icon" type="image/png" sizes="192x192" href="{prefix}assets/favicon-large.png?v={FAVICON_VERSION}"><link rel="icon" type="image/png" sizes="32x32" media="(prefers-color-scheme: dark)" href="{prefix}assets/favicon-dark.png?v={FAVICON_VERSION}"><link rel="icon" type="image/png" sizes="192x192" media="(prefers-color-scheme: dark)" href="{prefix}assets/favicon-dark-large.png?v={FAVICON_VERSION}"><link rel="stylesheet" href="{prefix}assets/site.css?v={CSS_VERSION}">{LOGO_BOOT}<script src="{prefix}assets/site.js?v={JS_VERSION}" defer></script></head><body{' class="work-page"' if active=='work' else ''}>{nav}{body}</body></html>'''
def put(path, content):
    p=DIST/path;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(content)
# Temporary carousel-only copy. A real CMS description always overrides it.
GALLERY_PLACEHOLDERS = (
    "A brief description of the artwork goes here.",
    "A little context about the piece, its inspiration, and the idea behind the artwork.",
    "A short note about this piece.",
    "A few words about the concept and the process behind this particular piece.",
    "A brief introduction to the work.",
    "A short description about how the artwork came together and the details that shaped it.",
)
def gallery(prefix):
    items, projects = [], []
    for i,w in enumerate(work):
        slug=esc(w['slug'])
        title=esc(w['title'])
        image=esc(asset_url(w["image"],prefix))
        alt=esc(w.get("alt") or w["title"])
        # An optional gallery-only image never changes the project artwork.
        thumbnail=esc(asset_url(w.get("thumbnail") or w["image"],prefix))
        thumbnail_alt=esc(w["title"]) if w.get("thumbnail") else alt
        desc=esc(w.get("description") or "")
        raw_categories=w.get("category") or []
        if isinstance(raw_categories,str): raw_categories=[raw_categories]
        categories=list(dict.fromkeys(c.strip() for c in raw_categories if isinstance(c,str) and c.strip()))
        labels='<span class="work-category-separator" aria-hidden="true">·</span>'.join(f'<span class="work-category">{esc(c)}</span>' for c in categories)
        subtitle=f'<span class="work-categories">{labels}</span>' if labels else ""
        placeholder = ("A short two line description goes here about the art work or one line depending on the length."
                       if w['slug'] == 'fan-art-of-soul' else GALLERY_PLACEHOLDERS[i % len(GALLERY_PLACEHOLDERS)])
        caption=f'<span class="work-description">{desc or esc(placeholder)}</span>'
        items.append(f'<a class="work-tile tile-{i+1}" href="{prefix}work/{slug}/" data-project="{slug}" aria-label="{title}" aria-haspopup="dialog"><img src="{thumbnail}" alt="{thumbnail_alt}" loading="lazy"><span class="overlay"><span class="work-title">{title}</span>{caption}{subtitle}</span></a>')
        # The rich content may place artwork and text in any order. Without it,
        # show the existing default artwork at full project width.
        body=article_body(w.get('body') or '',prefix).strip()
        if not body or re.fullmatch(r'(?:<p>\s*(?:<br\s*/?>)?\s*</p>\s*)+',body,re.I):
            body=f'<img src="{image}" alt="{alt}">'
        # Thumbnail copy belongs to the carousel only; project text is authored independently in the rich body.
        projects.append(f'<template id="project-{slug}"><header class="project-heading"><h1 id="project-title" tabindex="-1">{title}</h1></header><div class="project-body">{body}</div></template>')
    return f'<main class="gallery" aria-label="Selected work" data-home="{prefix}">'+''.join(items)+'</main>'+''.join(projects)+f'<dialog class="project-dialog" aria-labelledby="project-title"><button class="project-close" type="button" aria-label="Close project"><img src="{prefix}assets/close_icon.svg" width="29" height="28" alt=""></button><div class="project-scroll" tabindex="0"><div class="project-content"></div></div></dialog>'
put('index.html',shell('Work',gallery('./'),'./','work'))
put('work/index.html',shell('Work',gallery('../'),'../','work'))
for w in work:
    put(f'work/{w["slug"]}/index.html',shell(w['title'],gallery('../../'),'../../','work'))
listing=[]
for e in essays:
    listing.append(f'''<a class="thought" href="{esc(e['slug'])}/"><time>{esc(date_label(e['date']))}</time><h2>{esc(e['title'])}</h2><p>{esc(e['blurb'])}</p></a>''')
put('thoughts/index.html',shell('Thoughts','<main class="thoughts" aria-label="Thoughts">'+''.join(listing)+'</main>','../','thoughts'))
for e in essays:
    body=article_body(e.get('body',''))
    banner=f'<img class="banner" src="{esc(asset_url(e.get("image"),"../../"))}" alt="{esc(e.get("alt") or "")}">' if e.get("image") else '' 
    article=f'''<main class="essay"><div class="essay-head"><a class="back" href="../" aria-label="Back to Thoughts"><img src="../../assets/back.svg" width="31" height="28" alt=""></a><time>{esc(date_label(e['date']))}</time><h1>{esc(e['title'])}</h1></div>{banner}<div class="essay-body">{body}</div></main>'''
    put(f'thoughts/{e["slug"]}/index.html',shell(e['title'],article,'../../','thoughts',article=True))
