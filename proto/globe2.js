/* Vital Voyager globe prototype (MapLibre GL JS, tiled imagery). Test page only.
   Mounts into <div id="vv-globe2">. Config: window.VV_GLOBE2 = { base: "<folder with destinations data and stills>" }.
   Imagery: NASA Blue Marble via NASA GIBS (far view); Sentinel-2 cloudless 2016 by EOX (closer view). 2016 layer only. */
(function(){
var CFG=window.VV_GLOBE2||{}, HOST=document.getElementById(CFG.mount||'vv-globe2'); if(!HOST||HOST.__g2) return; HOST.__g2=1;
var T0=performance.now(), Q=new URLSearchParams(location.search), DEBUG=Q.has('debug'), STILL=Q.has('still');
var BASE=(CFG.base||'').replace(/\/?$/,'/'), DATA=CFG.data||(BASE+'data/destinations.json'), HI=CFG.hi||(BASE+'data/hi.json');
var LIB=CFG.lib||'https://cdn.jsdelivr.net/npm/maplibre-gl@6.20.0/dist/maplibre-gl.mjs';
var LIBCSS=CFG.libCss||'https://cdn.jsdelivr.net/npm/maplibre-gl@6.20.0/dist/maplibre-gl.css';
// Tile services, tried in order; the first whose top tile loads is used. Only the 2016 Sentinel-2 cloudless layer is listed.
var BM=CFG.bm||[
  'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg',
  'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/2004-08-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg',
  'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_NextGeneration/default/2004-08-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg'];
var S2=CFG.s2||[
  'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg',
  'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2016_3857/default/g/{z}/{y}/{x}.jpg'];
var BM_MAX=8, S2_MAX=CFG.s2Max||14, MAXZ=CFG.maxZoom||12;         // map zoom 12 shows tile level 13-14: still at or under the 10 m source detail
var START={lng:-78,lat:16}, KD=CFG.kd||131.7, ATMO=CFG.atmo!=null?CFG.atmo:(Q.has('atmo')?+Q.get('atmo'):0.55), LIGHT=CFG.light||(Q.has('light')?Q.get('light').split(',').map(Number):[1.5,90,80]);                    // KD: globe diameter in CSS px at zoom 0 for this start latitude (measured)
var LV={1:['Level 1: Exercise Normal Precautions','#7FB7E6'],2:['Level 2: Exercise Increased Caution','#F2C94C'],3:['Level 3: Reconsider Travel','#F2994A'],4:['Level 4: Do Not Travel','#E0524D']};
var MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
var PERF=window.__g2={t:{},long:[],tiles:{bm:0,s2:0},src:{},err:[]};
function fmt(d){ if(!d) return ''; var p=d.split('-'); return (+p[2])+' '+MON[+p[1]-1]+' '+p[0]; }
function el(t,c,x){ var e=document.createElement(t); if(c) e.className=c; if(x!=null) e.textContent=x; return e; }

var css=`
.g2{position:relative;background:#071C2F;color:#F4EDDF;font-family:Jost,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;display:grid;grid-template-columns:minmax(340px,5fr) 7fr;gap:32px;align-items:center;min-height:min(100vh,900px);padding:24px 32px;box-sizing:border-box;overflow:hidden}
.g2 *{box-sizing:border-box}
.g2-eb{font-size:14px;font-weight:500;letter-spacing:.18em;text-transform:uppercase;color:#B3904C}
.g2-h{font-family:"Cormorant Garamond",Georgia,serif;font-weight:600;font-size:clamp(38px,4.2vw,60px);line-height:1.05;margin:14px 0;color:#F4EDDF}
.g2-h span{display:block}
.g2-sub{color:#9FB0C0;font-size:16px;line-height:1.5;margin:0 0 20px;max-width:30em}
.g2-search{position:relative;max-width:440px}
.g2-search input{width:100%;font:inherit;font-size:17px;padding:14px 16px;border-radius:2px;border:1px solid rgba(179,144,76,.7);background:#0C2740;color:#F4EDDF;outline:none}
.g2-search input:focus{border-color:#B3904C;box-shadow:0 0 0 3px rgba(179,144,76,.25)}
.g2-search input::placeholder{color:#9FB0C0}
.g2-res{position:absolute;left:0;right:0;top:calc(100% + 6px);background:#0C2740;border:1px solid rgba(179,144,76,.5);border-radius:2px;max-height:300px;overflow:auto;z-index:30;display:none;box-shadow:0 18px 40px rgba(0,0,0,.45)}
.g2-res button{display:flex;justify-content:space-between;gap:10px;width:100%;text-align:left;background:none;border:0;border-top:1px solid rgba(255,255,255,.06);color:#F4EDDF;font:inherit;font-size:16px;padding:11px 16px;cursor:pointer}
.g2-res button:hover,.g2-res button:focus{background:rgba(179,144,76,.14);outline:none}
.g2-res button span{color:#9FB0C0;font-size:13px;white-space:nowrap}
.g2-stage{position:relative;height:min(82vh,780px);min-height:420px}
.g2-halo{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);border-radius:50%;pointer-events:none;opacity:0;transition:opacity 1.2s ease;background:radial-gradient(circle closest-side,rgba(120,168,255,0) 84%,rgba(120,168,255,.30) 88.5%,rgba(120,168,255,.10) 94%,rgba(120,168,255,0) 100%)}
.g2-halo.on{opacity:1}
.g2-still{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) scale(.965);opacity:.0;transition:opacity .5s ease,transform 1.1s cubic-bezier(.2,.7,.2,1);pointer-events:none;user-select:none;max-width:none}
.g2-still.in{opacity:1;transform:translate(-50%,-50%) scale(1)}
.g2-still.out{opacity:0;transition:opacity .5s ease .25s}
.g2-map{position:absolute!important;inset:0;width:100%;height:100%;opacity:0;transition:opacity .7s ease}
.g2-map.on{opacity:1}
.g2-map .maplibregl-canvas{outline:none}
.g2-key{position:absolute;left:8px;top:8px;z-index:5;display:flex;align-items:center;gap:10px;padding:7px 12px;border-radius:999px;background:rgba(7,28,47,.78);border:1px solid rgba(179,144,76,.35);font-size:12px;color:#9FB0C0;opacity:0;transition:opacity .8s}
.g2-key.on{opacity:1}
.g2-key b{font-weight:500;color:#F4EDDF}
.g2-key i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:4px}
.g2-zoom{position:absolute;right:8px;bottom:34px;z-index:5;display:flex;flex-direction:column;gap:6px}
.g2-zoom button{width:44px;height:44px;border-radius:50%;border:1px solid #B3904C;background:rgba(7,28,47,.85);color:#F4EDDF;font-size:24px;line-height:1;cursor:pointer}
.g2-card{position:absolute;left:8px;bottom:34px;z-index:6;width:min(360px,calc(100% - 70px));padding:14px 44px 14px 16px;border:1px solid #B3904C;border-radius:4px;background:rgba(7,28,47,.94);opacity:0;transform:translateY(8px);pointer-events:none;transition:opacity .3s,transform .3s}
.g2-card.on{opacity:1;transform:none;pointer-events:auto}
.g2-card h3{font-family:"Cormorant Garamond",Georgia,serif;font-weight:600;font-size:28px;line-height:1.1;margin:0 0 8px;color:#F4EDDF}
.g2-chip{display:inline-block;font-size:13px;font-weight:500;padding:5px 10px;border-radius:999px;color:#071C2F}
.g2-date{color:#9FB0C0;font-size:13px;margin-top:8px}
.g2-x{position:absolute;top:6px;right:6px;width:36px;height:36px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:none;color:#F4EDDF;font-size:18px;cursor:pointer}
.g2-credit{position:absolute;left:8px;right:8px;bottom:4px;z-index:4;font-size:10.5px;line-height:1.3;color:rgba(159,176,192,.85);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.g2-credit a{color:inherit}
.g2-dbg{position:absolute;right:8px;top:8px;z-index:9;max-width:320px;font:11px/1.35 ui-monospace,Menlo,monospace;background:rgba(0,0,0,.6);color:#cfe;padding:8px;border-radius:4px;white-space:pre-wrap}
@media (max-width:899px){
 .g2{display:block;padding:20px 16px 12px;min-height:0}
 .g2-eb{font-size:12px;text-align:center;display:block}
 .g2-h{font-size:34px;text-align:center;margin:10px 0}
 .g2-h span{display:inline}
 .g2-sub{text-align:center;margin:0 auto 14px;font-size:15px}
 .g2-search{margin:0 auto 10px}
 .g2-stage{height:min(100vw,62vh);min-height:320px;margin:0 -16px}
 .g2-credit{white-space:normal;position:static;margin:6px 16px 0}
 .g2-card{bottom:8px}.g2-zoom{bottom:8px}
}
@media (prefers-reduced-motion:reduce){.g2-still,.g2-map,.g2-card{transition:none}}
`;
var st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);
var lk=document.createElement('link'); lk.rel='stylesheet'; lk.href=LIBCSS; document.head.appendChild(lk);

var root=el('section','g2'), intro=el('div'), stage=el('div','g2-stage');
intro.appendChild(el('span','g2-eb','Physician-founded travel health platform'));
var h1=el('h1','g2-h'); ['Explore the World.','Stay Safe.','Go Prepared.'].forEach(function(t,i){ if(i) h1.appendChild(document.createTextNode(' ')); h1.appendChild(el('span',null,t)); }); intro.appendChild(h1);
intro.appendChild(el('p','g2-sub','Search a place or tap a country for its U.S. travel advisory level.'));
var sb=el('div','g2-search'), q=el('input'), res=el('div','g2-res'); q.type='search'; q.placeholder='Where are you going?'; q.autocomplete='off'; q.setAttribute('aria-label','Search destinations');
sb.appendChild(q); sb.appendChild(res); intro.appendChild(sb);
var still=new Image(), mapEl=el('div','g2-map'), key=el('div','g2-key'), zoom=el('div','g2-zoom'), card=el('aside','g2-card'), credit=el('div','g2-credit');
still.className='g2-still'; still.alt=''; still.decoding='async';
var zin=el('button',null,'+'), zout=el('button',null,'−'); zin.type=zout.type='button'; zin.setAttribute('aria-label','Zoom in'); zout.setAttribute('aria-label','Zoom out'); zoom.appendChild(zin); zoom.appendChild(zout);
key.appendChild(el('b',null,'Advisory level')); [1,2,3,4].forEach(function(n){ var s=el('span'), i=el('i'); i.style.background=LV[n][1]; s.appendChild(i); s.appendChild(document.createTextNode(String(n))); key.appendChild(s); });
var cx=el('button','g2-x','×'), ch=el('h3'), cc=el('span','g2-chip'), cd=el('div','g2-date'); cx.type='button'; cx.setAttribute('aria-label','Close'); card.setAttribute('aria-live','polite');
card.appendChild(cx); card.appendChild(ch); card.appendChild(cc); card.appendChild(cd);
credit.innerHTML='Imagery: NASA Blue Marble, NASA GIBS · <a href="https://s2maps.eu" target="_blank" rel="noopener">Sentinel-2 cloudless - https://s2maps.eu</a> by <a href="https://eox.at" target="_blank" rel="noopener">EOX IT Services GmbH</a> (Contains modified Copernicus Sentinel data 2016 &amp; 2017)';
var halo=el('div','g2-halo'); stage.appendChild(halo); stage.appendChild(still); stage.appendChild(mapEl); stage.appendChild(key); stage.appendChild(zoom); stage.appendChild(card);
root.appendChild(intro); root.appendChild(stage); stage.appendChild(credit);
HOST.textContent=''; HOST.appendChild(root);
if(window.innerWidth<900){ root.appendChild(credit); }
var dbg=null; if(DEBUG){ dbg=el('div','g2-dbg','starting'); stage.appendChild(dbg); }
if(STILL){ intro.style.visibility='hidden'; zoom.style.display=key.style.display=credit.style.display='none'; }

// Size: the globe fills about 80% of the smaller side of its stage. The still picture is drawn at exactly that size.
var W=stage.clientWidth, H=stage.clientHeight, D=CFG.diameter||Math.round(Math.min(W,H)*0.8), Z0=Math.log2(D/KD);
var small=D*(window.devicePixelRatio||1)<=900;
still.style.width=still.style.height=(D*1.25)+'px';
function haloSize(d){ var s=d/0.885; halo.style.width=halo.style.height=s+'px'; halo.style.visibility=d>Math.max(W,H)*1.3?'hidden':'visible'; }
haloSize(D); if(!STILL) requestAnimationFrame(function(){ halo.classList.add('on'); });
still.onload=function(){ PERF.t.still=Math.round(performance.now()-T0); requestAnimationFrame(function(){ still.classList.add('in'); }); };
if(!STILL) still.src=CFG.still||(BASE+'proto/'+(small?'still-1000.webp':'still-2000.webp'));
var stillAt=performance.now();

function probe(list,cb){ var i=0; (function next(){ if(i>=list.length){ cb(null); return; } var u=list[i++], im=new Image(), done=false;
  var to=setTimeout(function(){ if(!done){ done=true; next(); } },4000);
  im.crossOrigin='anonymous'; im.onload=function(){ if(done) return; done=true; clearTimeout(to); cb(u); }; im.onerror=function(){ if(done) return; done=true; clearTimeout(to); next(); };
  im.src=u.replace('{z}','0').replace('{y}','0').replace('{x}','0'); })(); }
function unwrap(g){ function ring(r){ var off=0, prev=null, out=r.map(function(p){ var x=p[0]; if(prev!=null){ if(x-prev>180) off-=360; else if(x-prev<-180) off+=360; } prev=x; return [x+off,p[1]]; }); var mn=Infinity; out.forEach(function(p){ if(p[0]<mn) mn=p[0]; }); if(mn<-180) out.forEach(function(p){ p[0]+=360; }); return out; }
  if(!g) return g; if(g.type==='Polygon') return {type:g.type,coordinates:g.coordinates.map(ring)}; if(g.type==='MultiPolygon') return {type:g.type,coordinates:g.coordinates.map(function(p){ return p.map(ring); })}; return g; }
function getJSON(u){ return fetch(u,{credentials:'omit'}).then(function(r){ if(!r.ok) throw new Error(u+' '+r.status); return r.json(); }); }

var pBM=new Promise(function(r){ probe(BM,r); }), pS2=new Promise(function(r){ probe(S2,r); });
var pLib=import(/* webpackIgnore: true */ LIB), pData=getJSON(DATA);
Promise.all([pLib,pData,pBM,pS2]).then(function(a){ start(a[0].default||a[0],a[1],a[2],a[3]); }).catch(function(e){ PERF.err.push(String(e)); if(dbg) dbg.textContent='failed: '+e; });

function start(ml,VV,bmUrl,s2Url){
  PERF.src={bm:bmUrl,s2:s2Url}; PERF.t.libs=Math.round(performance.now()-T0);
  var dest=VV.dest, byId={}; dest.forEach(function(d){ if(d.id) byId[d.id]=d; });
  var dpr=window.devicePixelRatio||1, TS=dpr>=1.5?128:256;        // sharper tiles on high-density screens
  var sources={}, layers=[];
  if(bmUrl){ sources.bm={type:'raster',tiles:[bmUrl],tileSize:TS,maxzoom:BM_MAX}; layers.push({id:'bm',type:'raster',source:'bm',maxzoom:s2Url?5.2:24,paint:{'raster-fade-duration':0}}); }
  if(s2Url){ sources.s2={type:'raster',tiles:[s2Url],tileSize:TS,maxzoom:S2_MAX};
    layers.push({id:'s2',type:'raster',source:'s2',minzoom:bmUrl?3.8:0,paint:{'raster-fade-duration':150,'raster-opacity':bmUrl?['interpolate',['linear'],['zoom'],4,0,5,1]:1}}); }
  var maxZ=s2Url?MAXZ:Math.min(MAXZ,6.5), minZ=Math.max(0.3,Z0-0.7);
  var map=new ml.Map({container:mapEl,attributionControl:false,center:[START.lng,START.lat],zoom:Z0,minZoom:minZ,maxZoom:maxZ,
    dragRotate:false,pitchWithRotate:false,touchPitch:false,renderWorldCopies:false,fadeDuration:0,canvasContextAttributes:{antialias:true},
    transformRequest:function(u){ if(bmUrl&&u.indexOf(bmUrl.split('{z}')[0])===0) PERF.tiles.bm++; else if(s2Url&&u.indexOf(s2Url.split('{z}')[0])===0) PERF.tiles.s2++; return {url:u}; },
    style:Q.has('nosky')?{version:8,projection:{type:'globe'},sources:sources,layers:layers}:{version:8,projection:{type:'globe'},sources:sources,layers:layers,
      sky:{'atmosphere-blend':['interpolate',['linear'],['zoom'],0,ATMO,5,ATMO*0.8,7,0]},light:{anchor:'map',position:LIGHT}}});
  window.__g2map=map; map.scrollZoom.disable(); if(map.touchZoomRotate) map.touchZoomRotate.disableRotation(); if(map.keyboard) map.keyboard.disableRotation&&map.keyboard.disableRotation();
  map.on('error',function(e){ var m=String(e&&e.error&&e.error.message||e); if(PERF.err.length<20&&PERF.err.indexOf(m)<0) PERF.err.push(m); });

  // Frame timing for the first 10 seconds.
  var lastF=performance.now(); (function tick(now){ var d=now-lastF; lastF=now; if(now-T0<10000){ if(d>50&&PERF.t.first) PERF.long.push([Math.round(now-T0),Math.round(d)]); requestAnimationFrame(tick); } })(lastF);

  var spinning=false, touched=false, selId=null, hiState=0;
  function stopSpin(){ touched=true; spinning=false; }
  ['mousedown','touchstart','wheel','keydown'].forEach(function(ev){ stage.addEventListener(ev,stopSpin,{passive:true,capture:true}); });
  q.addEventListener('focus',stopSpin);
  mapEl.addEventListener('mousedown',function(){ map.scrollZoom.enable(); }); stage.addEventListener('mouseleave',function(){ map.scrollZoom.disable(); });
  function spin(){ if(reduce||touched||STILL) return; spinning=true; var t=performance.now(); (function step(now){ if(!spinning) return; var c=map.getCenter(), dt=Math.min(100,now-t); t=now; map.jumpTo({center:[c.lng+dt*0.0022,c.lat]}); requestAnimationFrame(step); })(t); }

  function addData(){
    var feats=VV.feats.map(function(f){ var d=byId[f.id]; return {type:'Feature',id:+f.id||undefined,geometry:unwrap(f.geometry),properties:{fid:f.id,l:d&&d.l||0,has:d?1:0}}; });
    map.addSource('c',{type:'geojson',data:{type:'FeatureCollection',features:feats}});
    map.addLayer({id:'c-fill',type:'fill',source:'c',filter:['==',['get','has'],1],paint:{'fill-color':['match',['get','l'],1,LV[1][1],2,LV[2][1],3,LV[3][1],4,LV[4][1],'#D4B97C'],'fill-opacity':0}});
    map.addLayer({id:'c-line',type:'line',source:'c',paint:{'line-color':'rgba(212,185,124,0.55)','line-width':['interpolate',['linear'],['zoom'],1,0.5,8,1.2],'line-opacity':0}});
    map.addLayer({id:'c-sel',type:'line',source:'c',filter:['==',['get','fid'],''],paint:{'line-color':'#FFFFFF','line-width':1.6}});
    var pts=dest.filter(function(d){ return d.c; }).slice().sort(function(a,b){ return (b.ar||0)-(a.ar||0); });
    var pf=pts.map(function(d,i){ return {type:'Feature',geometry:{type:'Point',coordinates:[d.c[1],d.c[0]]},properties:{s:d.s,n:d.n,l:d.l||0,rank:i,poly:d.poly?1:0,img:'n-'+d.s}}; });
    map.addSource('p',{type:'geojson',data:{type:'FeatureCollection',features:pf}});
    map.addLayer({id:'p-dot',type:'circle',source:'p',filter:['==',['get','poly'],0],minzoom:1.6,paint:{'circle-radius':['interpolate',['linear'],['zoom'],2,2.5,6,5],'circle-color':['match',['get','l'],1,LV[1][1],2,LV[2][1],3,LV[3][1],4,LV[4][1],'#D4B97C'],'circle-stroke-color':'#071C2F','circle-stroke-width':1,'circle-opacity':0,'circle-stroke-opacity':0}});
    // Country names are drawn into small pictures in the page's own font, so no outside font files are needed.
    var pr=2; pts.forEach(function(d){ var c=document.createElement('canvas'), g=c.getContext('2d'), f='600 '+(13*pr)+'px Jost, "Helvetica Neue", Arial, sans-serif'; g.font=f; var w=Math.ceil(g.measureText(d.n).width)+8*pr, h=20*pr; c.width=w; c.height=h; g=c.getContext('2d'); g.font=f; g.textBaseline='middle'; g.textAlign='center'; g.lineJoin='round'; g.lineWidth=3.2*pr; g.strokeStyle='rgba(4,18,31,0.9)'; g.strokeText(d.n,w/2,h/2+1); g.fillStyle='#FFFFFF'; g.fillText(d.n,w/2,h/2+1);
      map.addImage('n-'+d.s,g.getImageData(0,0,w,h),{pixelRatio:pr}); });
    [[0,12,0],[12,40,2.1],[40,100,3.1],[100,9999,4.1]].forEach(function(b,i){ map.addLayer({id:'n-'+i,type:'symbol',source:'p',minzoom:b[2],filter:['all',['>=',['get','rank'],b[0]],['<',['get','rank'],b[1]]],
      layout:{'icon-image':['get','img'],'icon-size':['interpolate',['linear'],['zoom'],1,0.85,4,1,8,1.2],'icon-padding':5,'symbol-sort-key':['get','rank'],'icon-offset':['case',['==',['get','poly'],0],['literal',[0,-12]],['literal',[0,0]]]},
      paint:{'icon-opacity':0,'icon-opacity-transition':{duration:900,delay:0}}}); });
  }
  function fillOp(m){ return ['interpolate',['linear'],['zoom'],2,['*',m,['match',['get','l'],1,0.20,2,0.34,3,0.50,4,0.60,0.22]],7,['*',m*0.55,['match',['get','l'],1,0.20,2,0.34,3,0.50,4,0.60,0.22]],10.5,['*',m*0.22,['match',['get','l'],1,0.20,2,0.34,3,0.50,4,0.60,0.22]]]; }
  function reveal(){ var t=performance.now(), dur=reduce?1:900; key.classList.add('on');
    (function step(now){ var m=Math.min(1,(now-t)/dur); map.setPaintProperty('c-fill','fill-opacity',fillOp(m)); map.setPaintProperty('c-line','line-opacity',m); map.setPaintProperty('p-dot','circle-opacity',m); map.setPaintProperty('p-dot','circle-stroke-opacity',m); if(m<1) requestAnimationFrame(step); })(t);
    for(var i=0;i<4;i++) map.setPaintProperty('n-'+i,'icon-opacity',1); }

  var took=false;
  function takeover(){ if(took) return; took=true; PERF.t.first=Math.round(performance.now()-T0);
    var wait=STILL?0:Math.max(0,1150-(performance.now()-stillAt));        // let the still finish easing in first
    setTimeout(function(){ mapEl.classList.add('on'); still.classList.add('out'); PERF.t.live=Math.round(performance.now()-T0);
      if(STILL) return; setTimeout(function(){ still.style.display='none'; reveal(); setTimeout(spin,reduce?0:500); },760); },wait); }
  map.on('load',function(){ if(!STILL){ try{ (document.fonts&&document.fonts.load?document.fonts.load('600 26px Jost'):Promise.resolve()).then(addData,addData).then(function(){ map.once('idle',takeover); if(map.loaded()) takeover(); }); }catch(e){ addData(); map.once('idle',takeover); } } else { map.once('idle',takeover); } });
  setTimeout(function(){ if(!took&&map.loaded&&map.isStyleLoaded()) takeover(); },8000);

  map.on('zoom',function(){ if(!hiState&&map.getZoom()>4.2){ hiState=1; getJSON(HI).then(function(hi){ var feats=hi.map(function(f){ var d=byId[f.id]; return {type:'Feature',geometry:unwrap(f.geometry),properties:{fid:f.id,l:d&&d.l||0,has:d?1:0}}; }); var s=map.getSource('c'); if(s) s.setData({type:'FeatureCollection',features:feats}); hiState=2; }).catch(function(){ hiState=3; }); } });

  function show(d){ if(!d) return; selId=d.id||null; ch.textContent=d.n; var lv=LV[d.l]; cc.textContent=lv?lv[0]:'No State Department advisory level'; cc.style.background=lv?lv[1]:'#D4B97C'; cd.textContent=d.d?('State Department advisory issued '+fmt(d.d)):''; card.classList.add('on'); if(map.getLayer('c-sel')) map.setFilter('c-sel',['==',['get','fid'],selId||'']); }
  cx.onclick=function(){ card.classList.remove('on'); if(map.getLayer('c-sel')) map.setFilter('c-sel',['==',['get','fid'],'']); };
  map.on('click',function(e){ if(!map.getLayer('c-fill')) return; var f=map.queryRenderedFeatures(e.point,{layers:['n-0','n-1','n-2','n-3','p-dot','c-fill']}); if(!f.length){ cx.onclick(); return; }
    var p=f[0].properties, d=null; if(p.s) dest.forEach(function(x){ if(x.s===p.s) d=x; }); else d=byId[p.fid]; show(d); });
  ['c-fill','p-dot','n-0','n-1','n-2','n-3'].forEach(function(id){ map.on('mouseenter',id,function(){ map.getCanvas().style.cursor='pointer'; }); map.on('mouseleave',id,function(){ map.getCanvas().style.cursor=''; }); });

  zin.onclick=function(){ stopSpin(); map.zoomTo(Math.min(maxZ,map.getZoom()+1),{duration:reduce?0:350}); };
  zout.onclick=function(){ stopSpin(); map.zoomTo(Math.max(minZ,map.getZoom()-1),{duration:reduce?0:350}); };

  function norm(s){ return s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase(); }
  function fly(d){ stopSpin(); res.style.display='none'; q.value=d.n; q.blur(); show(d); if(!d.c) return; var z=Math.max(2.6,Math.min(7,1.2-0.5*Math.log2(d.ar||0.0002)));
    var o={center:[d.c[1],d.c[0]],zoom:z}; if(reduce) map.jumpTo(o); else map.flyTo(Object.assign(o,{duration:2200,curve:1.2,essential:true}));
    if(window.innerWidth<900) stage.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'}); }
  function list(){ var v=norm(q.value.trim()); res.textContent=''; if(!v){ res.style.display='none'; return; }
    var m=dest.filter(function(d){ return norm(d.n).indexOf(v)>-1; }).sort(function(a,b){ return (norm(a.n).indexOf(v)-norm(b.n).indexOf(v))||a.n.localeCompare(b.n); }).slice(0,8);
    m.forEach(function(d){ var b=el('button'); b.type='button'; b.appendChild(el('div',null,d.n)); b.appendChild(el('span',null,d.l?('Level '+d.l):'')); b.onclick=function(){ fly(d); }; res.appendChild(b); });
    if(!m.length){ var b=el('button',null,'No match. Try the country name.'); b.disabled=true; res.appendChild(b); } res.style.display='block'; }
  q.addEventListener('input',list);
  q.addEventListener('keydown',function(e){ if(e.key==='Enter'){ var b=res.querySelector('button:not([disabled])'); if(b){ e.preventDefault(); b.click(); } } else if(e.key==='Escape'){ res.style.display='none'; q.blur(); } });
  document.addEventListener('click',function(e){ if(!sb.contains(e.target)) res.style.display='none'; });
  var C0=Math.cos(START.lat*Math.PI/180); map.on('move',function(){ var c=map.getCenter(); haloSize(KD*Math.pow(2,map.getZoom())); });
  var rz; window.addEventListener('resize',function(){ clearTimeout(rz); rz=setTimeout(function(){ map.resize(); },150); });
  if(dbg) setInterval(function(){ dbg.textContent='still '+(PERF.t.still||'-')+' ms\nlibs+data '+(PERF.t.libs||'-')+' ms\nfirst globe frame '+(PERF.t.first||'-')+' ms\nlive shown '+(PERF.t.live||'-')+' ms\nframes >50ms (first 10 s): '+PERF.long.length+(PERF.long.length?' '+JSON.stringify(PERF.long.slice(0,8)):'')+'\ntiles bm '+PERF.tiles.bm+' s2 '+PERF.tiles.s2+'\nzoom '+map.getZoom().toFixed(2)+'\nbm '+(bmUrl?bmUrl.split('/best/')[1]||'ok':'NONE')+'\ns2 '+(s2Url?s2Url.split('/1.0.0/')[1]||'ok':'NONE')+(PERF.err.length?'\nerr '+PERF.err.slice(0,3).join(' | '):''); },500);
}
})();
