/* Vital Voyager globe prototype, round 4 (MapLibre GL JS, tiled imagery). Test page only.
   Mounts into <div id="vv-globe2">. Config: window.VV_GLOBE2 = { base: "<folder holding data/ and proto/>" }.
   Far view: our own tiles cut from NASA Blue Marble, plus a faint cloud layer (both bundled in proto/tiles).
   Middle view: NASA Blue Marble from NASA GIBS. Close view: Sentinel-2 cloudless 2016 by EOX (2016 layer only).
   Place names: Natural Earth (public domain) and GeoNames (CC BY 4.0), drawn in Jost from bundled font files. No hosted label service. */
(function(){
var CFG=window.VV_GLOBE2||{}, HOST=document.getElementById(CFG.mount||'vv-globe2'); if(!HOST||HOST.__g2) return; HOST.__g2=1;
var T0=performance.now(), Q=new URLSearchParams(location.search), DEBUG=Q.has('debug'), STILL=Q.has('still');
function num(k,d){ return Q.has(k)&&!isNaN(+Q.get(k))?+Q.get(k):(CFG[k]!=null?CFG[k]:d); }
var BASE=(CFG.base||'').replace(/\/?$/,'/'), DATA=CFG.data||(BASE+'data/destinations.json'), HI=CFG.hi||(BASE+'data/hi.json'), PLACES=CFG.places||(BASE+'proto/places.json'), TOWNS=CFG.towns||(BASE+'proto/towns/');
var LIB=CFG.lib||'https://cdn.jsdelivr.net/npm/maplibre-gl@6.20.0/dist/maplibre-gl.mjs';
var LIBCSS=CFG.libCss||'https://cdn.jsdelivr.net/npm/maplibre-gl@6.20.0/dist/maplibre-gl.css';
var FAR=CFG.far||(BASE+'proto/tiles/far/{z}/{x}/{y}.webp'), CLOUDS=CFG.cloudTiles||(BASE+'proto/tiles/clouds/{z}/{x}/{y}.webp'), FONTS=CFG.fonts||(BASE+'proto/fonts/');
// Outside tile services, tried in order; the first whose top tile loads is used. Only the 2016 Sentinel-2 cloudless layer is listed.
var BM=CFG.bm||[
  'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg',
  'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/2004-08-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg',
  'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_NextGeneration/default/2004-08-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg'];
var S2=CFG.s2||[
  'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg',
  'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2016_3857/default/g/{z}/{y}/{x}.jpg'];
// Tunables. Each can be overridden in the page address for tuning by eye, e.g. ?s2in=7.2&s2s=-0.2&clouds=0.4
var MAXZ=num('maxz',12), S2IN=num('s2in',5.0), FAROUT=num('farout',3.5), HD=Q.has('hd');
var CLOUD=num('clouds',0.5), RIM=num('rim',0.30), GLOW=num('glow',0.30);
var GR={bm:{c:num('bmc',0.08),s:num('bms',0.04),b:num('bmb',0.95)}, s2:{c:num('s2c',0.06),s:num('s2s',-0.12),b:num('s2b',0.96)}};
var START={lng:-78,lat:16}, KD=CFG.kd||131.7;   // KD: globe diameter in CSS px at zoom 0 (measured)
var LV={1:['Level 1: Exercise Normal Precautions','#7FB7E6'],2:['Level 2: Exercise Increased Caution','#F2C94C'],3:['Level 3: Reconsider Travel','#F2994A'],4:['Level 4: Do Not Travel','#E0524D']};
var MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
var PERF=window.__g2={t:{},long:[],tiles:{far:0,clouds:0,bm:0,s2:0},src:{},err:[]};
function fmt(d){ if(!d) return ''; var p=d.split('-'); return (+p[2])+' '+MON[+p[1]-1]+' '+p[0]; }
function el(t,c,x){ var e=document.createElement(t); if(c) e.className=c; if(x!=null) e.textContent=x; return e; }

var UR1='U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
var UR2='U+0100-02AF,U+0304,U+0308,U+0329,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20CF,U+2113,U+2C60-2C7F,U+A720-A7FF';
function ff(name,w,file,ur){ return '@font-face{font-family:"'+name+'";font-weight:'+w+';font-display:swap;src:url('+FONTS+file+') format("woff2");unicode-range:'+ur+'}\n'; }
var css=ff('Jost Medium',500,'jost-latin-500-normal.woff2',UR1)+ff('Jost Medium',500,'jost-latin-ext-500-normal.woff2',UR2)+ff('Jost Semibold',600,'jost-latin-600-normal.woff2',UR1)+ff('Jost Semibold',600,'jost-latin-ext-600-normal.woff2',UR2)+`
.g2w{background:#071C2F}
.g2{position:relative;max-width:1320px;margin:0 auto;color:#F4EDDF;font-family:Jost,"Jost Medium",-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;display:grid;grid-template-columns:minmax(360px,5fr) 7fr;gap:40px;align-items:center;padding:28px 32px 0;box-sizing:border-box}
.g2 *{box-sizing:border-box}
.g2-intro{min-width:0}
.g2-eb{font-size:14px;font-weight:500;letter-spacing:.18em;text-transform:uppercase;color:#B3904C}
.g2-h{font-family:"Cormorant Garamond",Georgia,serif;font-weight:600;font-size:clamp(40px,4.2vw,62px);line-height:1.05;margin:14px 0;color:#F4EDDF}
.g2-h span{display:block}
.g2-sub{color:#9FB0C0;font-size:16px;line-height:1.45;margin:0 0 20px;max-width:32em}
.g2-search{position:relative;max-width:460px}
.g2-search input{width:100%;font:inherit;font-size:17px;padding:14px 18px;border-radius:999px;border:1px solid rgba(179,144,76,.7);background:#0C2740;color:#F4EDDF;outline:none}
.g2-search input:focus{border-color:#B3904C;box-shadow:0 0 0 3px rgba(179,144,76,.25)}
.g2-search input::placeholder{color:#9FB0C0}
.g2-res{position:absolute;left:0;right:0;top:calc(100% + 6px);background:#0C2740;border:1px solid rgba(179,144,76,.5);border-radius:14px;max-height:300px;overflow:auto;z-index:30;display:none;box-shadow:0 18px 40px rgba(0,0,0,.45)}
.g2-res button{display:flex;justify-content:space-between;gap:10px;width:100%;text-align:left;background:none;border:0;border-top:1px solid rgba(255,255,255,.06);color:#F4EDDF;font:inherit;font-size:16px;padding:11px 16px;cursor:pointer}
.g2-res button:hover,.g2-res button:focus{background:rgba(179,144,76,.14);outline:none}
.g2-res button span{color:#9FB0C0;font-size:13px;white-space:nowrap}
.g2-stage{position:relative;height:min(82vh,780px);min-height:420px;border-radius:20px;overflow:hidden;background:#071C2F;isolation:isolate}
.g2-still{position:absolute;z-index:1;left:50%;top:50%;transform:translate(-50%,-50%) scale(.965);opacity:0;transition:opacity .5s ease,transform 1.1s cubic-bezier(.2,.7,.2,1);pointer-events:none;user-select:none;max-width:none}
.g2-still.in{opacity:1;transform:translate(-50%,-50%) scale(1)}
.g2-map{position:absolute!important;z-index:2;inset:0;width:100%;height:100%;opacity:0;transition:opacity .7s ease}
.g2-map.on{opacity:1}
.g2-map .maplibregl-canvas{outline:none}
.g2-rim{position:absolute;z-index:3;left:50%;top:50%;transform:translate(-50%,-50%);border-radius:50%;pointer-events:none;opacity:0;transition:opacity 1.2s ease;background:radial-gradient(circle closest-side,rgba(3,11,20,0) 62%,rgba(3,11,20,${(RIM*0.45).toFixed(3)}) 80%,rgba(3,11,20,${RIM}) 87.6%,rgba(120,168,255,${GLOW}) 89.4%,rgba(120,168,255,${(GLOW*0.33).toFixed(3)}) 94%,rgba(120,168,255,0) 100%)}
.g2-rim.on{opacity:1}
.g2-stars{position:absolute;z-index:3;inset:0;width:100%;height:100%;pointer-events:none;opacity:0;transition:opacity 1.4s ease}
.g2-stars.on{opacity:1}
.g2-key{position:absolute;left:12px;top:12px;z-index:5;display:flex;align-items:center;gap:10px;padding:7px 12px;border-radius:999px;background:rgba(7,28,47,.82);border:1px solid rgba(179,144,76,.35);font-size:12px;color:#9FB0C0;opacity:0;transition:opacity .8s;backdrop-filter:blur(6px)}
.g2-key.on{opacity:1}
.g2-key b{font-weight:500;color:#F4EDDF}
.g2-key i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:4px}
.g2-zoom{position:absolute;right:12px;bottom:34px;z-index:5;display:flex;flex-direction:column;gap:6px}
.g2-zoom button{width:44px;height:44px;border-radius:50%;border:1px solid #B3904C;background:rgba(7,28,47,.85);color:#F4EDDF;font-size:24px;line-height:1;cursor:pointer}
.g2-card{position:absolute;left:12px;bottom:34px;z-index:6;width:min(360px,calc(100% - 78px));padding:14px 44px 14px 16px;border:1px solid #B3904C;border-radius:14px;background:rgba(7,28,47,.94);opacity:0;transform:translateY(8px);pointer-events:none;transition:opacity .3s,transform .3s}
.g2-card.on{opacity:1;transform:none;pointer-events:auto}
.g2-card h3{font-family:"Cormorant Garamond",Georgia,serif;font-weight:600;font-size:28px;line-height:1.1;margin:0 0 8px;color:#F4EDDF}
.g2-chip{display:inline-block;font-size:13px;font-weight:500;padding:5px 10px;border-radius:999px;color:#071C2F}
.g2-date{color:#9FB0C0;font-size:13px;margin-top:8px}
.g2-x{position:absolute;top:6px;right:6px;width:36px;height:36px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:none;color:#F4EDDF;font-size:18px;cursor:pointer}
.g2-credit{position:absolute;left:12px;right:12px;bottom:6px;z-index:4;font-size:10.5px;line-height:1.3;color:rgba(214,222,230,.9);text-shadow:0 0 3px #04121f,0 0 3px #04121f;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.g2-credit a{color:inherit}
.g2-hint{position:absolute;left:50%;bottom:44px;transform:translateX(-50%);z-index:7;padding:8px 14px;border-radius:999px;background:rgba(7,28,47,.9);border:1px solid rgba(179,144,76,.5);font-size:13px;color:#F4EDDF;opacity:0;transition:opacity .6s;pointer-events:none;white-space:nowrap}
.g2-hint.on{opacity:1}
.g2-dbg{position:absolute;right:12px;top:12px;z-index:9;max-width:330px;font:11px/1.35 ui-monospace,Menlo,monospace;background:rgba(0,0,0,.66);color:#cfe;padding:8px;border-radius:6px;white-space:pre-wrap;pointer-events:none}
@media (max-width:979px){
 .g2{display:block;padding:0 20px}
 .g2-eb{font-size:11px;letter-spacing:.13em;text-align:center;display:block;margin-top:22px}
 .g2-h{font-size:clamp(34px,7vw,58px);text-align:center;margin:8px 0 10px}
 .g2-h span{display:inline}
 .g2-sub{text-align:center;margin:0 auto 14px}
 .g2-search{margin:0 auto 12px}
 .g2-stage{height:min(100vw,68vh);max-height:780px;min-height:320px;margin:0 -20px;border-radius:0}
 .g2-credit{position:static;white-space:normal;margin:8px 0 0;text-shadow:none;color:rgba(159,176,192,.9)}
 .g2-card{bottom:12px}.g2-zoom{bottom:12px}.g2-hint{bottom:16px}
}
@media (prefers-reduced-motion:reduce){.g2-still,.g2-map,.g2-card,.g2-rim{transition:none}}
`;
var st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);
var lk=document.createElement('link'); lk.rel='stylesheet'; lk.href=LIBCSS; document.head.appendChild(lk);

var wrap=el('div','g2w'), root=el('section','g2'), intro=el('div','g2-intro'), stage=el('div','g2-stage');
intro.appendChild(el('span','g2-eb','Physician-founded travel health platform'));
var h1=el('h1','g2-h'); ['Explore the World.','Stay Safe.','Go Prepared.'].forEach(function(t,i){ if(i) h1.appendChild(document.createTextNode(' ')); h1.appendChild(el('span',null,t)); }); intro.appendChild(h1);
intro.appendChild(el('p','g2-sub','Search a place or tap a country for its U.S. travel advisory level.'));
var sb=el('div','g2-search'), q=el('input'), res=el('div','g2-res'); q.type='search'; q.placeholder='Where are you going?'; q.autocomplete='off'; q.setAttribute('aria-label','Search destinations');
sb.appendChild(q); sb.appendChild(res); intro.appendChild(sb);
var still=new Image(), mapEl=el('div','g2-map'), rim=el('div','g2-rim'), key=el('div','g2-key'), zoom=el('div','g2-zoom'), card=el('aside','g2-card'), credit=el('div','g2-credit'), hint=el('div','g2-hint','Click the globe, then scroll to zoom');
still.className='g2-still'; still.alt=''; still.decoding='async';
var zin=el('button',null,'+'), zout=el('button',null,'−'); zin.type=zout.type='button'; zin.setAttribute('aria-label','Zoom in'); zout.setAttribute('aria-label','Zoom out'); zoom.appendChild(zin); zoom.appendChild(zout);
key.appendChild(el('b',null,'Advisory level')); [1,2,3,4].forEach(function(n){ var s=el('span'), i=el('i'); i.style.background=LV[n][1]; s.appendChild(i); s.appendChild(document.createTextNode(String(n))); key.appendChild(s); });
var cx=el('button','g2-x','×'), ch=el('h3'), cc=el('span','g2-chip'), cd=el('div','g2-date'); cx.type='button'; cx.setAttribute('aria-label','Close'); card.setAttribute('aria-live','polite');
card.appendChild(cx); card.appendChild(ch); card.appendChild(cc); card.appendChild(cd);
credit.innerHTML='Imagery: NASA Blue Marble, NASA GIBS · <a href="https://s2maps.eu" target="_blank" rel="noopener">Sentinel-2 cloudless - https://s2maps.eu</a> by <a href="https://eox.at" target="_blank" rel="noopener">EOX IT Services GmbH</a> (Contains modified Copernicus Sentinel data 2016 &amp; 2017) · Place names: Natural Earth, GeoNames';
var stars=el('canvas','g2-stars'); stars.setAttribute('aria-hidden','true');
[still,mapEl,stars,rim,key,zoom,card,hint].forEach(function(e){ stage.appendChild(e); });
root.appendChild(intro); root.appendChild(stage); wrap.appendChild(root);
HOST.textContent=''; HOST.appendChild(wrap);
var phone=window.innerWidth<980; (phone?root:stage).appendChild(credit);
var dbg=null; if(DEBUG){ dbg=el('div','g2-dbg','starting'); stage.appendChild(dbg); }
if(STILL){ intro.style.visibility='hidden'; zoom.style.display=key.style.display=credit.style.display=rim.style.display='none'; }

// Size: the globe fills about 84% of the smaller side of its panel, the same as the current homepage globe.
var W=stage.clientWidth, H=stage.clientHeight, D=CFG.diameter||Math.round(Math.min(W,H)*0.84), Z0=Math.log2(D/KD);
var small=D*(window.devicePixelRatio||1)<=900;
still.style.width=still.style.height=(D*1.25)+'px';
// Stars: fine, sparse and still. They sit above the globe picture but are masked out over the disc and its glow, so none is ever drawn on the globe.
function starMask(d){ var r=d/0.885/2*0.972, m='radial-gradient(circle '+(r+26).toFixed(1)+'px at 50% 50%,transparent '+r.toFixed(1)+'px,#000 '+(r+26).toFixed(1)+'px)'; stars.style.webkitMaskImage=m; stars.style.maskImage=m; stars.style.visibility=d>Math.hypot(W,H)?'hidden':'visible'; }
function drawStars(){ if(STILL||num('stars',1)<=0) return; var dpr=Math.min(2,window.devicePixelRatio||1), w=stage.clientWidth, h=stage.clientHeight; stars.width=Math.round(w*dpr); stars.height=Math.round(h*dpr);
  var g=stars.getContext('2d'), seed=20261201, n=Math.round(w*h/2600*num('stars',1)); function rnd(){ seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; }
  g.scale(dpr,dpr); for(var i=0;i<n;i++){ var x=rnd()*w, y=rnd()*h, m=rnd(), big=m>0.94, r=big?0.9+rnd()*0.4:0.4+rnd()*0.4, a=big?0.7+rnd()*0.25:0.25+rnd()*0.4, t=rnd();
    g.fillStyle=t<0.15?'rgba(212,185,124,'+a+')':t<0.4?'rgba(190,212,255,'+a+')':'rgba(244,241,234,'+a+')'; g.beginPath(); g.arc(x,y,r,0,6.2832); g.fill();
    if(big){ g.fillStyle='rgba(200,218,255,'+(a*0.14).toFixed(3)+')'; g.beginPath(); g.arc(x,y,r*2.6,0,6.2832); g.fill(); } }
  stars.classList.add('on'); }
function rimSize(d){ var s=d/0.885; rim.style.width=rim.style.height=s+'px'; rim.style.visibility=d>Math.min(W,H)*1.7?'hidden':'visible'; starMask(d); }
rimSize(D); drawStars(); if(!STILL) requestAnimationFrame(function(){ rim.classList.add('on'); });
still.onload=function(){ PERF.t.still=Math.round(performance.now()-T0); requestAnimationFrame(function(){ still.classList.add('in'); }); };
if(!STILL) still.src=CFG.still||(BASE+'proto/'+(small?'still-1000.webp':'still-2000.webp'));
var stillAt=performance.now();

function probe(list,cb){ var i=0; (function next(){ if(i>=list.length){ cb(null); return; } var u=list[i++], im=new Image(), done=false;
  var to=setTimeout(function(){ if(!done){ done=true; next(); } },4000);
  im.crossOrigin='anonymous'; im.onload=function(){ if(done) return; done=true; clearTimeout(to); cb(u); }; im.onerror=function(){ if(done) return; done=true; clearTimeout(to); next(); };
  im.src=u.replace('{z}','0').replace('{y}','0').replace('{x}','0'); })(); }
function getJSON(u){ return fetch(u).then(function(r){ if(!r.ok) throw new Error(u+' '+r.status); return r.json(); }); }
// Shapes that cross the 180-degree line are made continuous in longitude so they draw correctly.
function unwrap(g){ function ring(r){ var off=0, prev=null, out=r.map(function(p){ var x=p[0]; if(prev!=null){ if(x-prev>180) off-=360; else if(x-prev<-180) off+=360; } prev=x; return [x+off,p[1]]; }); var mn=Infinity; out.forEach(function(p){ if(p[0]<mn) mn=p[0]; }); if(mn<-180) out.forEach(function(p){ p[0]+=360; }); return out; }
  if(!g) return g; if(g.type==='Polygon') return {type:g.type,coordinates:g.coordinates.map(ring)}; if(g.type==='MultiPolygon') return {type:g.type,coordinates:g.coordinates.map(function(p){ return p.map(ring); })}; return g; }
// Waits until the page has drawn a few quick frames in a row, so nothing visible starts during a busy moment.
function quiet(cb,max){ var ok=0, t=performance.now(), t0=t; (function f(now){ var d=now-t; t=now; ok=d<24?ok+1:0; if(ok>=3||now-t0>(max||1500)) cb(); else requestAnimationFrame(f); })(t); }

var VV=null, dest=[], byId={}, bySlug={};
var fontsReady=(document.fonts&&document.fonts.load)?Promise.all([document.fonts.load('500 16px "Jost Medium"'),document.fonts.load('600 16px "Jost Semibold"')]).catch(function(){}):Promise.resolve();
var fontsSoon=Promise.race([fontsReady,new Promise(function(r){ setTimeout(r,800); })]);
// Which outside tile addresses work is remembered for a week, so only the first visit has to test them.
var SRC=null; try{ var cs=JSON.parse(localStorage.getItem('g2src')||'null'); if(cs&&Date.now()-cs.t<6048e5&&(cs.bm||cs.s2)&&!Q.has('reprobe')) SRC=cs; }catch(e){}
var pOut=(CFG.bm||CFG.s2)?null:SRC; pOut=pOut?Promise.resolve(pOut):Promise.all([new Promise(function(r){ probe(BM,r); }),new Promise(function(r){ probe(S2,r); })]).then(function(a){ var o={bm:a[0],s2:a[1],t:Date.now()}; try{ if(o.bm||o.s2) localStorage.setItem('g2src',JSON.stringify(o)); }catch(e){} return o; });
var pLib=import(/* webpackIgnore: true */ LIB);
var pData=getJSON(DATA).then(function(v){ VV=v; dest=v.dest; dest.forEach(function(d){ if(d.id) byId[d.id]=d; bySlug[d.s]=d; }); PERF.t.data=Math.round(performance.now()-T0); return v; });
pData.catch(function(e){ PERF.err.push(String(e)); });
pLib.then(function(m){ start(m.default||m); }).catch(function(e){ PERF.err.push(String(e)); if(dbg) dbg.textContent='failed: '+e; });

function start(ml){
  PERF.t.libs=Math.round(performance.now()-T0);
  var bmUrl=null, s2Url=null;
  var TS=HD?128:256;   // outside tiles are drawn at their standard size to keep the number of requests down (?hd doubles the detail and quadruples the requests)
  var bmIn=FAROUT, farOp=1;
  // Far view: one fixed level of our own tiles over the whole disc, so it is evenly sharp everywhere.
  var sources={far:{type:'raster',tiles:[FAR],tileSize:128,minzoom:0,maxzoom:3}}, layers=[{id:'far',type:'raster',source:'far',paint:{'raster-fade-duration':0,'raster-opacity':1}}];
  if(CLOUD>0){ sources.cl={type:'raster',tiles:[CLOUDS],tileSize:128,minzoom:0,maxzoom:2};
    layers.push({id:'cl',type:'raster',source:'cl',maxzoom:4.3,paint:{'raster-fade-duration':0,'raster-opacity':['interpolate',['linear'],['zoom'],2.6,CLOUD,4.2,0]}}); }
  var maxZ=4.5, minZ=Math.max(0.3,Z0-0.5);
  // The outside imagery (NASA GIBS, then Sentinel-2) is added once we know which addresses answer. Nothing at the first view needs it.
  function addOutside(o){ if(STILL||!o) return; bmUrl=o.bm||null; s2Url=o.s2||null; PERF.src={bm:bmUrl,s2:s2Url}; if(!bmUrl&&!s2Url) return;
    var before=map.getLayer('cl')?'cl':(map.getLayer('c-fill')?'c-fill':undefined), bmOut=s2Url?S2IN+1.05:24;
    if(bmUrl){ map.addSource('bm',{type:'raster',tiles:[bmUrl],tileSize:TS,maxzoom:8});
      map.addLayer({id:'bm',type:'raster',source:'bm',minzoom:bmIn-0.3,maxzoom:bmOut,paint:{'raster-fade-duration':200,'raster-opacity':['interpolate',['linear'],['zoom'],bmIn,0,bmIn+0.6,1],'raster-contrast':GR.bm.c,'raster-saturation':GR.bm.s,'raster-brightness-max':GR.bm.b}},before); }
    if(s2Url){ var s2a=bmUrl?S2IN:bmIn; map.addSource('s2',{type:'raster',tiles:[s2Url],tileSize:TS,maxzoom:14});
      map.addLayer({id:'s2',type:'raster',source:'s2',minzoom:s2a-0.3,paint:{'raster-fade-duration':200,'raster-opacity':['interpolate',['linear'],['zoom'],s2a,0,s2a+(bmUrl?1:0.6),1],'raster-contrast':GR.s2.c,'raster-saturation':GR.s2.s,'raster-brightness-max':GR.s2.b}},before); }
    farOp=['interpolate',['linear'],['zoom'],bmIn,1,bmIn+0.6,0]; if(!flying) map.setPaintProperty('far','raster-opacity',farOp);
    maxZ=s2Url?MAXZ:7; map.setMaxZoom(maxZ); }
  function count(u){ var t=PERF.tiles; if(u.indexOf('/tiles/far/')>0) t.far++; else if(u.indexOf('/tiles/clouds/')>0) t.clouds++; else if(bmUrl&&u.indexOf(bmUrl.split('{z}')[0])===0) t.bm++; else if(s2Url&&u.indexOf(s2Url.split('{z}')[0])===0) t.s2++; }
  var map=new ml.Map({container:mapEl,attributionControl:false,center:[START.lng,START.lat],zoom:Z0,minZoom:minZ,maxZoom:maxZ,
    dragRotate:false,pitchWithRotate:false,touchPitch:false,renderWorldCopies:false,canvasContextAttributes:{antialias:true},
    transformRequest:function(u){ count(u); return {url:u}; },
    style:{version:8,projection:{type:'globe'},sources:sources,layers:layers}});
  pOut.then(function(o){ if(map.loaded()) addOutside(o); else map.once('load',function(){ addOutside(o); }); });
  window.__g2map=map; if(map.touchZoomRotate) map.touchZoomRotate.disableRotation(); if(map.keyboard&&map.keyboard.disableRotation) map.keyboard.disableRotation();
  map.on('error',function(e){ var m=String(e&&e.error&&e.error.message||e); if(PERF.err.length<20&&PERF.err.indexOf(m)<0) PERF.err.push(m); });

  // Frame timing for the first 12 seconds, counted from the globe's first frame.
  var lastF=performance.now(); (function tick(now){ var d=now-lastF; lastF=now; if(now-T0<12000){ if(d>50&&PERF.t.first) PERF.long.push([Math.round(now-T0),Math.round(d)]); requestAnimationFrame(tick); } })(lastF);

  // Wheel: the same rule as the current homepage globe. The wheel zooms only after the globe has been clicked, so it never
  // traps page scrolling. Trackpad pinch (which arrives as ctrl+wheel) and touch pinch always zoom.
  var armed=false, hintT=null;
  var hinted=false; try{ hinted=!!sessionStorage.getItem('g2hint'); }catch(e){}
  mapEl.addEventListener('wheel',function(ev){ if(!armed&&!ev.ctrlKey){ ev.stopPropagation(); if(!hinted){ hinted=true; try{ sessionStorage.setItem('g2hint','1'); }catch(e){} hint.classList.add('on'); clearTimeout(hintT); hintT=setTimeout(function(){ hint.classList.remove('on'); },3000); } } else stopSpin(); },true);
  stage.addEventListener('pointerdown',function(ev){ if(ev.pointerType==='mouse'){ armed=true; hint.classList.remove('on'); } },true);
  stage.addEventListener('mouseleave',function(){ armed=false; });

  var spinning=false, touched=false, sel=null, flying=false, hiState=0, plState=0;
  function stopSpin(){ touched=true; spinning=false; }
  ['mousedown','touchstart','keydown'].forEach(function(ev){ stage.addEventListener(ev,stopSpin,{passive:true,capture:true}); });
  q.addEventListener('focus',stopSpin);
  function spin(){ if(reduce||touched||STILL) return; spinning=true; var t=performance.now(); (function step(now){ if(!spinning) return; var c=map.getCenter(), dt=Math.min(100,now-t); t=now; map.jumpTo({center:[c.lng+dt*0.0022,c.lat]}); requestAnimationFrame(step); })(t); }

  PERF.state=function(){ return {flying:flying,sel:sel&&sel.n,touched:touched,spinning:spinning,armed:armed,places:plState,hi:hiState}; };
  var HALO='rgba(4,18,31,0.92)';
  function addData(){
    var feats=VV.feats.map(function(f){ var d=byId[f.id]; return {type:'Feature',geometry:unwrap(f.geometry),properties:{fid:f.id,l:d&&d.l||0,has:d?1:0}}; });
    var lvop=['match',['get','l'],1,0.20,2,0.34,3,0.50,4,0.60,0.22];
    map.addSource('c',{type:'geojson',data:{type:'FeatureCollection',features:feats}});
    map.addLayer({id:'c-fill',type:'fill',source:'c',filter:['==',['get','has'],1],paint:{'fill-color':['match',['get','l'],1,LV[1][1],2,LV[2][1],3,LV[3][1],4,LV[4][1],'#D4B97C'],
      'fill-opacity':['interpolate',['linear'],['zoom'],2,lvop,7,['*',0.55,lvop],10.5,['*',0.22,lvop]]}});
    map.addLayer({id:'c-line',type:'line',source:'c',paint:{'line-color':'rgba(212,185,124,0.55)','line-width':['interpolate',['linear'],['zoom'],1,0.5,8,1.2]}});
    map.addLayer({id:'c-sel',type:'line',source:'c',filter:['==',['get','fid'],''],paint:{'line-color':'#FFFFFF','line-width':1.6}});
    var pts=dest.filter(function(d){ return d.c; }).slice().sort(function(a,b){ return (b.ar||0)-(a.ar||0); });
    var pf=pts.map(function(d,i){ var o=OCEAN.indexOf(d.s); return {type:'Feature',geometry:{type:'Point',coordinates:[d.c[1],d.c[0]]},properties:{s:d.s,n:d.n,l:d.l||0,rank:i,poly:d.poly?1:0,oc:o<0?-1:o+2,tiny:(d.ar||0)<0.001?1:0}}; });
    map.addSource('ox',{type:'geojson',data:{type:'FeatureCollection',features:OCEANX.map(function(r,i){ return {type:'Feature',geometry:{type:'Point',coordinates:[r[2],r[1]]},properties:{n:r[0],oc:i===0?0:10+i}}; })}});
    map.addSource('p',{type:'geojson',data:{type:'FeatureCollection',features:pf}});
    map.addSource('st',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
    map.addSource('ct',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
    map.addSource('tw',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
    map.addLayer({id:'p-dot',type:'circle',source:'p',filter:['==',['get','poly'],0],minzoom:1.6,paint:{'circle-radius':['interpolate',['linear'],['zoom'],2,2.5,6,5],'circle-color':['match',['get','l'],1,LV[1][1],2,LV[2][1],3,LV[3][1],4,LV[4][1],'#D4B97C'],'circle-stroke-color':'#071C2F','circle-stroke-width':1}});
    // States and provinces, then cities, then countries: layers higher in this list win when names would overlap.
    map.addLayer({id:'st-n',type:'symbol',source:'st',minzoom:3.2,filter:['<=',['get','z'],['zoom']],
      layout:{'text-field':['get','n'],'text-font':['Jost Medium'],'text-transform':'uppercase','text-letter-spacing':0.12,'text-size':['interpolate',['linear'],['zoom'],3.5,10,8,13,11,15],'text-padding':6,'symbol-sort-key':['get','z'],'text-max-width':7},
      paint:{'text-color':'rgba(244,237,223,0.86)','text-halo-color':HALO,'text-halo-width':1.3,'text-halo-blur':0.6}});
    map.addLayer({id:'tw-dot',type:'circle',source:'tw',minzoom:5.8,filter:['all',['==',['get','d'],1],['<=',['get','z'],['zoom']]],paint:{'circle-radius':['interpolate',['linear'],['zoom'],6,1.5,10,2.8],'circle-color':'#F4EDDF','circle-stroke-color':'#04121f','circle-stroke-width':1}});
    map.addLayer({id:'tw-n',type:'symbol',source:'tw',minzoom:5.8,filter:['<=',['get','z'],['zoom']],
      layout:{'text-field':['get','n'],'text-font':['Jost Medium'],'text-size':['interpolate',['linear'],['zoom'],6,11,10,13.5],'text-variable-anchor':['left','right','top','bottom'],'text-radial-offset':['case',['==',['get','d'],1],0.5,0],'text-justify':'auto','text-padding':5,'symbol-sort-key':['get','k'],'text-max-width':8},
      paint:{'text-color':'rgba(255,255,255,0.94)','text-halo-color':HALO,'text-halo-width':1.3,'text-halo-blur':0.6}});
    map.addLayer({id:'ct-dot',type:'circle',source:'ct',minzoom:3.2,filter:['<=',['get','z'],['zoom']],paint:{'circle-radius':['interpolate',['linear'],['zoom'],4,1.8,9,3.2],'circle-color':'#F4EDDF','circle-stroke-color':'#04121f','circle-stroke-width':1}});
    map.addLayer({id:'ct-n',type:'symbol',source:'ct',minzoom:3.2,filter:['<=',['get','z'],['zoom']],
      layout:{'text-field':['get','n'],'text-font':['Jost Medium'],'text-size':['interpolate',['linear'],['zoom'],3.5,11.5,9,14],'text-variable-anchor':['left','right','top','bottom'],'text-radial-offset':0.5,'text-justify':'auto','text-padding':4,'symbol-sort-key':['get','t'],'text-max-width':8},
      paint:{'text-color':'#FFFFFF','text-halo-color':HALO,'text-halo-width':1.3,'text-halo-blur':0.6}});
    var LVC=['match',['get','l'],1,LV[1][1],2,LV[2][1],3,LV[3][1],4,LV[4][1],'#D4B97C'];
    map.addLayer({id:'oc-dot',type:'circle',source:'p',maxzoom:1.6,filter:['all',['>=',['get','oc'],0],['==',['get','poly'],0]],paint:{'circle-radius':2.2,'circle-color':LVC,'circle-stroke-color':'#071C2F','circle-stroke-width':1}});
    map.addLayer({id:'oc-dot2',type:'circle',source:'p',maxzoom:4.1,filter:['all',['>=',['get','oc'],0],['==',['get','poly'],1],['==',['get','tiny'],1]],paint:{'circle-radius':['interpolate',['linear'],['zoom'],1,2.2,4,3],'circle-color':LVC,'circle-stroke-color':'#071C2F','circle-stroke-width':1}});
    map.addLayer({id:'ox-dot',type:'circle',source:'ox',maxzoom:5.2,paint:{'circle-radius':['interpolate',['linear'],['zoom'],1,1.6,5,2.6],'circle-color':'#F4EDDF','circle-stroke-color':'#04121f','circle-stroke-width':1}});
    var ocLay={'text-field':['get','n'],'text-font':['Jost Semibold'],'text-size':['interpolate',['linear'],['zoom'],1,10.5,2.2,11.5,4,13],'text-letter-spacing':0.02,'text-variable-anchor':['top','bottom','left','right'],'text-radial-offset':0.55,'text-justify':'auto','text-padding':3,'symbol-sort-key':['get','oc'],'text-max-width':7};
    var ocPaint={'text-color':'rgba(255,255,255,0.92)','text-halo-color':HALO,'text-halo-width':1.4,'text-halo-blur':0.6};
    map.addLayer({id:'ox-n',type:'symbol',source:'ox',maxzoom:5.2,layout:ocLay,paint:ocPaint});
    map.addLayer({id:'oc-n',type:'symbol',source:'p',maxzoom:4.1,filter:['>=',['get','oc'],0],layout:ocLay,paint:ocPaint});
    [[0,12,0],[12,40,2.1],[40,100,3.1],[100,9999,4.1]].forEach(function(b,i){ map.addLayer({id:'n-'+i,type:'symbol',source:'p',minzoom:b[2],filter:['all',['>=',['get','rank'],b[0]],['<',['get','rank'],b[1]]],
      layout:{'text-field':['get','n'],'text-font':['Jost Semibold'],'text-size':['interpolate',['linear'],['zoom'],1.5,12,5,15,9,18],'text-letter-spacing':0.02,'text-padding':5,'symbol-sort-key':['get','rank'],'text-max-width':8,'text-offset':['case',['==',['get','poly'],0],['literal',[0,-0.9]],['literal',[0,0]]]},
      paint:{'text-color':'#FFFFFF','text-halo-color':HALO,'text-halo-width':1.5,'text-halo-blur':0.6}}); });
  }
  // Key island names for the far view, so the open oceans do not read as empty. Listed in priority order: when two would touch, the later one is left out.
  // Destinations (by slug) use their own name and open their card; the rest are a name and a dot only.
  var OCEAN=['french-polynesia','fiji','new-zealand','papua-new-guinea','guam','samoa','solomon-islands','new-caledonia','tonga','cook-islands','vanuatu','palau','marshall-islands','kiribati','maldives','seychelles','mauritius','bermuda','cape-verde'];
  var OCEANX=[['Hawaii',20.8,-156.9],['Gal\u00e1pagos',-0.62,-90.45],['Easter Island',-27.12,-109.36],['Azores',38.6,-28.0]];
  var CITYZ=[4,5,6,7];   // whole numbers: the map applies these per tile level, so a fraction rounds up anyway
  function loadPlaces(){ if(plState||!map.getSource('st')) return; plState=1; getJSON(PLACES).then(function(P){
      map.getSource('st').setData({type:'FeatureCollection',features:P.states.map(function(s){ return {type:'Feature',geometry:{type:'Point',coordinates:[s[2],s[1]]},properties:{n:s[0],z:s[3]}}; })});
      map.getSource('ct').setData({type:'FeatureCollection',features:P.cities.map(function(c){ return {type:'Feature',geometry:{type:'Point',coordinates:[c[2],c[1]]},properties:{n:c[0],t:c[3],z:CITYZ[c[3]]||7.2}}; })}); plState=2; }).catch(function(){ plState=3; }); }
  // Towns: larger ones in one file from zoom 5.8; smaller ones in 10-degree squares, fetched only for the area in view from zoom 6.8.
  var twF=[], twMid=0, twCells={}, twT=null;
  // Levels are whole numbers because the map applies them per tile level. Towns of 15,000+ carry a dot; smaller ones are a name only, so dense regions do not fill with dots.
  function twPush(rows){ var big=0; rows.forEach(function(r){ if(r[3]===7.8) big++; }); var thin=big<600;   // in thinly settled squares the 5,000+ towns come in a level earlier
    rows.forEach(function(r){ var t=r[3], z=t<=6?6:t<=7.2?7:(t===7.8&&thin)?7:8; twF.push({type:'Feature',geometry:{type:'Point',coordinates:[r[2],r[1]]},properties:{n:r[0],z:z,k:t,d:t<=7.2?1:0}}); });
    clearTimeout(twT); twT=setTimeout(function(){ var s=map.getSource('tw'); if(s) s.setData({type:'FeatureCollection',features:twF}); },120); }
  function loadTowns(){ if(!map.getSource('tw')) return; var z=map.getZoom();
    if(z>5.6&&!twMid){ twMid=1; getJSON(TOWNS+'mid.json').then(twPush).catch(function(){}); }
    if(z<6.8) return; var b=map.getBounds(), la0=Math.max(0,Math.floor((b.getSouth()+90)/10)), la1=Math.min(17,Math.floor((b.getNorth()+90)/10)), lo0=Math.floor((b.getWest()+180)/10), lo1=Math.floor((b.getEast()+180)/10);
    if((la1-la0+1)*(lo1-lo0+1)>6) return;
    for(var a=la0;a<=la1;a++) for(var o=lo0;o<=lo1;o++){ var k=a+'_'+(((o%36)+36)%36); if(twCells[k]) continue; twCells[k]=1; getJSON(TOWNS+'c_'+k+'.json').then(twPush).catch(function(){}); } }
  map.on('moveend',loadTowns);
  function loadHi(){ if(hiState) return; hiState=1; getJSON(HI).then(function(hi){ var feats=hi.map(function(f){ var d=byId[f.id]; return {type:'Feature',geometry:unwrap(f.geometry),properties:{fid:f.id,l:d&&d.l||0,has:d?1:0}}; }); var s=map.getSource('c'); if(s) s.setData({type:'FeatureCollection',features:feats}); hiState=2; }).catch(function(){ hiState=3; }); }

  // Handover: everything the live globe needs is added and drawn while it is still hidden. The fade itself does no work.
  var took=false;
  function takeover(){ if(took) return; took=true; PERF.t.first=Math.round(performance.now()-T0);
    var wait=STILL?0:Math.max(0,1150-(performance.now()-stillAt));   // let the still finish easing in first
    setTimeout(function(){ quiet(function(){ mapEl.classList.add('on'); if(map.getLayer('c-fill')) key.classList.add('on'); PERF.t.live=Math.round(performance.now()-T0);
      if(STILL) return; setTimeout(function(){ still.style.visibility='hidden'; quiet(function(){ PERF.t.turn=Math.round(performance.now()-T0); spin(); },2500); },900); }); },wait); }
  // The map starts as soon as the engine is ready. Shading and names are added when the data arrives; if the data is slow,
  // the handover goes ahead without them after a short wait and they are added afterwards.
  var loaded=false, dataAdded=false;
  function tryAdd(){ if(STILL||!loaded||!VV||dataAdded) return; dataAdded=true; fontsSoon.then(function(){ addData(); PERF.t.shade=Math.round(performance.now()-T0); if(took) key.classList.add('on'); }); }
  pData.then(tryAdd);
  map.on('load',function(){ loaded=true; tryAdd();
    map.once('idle',function(){ PERF.t.tiles=Math.round(performance.now()-T0); if(STILL||map.getLayer('c-fill')){ takeover(); return; }
      var t=setTimeout(takeover,1200); pData.then(function(){ fontsSoon.then(function(){ setTimeout(function(){ clearTimeout(t); map.once('idle',takeover); setTimeout(takeover,900); },0); }); }); }); });
  setTimeout(function(){ if(!took&&map.isStyleLoaded&&map.isStyleLoaded()) takeover(); },9000);

  map.on('zoom',function(){ var z=map.getZoom(); rimSize(KD*Math.pow(2,z)); if(z>3) loadPlaces(); if(z>4.2) loadHi(); if(z>5.6&&!twMid) loadTowns(); });

  // A search flight draws only the far tiles while it moves, then loads the detailed tiles once at the destination.
  function flight(on){ ['bm','s2'].forEach(function(id){ if(map.getLayer(id)) map.setLayoutProperty(id,'visibility',on?'none':'visible'); });
    if(on) map.setPaintProperty('far','raster-opacity',1); else map.once('idle',function(){ if(!flying) map.setPaintProperty('far','raster-opacity',farOp); }); }

  function show(d){ if(!d) return; sel=d; ch.textContent=d.n; var lv=LV[d.l]; var home=!lv&&d.s==='united-states'; cc.style.display=home?'none':''; cc.textContent=lv?lv[0]:'No State Department advisory level'; cc.style.background=lv?lv[1]:'#D4B97C'; cd.textContent=home?'Home country. The State Department issues advisories for travel abroad.':(d.d?('State Department advisory issued '+fmt(d.d)):''); cd.style.color=home?'#F4EDDF':''; cd.style.fontSize=home?'15px':''; card.classList.add('on'); if(map.getLayer('c-sel')) map.setFilter('c-sel',['==',['get','fid'],d.id||'']); }
  function hide(){ sel=null; card.classList.remove('on'); if(map.getLayer('c-sel')) map.setFilter('c-sel',['==',['get','fid'],'']); }
  cx.onclick=hide;
  // The card closes when its country is no longer in view.
  var RAD=Math.PI/180, lastChk=0;
  map.on('move',function(){ if(!sel||flying||!sel.c) return; var now=performance.now(); if(now-lastChk<250) return; lastChk=now;
    var c=map.getCenter(), a=sel.c[0]*RAD, b=c.lat*RAD, dl=(sel.c[1]-c.lng)*RAD, ang=Math.acos(Math.max(-1,Math.min(1,Math.sin(a)*Math.sin(b)+Math.cos(a)*Math.cos(b)*Math.cos(dl))))/RAD;
    var view=Math.min(60,(Math.hypot(W,H)/2)/(KD*Math.pow(2,map.getZoom())/2)/RAD), own=Math.sqrt(sel.ar||0.0002)*45;
    if(ang>view+own) hide(); });
  map.on('click',function(e){ if(!map.getLayer('c-fill')) return; var f=map.queryRenderedFeatures(e.point,{layers:['n-0','n-1','n-2','n-3','oc-n','oc-dot','oc-dot2','p-dot','c-fill']}); if(!f.length){ hide(); return; }
    var p=f[0].properties; show(p.s?bySlug[p.s]:byId[p.fid]); });
  map.on('load',function(){ if(STILL) return; ['c-fill','p-dot','oc-n','oc-dot','oc-dot2','n-0','n-1','n-2','n-3'].forEach(function(id){ map.on('mouseenter',id,function(){ map.getCanvas().style.cursor='pointer'; }); map.on('mouseleave',id,function(){ map.getCanvas().style.cursor=''; }); }); });

  zin.onclick=function(){ stopSpin(); map.zoomTo(Math.min(maxZ,map.getZoom()+1),{duration:reduce?0:350}); };
  zout.onclick=function(){ stopSpin(); map.zoomTo(Math.max(minZ,map.getZoom()-1),{duration:reduce?0:350}); };

  function norm(s){ return s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase(); }
  function fly(d){ stopSpin(); res.style.display='none'; q.value=d.n; q.blur(); show(d); if(!d.c) return; var z=Math.max(2.6,Math.min(7,1.2-0.5*Math.log2(d.ar||0.0002)));
    var o={center:[d.c[1],d.c[0]],zoom:z}; if(reduce){ map.jumpTo(o); } else { flying=true; flight(true); map.once('moveend',function(){ flying=false; flight(false); }); map.flyTo(Object.assign(o,{duration:2200,curve:1.2,essential:true})); }
    if(phone) stage.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'}); }
  function list(){ var v=norm(q.value.trim()); res.textContent=''; if(!v){ res.style.display='none'; return; }
    var m=dest.filter(function(d){ return norm(d.n).indexOf(v)>-1; }).sort(function(a,b){ return (norm(a.n).indexOf(v)-norm(b.n).indexOf(v))||a.n.localeCompare(b.n); }).slice(0,8);
    m.forEach(function(d){ var b=el('button'); b.type='button'; b.appendChild(el('div',null,d.n)); b.appendChild(el('span',null,d.l?('Level '+d.l):'')); b.onclick=function(){ fly(d); }; res.appendChild(b); });
    if(!m.length){ var b=el('button',null,'No match. Try the country name.'); b.disabled=true; res.appendChild(b); } res.style.display='block'; }
  q.addEventListener('input',list);
  q.addEventListener('keydown',function(e){ if(e.key==='Enter'){ var b=res.querySelector('button:not([disabled])'); if(b){ e.preventDefault(); b.click(); } } else if(e.key==='Escape'){ res.style.display='none'; q.blur(); } });
  document.addEventListener('click',function(e){ if(!sb.contains(e.target)) res.style.display='none'; });
  var rz; window.addEventListener('resize',function(){ clearTimeout(rz); rz=setTimeout(function(){ W=stage.clientWidth; H=stage.clientHeight; map.resize(); },150); });
  if(dbg) setInterval(function(){ var t=PERF.tiles; dbg.textContent='still '+(PERF.t.still||'-')+' ms\nengine '+(PERF.t.libs||'-')+' ms, data '+(PERF.t.data||'-')+' ms, tiles '+(PERF.t.tiles||'-')+' ms, shading '+(PERF.t.shade||'-')+' ms\nfirst globe frame '+(PERF.t.first||'-')+' ms\nlive shown '+(PERF.t.live||'-')+' ms, turn '+(PERF.t.turn||'-')+' ms\nframes >50ms: '+PERF.long.length+(PERF.long.length?' '+JSON.stringify(PERF.long.slice(0,8)):'')+'\ntiles own far '+t.far+' clouds '+t.clouds+'\ntiles outside bm '+t.bm+' s2 '+t.s2+'\nzoom '+map.getZoom().toFixed(2)+(HD?' (hd)':'')+'\nbm '+(bmUrl?bmUrl.split('/best/')[1]||'ok':'NONE')+'\ns2 '+(s2Url?s2Url.split('/1.0.0/')[1]||'ok':'NONE')+(PERF.err.length?'\nerr '+PERF.err.slice(0,3).join(' | '):''); },500);
}
})();
