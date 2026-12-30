/* Vital Voyager homepage globe, MapLibre build. Test page only until cutover.
   Built by tools/build_globe3.py from vv-globe.js (the interface: cards, views, search, countdown, strip, hooks)
   and tools/globe3_src.js (the map engine). Do not edit proto/globe3.js by hand.
   Mounts into <div id="vv-globe2">. Config: window.VV_GLOBE2 = { base: "<folder holding data/ and proto/>" }.
   Far view: our own tiles cut from NASA Blue Marble, plus a faint cloud layer (proto/tiles).
   Middle view: NASA Blue Marble from NASA GIBS. Close view: Sentinel-2 cloudless 2016 by EOX (2016 layer only).
   Night view: NASA Black Marble 2016 from NASA GIBS.
   Place names: Natural Earth (public domain) and GeoNames (CC BY 4.0), drawn in Jost from bundled font files. */
(function(){
var CFG=window.VV_GLOBE2||{}, HOST=document.getElementById(CFG.mount||'vv-globe2'); if(!HOST||HOST.__vv) return; HOST.__vv=1;
var T0=performance.now(), Q=new URLSearchParams(location.search), DEBUG=Q.has('debug');
// Film mode (?film=1, 2 or 3): a link-only routine for screen recording. It fills the window, hides the controls, waits for a key
// press and then plays once with fixed timing. Ordinary visitors never see it, and it sends nothing to analytics.
var FILM=Q.has('film')?(Math.round(+Q.get('film'))||0):0; if(FILM){ try{ window.gtag=function(){}; }catch(x){} }
var FOFF=FILM?((Q.has('fcy')&&!isNaN(+Q.get('fcy'))?+Q.get('fcy'):(FILM===2?1320:1300))-960)/1920:0;
function num(k,d){ return Q.has(k)&&!isNaN(+Q.get(k))?+Q.get(k):(CFG[k]!=null?CFG[k]:d); }
var BASE=(CFG.base||'').replace(/\/?$/,'/'), DURL=CFG.data||(BASE+'data/destinations.json'), CDCU=CFG.cdc||(BASE+'data/cdc.json'), HI=CFG.hi||(BASE+'data/hi.json'), PLACES=CFG.places||(BASE+'proto/places.json'), TOWNS=CFG.towns||(BASE+'proto/towns/');
var LIB=CFG.lib||'https://cdn.jsdelivr.net/npm/maplibre-gl@6.20.0/dist/maplibre-gl.mjs';
var FAR=CFG.far||(BASE+'proto/tiles/far/{z}/{x}/{y}.webp'), CLOUDS=CFG.cloudTiles||(BASE+'proto/tiles/clouds/{z}/{x}/{y}.webp'), FONTS=CFG.fonts||(BASE+'proto/fonts/');
// Outside tile services, tried in order; the first whose top tile loads is used. Only the 2016 Sentinel-2 cloudless layer is listed.
var BM=CFG.bm||[
  'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg',
  'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/2004-08-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg',
  'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_NextGeneration/default/2004-08-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg'];
var S2=CFG.s2||[
  'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg',
  'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2016_3857/default/g/{z}/{y}/{x}.jpg'];
var NIGHT=CFG.night||[
  'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png',
  'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png',
  'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_CityLights_2012/default/2012-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpg',
  'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_CityLights_2012/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpg'];
// Tunables. Each can be overridden in the page address for tuning by eye, e.g. ?s2in=5.5&clouds=0.4&stars=0.6
var MAXZ=num('maxz',12), S2IN=num('s2in',5.0), FAROUT=num('farout',3.5), HD=Q.has('hd');
var CLOUD=num('clouds',0.5), RIM=num('rim',0.30), GLOW=num('glow',0.30), STARS=num('stars',1), STARD=num('stard',1.4), STARB=num('starb',1.2), SUN=num('sun',0.6), SPACE=num('space',1), EDGE=num('edge',1);   // stars: 0 hides them; stard: how many; starb: how bright; sun: lit-side shading; space: how dark the backdrop goes; edge: how far the backdrop and stars fade into the page at the box edges (0 = hard box)
// Motion (Robert, 2 Dec 2026): the globe loads, then turns slowly and continuously in one direction. No automatic tour: hopping from
// country to country was confusing. Touching the globe, searching or opening a country stops the turn; it eases back in after a few
// seconds of no activity.
// spin: degrees a second (0 = no turn). idle: seconds of no activity before the turn resumes. lines: 1 = now and then a single gold
// arc between two destinations, purely decorative (off by default). tour: seconds before the old spotlight tour's first move (off unless set).
var SPIN=num('spin',3), IDLE=Math.max(1,num('idle',6)), LINES=num('lines',0), TOUR=(Q.has('tour')&&Q.get('tour')!=='off')?num('tour',4.2):-1, FLY=Math.max(300,num('fly',2300)), HOLD=num('hold',650), OUTT=num('out',3.5), SHUT=Math.max(0.5,num('shut',2.5));   // the turn eases in over about a second, so the zoom out is first visible about 3.5 s after the card closes   // out: seconds (time constant) for the drift back to the far view once the turn resumes; 0 = stay at the zoom it was left at
// The gold line of a tour move. arcw: width (1 = default). arcb: brightness. arch: how high it arches above the globe (1 = as the previous globe, 0 = flat on the surface).
var ARCW=num('arcw',1), ARCB=num('arcb',1), ARCH=num('arch',1);
if(FILM&&!Q.has('edge')) EDGE=0;   // film mode: the sky runs to the edges of the frame, with no fade into a page around it
function FSRC(k,o){ if(FILM) o.promoteId=k; return o; }   // film mode gives the name sources ids, so a name the frame would cut can be hidden
var GOX=0, GOY=0;   // film mode only: where the globe's centre sits relative to the middle of its box (a stop is framed off-centre), so the glow follows the globe
var HALO=0.80;   // the globe disc is this fraction of the atmosphere box, so the glow reaches about a quarter of a radius out, as on the previous globe
var GR={bm:{c:num('bmc',0.08),s:num('bms',0.04),b:num('bmb',0.95)}, s2:{c:num('s2c',0.06),s:num('s2s',-0.12),b:num('s2b',0.96)}};
var START={lng:-78,lat:16}, KD=CFG.kd||131.7;   // KD: globe diameter in CSS px at zoom 0 (measured)
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
var PERF=window.__g2={t:{},long:[],lt:[],tiles:{far:0,clouds:0,bm:0,s2:0,night:0},src:{},err:[]};
// Long tasks (script work over 50 ms that would hold up a frame), with the time they happened, for the debug panel.
try{ new PerformanceObserver(function(l){ l.getEntries().forEach(function(e){ if(PERF.lt.length<60) PERF.lt.push([Math.round(e.startTime-T0),Math.round(e.duration)]); }); }).observe({entryTypes:['longtask']}); }catch(e){}

// Label fonts must be declared on the page itself (not inside the widget) for the map to draw with them.
var UR1='U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
var UR2='U+0100-02AF,U+0304,U+0308,U+0329,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20CF,U+2113,U+2C60-2C7F,U+A720-A7FF';
function ff(name,w,file,ur){ return '@font-face{font-family:"'+name+'";font-weight:'+w+';font-display:swap;src:url('+FONTS+file+') format("woff2");unicode-range:'+ur+'}\n'; }
var fst=document.createElement('style'); fst.textContent=ff('Jost Medium',500,'jost-latin-500-normal.woff2',UR1)+ff('Jost Medium',500,'jost-latin-ext-500-normal.woff2',UR2)+ff('Jost Semibold',600,'jost-latin-600-normal.woff2',UR1)+ff('Jost Semibold',600,'jost-latin-ext-600-normal.woff2',UR2); document.head.appendChild(fst);
if(!document.querySelector('link[data-vv-font]')){ var fl=document.createElement('link'); fl.rel='stylesheet'; fl.setAttribute('data-vv-font','1'); fl.href='https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;0,700;1,600&family=Jost:wght@400;500&display=swap'; document.head.appendChild(fl); }

var ROOT=HOST.attachShadow({mode:'open'});
ROOT.innerHTML='<style>'+/*CSS*/+/*XCSS*/+'</style>'+/*HTML*/;
var $=function(i){ return ROOT.getElementById(i); };
if(FILM){ HOST.classList.add('film'); HOST.classList.add('f'+FILM); var fcs=document.createElement('style'); fcs.textContent=':host(.film){position:fixed!important;left:0;top:0;width:100vw;height:100vh;z-index:2147483647;overflow:hidden;background:#071C2F}'+':host(.film),:host(.film) *{cursor:none!important}'+':host(.film) .hero{display:block;max-width:none;margin:0;padding:0}'+':host(.film) .intro,:host(.film) .zoom,:host(.film) .night,:host(.film) .hint,:host(.film) .pulse,:host(.film) .src,:host(.film) .spot,:host(.film) .views,:host(.film) .key{display:none!important}'+':host(.film) .stage{margin:0!important;height:'+(100+200*FOFF).toFixed(3)+'vh;max-height:none;border-radius:0;-webkit-clip-path:none;clip-path:none;overflow:hidden}'+':host(.film.f2) .views{display:flex!important;left:50%;top:'+(num('fvy',690)/19.2).toFixed(3)+'vh;transform:translateX(-50%)}'+':host(.film.f2) .key{display:flex!important;left:50%;top:'+(num('fky',790)/19.2).toFixed(3)+'vh;transform:translateX(-50%);white-space:nowrap}'+':host(.film) .stage{box-shadow:none!important}'+':host(.film) .views button{transition:none!important}'+':host(.film.f3) .em{left:0;right:0;bottom:0;width:auto;max-height:'+((1920-num('fcard',960))/19.2).toFixed(3)+'vh;overflow:hidden;border-radius:18px 18px 0 0}'+':host(.film.f3) .em .call.fgo{outline:2px solid #B3904C;outline-offset:3px}'+'.fready{position:fixed;left:50%;bottom:4vh;transform:translateX(-50%);z-index:9;font-size:11px;line-height:1.5;letter-spacing:.1em;color:#9FB0C0;text-align:center;white-space:nowrap}.fready.warn{color:#F2994A}'; ROOT.appendChild(fcs); }
var stage=$('stage'), still=$('still'), mapEl=$('globe'), stars=$('stars'), rim=$('rim'), sun=$('sun'), hint=$('hint'), dbg=$('dbg');
if(DEBUG) dbg.style.display='block';
// Space behind the globe: a faint navy lift around the planet falling away to near-black at the corners.
// The backdrop and the stars sit behind the whole widget, not inside the globe's box. They are full strength across the box and fade
// into the page navy around it (behind the text column where there is room), so there is no visible rectangle: the planet sits in the page.
var space=$('space'), EXT=0, OUT={l:0,t:0,r:0,b:0}, FD={l:0,t:0,r:0,b:0}, BOXW=0, BOXH=0;
function place(){ var hr=HOST.getBoundingClientRect(), sr=stage.getBoundingClientRect(), w=sr.width, h=sr.height; if(!w||!h) return false;
  EXT=Math.round(Math.max(0,0.34*Math.min(w,h)*EDGE)); var IN=Math.round(Math.max(0,0.06*Math.min(w,h)*Math.min(1,EDGE)));   // EXT: how far it may reach outside the box; IN: the part of the fade that is always inside it
  var o={l:Math.max(0,Math.min(EXT,sr.left-hr.left)),t:Math.max(0,Math.min(EXT,sr.top-hr.top)),r:Math.max(0,Math.min(EXT,hr.right-sr.right)),b:Math.max(0,Math.min(EXT,hr.bottom-sr.bottom))};
  var bw=Math.round(w+o.l+o.r), bh=Math.round(h+o.t+o.b), same=bw===BOXW&&bh===BOXH&&o.l===OUT.l&&o.t===OUT.t; OUT=o; BOXW=bw; BOXH=bh;
  [space,stars].forEach(function(e){ e.style.left=Math.round(sr.left-hr.left-o.l)+'px'; e.style.top=Math.round(sr.top-hr.top-o.t)+'px'; e.style.width=bw+'px'; e.style.height=bh+'px'; });
  var cx=(o.l+w/2).toFixed(1)+'px '+(o.t+h/2).toFixed(1)+'px', hd=Math.hypot(w,h)/2;
  space.style.background='radial-gradient(circle at '+cx+',#0B2742 0px,#071C2F '+((0.34-0.10*SPACE)*hd).toFixed(0)+'px,rgb('+Math.round(7-5*SPACE)+','+Math.round(28-21*SPACE)+','+Math.round(47-36*SPACE)+') '+hd.toFixed(0)+'px)';
  FD={l:o.l+IN,t:o.t+IN,r:o.r+IN,b:o.b+IN};
  var em=EXT>0?'linear-gradient(to right,transparent 0,rgba(0,0,0,.35) '+(FD.l*0.45).toFixed(0)+'px,#000 '+FD.l+'px,#000 '+(bw-FD.r)+'px,rgba(0,0,0,.35) '+(bw-FD.r*0.45).toFixed(0)+'px,transparent '+bw+'px),linear-gradient(to bottom,transparent 0,rgba(0,0,0,.35) '+(FD.t*0.45).toFixed(0)+'px,#000 '+FD.t+'px,#000 '+(bh-FD.b)+'px,rgba(0,0,0,.35) '+(bh-FD.b*0.45).toFixed(0)+'px,transparent '+bh+'px)':'none';
  space.style.webkitMaskImage=em; space.style.webkitMaskComposite='source-in'; space.style.maskImage=em; space.style.maskComposite='intersect';
  return !same; }
var RIMLIT='';   // the glow's lit-side mask; rimEdge() adds the box-edge fade to it
// Atmosphere: a darker limb just inside the disc edge and a soft blue glow outside it, stronger on the sunlit (upper-left) side.
(function(){ var f=HALO*100, g=function(a){ return 'rgba(127,178,255,'+a.toFixed(3)+')'; }, k=function(a){ return 'rgba(3,11,20,'+a.toFixed(3)+')'; };
  rim.style.background='radial-gradient(circle closest-side,'+k(0)+' '+(f*0.70).toFixed(1)+'%,'+k(RIM*0.45)+' '+(f*0.905).toFixed(1)+'%,'+k(RIM)+' '+(f*0.992).toFixed(1)+'%,'+g(GLOW*1.15)+' '+(f*1.008).toFixed(1)+'%,'+g(GLOW*0.5)+' '+(f+(100-f)*0.28).toFixed(1)+'%,'+g(GLOW*0.16)+' '+(f+(100-f)*0.6).toFixed(1)+'%,'+g(0)+' 100%)';
  RIMLIT='linear-gradient(135deg,#000 22%,rgba(0,0,0,'+(1-0.5*Math.min(1,SUN)).toFixed(2)+') 88%)'; rim.style.webkitMaskImage=RIMLIT; rim.style.maskImage=RIMLIT;
  // Sunlight: a touch of warmth on the lit side and a soft fall into shadow on the far side. It fades out as the view moves in.
  sun.style.background='radial-gradient(circle at 31% 27%,rgba(255,246,228,'+(0.10*SUN).toFixed(3)+') 0%,rgba(255,246,228,0) 36%,rgba(2,8,18,0) 50%,rgba(2,8,18,'+(0.30*SUN).toFixed(3)+') 74%,rgba(2,8,18,'+(0.62*SUN).toFixed(3)+') 100%)'; })();
function showFallback(e){ PERF.err.push(String(e)); try{ $('fallback').style.display='flex'; ROOT.querySelector('.zoom').style.display='none'; $('key').style.display='none'; $('views').style.display='none'; $('chips').style.display='none'; $('night').style.display='none'; }catch(x){} window.__err=String(e); }

// Size: the globe fills about 84% of the smaller side of its panel, the same as the current homepage globe.
var W=stage.clientWidth, H=stage.clientHeight, D=CFG.diameter||(FILM?Math.round(W*num('fd',860)/1080):Math.round(Math.min(W,H)*0.84)), Z0=Math.log2(D/KD);
var small=D*(window.devicePixelRatio||1)<=900;
still.style.width=still.style.height=(D*1.25)+'px';
// The current homepage globe measures distance as "altitude" (globe radii above the surface). These convert it to and from map zoom,
// so every stored view (regions, country flights, the tour) lands at the same apparent size as before.
// The map engine draws the globe larger the further the view centre is from the equator (by 1/cos of the latitude), so every size
// calculation takes the centre latitude into account. KD was measured at the start latitude.
var KD0=KD*Math.cos(START.lat*Math.PI/180);
function cosLat(lat){ return Math.cos(Math.min(80,Math.abs(lat||0))*Math.PI/180); }
function diam(z,lat){ return KD0*Math.pow(2,z)/cosLat(lat); }
// Film mode: the size of the globe as it is really drawn. diam() doubles with every zoom level and leaves perspective out, so in the
// tall film frame the glow and shading it sized sat inside the globe's edge. This measures the edge from the map itself: the furthest
// projected point from the globe's centre along four bearings, averaged. cx, cy: the globe's centre in the box (the glow's own by default).
function filmDiam(mp,cx,cy){ var fb=diam(mp.getZoom(),mp.getCenter().lat); try{ var c=mp.getCenter(), k=Math.PI/180, la=c.lat*k, lg=c.lng*k, sum=0, n=0; if(cx==null){ cx=W/2+GOX; cy=H/2+GOY; }
    [0,90,180,270].forEach(function(b){ b*=k; var mx=0; for(var t=4;t<=90;t+=2){ var A=t*k, l2=Math.asin(Math.max(-1,Math.min(1,Math.sin(la)*Math.cos(A)+Math.cos(la)*Math.sin(A)*Math.cos(b)))),
        g2=lg+Math.atan2(Math.sin(b)*Math.sin(A)*Math.cos(la),Math.cos(A)-Math.sin(la)*Math.sin(l2)), p=mp.project([g2/k,l2/k]), r=Math.hypot(p.x-cx,p.y-cy); if(isFinite(r)&&r>mx) mx=r; }
      if(mx>0){ sum+=mx; n++; } });
    var d=n?2*sum/n:0; return d>0&&isFinite(d)?d:fb; }catch(e){ return fb; } }
function zoomFor(d,lat){ return Math.log2(d*cosLat(lat)/KD0); }
function zoomOf(a,lat){ return zoomFor((Math.min(W,H)/0.4663)/Math.sqrt((1+a)*(1+a)-1),lat); }
function altOf(z,lat){ var k=(Math.min(W,H)/0.4663)/diam(z,lat); return Math.sqrt(1+k*k)-1; }
// Stars: many faint ones, a few bright ones, a hint of colour. They are still, and are masked out over the disc and the bright part of
// its glow, so none is ever drawn on the globe.
var lastD=0;
function starMask(d){ lastD=d; var r0=d/2*1.02, r1=d/2*(1+(1/HALO-1)*0.55)+6, m='radial-gradient(circle '+r1.toFixed(1)+'px at '+(OUT.l+W/2+GOX).toFixed(1)+'px '+(OUT.t+H/2+GOY).toFixed(1)+'px,transparent '+r0.toFixed(1)+'px,#000 '+r1.toFixed(1)+'px)'; stars.style.webkitMaskImage=m; stars.style.maskImage=m; }
function drawStars(){ if(STARS<=0) return; var dpr=Math.min(2,window.devicePixelRatio||1), w=BOXW, h=BOXH; if(!w||!h) return; stars.width=Math.round(w*dpr); stars.height=Math.round(h*dpr);
  var g=stars.getContext('2d'), seed=20261202, n=Math.round(w*h/620*STARD*Math.min(2,STARS)); function rnd(){ seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; }
  // One star in each cell of an even grid, at a random spot inside its cell: random to the eye, but never clumped or bare.
  // Towards the box edges the stars thin out and dim, matching the backdrop's fade into the page.
  var cols=Math.max(1,Math.round(Math.sqrt(n*w/h))), rows=Math.max(1,Math.round(n/cols)), cw=w/cols, ch=h/rows;
  g.scale(dpr,dpr); for(var i=0;i<cols*rows;i++){ var x=((i%cols)+rnd())*cw, y=(Math.floor(i/cols)+rnd())*ch, m=Math.pow(rnd(),5), t=rnd(), c=t<0.10?'255,222,170':t<0.30?'178,205,255':'240,242,248';   // m: most stars are faint, a few are bright
    var ef=EXT>0?Math.min(1,x/(FD.l||1),(w-x)/(FD.r||1))*Math.min(1,y/(FD.t||1),(h-y)/(FD.b||1)):1; ef=ef*ef*(3-2*ef); if(ef<0.02) continue;
    var r=0.34+m*0.95, a=Math.min(1,(0.15+m*0.85)*STARB)*ef;
    if(m>0.5){ var gl=g.createRadialGradient(x,y,0,x,y,r*4.5); gl.addColorStop(0,'rgba('+c+','+Math.min(0.28,a*0.26).toFixed(3)+')'); gl.addColorStop(1,'rgba('+c+',0)'); g.fillStyle=gl; g.beginPath(); g.arc(x,y,r*4.5,0,6.2832); g.fill(); }
    g.fillStyle='rgba('+c+','+a.toFixed(3)+')'; g.beginPath(); g.arc(x,y,r,0,6.2832); g.fill(); }
  stars.classList.add('on'); }
// Between "the whole disc fits" and "the disc fills the box" the box would cut the globe's edge in a straight line.
// Flights never stop in that range (see fitZoom); while a hand zoom passes through it, the box edges fade out softly instead of cutting.
// The glow is drawn wider than the planet, so it reaches the box edges before the planet does. It fades out towards each box edge
// (measured in the box's own frame, whatever size the glow is) so the box never cuts it in a straight line.
function rimEdge(d,s){ var mn=Math.min(W,H), t=Math.max(0,Math.min(1,(d-D)/Math.max(1,mn*0.9-D))), k=0.07*(0.3+0.7*t), fx=W*k, fy=H*k, ax=(s-W)/2, ay=(s-H)/2;
  var ln=function(dir,a,b,f){ return 'linear-gradient(to '+dir+',transparent '+a.toFixed(1)+'px,#000 '+(a+f).toFixed(1)+'px,#000 '+(s-b-f).toFixed(1)+'px,transparent '+(s-b).toFixed(1)+'px)'; };
  var m=RIMLIT+','+ln('right',ax-GOX,ax+GOX,fx)+','+ln('bottom',ay-GOY,ay+GOY,fy);
  rim.style.webkitMaskImage=m; rim.style.webkitMaskComposite='source-in'; rim.style.maskImage=m; rim.style.maskComposite='intersect'; }
function rimSize(d){ var s=d/HALO; rim.style.width=rim.style.height=s+'px'; if(FILM){ var tf='translate(calc(-50% + '+GOX.toFixed(1)+'px),calc(-50% + '+GOY.toFixed(1)+'px))'; rim.style.transform=tf; sun.style.transform=tf; } rim.style.visibility=d>Math.min(W,H)*1.7?'hidden':'visible'; starMask(d); rimEdge(d,s);
  sun.style.width=sun.style.height=d+'px'; var so=Math.max(0,Math.min(1,1.1-(Math.log2(d/D))/0.55)); sun.style.opacity=so.toFixed(3); sun.style.visibility=so>0?'visible':'hidden';
  stage.classList.toggle('soft',!FILM&&d>Math.min(W,H)*0.9&&d<Math.hypot(W,H)*1.04); }
function fitZoom(z,lat){ var diag=Math.hypot(W,H), zFit=zoomFor(Math.min(W,H)*0.86,lat), zFill=zoomFor(diag,lat); if(z<=zFit||z>=zFill) return z;
  return diam(z,lat)>diag*0.8?zFill:Math.min(z,zoomFor(D,lat)); }
place(); rimSize(D); requestAnimationFrame(function(){ rim.classList.add('on'); sun.classList.add('on'); requestAnimationFrame(drawStars); });   // the stars are drawn after the first paint, never before the still
// The box can move when fonts arrive or the window changes; the backdrop follows it.
function replace(){ if(place()){ drawStars(); } starMask(lastD||D); rimEdge(lastD||D,(lastD||D)/HALO); }
if('ResizeObserver' in window) new ResizeObserver(function(){ W=stage.clientWidth; H=stage.clientHeight; replace(); }).observe(HOST); else window.addEventListener('resize',replace);
still.onload=function(){ PERF.t.still=Math.round(performance.now()-T0); warm(); requestAnimationFrame(function(){ still.classList.add('in'); }); };
still.src=CFG.still||(BASE+'proto/'+(small?'still-1000.webp':'still-2000.webp'));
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

// While the engine downloads, fetch what the first view will need, so it is already in the browser's cache when the engine asks:
// the engine's worker file, and the far and cloud tiles for the side of the globe that faces the viewer at the start.
var warmed=false; function warm(){ if(warmed||num('warm',0)<=0) return; warmed=true;   // off by default: in simulation it did not help; ?warm=1 lets it be compared on a real connection var u=[], k=function(t,z,x,y){ return t.replace('{z}',z).replace('{x}',x).replace('{y}',y); };
  if(/\.mjs$/.test(LIB)) u.push(LIB.replace(/\.mjs$/,'-worker.mjs'));
  // These are exactly the tiles the engine asks for at the starting view (measured, the same on desktop and phone). If START changes, measure again.
  [[0,0,4],[1,0,5],[2,0,5],[3,0,5],[4,0,3],[5,0,0],[6,0,0],[7,0,0]].forEach(function(c){ for(var y=c[1];y<=c[2];y++) u.push(k(FAR,3,c[0],y)); });
  if(CLOUD>0) [[0,0,3],[1,0,3],[2,0,1],[3,0,0]].forEach(function(c){ for(var y=c[1];y<=c[2];y++) u.push(k(CLOUDS,2,c[0],y)); });
  // Low priority, and only once the still picture has arrived, so they never hold up the still, the engine or the data.
  u.forEach(function(a){ try{ fetch(a,{priority:'low'}).then(function(r){ return r.blob(); }).catch(function(){}); }catch(e){} }); }
setTimeout(warm,600);

var fontsReady=(document.fonts&&document.fonts.load)?Promise.all([document.fonts.load('500 16px "Jost Medium"'),document.fonts.load('600 16px "Jost Semibold"')]).catch(function(){}):Promise.resolve();
var fontsSoon=Promise.race([fontsReady,new Promise(function(r){ setTimeout(r,800); })]);
// Which outside tile addresses work is remembered for a week, so only the first visit has to test them.
var SRC=null; try{ var cs=JSON.parse(localStorage.getItem('g2src')||'null'); if(cs&&Date.now()-cs.t<6048e5&&(cs.bm||cs.s2)&&!Q.has('reprobe')) SRC=cs; }catch(e){}
// Self-hosted imagery (not switched on yet): window.VV_GLOBE2.pm = { bm: "<address of bluemarble.pmtiles>", s2: "<address of s2-2016.pmtiles>", night: "<blackmarble.pmtiles>", maxz: 10.5 }.
// When it is set, no outside tile service is contacted.
var PM=CFG.pm||null;
function loadScript(u){ return new Promise(function(ok,no){ var e=document.createElement('script'); e.src=u; e.onload=ok; e.onerror=no; document.head.appendChild(e); }); }
var pOut=(CFG.bm||CFG.s2||PM)?null:SRC; if(PM) pOut=loadScript(PM.lib||'https://cdn.jsdelivr.net/npm/pmtiles@4.5.0/dist/pmtiles.js').then(function(){ return {bm:PM.bm?'pmtiles://'+PM.bm:null,s2:PM.s2?'pmtiles://'+PM.s2:null}; },function(){ return {bm:null,s2:null}; });
else pOut=pOut?Promise.resolve(pOut):Promise.all([new Promise(function(r){ probe(BM,r); }),new Promise(function(r){ probe(S2,r); })]).then(function(a){ var o={bm:a[0],s2:a[1],t:Date.now()}; try{ if(o.bm||o.s2) localStorage.setItem('g2src',JSON.stringify(o)); }catch(e){} return o; });

// Two things load side by side: the data (which starts the interface) and the map engine (which starts the globe).
// Whichever arrives second links the two. Neither waits for the other to draw what it can.
var VVJ=null, CDCJ=null, UI=null, ENG=null, linked=false, liveDone=false;
function link(){ if(linked||!UI||!ENG) return; linked=true; UI.setGlobe(ENG.api); ENG.tryAdd(); if(liveDone) UI.live(); }
// Data: when the page names a feed (VV_GLOBE2.data / .cdc), try it first; if it cannot be read in time or is not the
// expected shape, load the globe's own files under base instead. The host element records which was used
// (data-vv-source: files | feed | fallback) and the read dates, so a check can tell when the globe is on its saved copy.
var OWN_D=BASE+'data/destinations.json', OWN_C=BASE+'data/cdc.json', SRCMODE=(CFG.data||CFG.cdc)?'feed':'files';
function getJSONt(u,ms){ var c=('AbortController' in window)?new AbortController():null, t=c?setTimeout(function(){ c.abort(); },ms):0;
  return fetch(u,c?{signal:c.signal}:undefined).then(function(r){ if(!r.ok) throw new Error(u+' '+r.status); return r.json(); }).then(function(j){ clearTimeout(t); return j; },function(e){ clearTimeout(t); throw e; }); }
function okD(j){ if(!j||!Array.isArray(j.dest)||j.dest.length<200||!j.read) throw new Error('feed: destinations not in the expected shape'); return j; }
function okC(j){ if(!j||!Array.isArray(j.n)||!j.read) throw new Error('feed: CDC notices not in the expected shape'); return j; }
function fellBack(e){ SRCMODE='fallback'; PERF.err.push('feed: '+String(e)); }
var pD=(CFG.data&&DURL!==OWN_D)?getJSONt(DURL,CFG.feedMs||6000).then(okD).catch(function(e){ fellBack(e); return getJSON(OWN_D); }):getJSON(DURL);
var pC=(CFG.cdc&&CDCU!==OWN_C)?getJSONt(CDCU,CFG.feedMs||6000).then(okC).catch(function(e){ fellBack(e); return getJSON(OWN_C); }):getJSON(CDCU);
var pData=Promise.all([pD,pC.catch(function(){ return null; })]).then(function(a){ VVJ=a[0]; CDCJ=a[1]; PERF.t.data=Math.round(performance.now()-T0);
  try{ HOST.setAttribute('data-vv-source',SRCMODE); HOST.setAttribute('data-vv-read',String(VVJ.read||'')); HOST.setAttribute('data-vv-cdc-read',String((CDCJ&&CDCJ.read)||'')); }catch(x){}
  uiStart(); link(); });
pData.catch(function(e){ showFallback(e); });
var pLib=import(/* webpackIgnore: true */ LIB);
pLib.then(function(m){ start(m.default||m); link(); }).catch(function(e){ showFallback(e); });

function start(ml){
  PERF.t.libs=Math.round(performance.now()-T0);
  var bmUrl=null, s2Url=null, nightUrl=null, nightOn=false, nightState=0;
  var TS=HD?128:256;   // outside tiles are drawn at their standard size to keep the number of requests down (?hd doubles the detail and quadruples the requests)
  var bmIn=FAROUT, farOp=1, cloudK=1;
  // Far view: one fixed level of our own tiles over the whole disc, so it is evenly sharp everywhere.
  var sources={far:{type:'raster',tiles:[FAR],tileSize:128,minzoom:0,maxzoom:3}}, layers=[{id:'far',type:'raster',source:'far',paint:{'raster-fade-duration':0,'raster-opacity':1}}];
  function cloudOp(){ return ['interpolate',['linear'],['zoom'],2.6,CLOUD*cloudK,4.2,0]; }
  if(CLOUD>0){ sources.cl={type:'raster',tiles:[CLOUDS],tileSize:128,minzoom:0,maxzoom:2};
    layers.push({id:'cl',type:'raster',source:'cl',maxzoom:4.3,paint:{'raster-fade-duration':0,'raster-opacity':cloudOp()}}); }
  var maxZ=4.5, minZ=Math.max(0.3,Z0-0.5);
  function under(){ return map.getLayer('cl')?'cl':(map.getLayer('c-fill')?'c-fill':undefined); }
  // The outside imagery (NASA GIBS, then Sentinel-2) is added once we know which addresses answer. Nothing at the first view needs it.
  var pmOn=false; function pmReady(){ if(pmOn||!PM||!window.pmtiles) return; pmOn=true; ml.addProtocol('pmtiles',new window.pmtiles.Protocol().tile); }
  function rsrc(u,mz){ return u.indexOf('pmtiles://')===0?{type:'raster',url:u,tileSize:TS}:{type:'raster',tiles:[u],tileSize:TS,maxzoom:mz}; }
  function addOutside(o){ if(!o) return; pmReady(); bmUrl=o.bm||null; s2Url=o.s2||null; PERF.src={bm:bmUrl,s2:s2Url}; if(!bmUrl&&!s2Url) return;
    var before=map.getLayer('night')?'night':under(), bmOut=s2Url?S2IN+1.05:24;
    if(bmUrl){ map.addSource('bm',rsrc(bmUrl,8));
      map.addLayer({id:'bm',type:'raster',source:'bm',minzoom:bmIn-0.3,maxzoom:bmOut,paint:{'raster-fade-duration':200,'raster-opacity':['interpolate',['linear'],['zoom'],bmIn,0,bmIn+0.6,1],'raster-contrast':GR.bm.c,'raster-saturation':GR.bm.s,'raster-brightness-max':GR.bm.b}},before); }
    if(s2Url){ var s2a=bmUrl?S2IN:bmIn; map.addSource('s2',rsrc(s2Url,14));
      map.addLayer({id:'s2',type:'raster',source:'s2',minzoom:s2a-0.3,paint:{'raster-fade-duration':200,'raster-opacity':['interpolate',['linear'],['zoom'],s2a,0,s2a+(bmUrl?1:0.6),1],'raster-contrast':GR.s2.c,'raster-saturation':GR.s2.s,'raster-brightness-max':GR.s2.b}},before); }
    farOp=['interpolate',['linear'],['zoom'],bmIn,1,bmIn+0.6,0]; if(!flying&&!nightOn) map.setPaintProperty('far','raster-opacity',farOp);
    if(nightOn||flying){ ['bm','s2'].forEach(function(id){ if(map.getLayer(id)) map.setLayoutProperty(id,'visibility','none'); }); }
    maxZ=s2Url?(PM&&PM.maxz?PM.maxz:MAXZ):7; if(!nightOn) map.setMaxZoom(maxZ); }
  function count(u){ var t=PERF.tiles; if(u.indexOf('/tiles/far/')>0) t.far++; else if(u.indexOf('/tiles/clouds/')>0) t.clouds++; else if(bmUrl&&u.indexOf(bmUrl.split('{z}')[0])===0) t.bm++; else if(s2Url&&u.indexOf(s2Url.split('{z}')[0])===0) t.s2++; else if(nightUrl&&u.indexOf(nightUrl.split('{z}')[0])===0) t.night++; }
  var map=new ml.Map({container:mapEl,attributionControl:false,center:[START.lng,START.lat],zoom:Z0,minZoom:minZ,maxZoom:maxZ,
    dragRotate:false,pitchWithRotate:false,touchPitch:false,renderWorldCopies:false,canvasContextAttributes:{antialias:true},
    transformRequest:function(u){ count(u); return {url:u}; },
    style:{version:8,projection:{type:'globe'},sources:sources,layers:layers}});
  pOut.then(function(o){ if(map.loaded()) addOutside(o); else map.once('load',function(){ addOutside(o); }); });
  window.__g2map=map; if(map.touchZoomRotate) map.touchZoomRotate.disableRotation(); if(map.keyboard&&map.keyboard.disableRotation) map.keyboard.disableRotation();
  map.getCanvas().style.touchAction='none';
  map.on('error',function(e){ var m=String(e&&e.error&&e.error.message||e); if(PERF.err.length<20&&PERF.err.indexOf(m)<0) PERF.err.push(m); });

  // Frame timing for the first 12 seconds, counted from the globe's first frame.
  var lastF=performance.now(); (function tick(now){ var d=now-lastF; lastF=now; if(now-T0<12000){ if(d>50&&PERF.t.first) PERF.long.push([Math.round(now-T0),Math.round(d)]); requestAnimationFrame(tick); } })(lastF);

  // Wheel: the same rule as the current homepage globe. The wheel zooms only after the globe has been clicked, so it never
  // traps page scrolling. Trackpad pinch (which arrives as ctrl+wheel) and touch pinch always zoom. The hint shows once per visit.
  var armed=false, hintT=null, hinted=false; try{ hinted=!!sessionStorage.getItem('g2hint'); }catch(e){}
  mapEl.addEventListener('wheel',function(ev){ if(!armed&&!ev.ctrlKey){ ev.stopPropagation(); if(!hinted){ hinted=true; try{ sessionStorage.setItem('g2hint','1'); }catch(e){} hint.classList.add('on'); clearTimeout(hintT); hintT=setTimeout(function(){ hint.classList.remove('on'); },3000); } } else { stopTween(); if(UI) UI.touched(); } },true);
  stage.addEventListener('pointerdown',function(ev){ if(ev.pointerType==='mouse'){ armed=true; hint.classList.remove('on'); } },true);
  stage.addEventListener('mouseleave',function(){ armed=false; });
  mapEl.addEventListener('pointerdown',function(){ stopTween(); if(UI) UI.touched(); },true);
  map.on('dragend',function(){ if(UI) UI.nudgeIdle(); });
  map.on('moveend',function(e){ if(e&&e.originalEvent&&UI) UI.nudgeIdle(); });
  map.on('dblclick',function(){ if(UI) UI.dbl(); });

  var flying=false, hiState=0, plState=0, dataAdded=false, loaded=false, took=false;
  var dest=[], byId={}, bySlug={}, colC={}, colP={}, lastFoc=null;
  PERF.state=function(){ return {flying:flying,armed:armed,places:plState,hi:hiState,night:nightOn,data:dataAdded,linked:linked}; };
  var HALO='rgba(4,18,31,0.92)';
  // Key island names for the far view, so the open oceans do not read as empty. Listed in priority order: when two would touch, the later one is left out.
  // Destinations (by slug) use their own name and open their card; the rest are a name and a dot only.
  var OCEAN=['french-polynesia','fiji','new-zealand','papua-new-guinea','guam','samoa','solomon-islands','new-caledonia','tonga','cook-islands','vanuatu','palau','marshall-islands','kiribati','maldives','seychelles','mauritius','bermuda','cape-verde'];
  var OCEANX=[['Hawaii',20.8,-156.9],['Galápagos',-0.62,-90.45],['Easter Island',-27.12,-109.36],['Azores',38.6,-28.0]];
  if(FILM){ window.__filmOcean=OCEAN.slice(); window.__filmOceanX=OCEANX.slice(); }
  var TAP=[];
  function cfeat(f){ var d=byId[f.id]; return {type:'Feature',geometry:unwrap(f.geometry),properties:{fid:f.id,has:d?1:0}}; }
  function addData(){
    dest=VVJ.dest; dest.forEach(function(d){ if(d.id) byId[d.id]=d; bySlug[d.s]=d; });
    var fade=['interpolate',['linear'],['zoom'],2,1,7,0.55,10.5,0.22];
    map.addSource('c',{type:'geojson',promoteId:'fid',data:{type:'FeatureCollection',features:VVJ.feats.map(cfeat)}});
    // Colours come from the interface (one function per view), so the map always matches the key and the cards.
    map.addLayer({id:'c-fill',type:'fill',source:'c',filter:['==',['get','has'],1],paint:{'fill-color':['to-color',['coalesce',['feature-state','col'],'rgba(0,0,0,0)']],'fill-opacity':fade}});
    map.addLayer({id:'c-line',type:'line',source:'c',paint:{'line-color':['case',['==',['get','has'],1],'rgba(212,185,124,0.55)','rgba(255,255,255,0.12)'],'line-width':['interpolate',['linear'],['zoom'],1,0.5,8,1.2]}});
    map.addLayer({id:'c-sel',type:'line',source:'c',filter:['==',['get','has'],1],paint:{'line-color':['case',['boolean',['feature-state','sel'],false],'rgba(255,255,255,1)','rgba(255,255,255,0)'],'line-width':1.6}});
    map.addSource('arc',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
    // Under the gold line, its soft shadow on the surface. The line itself is drawn above the globe (see arc()).
    map.addLayer({id:'arc',type:'line',source:'arc',layout:{'line-cap':'round'},paint:{'line-color':'rgba(2,8,18,0.42)','line-width':['interpolate',['exponential',2],['zoom'],0,1.1*ARCW,12,1.1*ARCW*4096],'line-blur':2.5}});
    var pts=dest.filter(function(d){ return d.c; }).slice().sort(function(a,b){ return (b.ar||0)-(a.ar||0); });
    var pf=pts.map(function(d,i){ var o=OCEAN.indexOf(d.s); return {type:'Feature',geometry:{type:'Point',coordinates:[d.c[1],d.c[0]]},properties:{s:d.s,n:d.n,rank:i,poly:d.poly?1:0,oc:o<0?-1:o+2,tiny:(d.ar||0)<0.001?1:0}}; });
    map.addSource('ox',FSRC('n',{type:'geojson',data:{type:'FeatureCollection',features:OCEANX.map(function(r,i){ return {type:'Feature',geometry:{type:'Point',coordinates:[r[2],r[1]]},properties:{n:r[0],oc:i===0?0:10+i}}; })}}));
    map.addSource('p',{type:'geojson',promoteId:'s',data:{type:'FeatureCollection',features:pf}});
    map.addSource('st',FSRC('i',{type:'geojson',data:{type:'FeatureCollection',features:[]}}));
    map.addSource('ct',FSRC('i',{type:'geojson',data:{type:'FeatureCollection',features:[]}}));
    map.addSource('tw',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
    var PC=['to-color',['coalesce',['feature-state','col'],'#D4B97C']];
    map.addLayer({id:'p-dot',type:'circle',source:'p',filter:['==',['get','poly'],0],minzoom:1.6,paint:{'circle-radius':['interpolate',['linear'],['zoom'],2,2.5,6,5],'circle-color':PC,'circle-stroke-color':'#071C2F','circle-stroke-width':1}});
    map.addLayer({id:'p-sel',type:'circle',source:'p',filter:['==',['get','poly'],0],paint:{'circle-radius':['interpolate',['linear'],['zoom'],1,6,6,10],'circle-color':'rgba(0,0,0,0)','circle-stroke-color':['case',['boolean',['feature-state','sel'],false],'rgba(255,255,255,1)','rgba(255,255,255,0)'],'circle-stroke-width':1.6}});
    // States and provinces, then towns, then cities, then countries: layers higher in this list win when names would overlap.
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
    map.addLayer({id:'oc-dot',type:'circle',source:'p',maxzoom:1.6,filter:['all',['>=',['get','oc'],0],['==',['get','poly'],0]],paint:{'circle-radius':2.2,'circle-color':PC,'circle-stroke-color':'#071C2F','circle-stroke-width':1}});
    map.addLayer({id:'oc-dot2',type:'circle',source:'p',maxzoom:4.1,filter:['all',['>=',['get','oc'],0],['==',['get','poly'],1],['==',['get','tiny'],1]],paint:{'circle-radius':['interpolate',['linear'],['zoom'],1,2.2,4,3],'circle-color':PC,'circle-stroke-color':'#071C2F','circle-stroke-width':1}});
    map.addLayer({id:'ox-dot',type:'circle',source:'ox',maxzoom:5.2,paint:{'circle-radius':['interpolate',['linear'],['zoom'],1,1.6,5,2.6],'circle-color':'#F4EDDF','circle-stroke-color':'#04121f','circle-stroke-width':1}});
    var ocLay={'text-field':['get','n'],'text-font':['Jost Semibold'],'text-size':['interpolate',['linear'],['zoom'],1,10.5,2.2,11.5,4,13,9,18],'text-letter-spacing':0.02,'text-variable-anchor':['top','bottom','left','right'],'text-radial-offset':0.55,'text-justify':'auto','text-padding':3,'symbol-sort-key':['get','oc'],'text-max-width':7};
    var ocPaint={'text-color':'rgba(255,255,255,0.92)','text-halo-color':HALO,'text-halo-width':1.4,'text-halo-blur':0.6};
    map.addLayer({id:'ox-n',type:'symbol',source:'ox',maxzoom:5.2,layout:ocLay,paint:ocPaint});
    map.addLayer({id:'oc-n',type:'symbol',source:'p',filter:['>=',['get','oc'],0],layout:ocLay,paint:ocPaint});
    var off=['case',['==',['get','poly'],0],['literal',[0,-0.9]],['literal',[0,0]]];
    // How many country names are in play at each distance, the same steps as the current homepage globe (largest countries first).
    // At region-chip distance every country is in play; names that would touch are still left out, larger countries winning.
    var NT=[[0,10,0],[10,24,zoomOf(2.4,50)-0.03],[24,50,zoomOf(1.7,50)-0.03],[50,95,zoomOf(1.2,50)-0.03],[95,9999,zoomOf(0.8,50)-0.03]]   // worked out for a view centred at 50 degrees, the furthest any region chip sits from the equator;
    TAP=['n-sel'].concat(NT.map(function(b,i){ return 'n-'+i; }),['oc-n','oc-dot','oc-dot2','p-dot','c-fill']);
    NT.map(function(b,i){ return [b,i]; }).reverse().forEach(function(q){ var b=q[0], i=q[1];   // added smallest first, so the largest countries sit on top and win
 map.addLayer({id:'n-'+i,type:'symbol',source:'p',minzoom:b[2],filter:['all',['>=',['get','rank'],b[0]],['<',['get','rank'],b[1]],['<',['get','oc'],0]],   // the ocean-list places keep their own name layer at every distance
     
      layout:{'text-field':['get','n'],'text-font':['Jost Semibold'],'text-size':['interpolate',['linear'],['zoom'],1.5,12,5,15,9,18],'text-letter-spacing':0.02,'text-padding':5,'symbol-sort-key':['get','rank'],'text-max-width':8,'text-offset':off},
      paint:{'text-color':'#FFFFFF','text-halo-color':HALO,'text-halo-width':1.5,'text-halo-blur':0.6}}); });
    // The selected (or spotlit) country's name always shows, a little larger.
    map.addLayer({id:'n-sel',type:'symbol',source:'p',filter:['==',['get','s'],''],
      layout:{'text-field':['get','n'],'text-font':['Jost Semibold'],'text-size':['interpolate',['linear'],['zoom'],1.5,15,5,18,9,21],'text-letter-spacing':0.02,'text-padding':4,'text-max-width':8,'text-offset':off,'text-allow-overlap':true},
      paint:{'text-color':'#FFFFFF','text-halo-color':HALO,'text-halo-width':1.8,'text-halo-blur':0.6}});
    TAP.forEach(function(id){ map.on('mouseenter',id,function(){ map.getCanvas().style.cursor='pointer'; }); map.on('mouseleave',id,function(){ map.getCanvas().style.cursor=''; }); });
    dataAdded=true; repaint();
  }
  // Paints the map from the interface's current view and selection. Only values that changed are sent to the map.
  function repaint(){ if(!dataAdded||!UI) return; var foc=UI.foc();
    dest.forEach(function(d){
      if(d.id){ var c=UI.cap({id:d.id}); if(colC[d.id]!==c){ colC[d.id]=c; map.setFeatureState({source:'c',id:d.id},{col:c}); } }
      if(d.c){ var s=UI.solid(d); if(colP[d.s]!==s){ colP[d.s]=s; map.setFeatureState({source:'p',id:d.s},{col:s}); } } });
    // The outline of the open country is switched by a per-country flag, which costs nothing; only its larger name needs the map to re-lay a layer.
    if(foc!==lastFoc){ if(lastFoc){ if(lastFoc.id) map.setFeatureState({source:'c',id:lastFoc.id},{sel:false}); map.setFeatureState({source:'p',id:lastFoc.s},{sel:false}); }
      if(foc){ if(foc.poly&&foc.id) map.setFeatureState({source:'c',id:foc.id},{sel:true}); else map.setFeatureState({source:'p',id:foc.s},{sel:true}); }
      map.setFilter('n-sel',['==',['get','s'],(foc&&foc.s)||'']); lastFoc=foc; }
    // Clouds thin when a country is open, during the tour, or in a health view, so they never hide the map.
    var k=(UI.sel()?0.2:(foc?0.55:1))*(UI.view()==='adv'?1:0.45)*(nightOn?0:1); if(k!==cloudK){ cloudK=k; if(map.getLayer('cl')) map.setPaintProperty('cl','raster-opacity',cloudOp()); } }
  var CITYZ=[4,5,6,7];   // whole numbers: the map applies these per tile level, so a fraction rounds up anyway
  function loadPlaces(){ if(plState||!map.getSource('st')) return; plState=1; getJSON(PLACES).then(function(P){
      map.getSource('st').setData({type:'FeatureCollection',features:P.states.map(function(s,si){ return {type:'Feature',geometry:{type:'Point',coordinates:[s[2],s[1]]},properties:{n:s[0],z:s[3],i:'s'+si}}; })});
      map.getSource('ct').setData({type:'FeatureCollection',features:P.cities.map(function(c,ci){ return {type:'Feature',geometry:{type:'Point',coordinates:[c[2],c[1]]},properties:{n:c[0],t:c[3],z:CITYZ[c[3]]||7,i:'c'+ci}}; })}); if(FILM) window.__filmPlaces=P; plState=2; }).catch(function(){ plState=3; }); }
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
  function loadHi(){ if(hiState||!dataAdded) return; hiState=1; getJSON(HI).then(function(hi){ var s=map.getSource('c'); if(s) s.setData({type:'FeatureCollection',features:hi.map(cfeat)}); hiState=2; }).catch(function(){ hiState=3; }); }

  // Handover: everything the live globe needs is added and drawn while it is still hidden. The fade itself does no work.
  // Handover with no work in it. The live globe draws from the start underneath the still picture, which exactly covers it, so nothing is
  // switched on at the handover. Once the finished globe (shading, borders and names) is ready underneath the still
  // picture, which exactly covers it. The still then fades away over about a second, so the planet stays put while the shading and names
  // appear to fade in. The fade is done by the browser's compositor alone: no script runs and nothing is redrawn while it happens.
  function takeover(){ if(took) return; took=true; PERF.t.first=Math.round(performance.now()-T0);
    var wait=Math.max(0,HOLD-(performance.now()-stillAt));   // let the still finish easing in first
    setTimeout(function(){ quiet(function(){ mapEl.classList.add('ready'); requestAnimationFrame(function(){ requestAnimationFrame(function(){
      still.classList.add('out'); PERF.t.live=Math.round(performance.now()-T0);
      setTimeout(function(){ still.style.visibility='hidden'; liveDone=true; if(linked) UI.live(); },1200); }); }); }); },wait); }
  // The map starts as soon as the engine is ready. Shading and names are added when the data arrives; if the data is slow,
  // the handover goes ahead without them after a short wait and they are added afterwards.
  function tryAdd(){ if(!loaded||!linked||dataAdded) return; fontsSoon.then(function(){ if(dataAdded) return; addData(); PERF.t.shade=Math.round(performance.now()-T0); }); }
  // Shading and names are added as soon as the map's style is ready, so they are prepared while the first tiles are still arriving.
  map.once('style.load',function(){ loaded=true; tryAdd(); });
  map.on('load',function(){ if(!loaded){ loaded=true; tryAdd(); }
    function go(){ PERF.t.tiles=Math.round(performance.now()-T0); takeover(); }
    if(dataAdded){ if(map.loaded()&&!map.isMoving()) map.once('idle',go); else map.once('idle',go); map.triggerRepaint(); return; }
    // The data is late: wait a little for it, then hand over as a bare planet; the shading fades in when it arrives.
    var t=setTimeout(go,1200); pData.then(function(){ fontsSoon.then(function(){ setTimeout(function(){ clearTimeout(t); map.once('idle',go); map.triggerRepaint(); setTimeout(go,900); },0); }); }); });
  setTimeout(function(){ if(!took&&map.isStyleLoaded&&map.isStyleLoaded()) takeover(); },9000);

  // Film mode: a stop is framed above the middle of the box, so the globe's centre is worked out from the map itself (the centre of
  // the circle through three places 40 degrees from the view's centre) and the glow, the shading and the star mask follow it.
  function filmCentre(){ try{ var c=map.getCenter(), A=40*Math.PI/180, la=c.lat*Math.PI/180, lg=c.lng*Math.PI/180, P=[0,120,240].map(function(b){ b=b*Math.PI/180;
      var l2=Math.asin(Math.sin(la)*Math.cos(A)+Math.cos(la)*Math.sin(A)*Math.cos(b)), g2=lg+Math.atan2(Math.sin(b)*Math.sin(A)*Math.cos(la),Math.cos(A)-Math.sin(la)*Math.sin(l2)); return map.project([g2*180/Math.PI,l2*180/Math.PI]); });
    var a=P[0], b=P[1], q=P[2], dd=2*(a.x*(b.y-q.y)+b.x*(q.y-a.y)+q.x*(a.y-b.y)), ex=-((map.getPadding().right||0)-(map.getPadding().left||0))/2, ey=-((map.getPadding().bottom||0)-(map.getPadding().top||0))/2, x=ex, y=ey;
    if(Math.abs(dd)>1e-6){ var a2=a.x*a.x+a.y*a.y, b2=b.x*b.x+b.y*b.y, q2=q.x*q.x+q.y*q.y, ux=(a2*(b.y-q.y)+b2*(q.y-a.y)+q2*(a.y-b.y))/dd-W/2, uy=(a2*(q.x-b.x)+b2*(a.x-q.x)+q2*(b.x-a.x))/dd-H/2;
      if(isFinite(ux)&&isFinite(uy)&&Math.hypot(ux-ex,uy-ey)<0.25*Math.max(W,H)){ x=ux; y=uy; } }
    GOX=x; GOY=y; }catch(e){} }
  map.on('move',function(){ if(FILM){ filmCentre(); rimSize(filmDiam(map)); } else rimSize(diam(map.getZoom(),map.getCenter().lat)); });
  map.on('zoom',function(){ var z=map.getZoom(); if(z>3) loadPlaces(); if(z>4.2) loadHi(); if(z>5.6&&!twMid) loadTowns(); });

  // A long flight draws only the far tiles while it moves, then loads the detailed tiles once at the destination.
  // The detailed imagery fades out before it is switched off and fades back in on arrival, so nothing pops. Short hops keep it on.
  var OPX={}, fadeT=null;
  function fadeOut(id){ if(!map.getLayer(id)) return; if(!OPX[id]) OPX[id]=map.getPaintProperty(id,'raster-opacity'); map.setPaintProperty(id,'raster-opacity-transition',{duration:260,delay:0}); map.setPaintProperty(id,'raster-opacity',0); }
  function fadeIn(id){ if(!map.getLayer(id)) return; map.setLayoutProperty(id,'visibility','visible'); map.setPaintProperty(id,'raster-opacity-transition',{duration:450,delay:0}); if(OPX[id]) map.setPaintProperty(id,'raster-opacity',OPX[id]); }
  function flight(on){ if(nightOn) return; clearTimeout(fadeT);
    if(on){ map.setPaintProperty('far','raster-opacity',1); ['bm','s2'].forEach(fadeOut); fadeT=setTimeout(function(){ if(flying) ['bm','s2'].forEach(function(id){ if(map.getLayer(id)) map.setLayoutProperty(id,'visibility','none'); }); },280); }
    else { ['bm','s2'].forEach(fadeIn); map.once('idle',function(){ if(!flying&&!nightOn) map.setPaintProperty('far','raster-opacity',farOp); }); } }
  var flyN=0;
  // Camera moves, done the way the previous globe did them: latitude, longitude and distance each go straight from where they are to
  // where they are going, the longitude by the shortest way round, with a cubic ease in and out. Nothing else steers the globe meanwhile.
  function ease(t){ return t<0.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2; }
  var tw=null;
  function stopTween(){ if(!tw) return; cancelAnimationFrame(tw.raf); tw=null; if(flying){ flying=false; flight(false); } }
  function flyTo(o,ms){ stopTween(); var c=map.getCenter(), z0=map.getZoom(), a0=altOf(z0,c.lat), a1=altOf(o.zoom,o.center[1]), lng0=c.lng, lng1=o.center[0], p0=map.getPadding().right||0, p1=(o.padding&&o.padding.right)||0;
    while(lng0-lng1>180) lng0-=360; while(lng0-lng1<-180) lng0+=360;
    var far=Math.abs(o.zoom-z0)>1.2||Math.hypot(lng1-lng0,o.center[1]-c.lat)*Math.pow(2,z0)>260;   // a hop within the current view keeps its imagery
    spinV=0; api.lastMs=ms; if(far||flying){ flying=true; flight(true); }
    var t0=performance.now(), me=tw={raf:0};
    (function step(now){ if(tw!==me) return; var t=Math.max(0,Math.min(1,(now-t0)/ms)), e=ease(t), lat=c.lat+(o.center[1]-c.lat)*e, lng=lng0+(lng1-lng0)*e;
      lng=((lng+540)%360+360)%360-180;
      map.jumpTo({center:[lng,lat],zoom:t>=1?o.zoom:Math.max(minZ,Math.min(nightOn?7.5:maxZ,zoomOf(a0+(a1-a0)*e,lat))),padding:{top:0,bottom:0,left:0,right:p0+(p1-p0)*e}});
      if(t<1){ me.raf=requestAnimationFrame(step); return; } tw=null; if(flying){ flying=false; flight(false); } })(t0); }

  // The idle turn. It always turns the same way, eases in from rest over a couple of seconds, and gives way to anything else that
  // moves the globe. It turns more slowly when closer in, so the surface passes at the same pace, and never while a country is open.
  var held=false; mapEl.addEventListener('pointerdown',function(){ held=true; },true); window.addEventListener('pointerup',function(){ held=false; },true); window.addEventListener('pointercancel',function(){ held=false; },true);
  var spinWant=false, spinV=0, outK=0, focWas=false, holdTo=0, spinRAF=0, spinLast=0, lineNext=performance.now()+4000, lineT=null;
  function spinTick(now){ spinRAF=0; var dt=Math.min(0.05,(now-spinLast)/1000); spinLast=now;
    var foc=!!(UI&&UI.foc()); if(focWas&&!foc) holdTo=now+SHUT*1000; focWas=foc;   // a card has just closed: stay put for `shut` seconds, whatever else is scheduled
    var busy=flying||!!tw||map.isMoving(), ok=spinWant&&!busy&&!held&&!document.hidden&&!foc&&now>=holdTo;   // never while a country is open or spotlit: it must stay centred
    var target=ok?SPIN*Math.min(1,Math.pow(2,Z0-map.getZoom())):0; if(busy){ spinV=0; outK=0; } else { spinV+=(target-spinV)*Math.min(1,dt/2.2); outK+=((ok?1:0)-outK)*Math.min(1,dt/2.2); }   // takes a few seconds to reach speed, and to stop
    // While it turns it also drifts back to the opening view: out to the far distance and back to the opening latitude, starting gently.
    if(!busy&&spinV>0.005){ var c=map.getCenter(), z=map.getZoom(), e=(ok&&OUTT>0)?Math.min(1,dt/OUTT)*outK:0, la=c.lat+(START.lat-c.lat)*e, zh=zoomFor(D,la), mv={center:[c.lng-spinV*dt,la]};
      if(e>0&&z>zh){ mv.zoom=z-zh<0.003?zh:z+(zh-z)*e; } map.jumpTo(mv); }
    // Optional decoration: one gold arc at a time between two destinations on the side facing the viewer, a few seconds apart.
    if(LINES>0&&ok&&map.getZoom()<Z0+0.9&&spinV>SPIN*0.6&&dataAdded&&now>lineNext){ lineNext=now+(5200+Math.random()*3600)/LINES; var c2=map.getCenter(), near=dest.filter(function(d){ return d.c&&Math.abs(d.c[0]-c2.lat)<50&&Math.abs(((d.c[1]-c2.lng+540)%360)-180)<60; });
      for(var k=0;k<12&&near.length>3;k++){ var A=near[Math.floor(Math.random()*near.length)], B=near[Math.floor(Math.random()*near.length)], dg=Math.hypot(A.c[0]-B.c[0],((A.c[1]-B.c[1]+540)%360)-180);
        if(dg>22&&dg<85){ arc([{a:A.c[0],b:A.c[1],c:B.c[0],d:B.c[1]}]); clearTimeout(lineT); lineT=setTimeout(function(){ svg.style.opacity='0'; setTimeout(function(){ arc(null); svg.style.opacity=''; },520); },2300); break; } } }
    if(spinWant||spinV>0.005) spinRAF=requestAnimationFrame(spinTick); }
  function setSpin(on){ if(!on&&lineT){ clearTimeout(lineT); lineT=null; arc(null); svg.style.opacity=''; } spinWant=!!on&&SPIN>0&&!reduce; if(spinWant&&!spinRAF){ spinLast=performance.now(); spinRAF=requestAnimationFrame(spinTick); } }

  // Night view: NASA Black Marble (city lights), added the first time it is asked for. It covers the far and middle views;
  // the day imagery and the zoom limit come back when it is switched off.
  function setNight(on){ on=!!on; if(on===nightOn) return; nightOn=on;
    function apply(){ if(!nightUrl){ nightOn=false; $('night').classList.remove('on'); $('night').setAttribute('aria-pressed','false'); $('night').textContent='Night view not available'; $('night').disabled=true; return; }
      if(!map.getLayer('night')){ map.addSource('night',rsrc(nightUrl,8)); map.addLayer({id:'night',type:'raster',source:'night',paint:{'raster-fade-duration':250,'raster-opacity':0,'raster-opacity-transition':{duration:600},'raster-brightness-max':1,'raster-contrast':0.12}},under()); }
      ['bm','s2'].forEach(function(id){ if(map.getLayer(id)) map.setLayoutProperty(id,'visibility',nightOn?'none':'visible'); });
      map.setPaintProperty('night','raster-opacity',nightOn?1:0);
      map.setPaintProperty('far','raster-opacity',nightOn?0.16:(flying?1:farOp));
      if(nightOn&&map.getZoom()>7.5) map.easeTo({zoom:7.5,duration:reduce?0:500}); map.setMaxZoom(nightOn?7.5:maxZ); repaint(); }
    if(nightState===2||!on){ apply(); return; } if(nightState===1) return; nightState=1;
    if(PM){ pOut.then(function(){ pmReady(); nightUrl=PM.night&&pmOn?'pmtiles://'+PM.night:null; nightState=2; if(nightOn) apply(); }); return; }
    probe(NIGHT,function(u){ nightUrl=u; nightState=2; PERF.src.night=u; if(nightOn) apply(); }); }

  // A pulsing ring marks the open country, as on the current globe.
  var ringM=null, ringEl=document.createElement('div'); ringEl.className='vring'; ringEl.appendChild(document.createElement('i')); ringEl.appendChild(document.createElement('i'));
  function ring(d){ if(ringM){ ringM.remove(); ringM=null; } if(!d||!d.c||reduce) return; try{ ringM=new ml.Marker({element:ringEl,anchor:'center'}).setLngLat([d.c[1],d.c[0]]).addTo(map); }catch(e){} }
  // The gold line of a tour move. Like the previous globe's it arches above the surface, highest in the middle and higher for longer
  // journeys (the same rule: half the distance times 0.38), with a faint full line and a bright dash that runs ahead to the destination.
  // Timing copied from the previous globe: the dash is 35% of the line long, starts 30% of the way along, and moves forward one
  // line-length every 2.4 s. This engine cannot draw above its globe, so the line is drawn on a transparent layer over the map and
  // re-placed every frame from the camera's position; the part that passes behind the globe is left out.
  var arcRAF=0, NS='http://www.w3.org/2000/svg', svg=document.createElementNS(NS,'svg'), gBase=document.createElementNS(NS,'path'), gDash=document.createElementNS(NS,'g'), gHead=document.createElementNS(NS,'circle');
  svg.setAttribute('class','arcs'); svg.setAttribute('aria-hidden','true'); gBase.setAttribute('fill','none'); gBase.setAttribute('stroke-linecap','round'); gDash.setAttribute('class','dash');
  svg.appendChild(gBase); svg.appendChild(gDash); svg.appendChild(gHead); stage.appendChild(svg);
  var dashP=[]; for(var di=0;di<8;di++){ var dp=document.createElementNS(NS,'path'); dp.setAttribute('fill','none'); dp.setAttribute('stroke-linecap',di===7?'round':'butt'); gDash.appendChild(dp); dashP.push(dp); }
  function arc(a){ var s=map.getSource('arc'); cancelAnimationFrame(arcRAF); arcRAF=0; svg.style.display='none'; if(!s) return; var f=[], V=[];
    if(a&&a.length){ var r=Math.PI/180, la1=a[0].a*r, lo1=a[0].b*r, la2=a[0].c*r, lo2=a[0].d*r;
      var dd=2*Math.asin(Math.sqrt(Math.pow(Math.sin((la2-la1)/2),2)+Math.cos(la1)*Math.cos(la2)*Math.pow(Math.sin((lo2-lo1)/2),2))), pts=[], prev=null, cp=dd/2*0.38*1.5*ARCH;
      for(var i=0;i<=96&&dd>0.001;i++){ var t=i/96, A=Math.sin((1-t)*dd)/Math.sin(dd), B=Math.sin(t*dd)/Math.sin(dd), x=A*Math.cos(la1)*Math.cos(lo1)+B*Math.cos(la2)*Math.cos(lo2), y=A*Math.cos(la1)*Math.sin(lo1)+B*Math.cos(la2)*Math.sin(lo2), z=A*Math.sin(la1)+B*Math.sin(la2);
        var lo=Math.atan2(y,x)/r, la=Math.atan2(z,Math.sqrt(x*x+y*y))/r; if(prev!=null){ while(lo-prev>180) lo-=360; while(lo-prev<-180) lo+=360; } prev=lo; pts.push([lo,la]);
        V.push([x,y,z,1+3*t*(1-t)*cp]); }   // a point on the unit globe, and how far out from the centre the line is there
      if(pts.length>1) f.push({type:'Feature',geometry:{type:'LineString',coordinates:pts},properties:{}}); }
    s.setData({type:'FeatureCollection',features:f}); if(!f.length) return;
    var t0=performance.now(), N=V.length-1, gold=function(al){ return 'rgba(201,166,92,'+Math.min(1,al*ARCB).toFixed(3)+')'; }, lite=function(k,al){ return 'rgba('+Math.round(214+41*k)+','+Math.round(178+56*k)+','+Math.round(96+84*k)+','+Math.min(1,al*ARCB).toFixed(3)+')'; };
    svg.style.display='block';
    (function draw(now){ var c=map.getCenter(), r=Math.PI/180, l0=c.lng*r, p0=c.lat*r, R=diam(map.getZoom(),c.lat)/2, cc=map.project(c), cx=cc.x, cy=cc.y;
      // where each point of the line falls on the screen for the current view; null where it is behind the globe
      var ex=[-Math.sin(l0),Math.cos(l0),0], ny=[-Math.sin(p0)*Math.cos(l0),-Math.sin(p0)*Math.sin(l0),Math.cos(p0)], vz=[Math.cos(p0)*Math.cos(l0),Math.cos(p0)*Math.sin(l0),Math.sin(p0)], S=[];
      for(var i=0;i<=N;i++){ var v=V[i], h=v[3], sx=(v[0]*ex[0]+v[1]*ex[1])*h, sy=(v[0]*ny[0]+v[1]*ny[1]+v[2]*ny[2])*h, sz=(v[0]*vz[0]+v[1]*vz[1]+v[2]*vz[2])*h;
        S.push(sz<0&&sx*sx+sy*sy<1.02?null:[cx+R*sx,cy-R*sy]); }
      function path(i0,i1){ var d='', pen=false; for(var i=i0;i<=i1;i++){ var q=S[i]; if(!q){ pen=false; continue; } d+=(pen?'L':'M')+q[0].toFixed(1)+' '+q[1].toFixed(1); pen=true; } return d; }
      var W=Math.max(1.2,R/300*1.5)*ARCW;
      gBase.setAttribute('d',path(0,N)); gBase.setAttribute('stroke',gold(0.62)); gBase.setAttribute('stroke-width',W.toFixed(2));
      var tr=Q.has('arct')?num('arct',0):(now-t0)/2400, u0=0.30+tr, u1=Math.min(1,0.65+tr), head=null;   // ?arct=0.2 holds the dash at one moment, for checking only
      for(var j=0;j<8;j++){ var dp=dashP[j]; if(u0>=1){ dp.setAttribute('d',''); continue; } var a0=u0+(u1-u0)*j/8, a1=u0+(u1-u0)*(j+1)/8, i0=Math.floor(a0*N), i1=Math.min(N,Math.ceil(a1*N)), k=(j+1)/8;
        dp.setAttribute('d',path(i0,i1)); dp.setAttribute('stroke',lite(k,0.35+0.65*k)); dp.setAttribute('stroke-width',(W*(1.5+0.9*k)).toFixed(2)); if(j===7) head=S[i1]; }
      if(head&&u0<1){ gHead.setAttribute('cx',head[0].toFixed(1)); gHead.setAttribute('cy',head[1].toFixed(1)); gHead.setAttribute('r',(W*1.9).toFixed(2)); gHead.setAttribute('fill',lite(1,1)); gHead.style.display=''; } else gHead.style.display='none';
      arcRAF=requestAnimationFrame(draw); })(t0); }

  map.on('click',function(e){ if(!dataAdded||!UI) return; var f=map.queryRenderedFeatures(e.point,{layers:TAP}); if(!f.length){ UI.nudgeIdle(); return; }
    var p=f[0].properties, d=p.s?bySlug[p.s]:byId[p.fid]; if(d) UI.later(d,f[0].layer.type==='symbol'?'label':'tap'); });

  // On a wide screen the country card sits over the right of the globe. While a card is open the view is centred in the part left clear.
  function cardPad(){ if(!UI||!UI.sel()||window.innerWidth<760) return 0; var c=ROOT.querySelector('.sheet.open,.em.open'); if(!c) return 0; var o=stage.getBoundingClientRect().right-c.getBoundingClientRect().left; return o>40&&o<W*0.7?Math.round(o):0; }
  // The interface drives the map through the same few calls it used on the previous globe.
  var CTRL={autoRotate:false}, api={
    pointOfView:function(p,ms){ if(!p){ var c=map.getCenter(); return {lat:c.lat,lng:c.lng,altitude:altOf(map.getZoom(),c.lat)}; }
      var o={center:[p.lng,p.lat],zoom:Math.max(minZ,Math.min(nightOn?7.5:maxZ,fitZoom(zoomOf(p.altitude,p.lat),p.lat))),padding:{top:0,bottom:0,left:0,right:cardPad()}}; api.lastMs=0; if(!ms||reduce) map.jumpTo(o); else flyTo(o,ms); return api; },
    controls:function(){ return CTRL; }, repaint:repaint,
    ringsData:function(a){ ring(a&&a[0]); if(!(a&&a[0])&&map.getPadding().right&&!flying) map.easeTo({padding:{top:0,bottom:0,left:0,right:0},duration:reduce?0:400}); return api; }, arcsData:function(a){ arc(a); return api; },
    pathsData:function(){ return api; }, pointColor:function(){ repaint(); return api; }, pauseAnimation:function(){ return api; }, resumeAnimation:function(){ return api; } };
  window.__g2arc=arc;
  ENG={api:api,tryAdd:tryAdd,night:setNight,spin:setSpin,map:map,fly:flyTo,zoomFor:zoomFor,altOf:altOf,zoomOf:zoomOf,size:function(){ return {w:W,h:H,d:D}; },start:START,
    zoom:function(n){ stopTween(); map.zoomTo(Math.max(minZ,Math.min(nightOn?7.5:maxZ,map.getZoom()+n)),{duration:reduce?0:350}); }};

  var rz; window.addEventListener('resize',function(){ clearTimeout(rz); rz=setTimeout(function(){ W=stage.clientWidth; H=stage.clientHeight; map.resize(); rimSize(FILM?filmDiam(map):diam(map.getZoom(),map.getCenter().lat)); },150); });
  if(DEBUG) setInterval(function(){ var t=PERF.tiles; dbg.textContent='still '+(PERF.t.still||'-')+' ms\nengine '+(PERF.t.libs||'-')+' ms, data '+(PERF.t.data||'-')+' ms, tiles '+(PERF.t.tiles||'-')+' ms, shading '+(PERF.t.shade||'-')+' ms\nfirst globe frame '+(PERF.t.first||'-')+' ms\nlive shown '+(PERF.t.live||'-')+' ms\nframes >50ms (first 12 s): '+PERF.long.length+(PERF.long.length?' '+JSON.stringify(PERF.long.slice(0,8)):'')+'\nlong tasks (when, ms): '+PERF.lt.length+(PERF.lt.length?' '+JSON.stringify(PERF.lt.slice(-8)):'')+'\ntiles own far '+t.far+' clouds '+t.clouds+'\ntiles outside bm '+t.bm+' s2 '+t.s2+' night '+t.night+'\nzoom '+map.getZoom().toFixed(2)+(HD?' (hd)':'')+'\nbm '+(bmUrl?bmUrl.split('/best/')[1]||'ok':'NONE')+'\ns2 '+(s2Url?s2Url.split('/1.0.0/')[1]||'ok':'NONE')+(PERF.err.length?'\nerr '+PERF.err.slice(0,3).join(' | '):''); },500);
}

// ---------- the interface (from vv-globe.js) ----------
function uiStart(){
var DATA={vv:VVJ,cdc:CDCJ};
/*UI_A*/
// ---------- link to the map engine ----------
var st=$('stage');
$('zin').onclick=function(){ touched(); if(ENG) ENG.zoom(1); nudgeIdle(); };
$('zout').onclick=function(){ touched(); if(ENG) ENG.zoom(-1); nudgeIdle(); };
$('night').onclick=function(){ var on=!this.classList.contains('on'); this.classList.toggle('on',on); this.setAttribute('aria-pressed',on?'true':'false'); HOST.classList.toggle('night',on); touched(); if(ENG) ENG.night(on); track('globe_night_view',{on:on?1:0}); nudgeIdle(); };
/*UI_REG*/
// When nobody is touching the globe it turns slowly; after a while the tour makes its first, unhurried move.
var off=false;
function idleGo(ms){ clearTimeout(idleT); if(reduce||selected||off||FILM) return; if(ENG) ENG.spin(true);
  if(TOUR>=0&&!nowMode) idleT=setTimeout(function(){ if(!selected&&ROOT.activeElement!==$('q')) startSpot(); else nudgeIdle(); },ms); }
if('IntersectionObserver' in window){ new IntersectionObserver(function(en){ var vis=en[en.length-1].isIntersecting; if(vis!==off) return; off=!vis;
    HOST.classList.toggle('away',off);
    if(off){ stopSpot(); clearTimeout(idleT); if(ENG) ENG.spin(false); } else if(!selected) nudgeIdle(); },{threshold:0.04}).observe(st); }
// live(): the previous globe began its tour 4.2 s after appearing; the still's fade has already used 1.2 s of that.
UI={ setGlobe:function(g){ globe=g; repaint(); if(selected&&selected.c){ g.ringsData([selected]); g.pointOfView({lat:selected.c[0],lng:selected.c[1],altitude:flyAlt(selected)},0); } },
  later:later, touched:touched, nudgeIdle:nudgeIdle, cap:capColor, solid:solid,
  foc:function(){ return selected||spot; }, sel:function(){ return selected; }, view:function(){ return view; },
  dbl:function(){ dblT=Date.now(); clearTimeout(tapT); },
  live:function(){ if(!reduce&&!selected&&!off) idleGo(Math.max(0,TOUR*1000-1200)); }, off:function(){ return off; } };
window.__hold=function(){ stopSpot(); clearTimeout(idleT); };
window.__state=function(){ return {off:off,spotOn:spotOn,spot:spot&&spot.n,selected:selected&&selected.n,view:view,now:nowMode,events:EV.slice()}; };

/*UI_C*/
// ---------- film mode ----------
// Times are seconds from the key press. The first and last frames are each held for one extra second, for editing.
if(FILM){ (function(){
  var F=window.__film={n:FILM,build:'0.6.0',state:'loading',log:[]}, m=null, HOLD1=1, lat0=ENG&&ENG.start?ENG.start.lat:16, lng0=num('flng0',-78);
  try{ malSeen=true; }catch(x){} try{ outSeen=true; }catch(x){}   // a view switch never moves the camera here
  var rd=document.createElement('div'); rd.className='fready'; rd.textContent='LOADING'; ROOT.appendChild(rd);
  function when(test,cb){ (function p(){ var ok=false; try{ ok=test(); }catch(x){} if(ok) cb(); else setTimeout(p,120); })(); }
  function settle(cb,max){ var done=false; function go(){ if(done) return; done=true; cb(); } m.once('idle',go); setTimeout(go,max||9000); }
  var FZ={};   // the zoom at which the globe as drawn is the layout's size, found by measuring, once for each latitude, before the key press
  function farZ(lat){ var key=(+lat).toFixed(2); if(FZ[key]!=null) return FZ[key]; var tgt=ENG.size().d, z=ENG.zoomFor(tgt,lat), c=m.getCenter(), z0=m.getZoom(), pd=m.getPadding(), no={top:0,bottom:0,left:0,right:0}, got=0;
    for(var i=0;i<8;i++){ m.jumpTo({center:[c.lng,lat],zoom:z,padding:no}); got=filmDiam(m,W/2,H/2); if(!(got>0)||Math.abs(got-tgt)<0.2) break; z+=Math.log2(tgt/got); }
    m.jumpTo({center:[c.lng,c.lat],zoom:z0,padding:{top:pd.top||0,bottom:pd.bottom||0,left:pd.left||0,right:pd.right||0}});
    F.far=F.far||{}; F.far[key]={zoom:+z.toFixed(4),drawn:Math.round(got*1920/window.innerHeight),nominal:Math.round(diam(z,lat)*1920/window.innerHeight)}; return (FZ[key]=z); }
  function widthZ(lat,half){ return ENG.zoomFor(ENG.size().w/(Math.cos(lat*Math.PI/180)*Math.sin(half*Math.PI/180)),lat); }   // zoom at which `half` degrees of longitude either side just fill the width
  function jump(lng,lat,z){ m.jumpTo({center:[lng,lat],zoom:z,padding:{top:0,bottom:0,left:0,right:0}}); }
  var CY=960+1920*FOFF;   // where the stage's own centre sits on the 1080 x 1920 frame
  var PB=function(y){ return Math.max(0,Math.round(2*(CY-(y==null?960:y))/1920*window.innerHeight)); };   // bottom padding that puts a stop at frame height y (the middle by default)
  function ez(t){ return t<0.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2; }
  var fl=null;
  function fly(lng,lat,z,pb,ms){ var c=m.getCenter(), z0=m.getZoom(), a0=ENG.altOf(z0,c.lat), a1=ENG.altOf(z,lat), g0=c.lng, p0=m.getPadding().bottom||0, t0=performance.now(), me=fl={};
    while(g0-lng>180) g0-=360; while(g0-lng<-180) g0+=360;
    (function step(now){ if(fl!==me) return; var t=Math.max(0,Math.min(1,(now-t0)/ms)), e=ez(t), la=c.lat+(lat-c.lat)*e, lg=g0+(lng-g0)*e; lg=((lg+540)%360+360)%360-180;
      m.jumpTo({center:[lg,la],zoom:t>=1?z:ENG.zoomOf(a0+(a1-a0)*e,la),padding:{top:0,left:0,right:0,bottom:p0+(pb-p0)*e}});
      if(t<1) requestAnimationFrame(step); else fl=null; })(t0); }
  // With bottom padding the globe view does not put the named point exactly at the middle of the frame, so the centre is
  // nudged until it does. Returns the centre latitude to fly to for the point to sit at the middle.
  function centreFor(lng,lat,z,pb,y){ var la=lat, mid=(y==null?960:y)/1920*window.innerHeight; for(var i=0;i<6;i++){ m.jumpTo({center:[lng,la],zoom:z,padding:{top:0,left:0,right:0,bottom:pb}});
      var p=m.project([lng,lat]), q=m.project([lng,lat-1]), per=Math.abs(q.y-p.y)||1, dy=p.y-mid; if(Math.abs(dy)<0.5) break; la-=dy/per; } return la; }
  F.px=function(lng,lat){ var p=m.project([lng,lat]), k=1920/window.innerHeight; return [Math.round(p.x*k),Math.round(p.y*k)]; };   // where a place is on the 1080 x 1920 frame, for checking
  F.card=function(){ var k=1920/window.innerHeight, e=$('em'), a=ROOT.querySelector('.em .call.fgo'), r=function(x){ if(!x) return null; var b=x.getBoundingClientRect(); return {top:Math.round(b.top*k),bottom:Math.round(b.bottom*k),left:Math.round(b.left*k),right:Math.round(b.right*k)}; };
    return {open:e.classList.contains('open'),card:r(e),ambulance:r(a),text:a?a.textContent:null}; };

  // Names (film mode only). A name that the edge of the frame would cut, or that sits close to the edge of the globe, is hidden; it
  // fades over a few pixels. Each name's width is estimated from its length, generously, so a name is hidden a little early, never late.
  var RAD=Math.PI/180, NAMEL=['n-0','n-1','n-2','n-3','n-4','n-sel','oc-n','ox-n','st-n','ct-n'], TS={n:[[1.5,12],[5,15],[9,18]],o:[[1,10.5],[2.2,11.5],[4,13],[9,18]],s:[[3.5,10],[8,13],[11,15]],c:[[3.5,11.5],[9,14]]};
  var items=[], gst={}, gkey='', gpl=0, CRX=0;
  function tsz(k,z){ var a=TS[k], i; if(z<=a[0][0]) return a[0][1]; for(i=1;i<a.length;i++){ if(z<=a[i][0]) return a[i-1][1]+(a[i][1]-a[i-1][1])*(z-a[i-1][0])/(a[i][0]-a[i-1][0]); } return a[a.length-1][1]; }
  function ems(n,f,maxw){ var per=maxw/f, longest=0; String(n).split(/[\s-]+/).forEach(function(w){ if(w.length>longest) longest=w.length; }); return (n.length>per?Math.max(longest,Math.min(n.length,per+1)):n.length)*f; }
  function item(src,id,n,lat,lng,k,f,maxw,va,zmin){ return {src:src,id:id,key:src+'|'+id,lat:lat,lng:lng,sl:Math.sin(lat*RAD),cl:Math.cos(lat*RAD),k:k,em:ems(n,f,maxw),va:va,zmin:zmin}; }
  function buildItems(){ var OC=window.__filmOcean||[], OX=window.__filmOceanX||[], P=window.__filmPlaces; items=[];
    DATA.vv.dest.forEach(function(d){ if(!d.c) return; var oc=OC.indexOf(d.s)>=0, it=item('p',d.s,d.n,d.c[0],d.c[1],oc?'o':'n',0.62,oc?7:8,oc?0.6:0,null); if(FILM===2&&d.s==='costa-rica') it.right=1; items.push(it); });
    OX.forEach(function(r){ items.push(item('ox',r[0],r[0],r[1],r[2],'o',0.62,7,0.6,null)); });
    if(P){ P.states.forEach(function(x,i){ if(x[3]<=6) items.push(item('st','s'+i,x[0],x[1],x[2],'s',0.84,7,0,x[3])); });
      P.cities.forEach(function(x,i){ var cz=[4,5,6,7][x[3]]||7; if(cz<=6) items.push(item('ct','c'+i,x[0],x[1],x[2],'c',0.6,8,0.55,cz)); }); gpl=1; } }
  function guard(force){ if(!m||!m.getSource('p')) return; if(!items.length||(!gpl&&window.__filmPlaces)){ buildItems(); force=true; }
    var c=m.getCenter(), z=m.getZoom(), pd=m.getPadding(), key=c.lng.toFixed(3)+','+c.lat.toFixed(3)+','+z.toFixed(3)+','+Math.round(pd.bottom||0)+','+CRX.toFixed(2); if(key===gkey&&!force) return; gkey=key;
    var d=filmDiam(m), R=d/2, cx=W/2+GOX, cy=H/2+GOY, hor=1/(1+altOf(z,c.lat))+0.015, sla=Math.sin(c.lat*RAD), cla=Math.cos(c.lat*RAD), VW=window.innerWidth, VH=window.innerHeight, whole=d<VW*1.3, i, it, op, q;
    for(i=0;i<items.length;i++){ it=items[i]; if(it.zmin!=null&&it.zmin>z+1){ if(gst[it.key]==null) continue; op=1; } else { op=0;
        if(sla*it.sl+cla*it.cl*Math.cos((it.lng-c.lng)*RAD)>hor){ var p=m.project([it.lng,it.lat]), sz=tsz(it.k,z), w=it.em*sz, l, r;
          if(it.right){ r=p.x+CRX*sz; l=r-w; } else if(it.va){ l=p.x-w-it.va*sz; r=p.x+w+it.va*sz; } else { l=p.x-w/2; r=p.x+w/2; }
          op=Math.min(1,Math.max(0,Math.min(l,VW-r)/8),Math.max(0,Math.min(p.y-sz,VH-p.y-sz)/8));
          if(whole&&op>0) op=Math.min(op,Math.max(0,(0.79*R-(Math.hypot(p.x-cx,p.y-cy)+0.3*w))/(0.06*R))); } }
      q=Math.round(op*4)/4; if(gst[it.key]!==q){ gst[it.key]=q; try{ m.setFeatureState({source:it.src,id:it.id},{op:q}); }catch(e){} } } }
  F.names=function(){ var h=[]; items.forEach(function(it){ if(gst[it.key]!=null&&gst[it.key]<1&&it.src!=='st'&&it.src!=='ct') h.push(it.id+':'+gst[it.key]); }); return h; };   // the country names hidden or fading now, for checking
  // Where the layer buttons, the colour key and the whole globe sit on the 1080 x 1920 frame, for checking.
  F.ui=function(){ var k=1920/window.innerHeight, r=function(x){ if(!x) return null; var b=x.getBoundingClientRect(); return {top:Math.round(b.top*k),bottom:Math.round(b.bottom*k),left:Math.round(b.left*k),right:Math.round(b.right*k)}; }, c=m.getCenter(), d=filmDiam(m), rm=ROOT.querySelector('#rim'), sn=ROOT.querySelector('#sun');
    return {views:r($('views')),key:r($('key')),globe:{x:Math.round((W/2+GOX)*k),y:Math.round((H/2+GOY)*k),d:Math.round(d*k),top:Math.round((H/2+GOY-d/2)*k),bottom:Math.round((H/2+GOY+d/2)*k),left:Math.round((W/2+GOX-d/2)*k),right:Math.round((W/2+GOX+d/2)*k),glowTop:Math.round((H/2+GOY-d/2/0.8)*k),workedOut:Math.round(diam(m.getZoom(),c.lat)*k)},glow:r(rm),shading:r(sn),far:F.far}; };
  (function(){ var ke=$('key'); if(!ke||!window.MutationObserver) return; function us(){ Array.prototype.forEach.call(ke.querySelectorAll('span'),function(x){ if(x.childNodes.length===1&&x.firstChild.nodeType===3&&x.textContent==='No colour: none') x.textContent='No color: none'; }); }
    new MutationObserver(us).observe(ke,{childList:true,subtree:true}); us(); })();
  var T=[], turn=null;
  function at(sec,fn){ T.push([sec,fn]); }
  function turnOn(rate){ var c=m.getCenter(); turn={t:performance.now(),lng:c.lng,lat:c.lat,z:m.getZoom(),rate:rate}; }
  function turnOff(){ turn=null; }
  function play(){ T.sort(function(a,b){ return a[0]-b[0]; }); var t0=performance.now(), i=0; F.state='playing'; F.t0=t0;
    (function tick(now){ var t=(now-t0)/1000; F.t=t;
      while(i<T.length&&T[i][0]<=t){ try{ T[i][1](); }catch(e){ F.log.push(String(e)); } i++; }
      if(F.frame) F.frame(now);
      if(turn&&!fl){ var lg=turn.fn?turn.fn((now-turn.t)/1000):turn.lng-turn.rate*(now-turn.t)/1000; lg=((lg+540)%360+360)%360-180; m.jumpTo({center:[lg,turn.lat],zoom:turn.z}); }
      if(i<T.length) requestAnimationFrame(tick); else { F.state='done'; } })(t0); }
  function ready(){ F.state='ready'; var sm=HOST.getAttribute('data-vv-source'), sd=HOST.getAttribute('data-vv-read'), cd=HOST.getAttribute('data-vv-cdc-read'); F.source=sm; F.read=sd; F.cdcRead=cd;
    rd.classList.toggle('warn',sm!=='feed'); rd.innerHTML=''; [sm==='feed'?('DATA: LIVE FEED, READ '+sd+' (CDC '+cd+')'):('WARNING: NOT ON THE LIVE FEED. FILES READ '+sd+' (CDC '+cd+')'),'READY: PRESS ANY KEY'].forEach(function(x){ var l=document.createElement('div'); l.textContent=String(x).toUpperCase(); rd.appendChild(l); }); var go=function(){ window.removeEventListener('keydown',go,true); rd.remove(); play(); };
    window.addEventListener('keydown',go,true); if(Q.has('filmgo')) setTimeout(go,Math.max(0,num('filmgo',1))*1000); }
  function build2(){ var la=num('flat',20), lg=num('flng',-93.6), half=num('fhalf',13.8), z=Math.min(num('fzmax',4.6),widthZ(la,half)), H=HOLD1; F.stop={lat:la,lng:lg,zoom:z};   // zoom 4.6 or lower keeps to NASA imagery
    at(0,function(){}); at(H+0,function(){ turnOn(3); });
    at(H+3,function(){ turnOff(); fly(lg,lc,z,PB(),2000); });
    at(H+9,function(){ setView('out'); }); at(H+13,function(){ setView('mal'); }); at(H+17,function(){ setView('h2o'); });
    at(H+21,function(){ setView('adv'); fly(lg,lat0,farZ(lat0),0,2000); });
    at(H+23.05,function(){ turnOn(3); }); at(H+24,function(){ turnOff(); }); at(H+25,function(){});
    // load what the stop needs before the key press: its imagery, and each view once
    var lc=centreFor(lg,la,z,PB()); F.stop.centreLat=lc;
    // Costa Rica sits at the right edge of the stop: its name is drawn to the left of its point, ending inside x 1025, so it reads whole.
    (function(){ var cr=null; DATA.vv.dest.forEach(function(d){ if(d.s==='costa-rica') cr=d; }); if(!cr||!cr.c) return; var p=m.project([cr.c[1],cr.c[0]]), sz=tsz('n',z), lim=num('fcrx',1010)/1080*window.innerWidth; CRX=-Math.max(0,(p.x-lim)/sz);
      var off=['case',['==',['get','s'],'costa-rica'],['literal',[+CRX.toFixed(2),0]],['==',['get','poly'],0],['literal',[0,-0.9]],['literal',[0,0]]];
      ['n-0','n-1','n-2','n-3','n-4','n-sel'].forEach(function(id){ if(m.getLayer(id)){ m.setLayoutProperty(id,'text-anchor',['case',['==',['get','s'],'costa-rica'],'right','center']); m.setLayoutProperty(id,'text-offset',off); } }); F.costaRica={x:Math.round(p.x*1920/window.innerHeight),offsetEm:+CRX.toFixed(2)}; })();
    settle(function(){ ['out','mal','h2o','adv'].forEach(function(v){ setView(v); }); jump(lng0,lat0,farZ(lat0)); settle(ready); }); }
  // Film 1, "Where next?": no view colours; one full turn in which each of the destinations lights in brand gold as it comes
  // round to face the camera, and stays lit. Places with no Vital Voyager page are never lit.
  function build1(){ var H=HOLD1, all=DATA.vv.dest, G=[179,144,76], A=num('fgold',0.5), FADE=Math.max(1,num('ffade',350)), lead=num('flead',0), lit={}, order=[], swept=null;
    function fillCol(k){ return 'rgba('+G[0]+','+G[1]+','+G[2]+','+(A*k).toFixed(3)+')'; }
    function dotCol(k){ return k>=1?'#B3904C':'rgba('+Math.round(120+(G[0]-120)*k)+','+Math.round(132+(G[1]-132)*k)+','+Math.round(146+(G[2]-146)*k)+','+(0.45+0.55*k).toFixed(3)+')'; }
    function paint(d,k){ if(d.id&&d.poly) m.setFeatureState({source:'c',id:d.id},{col:fillCol(k)}); if(d.c) m.setFeatureState({source:'p',id:d.s},{col:dotCol(k)}); }
    all.forEach(function(d){ paint(d,0); });
    F.total=all.length; F.lit=0; F.shapes=all.filter(function(d){ return d.id&&d.poly; }).length; F.dots=all.length-F.shapes; F.noPlace=all.filter(function(d){ return !d.c; }).length;
    function wrap(x){ return ((x+540)%360+360)%360-180; }
    // Lights every destination whose longitude the centre of the view has passed since the last frame (the globe turns one way only).
    F.frame=function(now){ var i; for(i=order.length-1;i>=0&&now-order[i].t<FADE+60;i--){ var o=order[i]; paint(o.d,Math.min(1,(now-o.t)/FADE)); }
      if(swept==null) return; var c=m.getCenter().lng+lead, step=wrap(swept-c); if(step<=0) return; if(step>90) step=90;
      all.forEach(function(d){ if(lit[d.s]||!d.c) return; var back=wrap(swept-d.c[1]); if(back>=0&&back<=step){ lit[d.s]=1; F.lit++; order.push({d:d,t:now}); } });
      swept=c; };
    // the turn: 3 degrees a second throughout, plus one extra full turn between 2 and 11 s that eases in and out
    var T0s=2, Tt=9, R=num('framp',1.5), base=3, extra=360-base*Tt, vmax=extra/(Tt-R), lngA=0;
    function pos(u){ var x=base*u, v=u-T0s; if(v>0){ v=Math.min(v,Tt); x+=v<R?0.5*vmax*v*v/R:(v<Tt-R?vmax*(v-R/2):extra-0.5*vmax*(Tt-v)*(Tt-v)/R); } return x; }
    at(0,function(){}); at(H+0,function(){ var c=m.getCenter(); lngA=c.lng; turn={t:performance.now(),lat:c.lat,z:m.getZoom(),fn:function(u){ return lngA-pos(u); }}; });
    at(H+T0s,function(){ swept=m.getCenter().lng+lead; });
    at(H+T0s+Tt+0.4,function(){ F.forced=0; all.forEach(function(d){ if(!lit[d.s]&&d.c){ lit[d.s]=1; F.lit++; F.forced++; order.push({d:d,t:performance.now()}); } }); swept=null; });   // safety: nothing may be left dark
    at(H+14,function(){ turnOff(); }); at(H+15,function(){ F.frame=null; });
    // before the key press: once round the globe so its imagery is loaded
    var k=0; (function next(){ if(k<8){ jump(lng0-45*k,lat0,farZ(lat0)); k++; settle(next,2500); return; } jump(lng0,lat0,farZ(lat0)); settle(ready); })(); }
  // Film 3, "Three numbers": France, Singapore and Thailand, each with its emergency card, as the card really is.
  function build3(){ var H=HOLD1, sy=num('fstopy',815), z=num('fz3',4.6), la0=num('flat0',25), lg0=num('flng0',50), pb=PB(sy), by={};
    DATA.vv.dest.forEach(function(d){ by[d.s]=d; });
    var stops=['france','singapore','thailand'].map(function(k){ var d=by[k]; return d&&d.c?{d:d,lat:d.c[0],lng:d.c[1]}:null; });
    if(stops.indexOf(null)>=0){ F.state='error'; rd.textContent='FILM 3: A COUNTRY IS MISSING FROM THE DATA'; return; }
    setMode(true);
    function gold(d){ var n=d.A&&d.A.b&&d.A.b[0]?d.A.b[0][0]:null, sec=ROOT.querySelector('.em section.eg'), hit=null; if(n&&sec) Array.prototype.forEach.call(sec.querySelectorAll('.calls .call'),function(c){ var b=c.querySelector('b'); if(!hit&&b&&b.textContent===n) hit=c; }); if(hit) hit.classList.add('fgo'); return !!hit; }   // the thin gold outline goes on the ambulance number in the first group, "Emergency numbers"
    function up(i){ return function(){ openEm(stops[i].d,false,'film'); stops[i].gold=gold(stops[i].d); }; }
    function down(){ closeEm(); }
    function to(i,ms){ return function(){ turnOff(); fly(stops[i].lng,stops[i].lc,z,pb,ms); }; }
    at(0,function(){}); at(H+0,function(){ turnOn(3); });
    at(H+3,to(0,2500)); at(H+5.5,up(0)); at(H+9,down);
    at(H+9.5,to(1,2500)); at(H+12,up(1)); at(H+15.5,down);
    at(H+16,to(2,1500)); at(H+17.5,up(2)); at(H+21,down);
    at(H+21.5,function(){ fly(stops[2].lng,la0,farZ(la0),0,2000); });
    at(H+23.55,function(){ turnOn(3); }); at(H+24.5,function(){ turnOff(); }); at(H+25.5,function(){});
    F.stops=stops.map(function(x){ return {n:x.d.n,lat:x.lat,lng:x.lng,zoom:z,ambulance:x.d.a}; });
    // before the key press: visit each stop for its imagery, and open each card once
    var i=0; (function next(){ if(i<stops.length){ var x=stops[i]; x.lc=centreFor(x.lng,x.lat,z,pb,sy); openEm(x.d,false,'film'); x.gold=gold(x.d); i++; settle(function(){ closeEm(); next(); }); return; }
      jump(lg0,la0,farZ(la0)); settle(ready); })(); }
  when(function(){ return ENG&&ENG.map&&PERF.t.live&&globe; },function(){ m=ENG.map; ENG.spin(false); clearTimeout(idleT);
    NAMEL.forEach(function(id){ if(m.getLayer(id)) m.setPaintProperty(id,'text-opacity',['coalesce',['feature-state','op'],1]); });
    (function loop(){ try{ guard(); }catch(e){ if(F.log.length<20) F.log.push('guard: '+e); } requestAnimationFrame(loop); })();
    jump(lng0,lat0,farZ(lat0));
    if(FILM===1) build1(); else if(FILM===2) build2(); else if(FILM===3) build3(); else { F.state='not built'; rd.textContent='FILM '+FILM+' IS NOT BUILT YET'; } });
})(); }
}
})();
