#!/usr/bin/env python3
"""Regenerate static pages after editing content/work.json or content/thoughts.json."""
from pathlib import Path
from html import escape
import json
ROOT = Path(__file__).resolve().parent
def load(name): return json.loads((ROOT/'content'/name).read_text())
work, essays = load('work.json'), load('thoughts.json')
def esc(x): return escape(str(x),quote=True)
def shell(title, body, prefix='', active=None, article=False):
    nav = f'''<header class="site-header">
<a class="logo" href="{prefix}"><img src="{prefix}assets/logo.svg" alt="Made by Saawan"></a>
<button class="menu-toggle" type="button" aria-expanded="false" aria-controls="nav" aria-label="Toggle menu"><span></span><span></span></button>
<nav id="nav" aria-label="Main navigation">
<a href="{prefix}" {'aria-current="page"' if active=='work' else ''}>Work</a>
<a href="{prefix}thoughts/" {'aria-current="page"' if active=='thoughts' else ''}>Thoughts</a>
<span class="unavailable" aria-disabled="true">About</span>
</nav></header>'''
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>{esc(title)} | Made by Saawan</title><meta name="description" content="Art, illustration, design and thoughts by Saawan Ebe."><link rel="stylesheet" href="{prefix}assets/site.css"><script src="{prefix}assets/site.js" defer></script></head><body>{nav}{body}</body></html>'''
def put(path, content):
    p=ROOT/path;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(content)
def gallery(prefix):
    items=[]
    for i,w in enumerate(work):
        title=esc(w['title'])
        items.append(f'<button class="work-tile tile-{i+1}" type="button" data-title="{title}" data-image="{prefix}{esc(w["image"])}"><img src="{prefix}{esc(w["image"])}" alt="{title}" loading="lazy"><span class="overlay">{title}</span></button>')
    return '<main class="gallery" aria-label="Selected work">'+''.join(items)+'''</main><dialog class="lightbox" aria-label="Artwork"><button class="close-lightbox" aria-label="Close artwork" type="button">&times;</button><img alt=""><p></p></dialog>'''
put('index.html',shell('Work',gallery('./'),'./','work'))
put('work/index.html',shell('Work',gallery('../'),'../','work'))
listing=[]
for e in essays:
    listing.append(f'''<a class="thought" href="{esc(e['slug'])}/"><time>{esc(e['date'])}</time><h2>{esc(e['title'])}</h2><p>{esc(e['blurb'])}</p></a>''')
put('thoughts/index.html',shell('Thoughts','<main class="thoughts" aria-label="Thoughts">'+''.join(listing)+'</main>','../','thoughts'))
for i,e in enumerate(essays):
    body=(ROOT/'content'/f'{e["slug"]}.html').read_text()
    prev= f'<a href="../{esc(essays[i-1]["slug"])}/">‹ {esc(essays[i-1]["title"])}</a>' if i>0 else '<span></span>'
    next= f'<a href="../{esc(essays[i+1]["slug"])}/">{esc(essays[i+1]["title"])} ›</a>' if i+1<len(essays) else '<span></span>'
    article=f'''<main class="essay"><div class="essay-head"><a class="back" href="../" aria-label="Back to Thoughts"><img src="../../assets/back.svg" width="31" height="28" alt=""></a><time>{esc(e['date'])}</time><h1>{esc(e['title'])}</h1></div><img class="banner" src="../../{esc(e['image'])}" alt="{esc(e['alt'])}"><div class="essay-body">{body}</div><nav class="essay-nav" aria-label="Other essays">{prev}{next}</nav></main>'''
    put(f'thoughts/{e["slug"]}/index.html',shell(e['title'],article,'../../','thoughts',article=True))
