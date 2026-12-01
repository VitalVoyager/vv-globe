#!/usr/bin/env python3
"""Smooth-load patch for vv-globe.js (30 Nov 2026). Run after build_prod.py; build_prod.py calls it.

What it changes, and nothing else:
1. Images the globe file loads itself (city lights, water glint, clouds) are requested with
   crossOrigin="anonymous". Without it they cannot be used as textures when the page and the
   files are on different sites (any real page), so those three effects silently failed.
2. Every image is decoded before it is handed to the globe, so decoding does not stall a frame.
3. The globe stays hidden until its first image and those three are in place (5 s cap), then
   fades in and starts its fly-in. Before, it faded in while they were still arriving.
4. Every screen starts on the 2K images. Larger screens then swap to the 4K set one image at
   a time after the fly-in. Phones and small tablets stay on 2K as before.
"""
import sys, os
p = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'vv-globe.js')
s = open(p, encoding='utf-8').read()
if 'VVSMOOTH' in s:
    print('already patched'); sys.exit(0)
def rep(old, new):
    global s
    if s.count(old) != 1: sys.exit('patch anchor not found exactly once: ' + old[:60])
    s = s.replace(old, new)
rep("function ASSET(n){ return url('assets',(LITE&&L2K[n])?('2k/'+L2K[n]):n); }",
    "function ASSET(n){ return url('assets',L2K[n]?('2k/'+L2K[n]):n); } function ASSET4(n){ return url('assets',n); } /* VVSMOOTH */")
rep("globe.onGlobeReady(function(){ el.classList.add('ready'); globe.pointOfView({lat:16,lng:-78,altitude:1.75},reduce?0:2600); if(!reduce) idleT=setTimeout(startSpot,4200); });",
    "var gReady=false, texLeft=3, late=false, started=false;\n"
    "  function go(){ if(started) return; started=true; var f=0; (function wait(){ if(++f<4){ requestAnimationFrame(wait); return; }\n"
    "    el.classList.add('ready'); globe.pointOfView({lat:16,lng:-78,altitude:1.75},reduce?0:2600); if(!reduce) idleT=setTimeout(startSpot,4200); if(!LITE) setTimeout(upgrade,reduce?1500:3000); })(); }\n"
    "  function maybe(){ if(gReady&&(texLeft<=0||late)) go(); }\n"
    "  function texDone(){ texLeft--; maybe(); }\n"
    "  globe.onGlobeReady(function(){ gReady=true; setTimeout(function(){ late=true; maybe(); },5000); maybe(); });\n"
    "  function load(u,cb){ var im=new Image(); im.crossOrigin='anonymous'; im.onload=function(){ var ok=function(){ cb(im); }; if(im.decode) im.decode().then(ok,ok); else ok(); }; im.onerror=function(){ cb(null); }; im.src=u; }\n"
    "  function upgrade(){ var names=['earth.jpg','earth-night.jpg','earth-water.png','earth-topology.png','clouds.jpg','night-sky.png'], i=0, seen=[];\n"
    "    function swap(n,im){ var from=new URL(ASSET(n),location.href).href; seen.length=0; globe.scene().traverse(function(o){ var ms=o.material; if(!ms) return; (Array.isArray(ms)?ms:[ms]).forEach(function(m){ ['map','emissiveMap','specularMap','bumpMap','alphaMap'].forEach(function(k){ var t=m[k]; if(t&&t.image&&t.image.src===from&&seen.indexOf(t)<0){ seen.push(t); t.dispose(); t.image=im; t.needsUpdate=true; } }); }); }); }\n"
    "    function next(){ if(i>=names.length) return; var n=names[i++]; if(ASSET4(n)===ASSET(n)){ next(); return; }\n"
    "      load(ASSET4(n),function(im){ var run=function(){ try{ if(im) swap(n,im); }catch(e){} setTimeout(next,500); }; if(window.requestIdleCallback) requestIdleCallback(run,{timeout:1500}); else setTimeout(run,50); }); }\n"
    "    next(); }")
rep("function tex(url,cb){ var im=new Image(); im.onload=function(){ var n=0, w=setInterval(function(){ if(mat.map){ clearInterval(w); try{ var t=new mat.map.constructor(im); t.needsUpdate=true; cb(t); mat.needsUpdate=true; }catch(e){} } else if(++n>150) clearInterval(w); },100); }; im.src=url; }",
    "function tex(url,cb){ load(url,function(im){ if(!im){ texDone(); return; } var n=0, w=setInterval(function(){ if(mat.map){ clearInterval(w); try{ var t=new mat.map.constructor(im); t.needsUpdate=true; cb(t); mat.needsUpdate=true; }catch(e){} texDone(); } else if(++n>150){ clearInterval(w); texDone(); } },100); }); }")
open(p, 'w', encoding='utf-8').write(s)
print('patched', p)
