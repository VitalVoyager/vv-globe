/* Vital Voyager homepage globe. Built from the approved mockup by build_prod.py; do not edit by hand. */
(function(){
var CFG=window.VV_GLOBE||{}, HOST=document.getElementById(CFG.mount||'vv-globe'); if(!HOST||HOST.__vv) return; HOST.__vv=1;
var BASE=(CFG.base||'').replace(/\/?$/,'/'), FILES=CFG.files||{};
var DBASE=CFG.dataBase?CFG.dataBase.replace(/\/?$/,'/'):null;
function url(kind,name){ return FILES[name]||((kind==='data'&&DBASE)?(DBASE+name):(BASE+kind+'/'+name)); }
// Phones and small tablets get 2K Earth images (about 1 MB in all, against 4 MB).
var LITE=CFG.lite!=null?!!CFG.lite:(Math.min(screen.width||9999,screen.height||9999)<=820);
var L2K={'earth.jpg':'earth.jpg','earth-night.jpg':'earth-night.jpg','night-sky.png':'night-sky.jpg','earth-topology.png':'earth-topology.png','earth-water.png':'earth-water.png','clouds.jpg':'clouds.jpg'};
function ASSET(n){ return url('assets',L2K[n]?('2k/'+L2K[n]):n); } function ASSET4(n){ return url('assets',n); } /* VVSMOOTH */
var cache={};
function getJSON(n,cb){ if(cache[n]){ cb(cache[n]); return; } fetch(url('data',n+'.json'),{credentials:'omit'}).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(j){ cache[n]=j; cb(j); }).catch(function(){ cb(null); }); }
var ROOT=HOST.attachShadow({mode:'open'});
ROOT.innerHTML='<style>'+"\n:host{--navy:#071C2F;--navy2:#0C2740;--gold:#B3904C;--gold2:#D4B97C;--ink:#F4F1EA;--mute:#9FB0C0;\n--l1:#7FB7E6;--l2:#F2C94C;--l3:#F2994A;--l4:#E0524D}\n*{box-sizing:border-box}\n:host{display:block;position:relative;margin:0;background:var(--navy);color:var(--ink);font-family:-apple-system,BlinkMacSystemFont,\"Segoe UI\",Roboto,Helvetica,Arial,sans-serif;-webkit-text-size-adjust:100%}\nbutton{font-family:inherit}\n.flag{background:var(--gold);color:var(--navy);font-size:12px;font-weight:600;letter-spacing:.06em;text-align:center;padding:6px 10px;text-transform:uppercase}\nnav{display:flex;justify-content:space-between;align-items:center;padding:14px 20px;border-bottom:1px solid rgba(179,144,76,.25)}\nnav .brand{font-family:\"Cormorant Garamond\",Georgia,serif;font-size:22px;letter-spacing:.08em;color:var(--gold2)}\nnav .menu{width:22px;height:14px;border-top:2px solid var(--ink);border-bottom:2px solid var(--ink);position:relative}\nnav .menu:after{content:\"\";position:absolute;left:0;right:0;top:4px;border-top:2px solid var(--ink)}\n\n.hero{max-width:1320px;margin:0 auto;padding:0 20px}\n.intro{min-width:0}\nh1{font-family:\"Cormorant Garamond\",Georgia,serif;font-weight:600;font-size:clamp(34px,7vw,58px);line-height:1.05;text-align:center;margin:28px 0 10px;text-wrap:balance}\n.sub{text-align:center;color:var(--mute);font-size:16px;line-height:1.45;margin:0 auto 16px;max-width:32em}\n.mode{display:flex;width:max-content;max-width:100%;margin:0 auto 12px;padding:3px;border-radius:999px;border:1px solid rgba(179,144,76,.55);background:var(--navy2)}\n.mode button{border:0;background:none;color:var(--mute);font-size:14px;font-weight:600;padding:8px 14px;border-radius:999px;cursor:pointer;white-space:nowrap}\n.mode button.on{background:var(--gold);color:var(--navy)}\n:host(.now) .mode button.on{background:#B3261E;color:#fff}\n:host(.now) .search input{border-color:#E0524D}\n:host(.now) .stage{box-shadow:inset 0 0 0 2px rgba(224,82,77,.55)}\n.search{position:relative;max-width:460px;margin:0 auto 4px}\n.search input{width:100%;font-size:17px;padding:14px 18px;border-radius:999px;border:1px solid rgba(179,144,76,.7);background:var(--navy2);color:var(--ink);outline:none}\n.search input:focus{border-color:var(--gold2);box-shadow:0 0 0 3px rgba(179,144,76,.25)}\n.search input::placeholder{color:var(--mute)}\n.results{position:absolute;left:0;right:0;top:calc(100% + 6px);background:var(--navy2);border:1px solid rgba(179,144,76,.5);border-radius:14px;max-height:min(52vh,380px);overflow:auto;z-index:30;display:none;box-shadow:0 18px 40px rgba(0,0,0,.45)}\n.results .hd{padding:9px 16px 6px;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--gold2)}\n.results button{display:flex;justify-content:space-between;align-items:baseline;gap:10px;width:100%;text-align:left;background:none;border:0;border-top:1px solid rgba(255,255,255,.06);color:var(--ink);font-size:16px;padding:11px 16px;cursor:pointer}\n.results button:hover,.results button:focus{background:rgba(179,144,76,.14);outline:none}\n.results button em{font-style:normal;color:var(--mute);font-size:14px}\n.results button span{color:var(--mute);font-size:13px;white-space:nowrap}\n.chips{display:flex;gap:8px;overflow-x:auto;padding:10px 20px 8px;margin:0 -20px;scrollbar-width:none;-webkit-overflow-scrolling:touch}\n.chips::-webkit-scrollbar{display:none}\n.chips button{flex:0 0 auto;background:none;border:1px solid rgba(179,144,76,.6);color:var(--gold2);font-size:14px;font-weight:600;padding:9px 14px;border-radius:999px;cursor:pointer;white-space:nowrap}\n\n.stage{position:relative;margin:0 -20px;height:min(100vw,68vh);max-height:780px;background:#030b14;overflow:hidden}\n#globe{position:absolute;inset:0;opacity:0;transition:opacity 1.6s ease;cursor:grab;-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 8%,#000 92%,transparent 100%);mask-image:linear-gradient(to bottom,transparent 0,#000 8%,#000 92%,transparent 100%)}\n#globe.ready{opacity:1}\n#globe:active{cursor:grabbing}\n.labels{position:absolute;inset:0;z-index:3;pointer-events:none;overflow:hidden}\n.lb{position:absolute;left:0;top:0;white-space:nowrap;font-size:12px;font-weight:600;letter-spacing:.02em;color:#fff;text-shadow:0 0 3px #04121f,0 0 3px #04121f,0 1px 6px #04121f,0 0 10px #04121f;opacity:0;transition:opacity .25s;will-change:transform}\n.lb.on{opacity:.95}\n.lb.dim{color:#b4c0cc;font-weight:500}\n.lb.sel{color:#fff;opacity:1;font-size:15px;font-weight:700}\n.views{position:absolute;left:12px;top:12px;z-index:6;display:flex;padding:3px;border-radius:999px;background:rgba(7,28,47,.86);border:1px solid rgba(179,144,76,.55);backdrop-filter:blur(6px)}\n.views button{border:0;background:none;color:var(--mute);font-size:13px;font-weight:600;padding:7px 12px;border-radius:999px;cursor:pointer;white-space:nowrap}\n.views button.on{background:var(--gold);color:var(--navy)}\n@media(max-width:420px){.views button{padding:7px 9px;font-size:12.5px}}\n.cdc{margin:14px 0 0;padding:12px 14px;border:1px solid rgba(158,120,241,.5);border-radius:12px;background:rgba(127,58,248,.08)}\n.cdc:empty{display:none}\n.cdc .ch{font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#C2AEF7;margin-bottom:4px}\n.cdc a.cr{display:flex;gap:10px;align-items:flex-start;padding:9px 0;border-top:1px solid rgba(255,255,255,.07);color:var(--ink);text-decoration:none;font-size:15px;line-height:1.35}\n.cdc a.cr:first-of-type{border-top:0}\n.cdc a.cr i{flex:0 0 auto;width:10px;height:10px;border-radius:50%;margin-top:5px}\n.cdc a.cr small{display:block;color:var(--mute);font-size:12.5px;margin-top:2px}\n.cdc a.cr span b{font-weight:600}\n.cdc .cn{margin:0;font-size:14px;line-height:1.4;color:var(--ink)}\n.cdc .cf{margin:8px 0 0;font-size:12px;line-height:1.4;color:var(--mute)}\n.rh2{margin:14px 0 0;font-size:15px;color:var(--mute)}\n.key{position:absolute;left:12px;top:56px;z-index:5;display:flex;align-items:center;gap:10px;padding:7px 12px;border-radius:999px;background:rgba(7,28,47,.78);border:1px solid rgba(179,144,76,.35);font-size:12px;color:var(--mute);backdrop-filter:blur(6px);pointer-events:none}\n.key .ramp{display:inline-block;width:64px;height:9px;border-radius:5px;margin:0 6px;vertical-align:0}\n.cy{position:absolute;left:0;top:0;white-space:nowrap;font-size:11px;font-weight:500;letter-spacing:.01em;color:#EFE7D2;text-shadow:0 0 3px #04121f,0 0 3px #04121f,0 1px 5px #04121f;opacity:0;transition:opacity .3s;will-change:transform;padding-left:9px}\n.cy:before{content:\"\";position:absolute;left:0;top:calc(50% - var(--dy,0px));width:5px;height:5px;margin-top:-3px;border-radius:50%;background:#EFE7D2;box-shadow:0 0 0 1px #04121f}\n.cy.lf{padding-left:0;padding-right:9px}\n.cy.lf:before{left:auto;right:0}\n.cy.on{opacity:.9}\n.key b{font-weight:600;color:var(--ink)}\n.key i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:4px;vertical-align:0}\n.key span{white-space:nowrap}\n.zoom{position:absolute;right:10px;bottom:14px;z-index:5;display:flex;flex-direction:column;gap:6px}\n.zoom button{width:40px;height:40px;border-radius:50%;border:1px solid var(--gold);background:rgba(7,28,47,.85);color:var(--gold2);font-size:24px;line-height:1;cursor:pointer}\n.spot{position:absolute;left:12px;bottom:14px;z-index:5;transform:translateY(10px);opacity:0;pointer-events:none;transition:opacity .35s,transform .35s;width:min(380px,calc(100% - 74px));display:block;text-align:left;padding:11px 14px;border-radius:14px;border:1px solid var(--gold);background:rgba(7,28,47,.9);color:var(--ink);font-size:15px;cursor:pointer;backdrop-filter:blur(6px)}\n.spot .top{display:flex;align-items:center;gap:8px;white-space:nowrap}\n.spot q{display:block;quotes:none;margin-top:6px;font-family:\"Cormorant Garamond\",Georgia,serif;font-size:18px;line-height:1.22;color:var(--ink)}\n.spot q:empty{display:none}\n.spot.on{opacity:1;transform:none;pointer-events:auto}\n.spot i{width:10px;height:10px;border-radius:50%;flex:0 0 auto}\n.spot b{font-weight:600;overflow:hidden;text-overflow:ellipsis}\n.spot small{color:var(--gold2);font-size:13px;font-weight:600;margin-left:auto}\n.spot span{color:var(--mute);font-size:13px}\n.fallback{position:absolute;inset:0;display:none;align-items:center;justify-content:center;text-align:center;color:var(--mute);padding:30px}\n.src{text-align:center;color:var(--mute);font-size:12px;line-height:1.5;margin:12px auto 20px;max-width:46em}\n.cta{display:block;width:max-content;margin:0 auto 40px;background:var(--gold);color:var(--navy);font-weight:700;text-decoration:none;padding:14px 26px;border-radius:999px}\n\n@media(min-width:980px){\n  .hero{display:grid;grid-template-columns:minmax(360px,5fr) 7fr;gap:40px;align-items:center;padding:28px 32px 0}\n  h1{text-align:left;margin:0 0 14px;font-size:clamp(40px,4.2vw,62px)}\n  h1 span{display:block}\n  .sub{text-align:left;margin:0 0 20px}\n  .search{margin:0 0 6px}\n  .mode{margin:0 0 14px}\n  .chips{flex-wrap:wrap;overflow:visible;margin:0;padding:12px 0 0}\n  .stage{margin:0;border-radius:20px;height:min(82vh,780px)}\n  #globe{-webkit-mask-image:none;mask-image:none}\n  .cta{margin:22px 0 0}\n  .src{grid-column:1/-1}\n}\n\n.sheet{position:fixed;left:0;right:0;bottom:0;z-index:50;background:var(--navy2);border-top:1px solid var(--gold);border-radius:18px 18px 0 0;padding:18px 20px calc(20px + env(safe-area-inset-bottom));max-height:64vh;overflow:auto;transform:translateY(105%);visibility:hidden;transition:transform .28s ease,visibility 0s .28s;box-shadow:0 -12px 40px rgba(0,0,0,.5)}\n.sheet.open{transform:none;visibility:visible;transition:transform .28s ease}\n@media(min-width:760px){.sheet{left:auto;right:24px;bottom:24px;width:400px;border:1px solid var(--gold);border-radius:18px;max-height:80vh}}\n.sheet h2{font-family:\"Cormorant Garamond\",Georgia,serif;font-size:30px;margin:0 40px 8px 0;line-height:1.1}\n.x{position:absolute;top:12px;right:12px;width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,.2);background:none;color:var(--ink);font-size:20px;cursor:pointer}\n.chip{display:inline-block;font-size:14px;font-weight:700;padding:6px 12px;border-radius:999px;color:#10151c}\n.date{color:var(--mute);font-size:13px;margin:8px 0 0}\n.hook{margin:14px 0 0;padding:12px 14px;border-left:3px solid var(--gold);background:rgba(179,144,76,.10);border-radius:0 10px 10px 0}\n.hook small{display:flex;justify-content:space-between;gap:10px;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--gold2);margin-bottom:6px}\n.hook small i{font-style:normal;letter-spacing:.02em;text-transform:none;color:var(--mute)}\n.hook p{margin:0;font-family:\"Cormorant Garamond\",Georgia,serif;font-size:20px;line-height:1.25;color:var(--ink)}\n.when{margin:14px 0 0;padding:12px 14px;border:1px solid rgba(179,144,76,.45);border-radius:12px}\n.when .ask{display:flex;align-items:center;justify-content:space-between;gap:10px}\n.when label{font-size:15px;font-weight:600;color:var(--ink)}\n.when input{font:inherit;font-size:16px;color:var(--ink);background:var(--navy);border:1px solid rgba(179,144,76,.7);border-radius:8px;padding:7px 9px;color-scheme:dark;min-width:150px}\n.cd:empty{display:none}\n.cd{margin-top:12px}\n.cd .n{font-family:\"Cormorant Garamond\",Georgia,serif;font-size:24px;line-height:1.15}\n.cd .n small{font-family:-apple-system,BlinkMacSystemFont,\"Segoe UI\",Roboto,Helvetica,Arial,sans-serif;font-size:13px;color:var(--mute);margin-left:6px}\n.cd .late{margin:8px 0 0;font-size:13px;line-height:1.4;color:#F2C94C}\n.ms{margin:10px 0 0;padding:0;list-style:none}\n.ms>li{position:relative;padding:9px 0 9px 20px;border-top:1px solid rgba(255,255,255,.08)}\n.ms>li:before{content:\"\";position:absolute;left:2px;top:15px;width:9px;height:9px;border-radius:50%;border:2px solid var(--gold2)}\n.ms>li.now:before{background:var(--gold2)}\n.ms>li.late:before{background:#F2C94C;border-color:#F2C94C}\n.ms .r{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:2px 10px}\n.ms .st{font-size:14px;font-weight:600;white-space:nowrap}\n.ms .dt{font-size:14px;color:var(--ink);white-space:nowrap}\n.ms li.late .dt{color:#F2C94C}\n.ms .ct{display:block;margin-top:3px;font-size:13px;color:var(--mute);background:none;border:0;padding:0;text-align:left;font-family:inherit}\n.ms button.ct{cursor:pointer;color:var(--gold2)}\n.ms ul{margin:8px 0 2px;padding:0 0 0 18px;font-size:14px;line-height:1.45;color:var(--ink)}\n.ms ul li{margin:0 0 5px}\n.cd .foot{margin:10px 0 0;font-size:13px;color:var(--mute)}\n.flag button{font:inherit;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;margin-left:8px;padding:2px 8px;border-radius:999px;border:1px solid var(--navy);background:none;color:var(--navy);cursor:pointer}\n.flag button.on{background:var(--navy);color:var(--gold2)}\n.facts{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 0}\n.facts span{font-size:13px;padding:6px 10px;border-radius:8px;border:1px solid rgba(255,255,255,.14);color:var(--ink)}\n.facts span b{color:var(--mute);font-weight:500}\ndl{margin:6px 0 0}\ndt{font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--gold2);margin-top:12px}\ndd{margin:4px 0 0;font-size:15px;line-height:1.45;overflow-wrap:anywhere}\n.more{display:none;width:100%;margin-top:14px;background:none;border:1px solid rgba(179,144,76,.7);color:var(--gold2);font-size:15px;font-weight:600;padding:12px;border-radius:999px;cursor:pointer}\n@media(max-width:759px){.sheet.peek dl,.sheet.peek .fine,.sheet.peek .cdc{display:none}.sheet.peek .more{display:block}:host([data-view=out]) .sheet.peek .cdc{display:block}}\n.sheet.nodata dl,.sheet.nodata .more,.sheet.nodata .go,.sheet.nodata .freenote,.sheet.nodata .fine,.sheet.nodata .facts,.sheet.nodata .cdc,.sheet.nodata .hook,.sheet.nodata .when{display:none!important}\n.tonow{display:block;width:100%;margin-top:12px;background:none;border:0;color:#F2A19C;font-size:14px;font-weight:600;text-decoration:underline;cursor:pointer;padding:6px}\n.sheet.nodata .tonow{display:none}\n.em{position:fixed;left:0;right:0;bottom:0;z-index:60;background:#0A1622;border-top:3px solid #B3261E;border-radius:18px 18px 0 0;max-height:90vh;overflow:auto;transform:translateY(105%);visibility:hidden;transition:transform .28s ease,visibility 0s .28s;box-shadow:0 -12px 40px rgba(0,0,0,.6)}\n.em.open{transform:none;visibility:visible;transition:transform .28s ease}\n@media(min-width:760px){.em{left:auto;right:24px;bottom:24px;width:430px;border:1px solid #B3261E;border-top-width:3px;border-radius:18px;max-height:86vh}}\n.em header{position:sticky;top:0;z-index:2;background:#8E1B16;color:#fff;padding:14px 60px 14px 20px}\n.em header small{display:block;font-size:11px;letter-spacing:.12em;text-transform:uppercase;opacity:.85}\n.em header h2{margin:2px 0 0;font-family:\"Cormorant Garamond\",Georgia,serif;font-size:28px;line-height:1.1}\n.em .x{top:14px;border-color:rgba(255,255,255,.5);color:#fff;z-index:3}\n.em .body{padding:6px 20px calc(20px + env(safe-area-inset-bottom))}\n.eg h3{margin:16px 0 8px;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--gold2)}\n.calls{display:grid;grid-template-columns:1fr 1fr;gap:8px}\n.call{display:block;text-decoration:none;background:#F4F1EA;color:#0A1622;border-radius:12px;padding:10px 12px;min-height:64px}\n.call b{display:block;font-size:26px;line-height:1.1;font-weight:800;overflow-wrap:anywhere}\n.call span{display:block;margin-top:3px;font-size:13px;line-height:1.3;color:#33414f}\n.call.emb{grid-column:1/-1;background:none;border:1px solid var(--gold);color:var(--ink)}\n.call.emb b{font-size:21px}\n.call.emb span{color:var(--mute)}\n.call.warn{grid-column:1/-1;background:#F2C94C}\n.call.wide{grid-column:1/-1}\n.call.warn span{color:#3a2f00;font-weight:600}\ndiv.call{opacity:.92}\n.listed{margin:8px 0 0;font-size:13px;line-height:1.45;color:var(--mute);overflow-wrap:anywhere}\n.listed.big{font-size:16px;color:var(--ink)}\n.em .acts{display:flex;gap:8px;margin-top:18px}\n.em .acts button{flex:1;background:none;border:1px solid rgba(255,255,255,.3);color:var(--ink);font-size:14px;font-weight:600;padding:11px 8px;border-radius:999px;cursor:pointer}\n.em .fine{margin-top:14px}\n@media(prefers-reduced-motion:reduce){.em{transition:none}}\n.go{display:block;text-align:center;margin-top:16px;background:var(--gold);color:var(--navy);font-weight:700;text-decoration:none;padding:13px;border-radius:999px}\n.go.alt{margin-top:10px;background:none;border:1px solid rgba(179,144,76,.7);color:var(--gold2);font-weight:600;padding:11px}\n.freenote{margin:8px 0 0;font-size:13px;line-height:1.4;color:var(--mute);text-align:center}\n.mail{margin:12px 0 0;padding-top:12px;border-top:1px solid rgba(255,255,255,.08)}\n.mail label.t{display:block;font-size:14px;font-weight:600;color:var(--ink);margin-bottom:8px}\n.mail .rowf{display:flex;gap:8px}\n.mail input[type=email]{flex:1;min-width:0;font:inherit;font-size:16px;color:var(--ink);background:var(--navy);border:1px solid rgba(179,144,76,.7);border-radius:999px;padding:10px 14px;outline:none}\n.mail input[type=email]:focus{border-color:var(--gold2);box-shadow:0 0 0 3px rgba(179,144,76,.25)}\n.mail button{flex:0 0 auto;border:0;background:var(--gold);color:var(--navy);font:inherit;font-size:15px;font-weight:700;padding:10px 16px;border-radius:999px;cursor:pointer}\n.mail .opt{display:flex;align-items:flex-start;gap:8px;margin:10px 0 0;font-size:13px;line-height:1.35;color:var(--mute)}\n.mail .opt input{flex:0 0 auto;min-width:0;width:16px;height:16px;padding:0;margin:1px 0 0;accent-color:#B3904C}\n.mail .done{margin:0;font-size:14px;line-height:1.45;color:var(--ink)}\n.mail .done b{color:var(--gold2)}\n.fine{color:var(--mute);font-size:12px;line-height:1.4;margin:12px 0 0}\n\n/* ---------- full homepage, below the globe ---------- */\n.flag button#notes{margin-left:10px}\nnav .links{display:none}\nnav .links a{color:var(--ink);text-decoration:none;font-size:12.5px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;opacity:.86}\nnav .links a:hover{opacity:1;color:var(--gold2)}\nnav .links a.pill{background:var(--gold);color:var(--navy);padding:9px 16px;border-radius:999px;opacity:1}\n.eb{display:block;font-size:12px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:var(--gold2)}\n.intro .eb{text-align:center;margin:26px 0 -16px;font-size:11px;letter-spacing:.13em}\na{color:var(--gold2)}\n.band{border-top:1px solid rgba(179,144,76,.18)}\n.band.alt{background:var(--navy2)}\n.sec{max-width:1320px;margin:0 auto;padding:56px 20px}\n.sec h2{font-family:\"Cormorant Garamond\",Georgia,serif;font-weight:600;font-size:clamp(30px,5.4vw,46px);line-height:1.08;margin:10px 0 0;text-wrap:balance}\n.sec .lede{color:var(--mute);font-size:17px;line-height:1.5;margin:14px 0 0;max-width:40em}\n.btn{display:inline-block;background:var(--gold);color:var(--navy);font-weight:700;font-size:15px;text-decoration:none;padding:13px 24px;border-radius:999px;border:0;cursor:pointer;font-family:inherit}\n.btn.ghost{background:none;border:1px solid rgba(179,144,76,.7);color:var(--gold2);font-weight:600}\n.lnk{background:none;border:0;padding:0;color:var(--gold2);font:inherit;font-size:15px;font-weight:600;cursor:pointer;text-decoration:none}\n.lnk:after{content:\" \\2192\"}\n.lnk.up:after{content:\" \\2191\"}\n.note{display:none;margin:14px 0 0;padding:9px 12px;border-left:3px solid var(--gold);background:rgba(179,144,76,.12);color:var(--ink);font-size:13px;line-height:1.45;border-radius:0 8px 8px 0;max-width:60em;text-align:left}\n.note b{color:var(--gold2)}\n\n\n.pulse{background:var(--navy2);border-top:1px solid rgba(179,144,76,.25);border-bottom:1px solid rgba(179,144,76,.25);margin-top:8px}\n.pulse .pin{max-width:1320px;margin:0 auto;padding:18px 20px 20px}\n.trust{list-style:none;display:flex;flex-wrap:wrap;justify-content:center;gap:8px 22px;margin:0 0 16px;padding:0 0 16px;border-bottom:1px solid rgba(255,255,255,.07);font-size:12.5px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:var(--ink)}\n.trust li:before{content:\"\";display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--gold);margin-right:9px;vertical-align:2px}\n.recent .rh{font-size:15px;line-height:1.45;color:var(--mute);margin:0 0 12px}\n.recent .rh b{font-family:\"Cormorant Garamond\",Georgia,serif;font-size:30px;font-weight:600;color:var(--ink);margin-right:8px;vertical-align:-3px}\n.rchips{display:flex;flex-wrap:wrap;gap:8px}\n.rchips button{display:inline-flex;align-items:center;gap:7px;background:var(--navy);border:1px solid rgba(255,255,255,.14);color:var(--ink);font:inherit;font-size:14px;padding:8px 12px;border-radius:999px;cursor:pointer}\n.rchips button:hover{border-color:var(--gold)}\n.rchips button i{width:8px;height:8px;border-radius:50%;flex:0 0 auto}\n.rchips button small{color:var(--mute);font-size:12px}\n.rchips button.all{border-color:rgba(179,144,76,.6);color:var(--gold2);font-weight:600}\n.rchips.cut button.x9{display:none}\n\n.steps{display:grid;gap:26px;margin:34px 0 30px}\n.step{border-top:1px solid rgba(179,144,76,.4);padding-top:16px}\n.step .n{font-family:\"Cormorant Garamond\",Georgia,serif;font-size:44px;line-height:1;color:var(--gold2)}\n.step h3{font-size:19px;margin:10px 0 8px}\n.step p{color:var(--mute);font-size:15.5px;line-height:1.55;margin:0 0 12px}\n\n.hd2{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:12px}\n.cards3{display:grid;gap:18px;margin-top:28px}\n.dcard{border:1px solid rgba(179,144,76,.35);border-radius:16px;overflow:hidden;background:var(--navy)}\n.dcard .ph{height:88px;display:flex;align-items:center;justify-content:center;font-size:48px;background:linear-gradient(135deg,#0f3352,#092238 60%,#12283a);position:relative}\n.dcard .ph small{position:absolute;left:12px;bottom:8px;font-size:11px;letter-spacing:.06em;color:var(--mute);display:none}\n\n.dcard .bd{padding:16px 16px 18px}\n.dcard .rg{font-size:11.5px;font-weight:600;letter-spacing:.16em;color:var(--mute)}\n.dcard h3{font-family:\"Cormorant Garamond\",Georgia,serif;font-size:30px;font-weight:600;margin:4px 0 10px}\n.dcard .lv{display:inline-block;font-size:13px;font-weight:700;color:#10202f;padding:5px 10px;border-radius:999px}\n.dcard .dt{color:var(--mute);font-size:13px;margin:8px 0 14px}\n.dcard .ac{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px}\n.dcard .btn{padding:11px 18px;font-size:14px}\n\n.founder{display:grid;gap:26px;align-items:center}\n.founder .pic{aspect-ratio:16/10;max-height:440px;width:100%;border-radius:16px;border:1px solid rgba(179,144,76,.4);background:linear-gradient(160deg,#12344f,#081a2b);display:flex;align-items:flex-end;justify-content:flex-start;padding:14px;color:var(--mute);font-size:12px;letter-spacing:.06em}\n.founder p{font-size:17px;line-height:1.6;color:#D9DEE4;margin:16px 0 0;max-width:36em}\n.founder .by{font-family:\"Cormorant Garamond\",Georgia,serif;font-size:26px;color:var(--gold2);margin-top:18px}\n.tags{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0 18px}\n.tags span{font-size:11.5px;font-weight:600;letter-spacing:.12em;border:1px solid rgba(179,144,76,.5);color:var(--gold2);padding:6px 10px;border-radius:999px}\n\n.plans{display:grid;gap:18px;margin-top:30px}\n.plan{position:relative;border:1px solid rgba(255,255,255,.14);border-radius:18px;padding:24px 22px;background:var(--navy);display:flex;flex-direction:column}\n.plan.top{border-color:var(--gold);box-shadow:0 0 0 1px var(--gold)}\n.plan .tagp{position:absolute;top:-11px;left:22px;background:var(--gold);color:var(--navy);font-size:11px;font-weight:700;letter-spacing:.12em;padding:4px 10px;border-radius:999px}\n.plan .nm{font-size:12.5px;font-weight:600;letter-spacing:.14em;color:var(--gold2)}\n.plan .pr{font-family:\"Cormorant Garamond\",Georgia,serif;font-size:52px;line-height:1;margin:12px 0 10px}\n.plan .pr small{font-size:22px;color:var(--mute)}\n.plan .ds{color:var(--mute);font-size:15px;line-height:1.5;margin:0 0 14px}\n.plan ul{list-style:none;margin:0 0 20px;padding:0;font-size:15px;line-height:1.5}\n.plan li{padding:7px 0 7px 22px;position:relative;border-top:1px solid rgba(255,255,255,.06)}\n.plan li:before{content:\"\";position:absolute;left:2px;top:14px;width:9px;height:5px;border-left:2px solid var(--gold2);border-bottom:2px solid var(--gold2);transform:rotate(-45deg)}\n.plan .btn{margin-top:auto;text-align:center}\n\n.check{text-align:center;max-width:760px}\n.check .lede{margin-left:auto;margin-right:auto}\n.check form{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:24px auto 0;max-width:520px}\n.check input[type=email]{flex:1 1 240px;min-width:0;font:inherit;font-size:16px;color:var(--ink);background:var(--navy);border:1px solid rgba(179,144,76,.7);border-radius:999px;padding:13px 18px;outline:none}\n.check input[type=email]:focus{border-color:var(--gold2);box-shadow:0 0 0 3px rgba(179,144,76,.25)}\n.check .msg{margin:14px 0 0;font-size:14px;color:var(--ink)}\n.check .msg b{color:var(--gold2)}\n.partner{display:flex;flex-direction:column;align-items:center;gap:10px;padding-top:36px;padding-bottom:36px}\n.partner a{display:flex;align-items:center;justify-content:center;width:150px;height:150px;border-radius:50%;border:2px dashed rgba(179,144,76,.6);color:var(--ink);text-decoration:none;text-align:center;font-size:13px;font-weight:600;line-height:1.35;padding:16px}\n\nfooter{border-top:1px solid rgba(179,144,76,.25);background:#05141f}\nfooter .fin{max-width:1320px;margin:0 auto;padding:40px 20px 28px;display:grid;gap:28px}\nfooter .brand{font-family:\"Cormorant Garamond\",Georgia,serif;font-size:22px;letter-spacing:.08em;color:var(--gold2)}\nfooter p{color:var(--mute);font-size:14px;line-height:1.55;margin:10px 0 0;max-width:30em}\nfooter h4{font-size:12px;letter-spacing:.16em;color:var(--gold2);margin:0 0 10px}\nfooter .col a{display:block;color:var(--ink);text-decoration:none;font-size:15px;padding:5px 0;opacity:.9}\nfooter .legal{max-width:1320px;margin:0 auto;padding:16px 20px 30px;border-top:1px solid rgba(255,255,255,.07);display:flex;flex-wrap:wrap;gap:8px 20px;justify-content:space-between;color:var(--mute);font-size:13px}\n:host(.away) .sheet.open,:host(.away) .em.open{transform:translateY(105%);visibility:hidden}\n\n@media(min-width:760px){\n  .sec{padding:76px 32px}\n  .steps{grid-template-columns:repeat(3,1fr);gap:32px}\n  .cards3{grid-template-columns:repeat(3,1fr)}\n  .plans{grid-template-columns:repeat(3,1fr);align-items:stretch}\n  .founder{grid-template-columns:minmax(240px,4fr) 7fr;gap:48px}\n  .founder .pic{aspect-ratio:4/5}\n  .dcard .ph{height:132px;font-size:64px}\n  .check{max-width:820px}\n  footer .fin,footer .legal{padding-left:32px;padding-right:32px}\n  footer .fin{grid-template-columns:2fr 1fr 1fr 1fr}\n  .pulse .pin{padding:20px 32px 22px}\n}\n@media(min-width:980px){\n  nav{padding:14px 32px}\n  nav .menu{display:none}\n  nav .links{display:flex;align-items:center;gap:26px}\n  .intro .eb{text-align:left;margin:0 0 14px;font-size:12px;letter-spacing:.18em}\n  .pulse{margin-top:28px}\n  .pulse .pin{display:grid;grid-template-columns:minmax(360px,5fr) 7fr;gap:40px;align-items:start}\n  .trust{flex-direction:column;align-items:flex-start;justify-content:flex-start;gap:12px;margin:4px 0 0;padding:0;border:0}\n}\n@media(prefers-reduced-motion:reduce){.sheet,.spot,#globe{transition:none}}\n\n.note{display:none!important}\n"+'</style>'+"<div class=\"hero\">\n  <div class=\"intro\">\n    <span class=\"eb\">Physician-founded travel health platform</span>\n    <h1><span>Explore the World.</span> <span>Stay Safe.</span> <span>Go Prepared.</span></h1>\n    <p class=\"sub\" id=\"sub\">Search a place or tap a country for its U.S. travel advisory level, emergency numbers and embassy contact.</p>\n    <div class=\"mode\" aria-label=\"Choose a view\"><button id=\"m-plan\" class=\"on\" type=\"button\">Planning a trip</button><button id=\"m-now\" type=\"button\">I\u2019m there now</button></div>\n    <div class=\"search\">\n      <input id=\"q\" type=\"search\" placeholder=\"Where are you going?\" autocomplete=\"off\" aria-label=\"Where are you going? Search destinations\">\n      <div class=\"results\" id=\"results\"></div>\n    </div>\n    <div class=\"chips\" id=\"chips\" aria-label=\"Jump to a region\"></div>\n  </div>\n  <div class=\"stage\" id=\"stage\">\n    <div id=\"globe\"></div>\n    <div class=\"labels\" id=\"labels\"></div>\n    <div class=\"views\" id=\"views\" role=\"group\" aria-label=\"Choose what the colours show\"><button type=\"button\" data-v=\"adv\" class=\"on\" aria-pressed=\"true\">Advisory</button><button type=\"button\" data-v=\"out\" aria-pressed=\"false\">Outbreaks</button><button type=\"button\" data-v=\"mal\" aria-pressed=\"false\">Malaria</button><button type=\"button\" data-v=\"h2o\" aria-pressed=\"false\">Tap water</button></div>\n    <div class=\"key\" id=\"key\"></div>\n    <button class=\"spot\" id=\"spot\" type=\"button\"><span class=\"top\"><i id=\"spot-dot\"></i><b id=\"spot-name\"></b><span id=\"spot-lv\"></span><small>Open</small></span><q id=\"spot-hook\"></q></button>\n    <div class=\"zoom\"><button id=\"zin\" aria-label=\"Zoom in\">+</button><button id=\"zout\" aria-label=\"Zoom out\">\u2212</button></div>\n    <div class=\"fallback\" id=\"fallback\">The interactive globe is not available on this device. Use the search to find a destination.</div>\n  </div>\n  <p class=\"src\" id=\"src\"></p>\n</div>\n\n<section class=\"pulse\" aria-label=\"Who is behind this, and what changed recently\">\n  <div class=\"pin\">\n    <ul class=\"trust\"><li>Emergency Medicine Physician</li><li>Adventure &amp; Wilderness ready</li><li>Mission Travel Expertise</li></ul>\n    <div class=\"recent\">\n      <p class=\"rh\"><b id=\"rc-n\"></b><span id=\"rc-t\"></span></p>\n      <div class=\"rchips cut\" id=\"rc\"></div>\n      <p class=\"rh2\"><span id=\"cdc-n\"></span> <button class=\"lnk up\" type=\"button\" id=\"go-out\">See outbreaks on the globe</button></p>\n    </div>\n  </div>\n</section>\n\n<aside class=\"sheet\" id=\"sheet\" aria-live=\"polite\">\n  <button class=\"x\" id=\"x\" aria-label=\"Close\">\u00d7</button>\n  <h2 id=\"c-name\"></h2>\n  <span class=\"chip\" id=\"c-chip\"></span>\n  <div class=\"date\" id=\"c-date\"></div>\n  <div class=\"hook\" id=\"c-hook\"><small>One thing to know <i id=\"c-hook-by\"></i></small><p id=\"c-hook-t\"></p></div>\n  <div class=\"facts\" id=\"c-facts\"></div>\n  <div class=\"cdc\" id=\"c-cdc\"></div>\n  <div class=\"when\" id=\"c-when\"><div class=\"ask\"><label for=\"dep\">When do you leave?</label><input type=\"date\" id=\"dep\"></div><div class=\"cd\" id=\"cd\"></div></div>\n  <dl>\n    <dt>Emergency numbers</dt><dd id=\"c-e\"></dd>\n    <dt>Ambulance</dt><dd id=\"c-a\"></dd>\n    <dt>U.S. Embassy</dt><dd id=\"c-p\"></dd>\n  </dl>\n  <button class=\"more\" id=\"more\" type=\"button\">Show emergency numbers and embassy</button>\n  <div id=\"c-acts\"><a class=\"go\" id=\"c-free\" href=\"https://www.vital-voyager.com/app/signup\">Start free</a><a class=\"go alt\" id=\"c-go\" href=\"#\">Full dossier (members)</a></div>\n  <p class=\"freenote\" id=\"c-freenote\">Explorer is free: 3 destination previews, the checklist and articles.</p>\n  <button class=\"tonow\" id=\"c-now\" type=\"button\"></button>\n  <p class=\"fine\">Reference information compiled from public sources. Physician-curated, not medical advice.</p>\n</aside>\n\n<aside class=\"em\" id=\"em\" aria-live=\"polite\">\n  <button class=\"x\" id=\"em-x\" aria-label=\"Close\">\u00d7</button>\n  <header><small>Emergency card</small><h2 id=\"em-name\"></h2></header>\n  <div class=\"body\" id=\"em-body\"></div>\n</aside>\n\n";
if(!document.querySelector('link[data-vv-font]')){ var l=document.createElement('link'); l.rel='stylesheet'; l.setAttribute('data-vv-font','1'); l.href='https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&display=swap'; document.head.appendChild(l); }
function lib(cb){ if(window.Globe){ cb(); return; } var s=document.createElement('script'); s.src=CFG.lib||'https://cdn.jsdelivr.net/npm/globe.gl@2.46.2/dist/globe.gl.min.js'; if(CFG.libIntegrity){ s.integrity=CFG.libIntegrity; s.crossOrigin='anonymous'; } s.onload=cb; s.onerror=cb; document.head.appendChild(s); }
var DATA={}, need=3; function ready(){ if(--need) return; if(!DATA.vv){ var f=ROOT.getElementById('fallback'); if(f){ f.style.display='flex'; } return; } start(); }
getJSON('destinations',function(j){ DATA.vv=j; ready(); }); getJSON('cdc',function(j){ DATA.cdc=j; ready(); }); lib(ready);
function start(){

var VV=DATA.vv, dest=VV.dest, byId={}, byName={}, $=function(i){return ROOT.getElementById(i)};
dest.forEach(function(d){ if(d.id) byId[d.id]=d; byName[d.n]=d; });
var LV={1:['Level 1: Exercise Normal Precautions','#7FB7E6'],2:['Level 2: Exercise Increased Caution','#F2C94C'],3:['Level 3: Reconsider Travel','#F2994A'],4:['Level 4: Do Not Travel','#E0524D']};
var FILL={1:'rgba(127,183,230,0.20)',2:'rgba(242,201,76,0.34)',3:'rgba(242,153,74,0.50)',4:'rgba(224,82,77,0.60)'};
var MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function fmt(d){ if(!d) return ''; var p=d.split('-'); return (+p[2])+' '+MON[+p[1]-1]+' '+p[0]; }
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
var globe=null, selected=null, spot=null, idleT=null, labelHitT=0, tapT=null, dblT=0, nowMode=false;
// Ready for the site's analytics: sends an event if a tag is present, and keeps a local log either way.
var EV=window.__ev=[]; function track(n,p){ EV.push(n); try{ if(window.gtag) window.gtag('event',n,p||{}); }catch(e){} }
function later(d,how){ clearTimeout(tapT); tapT=setTimeout(function(){ if(Date.now()-dblT>450) openCard(d,true,how); },270); }

// Health views: the same map coloured three ways. Each value is a field already on the dossier; nothing is derived.
var view='adv', malSeen=false;
var MALV={'None':0,'Low':1,'Low-Moderate':2,'Moderate':3,'Moderate-High':4,'High':5};
var MALF=['rgba(255,255,255,0.03)','rgba(244,206,226,0.30)','rgba(238,170,206,0.40)','rgba(228,130,182,0.50)','rgba(214,90,156,0.60)','rgba(196,52,128,0.72)'];
var MALS=['#8FA0B0','#F4CEE2','#EEAACE','#E482B6','#D65A9C','#C43480'];
var H2F={t:'rgba(86,180,233,0.46)',f:'rgba(230,159,0,0.50)'}, H2S={t:'#56B4E9',f:'#E69F00'};
// Outbreaks: CDC Travel Health Notices, read live from CDC (cdc.js). Each country takes the highest level of any notice that names it.
var CDC=DATA.cdc||{n:[],lv:{},read:''}, CDCG=[];
(function(){ var bs={}; VV.dest.forEach(function(d){ bs[d.s]=d; });
  CDC.n.forEach(function(r){ if(!r[5]){ CDCG.push(r); return; } r[5].forEach(function(sl){ var d=bs[sl]; if(!d) return; (d.on=d.on||[]).push(r); d.o=Math.max(d.o||0,r[0]); }); }); })();
var OUTF=['rgba(255,255,255,0.03)','rgba(228,221,251,0.30)','rgba(194,174,247,0.44)','rgba(158,120,241,0.58)','rgba(127,58,248,0.76)'];
var OUTS=['#8FA0B0','#E4DDFB','#C2AEF7','#9E78F1','#7F3AF8'], outSeen=false;
var CDCGT=CDCG.map(function(r){ return r[1]+' (Level '+r[0]+')'; }).join(', ');
function tint(d){
  if(view==='out') return OUTF[d.o||0];
  if(view==='mal'){ var v=MALV[d.m]; return v==null?'rgba(179,144,76,0.10)':MALF[v]; }
  if(view==='h2o') return d.w===true?H2F.t:(d.w===false?H2F.f:'rgba(179,144,76,0.10)');
  return FILL[d.l]||'rgba(179,144,76,0.22)'; }
function solid(d){
  if(view==='out') return OUTS[d.o||0];
  if(view==='mal'){ var v=MALV[d.m]; return v==null?'#D4B97C':MALS[v]; }
  if(view==='h2o') return d.w===true?H2S.t:(d.w===false?H2S.f:'#D4B97C');
  return (LV[d.l]||[0,'#D4B97C'])[1]; }
function tag(d){
  if(view==='out') return d.o?('CDC notice: Level '+d.o):'No CDC notice';
  if(view==='mal') return d.m?('Malaria: '+d.m):'';
  if(view==='h2o') return (d.w===true||d.w===false)?('Tap water: '+(d.w?'safe':'not safe')):'';
  return d.l?('Level '+d.l):''; }
var SRC={adv:'Colour shows the U.S. State Department advisory level, 1 (normal precautions) to 4 (do not travel), as held in the Vital Voyager CMS on ',
  mal:'Colour shows the malaria risk level on each Vital Voyager dossier, one level per country, as held in the CMS on ',
  h2o:'Colour shows whether each Vital Voyager dossier lists tap water as safe to drink, as held in the CMS on ',
  out:'Colour shows the highest CDC Travel Health Notice level that names each country, 1 (practice usual precautions) to 4 (avoid all travel), read from CDC on '};
function drawKey(){ var k=$('key'); k.textContent='';
  function dot(c,t){ var sp=elx('span'), i=elx('i'); i.style.background=c; sp.appendChild(i); sp.appendChild(document.createTextNode(t)); return sp; }
  if(view==='mal'){ k.appendChild(elx('b',null,'Malaria risk')); var sp=elx('span',null,'Low'), r=elx('i','ramp'); r.style.background='linear-gradient(90deg,'+MALS[1]+','+MALS[5]+')'; sp.appendChild(r); sp.appendChild(document.createTextNode('High')); k.appendChild(sp); k.appendChild(elx('span',null,'No colour: none')); k.setAttribute('aria-label','Colour key: malaria risk, low to high; no colour means none'); }
  else if(view==='out'){ k.appendChild(elx('b',null,'CDC notice level')); [1,2,3,4].forEach(function(n){ k.appendChild(dot(OUTS[n],String(n))); }); k.setAttribute('aria-label','Colour key: CDC Travel Health Notice level, 1 to 4; no colour means no notice names the country'); }
  else if(view==='h2o'){ k.appendChild(elx('b',null,'Tap water')); k.appendChild(dot(H2S.t,'Safe')); k.appendChild(dot(H2S.f,'Not safe')); k.setAttribute('aria-label','Colour key: tap water safe or not safe to drink'); }
  else { k.appendChild(elx('b',null,'Advisory level')); [1,2,3,4].forEach(function(n){ k.appendChild(dot(LV[n][1],String(n))); }); k.setAttribute('aria-label','Colour key: U.S. State Department advisory level, 1 to 4'); }
  $('src').textContent=view==='out'?(SRC.out+CDC.read+'. A notice may cover only part of a country.'+(CDCGT?' Not shown on the map: '+CDCGT+', which applies to all international travel.':'')):(SRC[view]+VV.read+'.'+(VV.add?' '+VV.add:'')); }
// The country's CDC notices on the card: CDC's own titles and level names, each linking to CDC.
function renderCdc(){ var box=$('c-cdc'), d=selected; box.textContent=''; if(!d||d.none) return; var list=(d.on||[]).slice().sort(function(a,b){ return b[0]-a[0]||(a[2]<b[2]?1:-1); });
  if(!list.length&&view!=='out') return;
  box.appendChild(elx('div','ch','CDC travel health notices'));
  if(!list.length) box.appendChild(elx('p','cn','No CDC notice names '+d.n+'.'));
  list.forEach(function(r){ var a=elx('a','cr'), i=elx('i'), sp=elx('span'); a.href=CDC.src+'/'+r[3]; a.target='_blank'; a.rel='noopener'; i.style.background=OUTS[r[0]];
    sp.appendChild(elx('b',null,r[1])); sp.appendChild(elx('small',null,'Level '+r[0]+': '+(CDC.lv[r[0]]||'')+' · '+(r[4]?r[4]+' ':'')+fmt(r[2])));
    a.appendChild(i); a.appendChild(sp); a.addEventListener('click',function(){ track('globe_cdc_notice',{country:d.n}); }); box.appendChild(a); });
  box.appendChild(elx('p','cf','Read from CDC on '+CDC.read+'.'+(list.length?' A notice may cover only part of a country.':'')+(CDCGT?' CDC also lists '+CDCGT+' for all international travel.':''))); }
function setView(v){ if(v===view||!SRC[v]) return; view=v; HOST.setAttribute('data-view',v); renderCdc();
  [].forEach.call($('views').children,function(b){ var on=b.getAttribute('data-v')===v; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on?'true':'false'); });
  drawKey();
  if(globe){ touched(); repaint(); globe.pointColor(solid);
    if(v==='mal'&&!malSeen&&!selected){ malSeen=true; globe.pointOfView({lat:4,lng:22,altitude:2.0},reduce?0:1400); }
    if(v==='out'&&!outSeen&&!selected){ outSeen=true; globe.pointOfView({lat:4,lng:22,altitude:2.0},reduce?0:1400); }
    nudgeIdle(); }
  track('globe_view_switch',{view:v}); }
[].forEach.call($('views').children,function(b){ b.onclick=function(){ setView(b.getAttribute('data-v')); }; });

// Selection: the country keeps the colour the current view gives it, a little stronger, lifts slightly and gets a white outline.
// It never changes hue, so the map still shows its level while it is selected. The outline width is in screen pixels.
function isFoc(f){ var foc=selected||spot; return !!(foc&&foc.id===f.id); }
function boost(c){ var m=/rgba\(([^)]+)\)/.exec(c); if(!m) return c; var q=m[1].split(','), a=+q[3]; if(!(a>=0.08)) return c;
  return 'rgba('+q[0]+','+q[1]+','+q[2]+','+Math.min(0.92,a*1.45+0.12).toFixed(2)+')'; }
function capColor(f){ var d=byId[f.id]; if(!d) return 'rgba(0,0,0,0)'; return isFoc(f)?boost(tint(d)):tint(d); }
function polyAlt(f){ return isFoc(f)?0.014:0.006; }
function sideColor(f){ return isFoc(f)?'rgba(255,255,255,0.30)':'rgba(0,0,0,0)'; }
function outline(){ if(!globe) return; var foc=selected||spot, rings=[];
  if(foc&&foc.poly){ var P=globe.polygonsData(), f=null; for(var i=0;i<P.length;i++) if(P[i].id===foc.id){ f=P[i]; break; }
    if(f&&f.geometry){ var g=f.geometry, polys=g.type==='Polygon'?[g.coordinates]:g.coordinates; polys.forEach(function(pl){ if(pl[0]&&pl[0].length>3) rings.push(pl[0]); }); } }
  // Small island countries are drawn as dots: give the selected one a steady white ring.
  if(foc&&!foc.poly&&foc.c){ var rr=Math.max(0.1,(typeof dotR==='number'?dotR:0.3)*2.1), k=Math.cos(foc.c[0]*Math.PI/180)||1, ring=[];
    for(var a=0;a<=32;a++){ var t=a/32*2*Math.PI; ring.push([foc.c[1]+rr*Math.cos(t)/k, foc.c[0]+rr*Math.sin(t)]); } rings.push(ring); }
  globe.pathsData(rings); }
function repaint(){ globe.polygonCapColor(capColor).polygonAltitude(polyAlt).polygonSideColor(sideColor); outline(); }

function fact(label,value){ var s=document.createElement('span'), b=document.createElement('b'); b.textContent=label+' '; s.appendChild(b); s.appendChild(document.createTextNode(value)); return s; }
function openCard(d,fly,how){ setLink(d);
  if(nowMode&&!d.none){ openEm(d,fly,how); return; }
  closeEm(true); stopSpot(); selected=d; $('sheet').classList.toggle('nodata',!!d.none);
  $('c-name').textContent=d.n;
  var lv=LV[d.l], chip=$('c-chip');
  chip.textContent=d.none?'No Vital Voyager dossier yet':(lv?lv[0]:'No State Department advisory level');
  chip.style.background=lv?lv[1]:'#D4B97C';
  $('c-date').textContent=d.d?('State Department advisory issued '+fmt(d.d)):'';
  $('c-hook').style.display=d.k?'block':'none'; $('c-hook-t').textContent=d.k||''; $('c-hook-by').textContent=d.k?(d.ks==='note'?'Dr. Robert':'Physician-curated'):'';
  var f=$('c-facts'); f.textContent=''; renderCdc();
  if(d.m) f.appendChild(fact('Malaria risk:',d.m));
  if(d.w===true||d.w===false) f.appendChild(fact('Tap water:',d.w?'Safe':'Not safe'));
  renderCountdown();
  $('c-e').textContent=d.e||'Not listed';
  $('c-a').textContent=d.a||'Not listed';
  $('c-p').textContent=d.p||'Not listed';
  $('c-now').textContent='In '+d.n+' right now? Open the emergency card';
  setButtons();
  $('sheet').classList.add('open','peek');
  track('globe_country_open',{country:d.n,via:how||'tap'});
  if(globe){
    globe.controls().autoRotate=false;
    repaint(); globe.ringsData(d.c?[d]:[]); globe.arcsData([]);
    if(fly&&d.c) globe.pointOfView({lat:d.c[0],lng:d.c[1],altitude:flyAlt(d)},reduce?0:1100);
  }
}
// Card buttons. Visitors are offered the free tier first; the member dossier stays one tap away.
function setButtons(){ var d=selected; if(!d||d.none) return; var go=$('c-go'), fr=$('c-free'), note=$('c-freenote'), acts=$('c-acts');
  go.href=d.s?('https://www.vital-voyager.com/destinations/'+d.s):'#';
  if(canSee(d)){ go.className='go'; go.textContent='Open the full dossier'; fr.style.display='none'; note.style.display='none'; return; }
  fr.style.display='block'; note.style.display='block';
  if(d.mo===false){ go.className='go'; go.textContent='Read the free dossier'; fr.className='go alt'; acts.appendChild(go); acts.appendChild(fr); }
  else { fr.className='go'; go.className='go alt'; go.textContent='Full dossier (members)'; acts.appendChild(fr); acts.appendChild(go); } }
$('c-free').addEventListener('click',function(){ track('globe_start_free',{country:selected?selected.n:''}); });
// "Email me these dates". Mockup only: nothing is sent or stored, and the address never goes into analytics.
function mailForm(d){ var f=elx('form','mail'), l=elx('label','t','Email me these dates'); l.htmlFor='dates-email';
  var row=elx('div','rowf'), inp=elx('input'), b=elx('button',null,'Send'); inp.type='email'; inp.id='dates-email'; inp.required=true; inp.placeholder='you@example.com'; inp.autocomplete='email'; b.type='submit';
  row.appendChild(inp); row.appendChild(b);
  var opt=elx('label','opt'), cb=elx('input'); cb.type='checkbox'; opt.appendChild(cb); opt.appendChild(document.createTextNode('Also send me Vital Voyager updates. Without this tick you get this one email only.'));
  f.appendChild(l); f.appendChild(row); f.appendChild(opt);
  f.addEventListener('submit',function(ev){ ev.preventDefault(); if(!inp.value||!inp.checkValidity()){ if(inp.reportValidity) inp.reportValidity(); return; }
    track('globe_dates_email',{country:d.n,updates:cb.checked?1:0});
    f.textContent=''; var p=elx('p','done'); p.appendChild(elx('b',null,'Mockup: nothing was sent. ')); p.appendChild(document.createTextNode('On the live site your three dates for '+d.n+' would arrive by email.')); f.appendChild(p); });
  return f; }
// "When do you leave?": puts real dates on the dossier's three checklist stages.
// Visitors see the dates and how many items sit under each; members see the items.
var MEM={auth:false,tier:'guest',un:[]}, CHK={};
function canSee(d){ return !!(d&&d.s&&MEM.auth&&(MEM.tier==='voyager'||MEM.tier==='elite'||MEM.un.indexOf(d.s)>=0)); }
function loadChk(d){ CHK[d.s]=null; fetch((CFG.site||'')+'/destinations/'+d.s,{credentials:'same-origin'}).then(function(r){ if(!r.ok) throw 0; return r.text(); }).then(function(h){
    var doc=new DOMParser().parseFromString(h,'text/html'), hd=null; Array.prototype.forEach.call(doc.querySelectorAll('h4'),function(x){ if(!hd&&/8\+\s*weeks/i.test(x.textContent)) hd=x; }); if(!hd) throw 0;
    var out=[[],[],[]], i=-1; Array.prototype.forEach.call(hd.parentNode.children,function(n){
      if(n.tagName==='H4'){ var t=n.textContent; i=/8\+/.test(t)?0:(/2\s*[-\u2013]\s*4/.test(t)?1:(/day\s*of/i.test(t)?2:-1)); }
      else if(n.tagName==='UL'&&i>=0){ Array.prototype.forEach.call(n.querySelectorAll('li'),function(li){ var x=li.textContent.replace(/\s+/g,' ').trim(); if(x) out[i].push(x); }); } });
    CHK[d.s]=out; }).catch(function(){ CHK[d.s]=false; }).then(function(){ if(selected===d) renderCountdown(); }); }
// Member state comes from the site's own session endpoint (same origin). Anywhere else, everyone is a visitor.
(function(){ try{ fetch((CFG.site||'')+'/app/api/auth/session',{credentials:'same-origin'}).then(function(r){ return r.ok?r.json():null; }).then(function(j){ if(!j||!j.authenticated) return;
    MEM={auth:true,tier:j.tier||'explorer',un:(j.unlockedDestinations||[]).map(function(x){ return (x&&x.slug)||x; })}; member=MEM.tier==='voyager'||MEM.tier==='elite';
    if(selected){ setButtons(); renderCountdown(); } }).catch(function(){}); }catch(e){} })();
var dep=null, member=false, DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
try{ var sv=localStorage.getItem('vv_dep'); if(/^\d{4}-\d{2}-\d{2}$/.test(sv||'')) dep=sv; }catch(e){}
function pd(s){ var p=s.split('-'); return new Date(+p[0],+p[1]-1,+p[2]); }
function addDays(dt,n){ var x=new Date(dt.getTime()); x.setDate(x.getDate()+n); return x; }
function fday(dt,yr){ return DOW[dt.getDay()]+' '+dt.getDate()+' '+MON[dt.getMonth()]+(yr?' '+dt.getFullYear():''); }
function ago(n){ return n===1?'1 day ago':n+' days ago'; }
function elx(tag,cls,text){ var e=document.createElement(tag); if(cls) e.className=cls; if(text!=null) e.textContent=text; return e; }
function renderCountdown(){
  var d=selected, box=$('cd'); box.textContent=''; $('dep').value=dep||'';
  var t0=new Date(); t0.setHours(0,0,0,0); $('dep').min=t0.getFullYear()+'-'+('0'+(t0.getMonth()+1)).slice(-2)+'-'+('0'+t0.getDate()).slice(-2);
  if(!d||d.none||!dep) return;
  var D=pd(dep), n=Math.round((D-t0)/864e5);
  if(n<0){ box.appendChild(elx('p','late','That date has passed. Pick a date from today on.')); return; }
  var h=elx('div','n',n===0?'You leave today':(n===1?'You leave tomorrow':'You leave in '+n+' days')); h.appendChild(elx('small',null,fday(D,true))); box.appendChild(h);
  var a=addDays(D,-56), bo=addDays(D,-28), bc=addDays(D,-14), q=d.q||[0,0,0];
  var rows=[
    ['8+ weeks before', t0<=a?('by '+fday(a)):('passed '+ago(Math.round((t0-a)/864e5))), t0<=a?'':'late'],
    ['2–4 weeks before', t0<bo?(fday(bo)+' to '+fday(bc)):(t0<=bc?('now, until '+fday(bc)):('passed '+ago(Math.round((t0-bc)/864e5)))), t0<bo?'':(t0<=bc?'now':'late')],
    ['Day of', fday(D), n===0?'now':'']];
  if(t0>a) box.appendChild(elx('p','late','Less than 8 weeks to go: the first stage of this checklist is already due.'));
  var ul=elx('ul','ms'), see=canSee(d), lists=see&&CHK[d.s]; if(see&&CHK[d.s]===undefined) loadChk(d);
  rows.forEach(function(r,i){ var li=elx('li',r[2]), row=elx('div','r'); row.appendChild(elx('span','st',r[0])); row.appendChild(elx('span','dt',r[1])); li.appendChild(row);
    var cnt=q[i]+(q[i]===1?' item':' items');
    if(!see){ li.appendChild(elx('span','ct','\uD83D\uDD12 '+cnt+' · members')); }
    else if(lists){ var b=elx('button','ct',cnt+' · show'); b.type='button'; var sub=elx('ul'); sub.hidden=true; (lists[i]||[]).forEach(function(t){ sub.appendChild(elx('li',null,t)); });
      b.onclick=function(){ sub.hidden=!sub.hidden; b.textContent=cnt+(sub.hidden?' · show':' · hide'); }; li.appendChild(b); li.appendChild(sub); }
    else li.appendChild(elx('span','ct',cnt+(CHK[d.s]===false?' · in the dossier':' · loading')));
    ul.appendChild(li); });
  box.appendChild(ul);
  box.appendChild(elx('p','foot',see?'Dates count back from your departure. Items are the dossier checklist, word for word.':'Members see every item under each date.'));
  box.appendChild(mailForm(d));
}
$('dep').addEventListener('change',function(){ dep=this.value||null; try{ if(dep) localStorage.setItem('vv_dep',dep); else localStorage.removeItem('vv_dep'); }catch(e){}
  if(dep) track('globe_departure_set',{days:Math.round((pd(dep)-new Date())/864e5)}); $('sheet').classList.remove('peek'); renderCountdown(); });
function flyAlt(d){ if(!d.poly) return 0.4; return Math.max(0.4,Math.min(1.6,Math.sqrt(d.ar||0.01)*3.2)); }
$('more').onclick=function(){ $('sheet').classList.remove('peek'); track('globe_card_expand'); };
$('c-go').addEventListener('click',function(){ if(selected) track('globe_dossier_click',{country:selected.n}); });
function closeCard(){ selected=null; setLink(null); $('sheet').classList.remove('open'); if(globe){ repaint(); globe.ringsData([]); nudgeIdle(); } }
$('x').onclick=closeCard;

// "I'm there now": the emergency card. Numbers are shown as the dossier lists them; nothing is inferred.
var DEF={E:'emergency',A:'ambulance',P:'U.S. Embassy'};
function callBtn(b,kind,d){ var a=document.createElement(b[1]?'a':'div'); a.className='call'+(b[3]?' warn':'')+(kind==='P'?' emb':'')+(b[0].length>6?' wide':'');
  if(b[1]){ a.href='tel:'+b[1]; a.addEventListener('click',function(){ track('globe_emergency_call',{country:d.n,kind:kind}); }); }
  a.appendChild(elx('b',null,b[0])); a.appendChild(elx('span',null,b[2]||DEF[kind])); return a; }
function emSection(title,g,kind,d){ g=g||{b:[],t:''}; var box=elx('section','eg'); box.appendChild(elx('h3',null,title));
  if(g.b.length){ var grid=elx('div','calls'); g.b.forEach(function(b){ grid.appendChild(callBtn(b,kind,d)); }); box.appendChild(grid); }
  if(g.t) box.appendChild(elx('p','listed'+(g.b.length?'':' big'),g.t));
  if(!g.b.length&&!g.t) box.appendChild(elx('p','listed big','Not listed'));
  return box; }
function openEm(d,fly,how){
  stopSpot(); $('sheet').classList.remove('open'); selected=d;
  $('em-name').textContent=(d.f?d.f+' ':'')+'In '+d.n+' now';
  var body=$('em-body'); body.textContent='';
  body.appendChild(emSection('Emergency numbers',d.E,'E',d));
  body.appendChild(emSection('Ambulance',d.A,'A',d));
  body.appendChild(emSection('U.S. Embassy',d.P,'P',d));
  var acts=elx('div','acts'), cp=elx('button',null,'Copy numbers'), pl=elx('button',null,'Trip planning view'); cp.type=pl.type='button';
  cp.onclick=function(){ var txt=d.n+' emergency numbers (U.S. State Department, via Vital Voyager)\nEmergency: '+(d.e||'not listed')+'\nAmbulance: '+(d.a||'not listed')+'\nU.S. Embassy: '+(d.p||'not listed');
    try{ navigator.clipboard.writeText(txt).then(function(){ cp.textContent='Copied'; },function(){ cp.textContent='Copy not available'; }); }catch(e){ cp.textContent='Copy not available'; }
    track('globe_emergency_copy',{country:d.n}); };
  pl.onclick=function(){ setMode(false); openCard(d,false,'from-emergency'); };
  acts.appendChild(cp); acts.appendChild(pl); body.appendChild(acts);
  body.appendChild(elx('p','fine','Numbers as listed by the U.S. State Department'+(d.u?'; dossier last published '+fmt(d.u):'')+'. Take a screenshot to keep this card offline. Vital Voyager is not an emergency service.'));
  $('em').classList.add('open'); $('em').scrollTop=0;
  track('globe_emergency_open',{country:d.n,via:how||'tap'});
  if(globe){ globe.controls().autoRotate=false; repaint(); globe.ringsData(d.c?[d]:[]); globe.arcsData([]);
    if(fly&&d.c) globe.pointOfView({lat:d.c[0],lng:d.c[1],altitude:flyAlt(d)},reduce?0:1100); }
}
function closeEm(keep){ if(!$('em').classList.contains('open')) return; $('em').classList.remove('open');
  if(!keep){ selected=null; if(globe){ repaint(); globe.ringsData([]); nudgeIdle(); } } }
$('em-x').onclick=function(){ closeEm(); };
$('c-now').onclick=function(){ var d=selected; if(d){ setMode(true); openEm(d,false,'from-card'); } };
var SUB0=$('sub').textContent;
function setMode(on){ if(nowMode===on) return; nowMode=on; HOST.classList.toggle('now',on);
  $('m-now').classList.toggle('on',on); $('m-plan').classList.toggle('on',!on);
  $('sub').textContent=on?'Already abroad? Pick the country you are in for its emergency numbers, ambulance and U.S. Embassy line.':SUB0;
  $('q').placeholder=on?'Which country are you in?':'Where are you going?';
  if(on){ stopSpot(); clearTimeout(idleT); } else nudgeIdle();
  track('globe_mode_switch',{mode:on?'there-now':'planning'}); }
$('m-now').onclick=function(){ var d=selected; setMode(true); if(d&&!d.none&&$('sheet').classList.contains('open')) openEm(d,false,'mode'); };
$('m-plan').onclick=function(){ var d=selected, was=$('em').classList.contains('open'); setMode(false); if(d&&was) openCard(d,false,'mode'); };

// Spotlight: when nobody is touching the globe it tours a short list of destinations, showing what a tap does.
var SPOT=['Honduras','Italy','Japan','Kenya','Peru','Cambodia','Greece','Costa Rica','Morocco','Thailand','Iceland','South Africa','Mexico','New Zealand','India','Portugal'].map(function(n){return byName[n]}).filter(function(d){return d&&d.c});
var spotI=-1, spotT=null, spotOn=false, lastSpot=null;
function spotStep(){
  if(!spotOn||!globe) return;
  spotI=(spotI+1)%SPOT.length; var d=SPOT[spotI], prev=lastSpot; lastSpot=d;
  $('spot').classList.remove('on'); spot=null; globe.ringsData([]); repaint();
  if(prev) globe.arcsData([
    {a:prev.c[0],b:prev.c[1],c:d.c[0],d:d.c[1],col:'rgba(212,185,124,0.30)',w:0.25,dl:1,dg:0,ig:0,t:0},
    {a:prev.c[0],b:prev.c[1],c:d.c[0],d:d.c[1],col:['rgba(255,236,190,0)','rgba(255,236,190,0.95)'],w:0.55,dl:0.35,dg:2,ig:0.35,t:2400}]);
  globe.pointOfView({lat:d.c[0],lng:d.c[1],altitude:1.3},2300);
  spotT=setTimeout(function(){ if(!spotOn) return;
    spot=d; globe.arcsData([]); globe.ringsData([d]); repaint();
    $('spot-dot').style.background=solid(d); $('spot-name').textContent=d.n; $('spot-lv').textContent=tag(d); $('spot-hook').textContent=d.k||'';
    $('spot').classList.add('on');
    spotT=setTimeout(spotStep,d.k?6500:4300);
  },2400);
}
function startSpot(){ if(reduce||!globe||spotOn||selected||nowMode||SPOT.length<2) return; spotOn=true; globe.controls().autoRotate=false; spotStep(); }
function stopSpot(){ if(!spotOn&&!spot) return; spotOn=false; clearTimeout(spotT); spot=null; $('spot').classList.remove('on');
  if(globe){ globe.arcsData([]); if(!selected) globe.ringsData([]); repaint(); } }
$('spot').onclick=function(){ var d=spot; if(d) openCard(d,true,'spotlight'); };
function nudgeIdle(){ clearTimeout(idleT); if(reduce||!globe) return;
  idleT=setTimeout(function(){ if(!selected&&ROOT.activeElement!==$('q')) startSpot(); else nudgeIdle(); },9000); }
function touched(){ stopSpot(); clearTimeout(idleT); if(globe) globe.controls().autoRotate=false; if(!touched.done){ touched.done=true; track('globe_interact'); } }

try{
  var el=$('globe'), st=$('stage');
  globe=Globe({rendererConfig:{antialias:true,alpha:true}})(el)
    .width(st.clientWidth).height(st.clientHeight)
    .backgroundColor('#030b14').backgroundImageUrl(ASSET('night-sky.png'))
    .globeImageUrl(ASSET('earth.jpg')).bumpImageUrl(ASSET('earth-topology.png'))
    .showAtmosphere(true).atmosphereColor('#7FB2FF').atmosphereAltitude(0.22)
    .polygonsData(VV.feats)
    .polygonAltitude(polyAlt)
    .polygonCapColor(capColor)
    .polygonSideColor(sideColor)
    .polygonStrokeColor(function(f){return byId[f.id]?'rgba(212,185,124,0.55)':'rgba(255,255,255,0.12)'})
    .polygonsTransitionDuration(0)
    .onPolygonClick(function(f){ if(Date.now()-labelHitT<450||Date.now()-dblT<450) return; var d=byId[f.id]; if(d) later(d,'tap'); })
    .pointsData(dest.filter(function(d){return !d.poly&&d.c}))
    .pointLat(function(d){return d.c[0]}).pointLng(function(d){return d.c[1]})
    .pointAltitude(0.004).pointRadius(0.3).pointResolution(14)
    .pointColor(solid)
    .pointsMerge(false)
    .onPointClick(function(d){ if(Date.now()-labelHitT<450||Date.now()-dblT<450) return; later(d,'tap'); })
    .ringsData([]).ringLat(function(d){return d.c[0]}).ringLng(function(d){return d.c[1]}).ringAltitude(0.008)
    .ringColor(function(){return function(t){return 'rgba(255,255,255,'+(0.9*(1-t)).toFixed(3)+')'}}).ringMaxRadius(function(d){return Math.max(1.6,Math.min(7,Math.sqrt(d.ar||0.0004)*38))}).ringPropagationSpeed(1.6).ringRepeatPeriod(1500)
    .arcsData([]).arcStartLat('a').arcStartLng('b').arcEndLat('c').arcEndLng('d').arcColor('col').arcStroke('w').arcAltitudeAutoScale(0.38)
    .arcDashLength('dl').arcDashGap('dg').arcDashInitialGap('ig').arcDashAnimateTime('t').arcsTransitionDuration(0)
    .pathsData([]).pathPoints(function(r){return r}).pathPointLat(function(q){return q[1]}).pathPointLng(function(q){return q[0]}).pathPointAlt(0.017)
    .pathColor(function(){return 'rgba(255,255,255,0.96)'}).pathStroke(1.4).pathTransitionDuration(0);
  globe.renderer().setPixelRatio(Math.min(2,window.devicePixelRatio||1));
  globe.pointOfView({lat:22,lng:-96,altitude:3.4},0);
  var gReady=false, texLeft=3, late=false, started=false;
  function go(){ if(started) return; started=true; var f=0; (function wait(){ if(++f<4){ requestAnimationFrame(wait); return; }
    el.classList.add('ready'); globe.pointOfView({lat:16,lng:-78,altitude:1.75},reduce?0:2600); if(!reduce) idleT=setTimeout(startSpot,4200); if(!LITE) setTimeout(upgrade,reduce?1500:3000); })(); }
  function maybe(){ if(gReady&&(texLeft<=0||late)) go(); }
  function texDone(){ texLeft--; maybe(); }
  globe.onGlobeReady(function(){ gReady=true; setTimeout(function(){ late=true; maybe(); },5000); maybe(); });
  function load(u,cb){ var im=new Image(); im.crossOrigin='anonymous'; im.onload=function(){ var ok=function(){ cb(im); }; if(im.decode) im.decode().then(ok,ok); else ok(); }; im.onerror=function(){ cb(null); }; im.src=u; }
  function upgrade(){ var names=['earth.jpg','earth-night.jpg','earth-water.png','earth-topology.png','clouds.jpg','night-sky.png'], i=0, seen=[];
    function swap(n,im){ var from=new URL(ASSET(n),location.href).href; seen.length=0; globe.scene().traverse(function(o){ var ms=o.material; if(!ms) return; (Array.isArray(ms)?ms:[ms]).forEach(function(m){ ['map','emissiveMap','specularMap','bumpMap','alphaMap'].forEach(function(k){ var t=m[k]; if(t&&t.image&&t.image.src===from&&seen.indexOf(t)<0){ seen.push(t); t.dispose(); t.image=im; t.needsUpdate=true; } }); }); }); }
    function next(){ if(i>=names.length) return; var n=names[i++]; if(ASSET4(n)===ASSET(n)){ next(); return; }
      load(ASSET4(n),function(im){ var run=function(){ try{ if(im) swap(n,im); }catch(e){} setTimeout(next,500); }; if(window.requestIdleCallback) requestIdleCallback(run,{timeout:1500}); else setTimeout(run,50); }); }
    next(); }

  // Sunlit side, a soft night edge with city lights, and a glint on the water.
  var mat=globe.globeMaterial(), cam=globe.camera(), amb=null, sun=null;
  globe.lights().forEach(function(l){ if(l.isAmbientLight) amb=l; if(l.isDirectionalLight) sun=l; });
  if(amb) amb.intensity=0.32; if(sun) sun.intensity=3.3;
  mat.bumpScale=5;
  mat.onBeforeCompile=function(sh){ sh.fragmentShader=sh.fragmentShader.replace('reflectedLight.indirectSpecular + totalEmissiveRadiance;',
    'reflectedLight.indirectSpecular + totalEmissiveRadiance * (1.0 - smoothstep(0.0, 0.045, max(max(reflectedLight.directDiffuse.r, reflectedLight.directDiffuse.g), reflectedLight.directDiffuse.b)));'); };
  function tex(url,cb){ load(url,function(im){ if(!im){ texDone(); return; } var n=0, w=setInterval(function(){ if(mat.map){ clearInterval(w); try{ var t=new mat.map.constructor(im); t.needsUpdate=true; cb(t); mat.needsUpdate=true; }catch(e){} texDone(); } else if(++n>150){ clearInterval(w); texDone(); } },100); }); }
  tex(ASSET('earth-night.jpg'),function(t){ t.colorSpace=mat.map.colorSpace; mat.emissiveMap=t; mat.emissive.set(0xffffff); mat.emissiveIntensity=1.5; });
  tex(ASSET('earth-water.png'),function(t){ mat.specularMap=t; mat.specular.set(0x26384a); mat.shininess=38; });
  // Clouds: a faint drifting layer. It thins as you zoom in, open a country or switch to a health view, so it never hides the map.
  var clouds=null, cloudO=0;
  tex(ASSET('clouds.jpg'),function(t){ var gm=null; globe.scene().traverse(function(o){ if(o.isMesh&&o.material===mat) gm=o; }); if(!gm) return;
    var cm=new mat.constructor({color:0xffffff,alphaMap:t,transparent:true,opacity:0,depthWrite:false}); cm.shininess=0; cm.specular.set(0x000000);
    clouds=new gm.constructor(new gm.geometry.constructor(globe.getGlobeRadius()*1.014,72,48),cm);
    clouds.raycast=function(){}; clouds.renderOrder=4; clouds.visible=false; gm.add(clouds); });
  function cloudTick(p,dt){ if(!clouds) return; var a=p.altitude, k=a>=1.5?1:(a<=0.8?0:(a-0.8)/0.7);
    var tgt=0.6*k*(selected?0.2:(spot?0.55:1))*(view==='adv'?1:0.45);
    cloudO+=(tgt-cloudO)*Math.min(1,dt/450); clouds.material.opacity=cloudO; clouds.visible=cloudO>0.012; if(!reduce) clouds.rotation.y+=dt*0.0000045; }
  function sunTick(){ if(!sun) return; var v=cam.position.clone().applyAxisAngle(cam.up,0.95); v.y+=cam.position.length()*0.45; sun.position.copy(v); }

  // Gestures. No gate: a tap opens a country straight away.
  // Phone: one finger drags the globe freely in any direction, two fingers pinch to zoom. The page scrolls from above or below the globe.
  // Laptop: drag to turn; the scroll wheel zooms only after you have clicked the globe, so it never hijacks page scrolling.
  var c=globe.controls(), canvas=globe.renderer().domElement;
  c.autoRotate=false; c.enablePan=false;
  c.minDistance=116; c.maxDistance=420; c.zoomSpeed=0.8; c.rotateSpeed=0.7;
  c.touches={ONE:0,TWO:2};
  canvas.style.touchAction='none';
  var armed=false;
  el.addEventListener('wheel',function(ev){ if(!armed&&!ev.ctrlKey) ev.stopPropagation(); else touched(); },true);
  el.addEventListener('pointerdown',function(ev){ if(ev.pointerType==='mouse') armed=true; },true);
  st.addEventListener('mouseleave',function(){ armed=false; });
  c.addEventListener('start',touched);
  c.addEventListener('end',nudgeIdle);
  var rz; window.addEventListener('resize',function(){ clearTimeout(rz); rz=setTimeout(function(){ globe.width(st.clientWidth).height(st.clientHeight); },150); });
  window.__globe=globe;
  function zoomBy(k){ touched(); var p=globe.pointOfView(); globe.pointOfView({lat:p.lat,lng:p.lng,altitude:Math.max(0.16,Math.min(3.2,p.altitude*k))},reduce?0:350); nudgeIdle(); }
  $('zin').onclick=function(){zoomBy(0.65)}; $('zout').onclick=function(){zoomBy(1.5)};

  // Country names: one style for all. More appear as you zoom in; larger countries win when names would overlap.
  var layer=$('labels'), ranked=dest.filter(function(d){return d.c}).concat(VV.other||[]).sort(function(a,b){return (b.ar||0)-(a.ar||0)});
  ranked.forEach(function(d,i){ var e=document.createElement('div'); e.className='lb'+(d.none?' dim':''); e.textContent=d.n; layer.appendChild(e); d._el=e; d._rank=i; });
  ranked.forEach(function(d){ d._w=d._el.offsetWidth; d._h=d._el.offsetHeight; });
  var RAD=Math.PI/180, shown=[], lastPick=0, dotR=0.3;
  // City names: capitals and the largest cities appear once the view is close, more as you go closer. Loaded on first approach.
  var cities=[], cyShown=[], cyState=0;
  function wantCities(alt){ if(cyState||alt>1.0) return; cyState=1; var sc={}; getJSON('cities',function(VVC){ if(!VVC){ cyState=3; return; } sc.onload(VVC); });
    sc.onload=function(VVC){ (VVC||[]).forEach(function(r){ var e=document.createElement('div'); e.className='cy'; e.textContent=r[0]; layer.appendChild(e);
        cities.push({n:r[0],c:[r[1],r[2]],t:r[3],_el:e,_dy:0}); });
      cities.forEach(function(y){ y._w=y._el.offsetWidth; y._h=y._el.offsetHeight; }); cyState=2; };
    }
  function cityTier(alt){ return alt>0.95?-1: alt>0.6?0: alt>0.4?1: alt>0.27?2: 3; }
  var CYT=[[0,0],[1,0],[0,9],[1,9],[0,-9],[1,-9]];
  function tierMax(alt){ return alt>2.4?10: alt>1.7?24: alt>1.2?50: alt>0.8?95: 999; }
  function facing(d,p){ var a=d.c[0]*RAD,b=p.lat*RAD,dl=(d.c[1]-p.lng)*RAD; var cs=Math.sin(a)*Math.sin(b)+Math.cos(a)*Math.cos(b)*Math.cos(dl); return cs>1/(1+p.altitude)+0.06; }
  function place(d){ var s=globe.getScreenCoords(d.c[0],d.c[1],0.012); d._x=s.x; d._y=s.y-(d.poly?0:12)+(d._dy||0); }
  function keep(id,boxes){ var e=typeof id==='string'?$(id):id; if(!e||!e.offsetWidth) return; boxes.push([e.offsetLeft-4,e.offsetLeft+e.offsetWidth+4,e.offsetTop-4,e.offsetTop+e.offsetHeight+4]); }
  function pick(p){ var W=st.clientWidth,H=st.clientHeight,max=tierMax(p.altitude),boxes=[],next=[], foc=selected||spot;
    keep('views',boxes); keep('key',boxes); keep(ROOT.querySelector('.zoom'),boxes); if($('spot').classList.contains('on')) keep('spot',boxes);
    wantHi(p.altitude); wantCities(p.altitude);
    var order=foc&&foc._el?[foc].concat(ranked.filter(function(d){return d!==foc})):ranked;
    for(var i=0;i<order.length;i++){ var d=order[i]; if(d!==foc&&d._rank>=max) continue; if(!facing(d,p)) continue;
      var tries=d.poly?[0,-(d._h+1),d._h+1]:[0], ok=false, x0,x1,y0,y1;
      for(var k=0;k<tries.length&&!ok;k++){ d._dy=tries[k]; place(d);
        x0=d._x-d._w/2-2;x1=d._x+d._w/2+2;y0=d._y-d._h/2-1;y1=d._y+d._h/2+1;
        if(x1<0||x0>W||y1<0||y0>H) break;
        ok=true; for(var j=0;j<boxes.length;j++){ var b=boxes[j]; if(x0<b[1]&&x1>b[0]&&y0<b[3]&&y1>b[2]){ok=false;break} } }
      if(!ok) continue; boxes.push([x0,x1,y0,y1]); next.push(d); }
    // Where there is open space (the Pacific, for one), name smaller places too.
    for(var i2=0;i2<ranked.length&&next.length<36;i2++){ var e=ranked[i2]; if(e._rank<max||e===foc||!facing(e,p)) continue; e._dy=0; place(e);
      var a0=e._x-e._w/2-16,a1=e._x+e._w/2+16,c0=e._y-e._h/2-12,c1=e._y+e._h/2+12; if(a1<0||a0>W||c1<0||c0>H) continue;
      var free=true; for(var j2=0;j2<boxes.length;j2++){ var q=boxes[j2]; if(a0<q[1]&&a1>q[0]&&c0<q[3]&&c1>q[2]){free=false;break} }
      if(free){ boxes.push([a0+14,a1-14,c0+11,c1-11]); next.push(e); } }
    var r=Math.max(0.06,Math.min(0.3,Math.round(p.altitude*0.2*50)/50)); if(r!==dotR){ dotR=r; globe.pointRadius(r); if(foc&&!foc.poly) outline(); }
    shown.forEach(function(d){ if(next.indexOf(d)<0) d._el.classList.remove('on','sel'); });
    shown=next;
    var ct=cyState===2?cityTier(p.altitude):-1, cn=[];
    for(var c=0;ct>=0&&c<cities.length&&cn.length<48;c++){ var y=cities[c]; if(y.t>ct) break; if(!facing(y,p)) continue;
      var sc2=globe.getScreenCoords(y.c[0],y.c[1],0.012); if(sc2.x<4||sc2.x>W-4||sc2.y<8||sc2.y>H-8) continue;
      for(var k3=0;k3<CYT.length;k3++){ var side=CYT[k3][0], dy=CYT[k3][1], l=side?sc2.x+3-y._w:sc2.x-3, r2=l+y._w, t0=sc2.y+dy-y._h/2+1, b0=sc2.y+dy+y._h/2-1, hit=(l<2||r2>W-2);
        for(var j3=0;!hit&&j3<boxes.length;j3++){ var bb=boxes[j3]; if(l<bb[1]&&r2>bb[0]&&t0<bb[3]&&b0>bb[2]) hit=true; }
        if(!hit){ boxes.push([l,r2,t0,b0]); boxes.push([sc2.x-4,sc2.x+4,sc2.y-4,sc2.y+4]); y._lf=side; if(y._dy!==dy){ y._dy=dy; y._el.style.setProperty('--dy',dy+'px'); } cn.push(y); break; } } }
    cyShown.forEach(function(y){ if(cn.indexOf(y)<0) y._el.classList.remove('on'); });
    cyShown=cn; }
  var lastT=0, off=false;
  if('IntersectionObserver' in window){ new IntersectionObserver(function(en){ var vis=en[en.length-1].isIntersecting; if(vis!==off) return; off=!vis;
      HOST.classList.toggle('away',off);
      if(off){ stopSpot(); clearTimeout(idleT); globe.pauseAnimation(); } else { globe.resumeAnimation(); if(!selected) nudgeIdle(); } },{threshold:0.04}).observe(st); }
  function frame(t){ if(off){ lastT=t; requestAnimationFrame(frame); return; } var p=globe.pointOfView(), foc=selected||spot, dt=Math.min(200,t-lastT); lastT=t; sunTick(); cloudTick(p,dt);
    if(t-lastPick>220){ lastPick=t; pick(p); }
    for(var i=0;i<shown.length;i++){ var d=shown[i]; place(d);
      d._el.style.transform='translate('+(d._x-d._w/2).toFixed(1)+'px,'+(d._y-d._h/2).toFixed(1)+'px)';
      d._el.classList.add('on'); d._el.classList.toggle('sel',d===foc); }
    for(var i4=0;i4<cyShown.length;i4++){ var y=cyShown[i4], s4=globe.getScreenCoords(y.c[0],y.c[1],0.012);
      y._el.classList.toggle('lf',!!y._lf); y._el.style.transform='translate('+(y._lf?s4.x+3-y._w:s4.x-3).toFixed(1)+'px,'+(s4.y+y._dy-y._h/2).toFixed(1)+'px)'; y._el.classList.add('on'); }
    requestAnimationFrame(frame); }

  // Tapping a name opens that country, even when the name sits over a neighbour. Double-tap zooms in.
  var dn=null, lastTap=null;
  function labelAt(ev){ var r=st.getBoundingClientRect(), x=ev.clientX-r.left, y=ev.clientY-r.top;
    for(var i=0;i<shown.length;i++){ var d=shown[i]; if(Math.abs(x-d._x)<=d._w/2+6&&Math.abs(y-d._y)<=d._h/2+6) return d; } return null; }
  el.addEventListener('pointerdown',function(ev){ dn={x:ev.clientX,y:ev.clientY,t:Date.now()}; },true);
  el.addEventListener('pointerup',function(ev){ if(!dn) return; var moved=Math.abs(ev.clientX-dn.x)+Math.abs(ev.clientY-dn.y), dt=Date.now()-dn.t; dn=null;
    if(moved>8||dt>600) return; var now=Date.now(); touched();
    if(lastTap&&now-lastTap.t<340&&Math.abs(ev.clientX-lastTap.x)+Math.abs(ev.clientY-lastTap.y)<36){ lastTap=null; dblT=now; clearTimeout(tapT);
      var r=el.getBoundingClientRect(), g=globe.toGlobeCoords(ev.clientX-r.left,ev.clientY-r.top), p=globe.pointOfView();
      globe.pointOfView({lat:g?g.lat:p.lat,lng:g?g.lng:p.lng,altitude:Math.max(0.16,p.altitude*0.5)},reduce?0:500); nudgeIdle(); return; }
    lastTap={t:now,x:ev.clientX,y:ev.clientY};
    var d=labelAt(ev); if(d){ labelHitT=now; later(d,'label'); } else nudgeIdle(); },true);
  el.addEventListener('pointermove',function(ev){ if(ev.pointerType==='mouse') el.style.cursor=labelAt(ev)?'pointer':''; },true);

  // Detailed borders load once, the first time the view gets close.
  var hiState=0;
  function wantHi(alt){ if(hiState||alt>0.95) return; hiState=1; getJSON('hi',function(VVHI){ if(VVHI){ globe.polygonsData(VVHI); hiState=2; outline(); } else hiState=3; }); }
  requestAnimationFrame(frame);

  var REG=[['Caribbean',18,-71,0.55],['Central America',14,-86,0.5],['South America',-17,-60,1.35],['North America',45,-100,1.4],['Europe',50,12,0.75],['Africa',3,20,1.5],['Middle East',28,45,0.8],['South Asia',22,80,0.9],['Southeast Asia',8,112,1.0],['East Asia',36,118,1.0],['Oceania',-22,150,1.4]];
  REG.forEach(function(r){ var b=document.createElement('button'); b.type='button'; b.textContent=r[0];
    b.onclick=function(){ if(selected) closeCard(); touched(); track('globe_region_jump',{region:r[0]});
      globe.pointOfView({lat:r[1],lng:r[2],altitude:r[3]},reduce?0:1200); if(window.innerWidth<980) st.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'}); nudgeIdle(); };
    $('chips').appendChild(b); });
  window.__hi=function(){return hiState};
  window.__hold=function(){ stopSpot(); clearTimeout(idleT); };
  window.__cities=function(){return {state:cyState,shown:cyShown.map(function(y){return y.n})}};
  window.__cloud=function(){return {have:!!clouds,o:+cloudO.toFixed(3)}};
  window.__shown=function(){return shown.map(function(d){return d.n})};
  window.__state=function(){return {off:off,spotOn:spotOn,spot:spot&&spot.n,selected:selected&&selected.n,armed:armed,touch:canvas.style.touchAction,events:EV.slice()}};
}catch(e){
  globe=null; $('fallback').style.display='flex'; ROOT.querySelector('.zoom').style.display='none'; ROOT.querySelector('.key').style.display='none'; $('views').style.display='none'; $('chips').style.display='none';
  window.__err=String(e);
}

// Search: country names and well-known places. With the box empty it lists every destination A to Z.
var q=$('q'), res=$('results');
function norm(s){return s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase()}
var AZ=dest.slice().sort(function(a,b){return a.n.localeCompare(b.n)});
var PLACES=(VV.alias||[]).map(function(a){return {p:a[0],np:norm(a[0]),d:byName[a[1]]}}).filter(function(x){return x.d});
function row(d,place){ var b=document.createElement('button'); b.type='button';
  var l=document.createElement('div');
  if(place){ l.appendChild(document.createTextNode(place+' ')); var em=document.createElement('em'); em.textContent='· '+d.n; l.appendChild(em); }
  else l.textContent=d.n;
  b.appendChild(l); var s=document.createElement('span'); s.textContent=d.l?('Level '+d.l):''; b.appendChild(s);
  b.onclick=function(){ res.style.display='none'; q.value=place||d.n; q.blur(); track('globe_search_select',{country:d.n,term:place||d.n});
    openCard(d,true,'search'); if(window.innerWidth<980) $('stage').scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'}); };
  return b; }
function head(t){ var h=document.createElement('div'); h.className='hd'; h.textContent=t; return h; }
function show(){
  var v=norm(q.value.trim()); res.textContent='';
  if(!v){ res.appendChild(head('All '+AZ.length+' destinations, A to Z')); AZ.forEach(function(d){ res.appendChild(row(d)); }); res.style.display='block'; res.scrollTop=0; return; }
  var seen={}, n=0;
  dest.filter(function(d){return norm(d.n).indexOf(v)>-1})
    .sort(function(a,b){return (norm(a.n).indexOf(v)-norm(b.n).indexOf(v))||a.n.localeCompare(b.n)}).slice(0,10)
    .forEach(function(d){ seen[d.n]=1; res.appendChild(row(d)); n++; });
  PLACES.filter(function(x){return x.np.indexOf(v)===0}).concat(PLACES.filter(function(x){return x.np.indexOf(v)>0})).slice(0,8)
    .forEach(function(x){ res.appendChild(row(x.d,x.p)); n++; });
  if(!n){ var e=document.createElement('button'); e.type='button'; e.disabled=true; e.textContent='No match. Try the country name.'; res.appendChild(e); }
  res.style.display='block';
}
q.addEventListener('input',show);
q.addEventListener('focus',function(){ if(typeof touched==='function') touched(); show(); });
q.addEventListener('keydown',function(e){ if(e.key==='Enter'){ var b=res.querySelector('button:not([disabled])'); if(b){ e.preventDefault(); b.click(); } } else if(e.key==='Escape'){ res.style.display='none'; q.blur(); } });
document.addEventListener('click',function(e){ var p=e.composedPath?e.composedPath():[]; if(p.indexOf(ROOT.querySelector('.search'))<0) res.style.display='none'; });

// ---------- the rest of the homepage ----------
function toGlobe(){ try{ HOST.scrollIntoView({block:'start',behavior:reduce?'auto':'smooth'}); }catch(e){ HOST.scrollIntoView(); } }
function showOnGlobe(d,how){ toGlobe(); setTimeout(function(){ openCard(d,true,how); },reduce?0:350); }
// "What changed": advisories whose State Department issue date falls in the 30 days before the CMS read.
(function(){ var rp=VV.read.split(' '), rd=Date.UTC(+rp[2],MON.indexOf(rp[1]),+rp[0]), list=VV.dest.filter(function(d){ if(!d.d) return false; var q=d.d.split('-'), k=(rd-Date.UTC(+q[0],+q[1]-1,+q[2]))/864e5; return k>=0&&k<=30; })
    .sort(function(a,b){ return a.d<b.d?1:(a.d>b.d?-1:(a.n<b.n?-1:1)); });
  var box=$('rc'); $('rc-n').textContent=String(list.length);
  $('rc-t').textContent='State Department '+(list.length===1?'advisory':'advisories')+' issued in the 30 days to '+VV.read+'. Tap one to see it on the globe.';
  list.forEach(function(d,i){ var b=elx('button',i>=8?'x9':null), dot=elx('i'); b.type='button'; dot.style.background=(LV[d.l]||[0,'#D4B97C'])[1];
    b.appendChild(dot); b.appendChild(document.createTextNode((d.f?d.f+' ':'')+d.n)); b.appendChild(elx('small',null,fmt(d.d).replace(/ \d{4}$/,'')));
    b.setAttribute('aria-label',d.n+', Level '+d.l+', issued '+fmt(d.d)); b.onclick=function(){ track('globe_recent_open',{country:d.n}); showOnGlobe(d,'recent'); }; box.appendChild(b); });
  if(list.length>8){ var m=elx('button','all','Show all '+list.length); m.type='button'; m.onclick=function(){ box.classList.remove('cut'); m.remove(); }; box.appendChild(m); }
  if(!list.length) box.parentNode.style.display='none'; })();
$('cdc-n').textContent=CDC.n.length?(CDC.n.length+' CDC travel health notices are active, read '+CDC.read+'.'):''; if(!CDC.n.length) $('go-out').style.display='none';
$('go-out').onclick=function(){ toGlobe(); setView('out'); };
function goSearch(){ toGlobe(); setTimeout(function(){ try{ $('q').focus({preventScroll:true}); }catch(e){ $('q').focus(); } },reduce?0:450); }
function goDate(){ if(selected&&!selected.none){ toGlobe(); setTimeout(function(){ $('sheet').classList.remove('peek'); try{ $('dep').focus({preventScroll:true}); }catch(e){} },reduce?0:450); } else goSearch(); }
function goShow(slug,how){ var d=null; dest.forEach(function(x){ if(x.s===slug) d=x; }); if(d){ track(how==='link'?'globe_link_open':'globe_free_card',{country:d.n}); showOnGlobe(d,how||'page'); } }
function setLink(d){ try{ var u=new URL(location.href); if(d&&d.s) u.searchParams.set('c',d.s); else u.searchParams.delete('c'); history.replaceState(history.state,'',u.toString()); }catch(e){} }
// Native page elements drive the globe through a data attribute, so Webflow needs no code:
//   data-vv="search" | "date" | "outbreaks" | "show:<slug>"
document.addEventListener('click',function(e){ var t=e.target&&e.target.closest?e.target.closest('[data-vv]'):null; if(!t) return;
  var v=t.getAttribute('data-vv')||''; if(v==='search'){ e.preventDefault(); goSearch(); } else if(v==='date'){ e.preventDefault(); goDate(); }
  else if(v==='outbreaks'){ e.preventDefault(); toGlobe(); setView('out'); } else if(v.indexOf('show:')===0){ e.preventDefault(); goShow(v.slice(5)); } });
window.VVGlobe={search:goSearch,date:goDate,show:goShow,view:function(v){ toGlobe(); setView(v); }};
drawKey(); window.__view=setView;
(function(){ var c=null; try{ c=new URLSearchParams(location.search).get('c'); }catch(e){} if(c&&/^[a-z0-9-]{2,60}$/.test(c)) setTimeout(function(){ goShow(c,'link'); },reduce?0:900); })();
window.__open=function(n){ var d=byName[n]; if(d) openCard(d,true,'test'); };

}
})();
