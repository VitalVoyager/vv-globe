#!/usr/bin/env python3
"""Builds proto/globe3.js: the homepage globe interface (taken from vv-globe.js) on the MapLibre map engine (tools/globe3_src.js).
Run from the repository root: python3 tools/build_globe3.py"""
import json, re, sys

src = open('vv-globe.js', encoding='utf-8').read()
tpl = open('tools/globe3_src.js', encoding='utf-8').read()
lines = src.split('\n')

def must(cond, what):
    if not cond:
        sys.exit('build_globe3: ' + what)

def sub1(s, a, b, what=None):
    must(s.count(a) == 1, 'expected exactly one match for: ' + (what or a[:70]) + ' (found %d)' % s.count(a))
    return s.replace(a, b)

# ---- styles and markup (one long line in vv-globe.js) ----
row = [l for l in lines if l.startswith("ROOT.innerHTML='<style>'+")]
must(len(row) == 1, 'markup line not found')
row = row[0]
m = re.match(r"ROOT\.innerHTML='<style>'\+(\".*\")\+'</style>'\+(\".*\");$", row)
must(m, 'markup line has an unexpected shape')
css, html = json.loads(m.group(1)), json.loads(m.group(2))

html = sub1(html, '<div id="globe"></div>\n    <div class="labels" id="labels"></div>',
   '<img id="still" class="still" alt="" decoding="async">\n    <div id="globe"></div>\n    <div id="sun" class="sun"></div>\n    <div id="rim" class="rim"></div>\n'
  '    <button class="night" id="night" type="button" aria-pressed="false" aria-label="Night view: city lights">Night</button>\n'
  '    <div class="hint" id="hint">Click the globe, then scroll to zoom</div>')
html = sub1(html, '<p class="src" id="src"></p>',
  '<p class="src" id="src"></p>\n  <p class="src cr">Imagery: NASA Blue Marble and Black Marble, NASA GIBS · <a href="https://s2maps.eu" target="_blank" rel="noopener">Sentinel-2 cloudless - https://s2maps.eu</a> by <a href="https://eox.at" target="_blank" rel="noopener">EOX IT Services GmbH</a> (Contains modified Copernicus Sentinel data 2016 &amp; 2017) · Place names: Natural Earth, GeoNames</p>\n  <pre class="dbg" id="dbg">starting</pre>')

xcss = r"""
:host{font-family:Jost,"Jost Medium",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
.cd .n small{font-family:inherit}
:host{--ink:#F4EDDF;font-weight:400}
b,strong,th{font-weight:500}
:host{isolation:isolate}
.bk{position:absolute;inset:0;overflow:hidden;z-index:-1;pointer-events:none}
.space{position:absolute}
.stage{background:transparent;isolation:isolate;-webkit-clip-path:inset(0 round 20px);clip-path:inset(0 round 20px)}
@media(max-width:979px){.stage{-webkit-clip-path:none;clip-path:none}}
button,a,input,summary{transition:background-color .15s ease,border-color .15s ease,color .15s ease,box-shadow .15s ease,filter .15s ease}
button:focus-visible,a:focus-visible,input:focus-visible,summary:focus-visible{outline:2px solid var(--gold2);outline-offset:2px}
button:not(:disabled):hover{filter:brightness(1.1)}
.views button:hover,.chips button:hover,.zoom button:hover,.night:hover{border-color:var(--gold2)}
#globe{z-index:1;transition:none;opacity:1;-webkit-mask-image:none;mask-image:none;overflow:hidden}
#globe canvas{position:absolute;left:0;top:0;outline:none;touch-action:none}
.maplibregl-canvas-container{position:absolute;inset:0;touch-action:none}
.maplibregl-marker{position:absolute;top:0;left:0;will-change:transform;pointer-events:none}
.maplibregl-canary{background-color:salmon}
.maplibregl-control-container{display:none}
.still{position:absolute;z-index:2;left:50%;top:50%;transform:translate(-50%,-50%) scale(.965);opacity:0;transition:opacity .4s ease,transform .65s cubic-bezier(.2,.7,.2,1);pointer-events:none;user-select:none;max-width:none}
.still.in{opacity:1;transform:translate(-50%,-50%) scale(1)}
.still.in.out{opacity:0;transition:opacity 1.1s ease}
.stars{position:absolute;opacity:0;transition:opacity 1.4s ease}
.stars.on{opacity:1}
.rim{position:absolute;z-index:3;left:50%;top:50%;transform:translate(-50%,-50%);border-radius:50%;pointer-events:none;opacity:0;transition:opacity 1.2s ease}
.rim.on{opacity:1}
.sun{position:absolute;z-index:3;left:50%;top:50%;transform:translate(-50%,-50%);border-radius:50%;pointer-events:none;display:none}
.sun.on{display:block}
.arcs{position:absolute;z-index:3;inset:0;width:100%;height:100%;pointer-events:none;display:none;overflow:visible;transition:opacity .5s ease}
.arcs .dash,.arcs circle{filter:drop-shadow(0 0 3px rgba(255,214,130,.85)) drop-shadow(0 0 9px rgba(214,170,80,.55))}
.arcs path:first-child{filter:drop-shadow(0 0 2px rgba(201,166,92,.6))}
.hint{position:absolute;left:50%;bottom:66px;transform:translateX(-50%);z-index:7;padding:8px 14px;border-radius:999px;background:rgba(7,28,47,.9);border:1px solid rgba(179,144,76,.5);font-size:13px;color:var(--ink);opacity:0;transition:opacity .6s;pointer-events:none;white-space:nowrap}
.hint.on{opacity:1}
.night{position:absolute;right:10px;top:12px;z-index:6;padding:8px 13px;border-radius:999px;border:1px solid rgba(179,144,76,.55);background:rgba(7,28,47,.92);color:var(--mute);font-size:13px;font-weight:600;cursor:pointer}
.night.on{background:var(--gold);color:var(--navy)}
.night:disabled{opacity:.6;cursor:default}
.dbg{display:none;grid-column:1/-1;margin:0 auto;max-width:760px;font:11px/1.4 ui-monospace,Menlo,monospace;background:rgba(0,0,0,.4);color:#cfe;padding:10px 12px;border-radius:6px;white-space:pre-wrap}
.src.cr{margin-top:-14px;font-size:11px;opacity:.85}
.src.cr a{color:inherit}
.date.home{color:var(--ink);font-size:15px}
.stage.soft #globe,.stage.soft .still{-webkit-mask-image:linear-gradient(to right,transparent 0,#000 7%,#000 93%,transparent 100%),linear-gradient(to bottom,transparent 0,#000 7%,#000 93%,transparent 100%);-webkit-mask-composite:source-in;mask-image:linear-gradient(to right,transparent 0,#000 7%,#000 93%,transparent 100%),linear-gradient(to bottom,transparent 0,#000 7%,#000 93%,transparent 100%);mask-composite:intersect}
@media(min-width:980px){h1{font-size:clamp(40px,4.6vw,68px)}}
h1 span:nth-child(2){font-style:italic;color:var(--gold2)}
.vring{width:0;height:0;position:relative}
.vring i{position:absolute;left:-30px;top:-30px;width:60px;height:60px;border-radius:50%;border:1.5px solid rgba(255,255,255,.9);opacity:0;animation:vring 1.9s ease-out infinite}
.vring i+i{animation-delay:.95s}
@keyframes vring{0%{transform:scale(.18);opacity:.9}100%{transform:scale(1);opacity:0}}
@media(max-width:420px){.night{padding:7px 10px;font-size:12.5px}}
@media(max-width:979px){.night{top:auto;bottom:112px;right:10px}}
@media(prefers-reduced-motion:reduce){.still,.rim,.stars,#globe{transition:none}.vring i{animation:none}}
"""

# ---- interface code ----
a = src.index("var VV=DATA.vv, dest=VV.dest")
b = src.index("\ntry{\n  var el=$('globe')")
ui_a = src[a:b]
# The map engine draws selection outlines and repaints from the interface's colour functions.
o1 = ui_a.index("function outline(){")
o2 = ui_a.index("\n", ui_a.index("function repaint(){"))
ui_a = ui_a[:o1] + "function outline(){}\nfunction repaint(){ if(globe) globe.repaint(); }" + ui_a[o2:]
# United States card: it has no advisory level because it is the home country.
ui_a = sub1(ui_a, "$('c-date').textContent=d.d?('State Department advisory issued '+fmt(d.d)):'';",
  "$('c-date').textContent=d.d?('State Department advisory issued '+fmt(d.d)):'';\n"
  "  var home=!lv&&!d.none&&d.s==='united-states'; chip.style.display=home?'none':''; $('c-date').classList.toggle('home',home); if(home) $('c-date').textContent='Home country. The State Department issues advisories for travel abroad.';")

# Opening motion: the idle turn and the tour's timing are tunable, and touching the globe stops the turn.
ui_a = sub1(ui_a, "globe.pointOfView({lat:d.c[0],lng:d.c[1],altitude:1.3},2300);", "globe.pointOfView({lat:d.c[0],lng:d.c[1],altitude:1.3},FLY);")
ui_a = sub1(ui_a, "    spotT=setTimeout(spotStep,d.k?6500:4300);\n  },2400);", "    spotT=setTimeout(spotStep,d.k?6500:4300);\n  },(globe.lastMs||FLY)+100);")
# The tour's order, dwell times and arc data are the previous globe's, unchanged.
ui_a = sub1(ui_a, "idleT=setTimeout(function(){ if(!selected&&ROOT.activeElement!==$('q')) startSpot(); else nudgeIdle(); },9000); }", "idleT=setTimeout(function(){ if(!selected&&ROOT.activeElement!==$('q')) idleGo(Math.max(0,TOUR*1000)); else nudgeIdle(); },(s||IDLE)*1000); }")
ui_a = sub1(ui_a, "function nudgeIdle(){ clearTimeout(idleT);", "function nudgeIdle(s){ clearTimeout(idleT);")
# After a country card is closed the turn (and the drift back out) starts sooner than after a touch on the globe.
ui_a = sub1(ui_a, "$('sheet').classList.remove('open'); if(globe){ repaint(); globe.ringsData([]); nudgeIdle(); } }", "$('sheet').classList.remove('open'); if(globe){ repaint(); globe.ringsData([]); nudgeIdle(SHUT); } }")
ui_a = sub1(ui_a, "function touched(){ stopSpot(); clearTimeout(idleT);", "function touched(){ stopSpot(); clearTimeout(idleT); if(ENG) ENG.spin(false); nudgeIdle();")

r1 = src.index("  var REG=[[")
r2 = src.index("$('chips').appendChild(b); });", r1) + len("$('chips').appendChild(b); });")
ui_reg = src[r1:r2]
# Europe sits far from the equator, where this engine draws the globe larger; a closer framing keeps the countries readable.
# "Email me these dates": send for real through the vv-email-dates Worker (6 Dec 2026). Wording approved by Robert.
ui_a = sub1(ui_a, "f.textContent=''; var p=elx('p','done'); p.appendChild(elx('b',null,'Mockup: nothing was sent. ')); p.appendChild(document.createTextNode('On the live site your three dates for '+d.n+' would arrive by email.')); f.appendChild(p); });",
  'var MAILURL=CFG.mailUrl||\'https://vv-email-dates.robert-page.workers.dev/dates\', PLANS=CFG.plans||\'#plans\';\n    function show(bold,text,link){ f.textContent=\'\'; var p=elx(\'p\',\'done\'); if(bold) p.appendChild(elx(\'b\',null,bold+\' \')); p.appendChild(document.createTextNode(text)); if(link){ p.appendChild(document.createElement(\'br\')); var a=elx(\'a\',null,\'See membership\'); a.href=link; a.style.cssText=\'display:inline-block;margin-top:8px;color:inherit;font-weight:500;text-decoration:underline\'; a.addEventListener(\'click\',function(ev){ track(\'globe_dates_membership\',{country:d.n}); var t=null; try{ t=document.querySelector(link); }catch(e){} if(!t) t=Array.prototype.filter.call(document.querySelectorAll(\'h2,h3\'),function(h){ return /plan/i.test(h.textContent); })[0]; if(t){ ev.preventDefault(); t.scrollIntoView({behavior:\'smooth\',block:\'start\'}); } }); p.appendChild(a); } f.appendChild(p); }\n    // Signed-in paying members skip the one-country rule. Only on vital-voyager.com, where the sign-in lives.\n    // The token is the visitor\'s own sign-in; the Worker checks it with the membership database. Any failure sends no token.\n    function memberToken(){ try{ if(!/(^|\\.)vital-voyager\\.com$/.test(location.hostname)) return Promise.resolve(null);\n      return fetch(\'/app/api/auth/session\',{credentials:\'include\'}).then(function(r){ return r.ok?r.json():null; }).then(function(s){\n        if(!s||!s.authenticated||!/^(voyager|elite)$/i.test(s.tier||\'\')) return null;\n        var parts=[]; document.cookie.split(\';\').forEach(function(c){ var i=c.indexOf(\'=\'), k=c.slice(0,i).trim(), m=/^sb-[a-z0-9]+-auth-token(?:\\.(\\d+))?$/.exec(k); if(m) parts.push([+(m[1]||0),decodeURIComponent(c.slice(i+1))]); });\n        if(!parts.length) return null; parts.sort(function(a,b){ return a[0]-b[0]; });\n        var v=parts.map(function(x){ return x[1]; }).join(\'\'); if(v.indexOf(\'base64-\')===0){ v=v.slice(7).replace(/-/g,\'+\').replace(/_/g,\'/\'); v=decodeURIComponent(escape(atob(v))); }\n        var j=JSON.parse(v); if(Array.isArray(j)) return j[0]||null; return j.access_token||null; }).catch(function(){ return null; }); }catch(e){ return Promise.resolve(null); } }\n    function fail(){ b.disabled=false; b.textContent=\'Send\'; var e=f.querySelector(\'.err\'); if(!e){ e=elx(\'p\',\'done err\'); e.style.marginTop=\'8px\'; f.appendChild(e); } e.textContent=\'That did not send. Please check the address and try again.\'; }\n    var now=new Date(), td=now.getFullYear()+\'-\'+(\'0\'+(now.getMonth()+1)).slice(-2)+\'-\'+(\'0\'+now.getDate()).slice(-2);\n    b.disabled=true; b.textContent=\'Sending\';\n    memberToken().then(function(tok){ var hd={\'Content-Type\':\'application/json\'}; if(tok) hd.Authorization=\'Bearer \'+tok;\n      return fetch(MAILURL,{method:\'POST\',headers:hd,body:JSON.stringify({email:inp.value,slug:d.s,dep:dep,today:td,updates:cb.checked})}); })\n      .then(function(r){ return r.json().catch(function(){ return {}; }); })\n      .then(function(j){ j=j||{};\n        if(j.ok){ show(\'Sent.\',\'Your dates for \'+d.n+\' are on their way. Check your inbox.\'); return; }\n        if(j.error===\'one_country\'){ var first=dest.filter(function(x){ return x.s===j.slug; })[0]; show(null,"You\'ve already had your free dates email"+(first?\', for \'+first.n:\'\')+\'. Want another destination? Members get all \'+dest.length+\'.\',PLANS); return; }\n        if(j.error===\'resend_limit\'||j.error===\'daily_limit\'){ show(null,"We\'ve already sent these dates. Check your inbox, or try again tomorrow."); return; }\n        fail(); })\n      .catch(fail); });', 'mail form submit')
ui_a = sub1(ui_a, '// "Email me these dates". Mockup only: nothing is sent or stored, and the address never goes into analytics.', '// "Email me these dates": posts to the vv-email-dates Worker; the address never goes into analytics.')
ui_reg = sub1(ui_reg, "['Europe',50,12,0.75]", "['Europe',50,12,0.5]")
ui_reg = sub1(ui_reg, "globe.pointOfView({lat:r[1],lng:r[2],altitude:r[3]},reduce?0:1200);", "if(globe) globe.pointOfView({lat:r[1],lng:r[2],altitude:r[3]},reduce?0:1200);")

c1 = src.index("// Search: country names and well-known places.")
c2 = src.index("\n", src.index("window.__open=function(n)"))
ui_c = src[c1:c2]

def brand(c):
    out = []
    for blk in re.split(r'(\{[^{}]*\})', c):
        if blk.startswith('{') and 'Cormorant' in blk:
            blk = re.sub(r'font-weight:(400|500)\b', 'font-weight:600', blk)
            if 'font-weight' not in blk:
                blk = blk[:-1] + ';font-weight:600}'
        elif blk.startswith('{') and 'font-weight' in blk:
            blk = re.sub(r'font-weight:(600|700|800|bold)\b', 'font-weight:500', blk)
        out.append(blk)
    c = ''.join(out)
    for a, b in (('font-size:11.5px', 'font-size:12px'), ('font-size:12.5px', 'font-size:13px'), ('font-size:15.5px', 'font-size:15px')):
        c = c.replace(a, b)
    return c
css = brand(css)

html = sub1(html, '<div class="hero">', '<div class="bk" aria-hidden="true"><div id="space" class="space"></div><canvas id="stars" class="stars"></canvas></div>\n<div class="hero">')

for name, val in (('/*CSS*/', json.dumps(css)), ('/*XCSS*/', json.dumps(xcss)), ('/*HTML*/', json.dumps(html)), ('/*UI_A*/', ui_a), ('/*UI_REG*/', ui_reg), ('/*UI_C*/', ui_c)):
    must(tpl.count(name) == 1, 'template marker ' + name)
    tpl = tpl.replace(name, val)

open('proto/globe3.js', 'w', encoding='utf-8').write(tpl)
print('proto/globe3.js', len(tpl), 'bytes')
