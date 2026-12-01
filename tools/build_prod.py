#!/usr/bin/env python3
"""Builds the production globe bundle from the approved mockup (index.html + data files).

Output (prod/):
  vv-globe.js          app + styles + markup; mounts in a shadow root on <div id="vv-globe">
  data/*.json          destination data, CDC notices, city names, detailed borders (pure JSON)
  assets/*             globe textures (copied from the mockup)
  embed.html           what goes in the Webflow Code Embed (tiny; points at the hosted files)
  test.html            local test page that imitates a host page with clashing styles

The mockup stays the design source of truth: change the mockup, re-run this, get the bundle.
Every replacement below is asserted, so a mockup change that this script does not understand
fails loudly instead of shipping something half-converted.
"""
import json, re, os, sys, hashlib

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'prod')
os.makedirs(os.path.join(OUT, 'data'), exist_ok=True)
src = open(os.path.join(HERE, 'index.html'), encoding='utf-8').read()


def rep(s, old, new, count=1):
    n = s.count(old)
    assert n == count, 'expected %d of %r, found %d' % (count, old[:70], n)
    return s.replace(old, new)


MEMBER_JS = r"""function canSee(d){ return !!(d&&d.s&&MEM.auth&&(MEM.tier==='voyager'||MEM.tier==='elite'||MEM.un.indexOf(d.s)>=0)); }
function loadChk(d){ CHK[d.s]=null; fetch((CFG.site||'')+'/destinations/'+d.s,{credentials:'same-origin'}).then(function(r){ if(!r.ok) throw 0; return r.text(); }).then(function(h){
    var doc=new DOMParser().parseFromString(h,'text/html'), hd=null; Array.prototype.forEach.call(doc.querySelectorAll('h4'),function(x){ if(!hd&&/8\+\s*weeks/i.test(x.textContent)) hd=x; }); if(!hd) throw 0;
    var out=[[],[],[]], i=-1; Array.prototype.forEach.call(hd.parentNode.children,function(n){
      if(n.tagName==='H4'){ var t=n.textContent; i=/8\+/.test(t)?0:(/2\s*[-\u2013]\s*4/.test(t)?1:(/day\s*of/i.test(t)?2:-1)); }
      else if(n.tagName==='UL'&&i>=0){ Array.prototype.forEach.call(n.querySelectorAll('li'),function(li){ var x=li.textContent.replace(/\s+/g,' ').trim(); if(x) out[i].push(x); }); } });
    CHK[d.s]=out; }).catch(function(){ CHK[d.s]=false; }).then(function(){ if(selected===d) renderCountdown(); }); }
// Member state comes from the site's own session endpoint (same origin). Anywhere else, everyone is a visitor.
(function(){ try{ fetch((CFG.site||'')+'/app/api/auth/session',{credentials:'same-origin'}).then(function(r){ return r.ok?r.json():null; }).then(function(j){ if(!j||!j.authenticated) return;
    MEM={auth:true,tier:j.tier||'explorer',un:(j.unlockedDestinations||[]).map(function(x){ return (x&&x.slug)||x; })}; member=MEM.tier==='voyager'||MEM.tier==='elite';
    if(selected){ setButtons(); renderCountdown(); } }).catch(function(){}); }catch(e){} })();"""

# ---------- split the mockup ----------
css = src[src.index('<style>') + 7: src.index('</style>')]
js_start = src.rindex('<script>') + 8
js = src[js_start: src.rindex('</script>')]
body = src[src.index('<body>') + 6: src.index('<script src="data.js"')]

hero = body[body.index('<div class="hero">'): body.index('<section class="band">')]
sheets = body[body.index('<aside class="sheet"'):]
markup = hero + sheets
markup = re.sub(r'\s*<p class="note"[^>]*>.*?</p>', '', markup, flags=re.S)   # mockup annotations
assert 'class="note"' not in markup and 'Mockup' not in markup

# ---------- styles: page-level selectors become shadow-host selectors ----------
css = rep(css, ':root{', ':host{')
css = rep(css, 'html,body{', ':host{display:block;position:relative;')
css = css.replace('body.now ', ':host(.now) ')
css = css.replace('body.away ', ':host(.away) ')
css = css.replace('body[data-view=out] ', ':host([data-view=out]) ')
css = re.sub(r'body\.notes [^{}]*\{[^{}]*\}', '', css)                         # mockup notes toggle
assert not re.search(r'(^|[\s,}])body\b', css), 'unconverted body selector'
css += '\n.note{display:none!important}\n'

# ---------- script ----------
js = rep(js, "var VV=window.VV, dest=VV.dest, byId={}, byName={}, $=function(i){return document.getElementById(i)};",
         "var VV=DATA.vv, dest=VV.dest, byId={}, byName={}, $=function(i){return ROOT.getElementById(i)};")
js = rep(js, "var CDC=window.VVCDC||{n:[],lv:{},read:''}", "var CDC=DATA.cdc||{n:[],lv:{},read:''}")
js = rep(js, "document.body.setAttribute('data-view',v)", "HOST.setAttribute('data-view',v)")
js = rep(js, "document.body.classList.toggle('now',on)", "HOST.classList.toggle('now',on)")
js = rep(js, "document.body.classList.toggle('away',off)", "HOST.classList.toggle('away',off)")
js = rep(js, "document.activeElement", "ROOT.activeElement")
js = js.replace("document.querySelector(", "ROOT.querySelector(")
js = rep(js, "document.addEventListener('click',function(e){ if(!e.target.closest('.search')) res.style.display='none'; });",
         "document.addEventListener('click',function(e){ var p=e.composedPath?e.composedPath():[]; if(p.indexOf(ROOT.querySelector('.search'))<0) res.style.display='none'; });")

# textures come from wherever the site hosts them
for f in ['night-sky.png', 'earth.jpg', 'earth-topology.png', 'earth-night.jpg', 'earth-water.png', 'clouds.jpg']:
    js = rep(js, "'%s'" % f, "ASSET('%s')" % f)

# lazy data: fetched as JSON instead of injected as scripts
js = rep(js, "var sc=document.createElement('script'); sc.src='cities.js';\n    sc.onload=function(){ (window.VVC||[]).forEach(",
         "var sc={}; getJSON('cities',function(VVC){ if(!VVC){ cyState=3; return; } sc.onload(VVC); });\n    sc.onload=function(VVC){ (VVC||[]).forEach(")
js = rep(js, "    sc.onerror=function(){ cyState=3; }; document.head.appendChild(sc); }", "    }")
js = rep(js, "var sc=document.createElement('script'); sc.src='hi.js';\n    sc.onload=function(){ if(window.VVHI){ globe.polygonsData(window.VVHI); hiState=2; outline(); } }; sc.onerror=function(){ hiState=3; };\n    document.head.appendChild(sc); }",
         "getJSON('hi',function(VVHI){ if(VVHI){ globe.polygonsData(VVHI); hiState=2; outline(); } else hiState=3; }); }")

# mockup-only controls: the Visitor/Member preview switch and the Notes toggle.
# v1 ships with no member checklists in public files: visitors see dates and item counts only.
a = js.index("function setMember(on){")
b = js.index("function flyAlt(d){")
js = js[:a] + js[b:]
a = js.index("$('notes').onclick=")
b = js.index("function toGlobe(){")
js = js[:a] + js[b:]
js = rep(js, "function toGlobe(){ window.scrollTo({top:0,behavior:reduce?'auto':'smooth'}); }",
         "function toGlobe(){ try{ HOST.scrollIntoView({block:'start',behavior:reduce?'auto':'smooth'}); }catch(e){ HOST.scrollIntoView(); } }")

# the free-preview cards and the checklist form are native Webflow sections on the live page
a = js.index("// The three free previews")
b = js.index("$('cdc-n').textContent=")
js = js[:a] + js[b:]
a = js.index("$('go-search').onclick=")
b = js.index("drawKey(); window.__view=setView;")
tail_old = js[a:b]
assert "$('chk-form')" in tail_old and "$('go-date')" in tail_old
tail_new = r"""function goSearch(){ toGlobe(); setTimeout(function(){ try{ $('q').focus({preventScroll:true}); }catch(e){ $('q').focus(); } },reduce?0:450); }
function goDate(){ if(selected&&!selected.none){ toGlobe(); setTimeout(function(){ $('sheet').classList.remove('peek'); try{ $('dep').focus({preventScroll:true}); }catch(e){} },reduce?0:450); } else goSearch(); }
function goShow(slug,how){ var d=null; dest.forEach(function(x){ if(x.s===slug) d=x; }); if(d){ track(how==='link'?'globe_link_open':'globe_free_card',{country:d.n}); showOnGlobe(d,how||'page'); } }
function setLink(d){ try{ var u=new URL(location.href); if(d&&d.s) u.searchParams.set('c',d.s); else u.searchParams.delete('c'); history.replaceState(history.state,'',u.toString()); }catch(e){} }
// Native page elements drive the globe through a data attribute, so Webflow needs no code:
//   data-vv="search" | "date" | "outbreaks" | "show:<slug>"
document.addEventListener('click',function(e){ var t=e.target&&e.target.closest?e.target.closest('[data-vv]'):null; if(!t) return;
  var v=t.getAttribute('data-vv')||''; if(v==='search'){ e.preventDefault(); goSearch(); } else if(v==='date'){ e.preventDefault(); goDate(); }
  else if(v==='outbreaks'){ e.preventDefault(); toGlobe(); setView('out'); } else if(v.indexOf('show:')===0){ e.preventDefault(); goShow(v.slice(5)); } });
window.VVGlobe={search:goSearch,date:goDate,show:goShow,view:function(v){ toGlobe(); setView(v); }};
"""
js = js[:a] + tail_new + js[b:]

# member checklists: shown on the card to signed-in members, read from the member's own dossier page.
# The lists are never in the public data files. Visitors and signed-out members see dates and counts.
js = rep(js, "var dep=null, member=false,", "var MEM={auth:false,tier:'guest',un:[]}, CHK={};\n" + MEMBER_JS + "\nvar dep=null, member=false,")
js = rep(js, "var ul=elx('ul','ms'), lists=member&&window.VVCHK&&window.VVCHK[d.s];", "var ul=elx('ul','ms'), see=canSee(d), lists=see&&CHK[d.s]; if(see&&CHK[d.s]===undefined) loadChk(d);")
js = rep(js, "if(!member){ li.appendChild(elx('span','ct','\\uD83D\\uDD12 '+cnt+' \u00b7 members')); }", "if(!see){ li.appendChild(elx('span','ct','\\uD83D\\uDD12 '+cnt+' \u00b7 members')); }")
js = rep(js, "else li.appendChild(elx('span','ct',cnt+' \u00b7 loading'));", "else li.appendChild(elx('span','ct',cnt+(CHK[d.s]===false?' \u00b7 in the dossier':' \u00b7 loading')));")
js = rep(js, "box.appendChild(elx('p','foot',member?", "box.appendChild(elx('p','foot',see?")
js = rep(js, "  if(member){ go.className='go'; go.textContent='Open the full dossier';", "  if(canSee(d)){ go.className='go'; go.textContent='Open the full dossier';")

# a link for each country: ?c=<slug> opens that card, and the address follows the open card
js = rep(js, "function openCard(d,fly,how){", "function openCard(d,fly,how){ setLink(d);")
js = rep(js, "function closeCard(){ selected=null;", "function closeCard(){ selected=null; setLink(null);")
js = rep(js, "drawKey(); window.__view=setView;", "drawKey(); window.__view=setView;\n(function(){ var c=null; try{ c=new URLSearchParams(location.search).get('c'); }catch(e){} if(c&&/^[a-z0-9-]{2,60}$/.test(c)) setTimeout(function(){ goShow(c,'link'); },reduce?0:900); })();")

for banned in ["window.VV,", "window.VVCDC", "window.VVHI", "window.VVC||", "VVCHK={", "'as-m'", "'as-v'", "'notes'", "'free3'", "chk-form", "document.body", "document.getElementById", "createElement('script')"]:
    assert banned not in js, 'left over: ' + banned
# member is now a constant false; the checklist file is never requested
assert "member=false" in js and "chk.js" not in js

loader = r"""/* Vital Voyager homepage globe. Built from the approved mockup by build_prod.py; do not edit by hand. */
(function(){
var CFG=window.VV_GLOBE||{}, HOST=document.getElementById(CFG.mount||'vv-globe'); if(!HOST||HOST.__vv) return; HOST.__vv=1;
var BASE=(CFG.base||'').replace(/\/?$/,'/'), FILES=CFG.files||{};
var DBASE=CFG.dataBase?CFG.dataBase.replace(/\/?$/,'/'):null;
function url(kind,name){ return FILES[name]||((kind==='data'&&DBASE)?(DBASE+name):(BASE+kind+'/'+name)); }
// Phones and small tablets get 2K Earth images (about 1 MB in all, against 4 MB).
var LITE=CFG.lite!=null?!!CFG.lite:(Math.min(screen.width||9999,screen.height||9999)<=820);
var L2K={'earth.jpg':'earth.jpg','earth-night.jpg':'earth-night.jpg','night-sky.png':'night-sky.jpg','earth-topology.png':'earth-topology.png','earth-water.png':'earth-water.png','clouds.jpg':'clouds.jpg'};
function ASSET(n){ return url('assets',(LITE&&L2K[n])?('2k/'+L2K[n]):n); }
var cache={};
function getJSON(n,cb){ if(cache[n]){ cb(cache[n]); return; } fetch(url('data',n+'.json'),{credentials:'omit'}).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(j){ cache[n]=j; cb(j); }).catch(function(){ cb(null); }); }
var ROOT=HOST.attachShadow({mode:'open'});
ROOT.innerHTML='<style>'+__CSS__+'</style>'+__HTML__;
if(!document.querySelector('link[data-vv-font]')){ var l=document.createElement('link'); l.rel='stylesheet'; l.setAttribute('data-vv-font','1'); l.href='https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&display=swap'; document.head.appendChild(l); }
function lib(cb){ if(window.Globe){ cb(); return; } var s=document.createElement('script'); s.src=CFG.lib||'https://cdn.jsdelivr.net/npm/globe.gl@2.46.2/dist/globe.gl.min.js'; if(CFG.libIntegrity){ s.integrity=CFG.libIntegrity; s.crossOrigin='anonymous'; } s.onload=cb; s.onerror=cb; document.head.appendChild(s); }
var DATA={}, need=3; function ready(){ if(--need) return; if(!DATA.vv){ var f=ROOT.getElementById('fallback'); if(f){ f.style.display='flex'; } return; } start(); }
getJSON('destinations',function(j){ DATA.vv=j; ready(); }); getJSON('cdc',function(j){ DATA.cdc=j; ready(); }); lib(ready);
function start(){
__APP__
}
})();
"""
# the app was an IIFE: (function(){ ... })();  -> keep its body only
app = js.strip()
assert app.startswith('(function(){') and app.endswith('})();')
app = app[len('(function(){'):-len('})();')]
bundle = loader.replace('__CSS__', json.dumps(css)).replace('__HTML__', json.dumps(markup)).replace('__APP__', app)
open(os.path.join(OUT, 'vv-globe.js'), 'w', encoding='utf-8').write(bundle)


# ---------- data: the mockup's JS data files become plain JSON ----------
def js_value(path, name):
    t = open(path, encoding='utf-8').read().strip()
    assert t.startswith('window.%s=' % name), path
    t = t[len('window.%s=' % name):].rstrip(';')
    return json.loads(t)


vv = js_value(os.path.join(HERE, 'data.js'), 'VV')
vv.pop('add', None)                       # mockup note about the 27 additions
sizes = {}
for name, obj in [('destinations', vv), ('cdc', js_value(os.path.join(HERE, 'cdc.js'), 'VVCDC')),
                  ('hi', js_value(os.path.join(HERE, 'hi.js'), 'VVHI')),
                  ('cities', js_value(os.path.join(OUT, 'assets', 'cities.js'), 'VVC') if os.path.exists(os.path.join(OUT, 'assets', 'cities.js')) else None)]:
    p = os.path.join(OUT, 'data', name + '.json')
    if name == 'destinations' and os.path.exists(p) and '--seed-data' not in sys.argv:
        sizes[name] = os.path.getsize(p)
        continue
    if name == 'cities' and os.path.exists(p):
        sizes[name] = os.path.getsize(p)
        continue
    open(p, 'w', encoding='utf-8').write(json.dumps(obj, ensure_ascii=False, separators=(',', ':')))
    sizes[name] = os.path.getsize(p)
if os.path.exists(os.path.join(OUT, 'assets', 'cities.js')):
    os.remove(os.path.join(OUT, 'assets', 'cities.js'))

embed = """<!-- Vital Voyager homepage globe. Paste into one Webflow Code Embed where the hero goes. -->
<div id="vv-globe" style="min-height:100vh;background:#071C2F"></div>
<script>window.VV_GLOBE={base:"__BASE__"};</script>
<script src="__BASE__vv-globe.js" defer></script>
"""
open(os.path.join(OUT, 'embed.html'), 'w').write(embed)

test = """<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Globe production bundle: host-page test</title>
<style>
/* A deliberately hostile host page: the kinds of site-wide rules a Webflow site carries. */
body{margin:0;font-family:Georgia,serif;background:#fff;color:#222}
h1,h2{color:red!important;font-size:80px;text-transform:uppercase}
button{background:lime;border:5px solid red;border-radius:0;padding:30px}
.hero,.stage,.search,.sheet,.intro{border:10px solid magenta;display:none}
input{width:20px;background:yellow}
a{color:red}
.native{padding:40px;max-width:900px;margin:0 auto}
</style></head><body>
<div id="vv-globe" style="min-height:100vh;background:#071C2F"></div>
<div class="native"><h2 style="font-size:28px">Native page section (Webflow)</h2>
<p><a href="#" data-vv="search">Search the globe</a> · <a href="#" data-vv="date">Set your departure date</a> · <a href="#" data-vv="outbreaks">See outbreaks</a> · <a href="#" data-vv="show:france">Show France on globe</a></p></div>
<script>window.VV_GLOBE={base:"./",lib:"./lib/globe.gl.min.js"};</script>
<script src="./vv-globe.js" defer></script>
</body></html>
"""
open(os.path.join(OUT, 'test.html'), 'w').write(test)

print('vv-globe.js', os.path.getsize(os.path.join(OUT, 'vv-globe.js')), 'bytes  (css %d, markup %d, app %d)' % (len(css), len(markup), len(app)))
for k, v in sizes.items():
    print('data/%s.json' % k, v)
print('destinations:', len(vv['dest']), ' read:', vv.get('read'))

# Smooth-load patch (30 Nov 2026): hide until images are in place, 2K first, cross-origin fix.
import subprocess, sys as _sys
subprocess.check_call([_sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'patch_load.py'), os.path.join(OUT, 'vv-globe.js')])
