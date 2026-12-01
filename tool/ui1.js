(function(){
'use strict';
var E=window.ENG, KEY='ict2217-topology-v3';
function $(id){ return document.getElementById(id); }
function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
var st, R=null, sel=null, mode='select', cab=null, undo=[], tab='Cfg', onlyNew=false, copySkip=true, chips=[], hints=[], dIps=[], tableRep=[], softT=null, saveT=null, drag=null, pal=null, lastFocus=null, openD={}, lastPt={x:0,y:0};
var TYPES=[['router','Router','C8200L'],['l3sw','L3 switch','C9300L'],['l2sw','L2 switch','C9200L'],['fw','Firewall','FPR1010'],['pc','PC',''],['server','Server',''],['isp','ISP / Internet',''],['attacker','Attacker','Kali']];
var TNAME={router:'Router',l3sw:'L3 switch',l2sw:'L2 switch',fw:'Firewall',pc:'PC',server:'Server',isp:'ISP',attacker:'Attacker'};
var DEFS=[['starv','DHCP starvation'],['rogue','Rogue DHCP server'],['dai','ARP poisoning (DAI)'],['ipsg','IP spoofing (IPSG)'],['ipsgm','IP + MAC spoofing'],['mac','MAC flooding'],['dtp','Switch spoofing (DTP)'],['bpdu','STP attack (BPDU guard)']];
var ROLES=[['web','Web server'],['dhcp','DHCP server'],['tacacs','TACACS+ server'],['radius','RADIUS server'],['dns','DNS server'],['syslog','Syslog server'],['ntp','NTP server'],['netflow','NetFlow collector'],['jump','Jump host']];

function icon(t){
  if(t==='router') return '<circle r="22" class="ib"/><path class="iw" d="M-13 0h26M0 -13v26M-13 0l5 -4M-13 0l5 4M13 0l-5 -4M13 0l-5 4M0 -13l-4 5M0 -13l4 5M0 13l-4 -5M0 13l4 -5"/>';
  if(t==='l3sw') return '<rect x="-24" y="-20" width="48" height="40" rx="6" class="ib"/><circle r="8" class="iw nf"/><path class="iw" d="M-19 -14l10 8M19 -14l-10 8M-19 14l10 -8M19 14l-10 -8"/>';
  if(t==='l2sw') return '<rect x="-26" y="-15" width="52" height="30" rx="4" class="ib"/><path class="iw" d="M-16 -5h24M8 -5l-5 -4M8 -5l-5 4M16 6h-24M-8 6l5 -4M-8 6l5 4"/>';
  if(t==='fw') return '<rect x="-25" y="-18" width="50" height="36" rx="3" class="ifw"/><path class="iw" d="M-25 -6h50M-25 6h50M-8 -18v12M10 -18v12M0 -6v12M-16 -6v12M16 -6v12M-8 6v12M10 6v12" style="stroke-width:1.5"/>';
  if(t==='pc') return '<rect x="-20" y="-18" width="40" height="27" rx="3" class="ih"/><rect x="-15" y="-13" width="30" height="17" class="isc"/><path class="ihl" d="M-10 16h20M0 9v7"/>';
  if(t==='server') return '<rect x="-15" y="-22" width="30" height="44" rx="3" class="ih"/><path class="ihl2" d="M-9 -12h18M-9 -3h18M-9 6h18"/><circle cx="8" cy="15" r="2.5" class="idot"/>';
  if(t==='isp') return '<path class="icl" d="M-20 14a11 11 0 0 1 -3 -21a15 15 0 0 1 28 -6a12 12 0 0 1 15 12a9 9 0 0 1 -4 15z"/>';
  return '<rect x="-20" y="-18" width="40" height="27" rx="3" class="iat"/><rect x="-15" y="-13" width="30" height="17" class="isc2"/><path class="ihl" d="M-10 16h20M0 9v7"/><text y="1" text-anchor="middle" class="ibang">!</text>';
}
function devById(id){ for(var i=0;i<st.devices.length;i++) if(st.devices[i].id===id) return st.devices[i]; return null; }
function cabById(id){ for(var i=0;i<st.cables.length;i++) if(st.cables[i].id===id) return st.cables[i]; return null; }
function hint(t,act){ var h=$('hint'); h.textContent=t; h.className=act?'act':''; }

/* ---------- state ---------- */
function load(){ var s=null; try{ s=localStorage.getItem(KEY); }catch(e){} if(s){ try{ st=E.normalise(JSON.parse(s)); return; }catch(e){} } st=E.newState(); }
function save(){ try{ localStorage.setItem(KEY,JSON.stringify(st)); $('saved').textContent='saved'; }catch(e){ $('saved').textContent='not saved'; } }
function schedSave(){ $('saved').textContent='…'; clearTimeout(saveT); saveT=setTimeout(save,250); }
function pushUndo(){ undo.push(JSON.stringify(st)); if(undo.length>80) undo.shift(); }
function recalc(){ try{ R=E.run(st); $('err').style.display='none'; }catch(e){ R=null; $('err').style.display='block'; $('err').textContent='The generator hit an error. Undo your last step (Ctrl+Z).\n'+((e&&e.stack)||e); } try{ renderSug(); }catch(e){} }
function ident(el){ if(!el||!el.dataset) return null; if(el.id) return '#'+el.id; var d=el.dataset; if(d.p) return '[data-p="'+d.p+'"]'; if(d.a) return '[data-a="'+d.a+'"][data-f="'+d.f+'"]'; if(d.v) return '[data-v="'+d.v+'"][data-f="'+d.f+'"]'; if(d.s) return '[data-s="'+d.s+'"]'; return null; }
function changed(){ var ae=document.activeElement, id=(ae&&ae!==document.body)?ident(ae):null;
  recalc(); renderCanvas(); renderPanel(); renderGrid(); renderOut(); renderRack();
  if(id&&/^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName)){ try{ var n=document.querySelector(id); if(n&&n!==document.activeElement) n.focus({preventScroll:true}); }catch(e){} }
  schedSave(); }
function soft(from){ clearTimeout(softT); softT=setTimeout(function(){ recalc(); renderCanvas(); if(from==='grid') updateGridAuto(); else renderGrid(); renderOut(); renderRack(); schedSave(); },140); }
function all(){ recalc(); renderCanvas(); renderPanel(); renderGrid(); renderOut(); renderRack(); renderSecrets(); renderChips(); renderRep(); syncTop(); save(); }
function fit(){ var r=$('canvas').getBoundingClientRect(), W=r.width, H=r.height; if(!W||!st.devices.length) return false; var mx=0, my=0; st.devices.forEach(function(d){ if(d.x>mx) mx=d.x; if(d.y>my) my=d.y; });
  var sx=mx>W-44?(W-44)/mx:1, sy=my>H-84?(H-84)/my:1; if(sx>=1&&sy>=1) return false; st.devices.forEach(function(d){ d.x=Math.round(Math.max(40,d.x*sx)); d.y=Math.round(Math.max(36,d.y*sy)); }); return true; }
function replaceState(s){ st=E.normalise(s); sel=null; cab=null; chips=[]; hints=[]; dIps=[]; tableRep=[]; fit(); setMode('select'); all(); }

/* ---------- canvas ---------- */
function devTags(d){ var t=[], c=d.cfg;
  if(E.isSwitch(d)){ (c.ranges||[]).forEach(function(r){ var on=DEFS.filter(function(x){return r.d&&r.d[x[0]];}).map(function(x){ return {starv:'starvation',rogue:'rogue DHCP',dai:'DAI',ipsg:'IPSG',ipsgm:'IP+MAC',mac:'MAC flood',dtp:'DTP',bpdu:'BPDU'}[x[0]]; }); if(String(r.vlan||'').trim()) t.push('VLAN '+r.vlan+(on.length?': '+on.join(', '):'')); }); if(c.dtag) t.push('double tagging'); if(c.dhcpServer) t.push('DHCP server'); }
  if(d.type==='router'){ if(c.dhcpServer) t.push('DHCP server'); if(c.antiSpoof) t.push('ANTI-SPOOF'); if(c.edgeIn) t.push('EDGE-IN'); if(c.bogonIn) t.push('bogon filter'); if(c.smurf) t.push('Smurf'); }
  if(d.type==='fw'){ if(c.slow) t.push('Slowloris'); if(c.syn) t.push('SYN flood'); if(c.scan) t.push('scan defence'); }
  if(E.isHost(d)){ var r=ROLES.filter(function(x){return c.roles&&c.roles[x[0]];}).map(function(x){return x[1].replace(' server','').replace(' collector','');}); if(r.length) t.push(r.join(', ')); }
  if(c.t3){ var a=[]; if(c.t3.aaa.on) a.push('AAA'); if(c.t3.ssh.on) a.push('SSH'); if(c.t3.ntp.mode!=='off') a.push('NTP'); if(c.t3.syslog.on) a.push('syslog'); if(c.t3.netflow.on) a.push('NetFlow'); if(c.t3.vrf.on) a.push('VRF'); if(c.t3.priv.on) a.push('priv'); if(c.t3.view.on) a.push('views'); if(c.t3.login.block||c.t3.login.failLog||c.t3.login.okLog) a.push('login'); if(a.length) t.push(a.join(', ')); }
  return t; }
function cabInfo(c){ var o={k:'access',label:''}; if(!R||!R.C) return o; var p=null; R.C.CE.forEach(function(x){ if(x[0].c===c) p=x; }); if(!p) return o; var a=p[0], b=p[1];
  if(a.role==='isp'||b.role==='isp') return {k:'wan',label:'ISP link'};
  var f=(a.d.type==='fw')?a:(b.d.type==='fw')?b:null; if(f){ var z=(R.C.zone[f.d.id]||{})[f.d.id+'|'+f.port]; return {k:'zone',label:z?(z.name+' '+z.level):'zone'}; }
  if(a.role==='trunk'&&b.role==='trunk') return {k:'trunk',label:'trunk'};
  if(a.role==='access'||b.role==='access'){ var v=(a.role==='access')?a.vlan:b.vlan; return {k:'access',label:'VLAN '+v}; }
  return {k:'routed',label:'routed'}; }
/* how far along a cable (from device d, direction ux,uy) a port label must sit to clear the icon, the name and the tags */
function lblDist(d,ux,uy){ var ax=Math.abs(ux)||1e-6, ay=Math.abs(uy)||1e-6, tags=devTags(d).slice(0,3), ex=Math.min(34/ax,30/ay);
  if(uy>0.05){ var hw=Math.max(30,String(d.name||'').length*3.8+6); tags.forEach(function(t){ hw=Math.max(hw,Math.min(30,t.length)*2.9+6); }); ex=Math.max(ex,Math.min(hw/ax,(46+12*tags.length)/ay)); }
  return ex+9+16*ax; }
function renderCanvas(){ var svg=$('canvas'), h='', pc={};
  st.cables.forEach(function(c){ var a=devById(c.a.dev), b=devById(c.b.dev); if(!a||!b) return; var flip=c.a.dev>c.b.dev, k=flip?c.b.dev+'|'+c.a.dev:c.a.dev+'|'+c.b.dev, n=(pc[k]=(pc[k]||0)+1)-1;
    var dx=b.x-a.x, dy=b.y-a.y, len=Math.sqrt(dx*dx+dy*dy)||1, ux=dx/len, uy=dy/len, nx=-uy, ny=ux, off=n?((n%2?1:-1)*Math.ceil(n/2)*14):0; if(flip) off=-off;
    var x1=a.x+nx*off, y1=a.y+ny*off, x2=b.x+nx*off, y2=b.y+ny*off, info=cabInfo(c), isSel=sel&&sel.t==='cab'&&sel.id===c.id;
    var la=!!E.portsFor(st,a.type), lb=!!E.portsFor(st,b.type), da=Math.min(lblDist(a,ux,uy),len*(lb?0.44:0.72)), db=Math.min(lblDist(b,-ux,-uy),len*(la?0.44:0.72));
    h+='<g class="cab k-'+info.k+(isSel?' sel':'')+'" data-cab="'+c.id+'"><line class="vis" x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'"/><line class="hit" x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'"/>';
    if(la) h+='<text x="'+(x1+ux*da)+'" y="'+(y1+uy*da+4)+'">'+esc(E.shortPort(c.a.port))+'</text>';
    if(lb) h+='<text x="'+(x2-ux*db)+'" y="'+(y2-uy*db+4)+'">'+esc(E.shortPort(c.b.port))+'</text>';
    /* the middle label is drawn only when there is room between the two port labels */
    var axu=Math.abs(ux), hz=axu>0.9, lw=info.label.length*5.8, sa=la?da+8+16*axu:lblDist(a,ux,uy)-14, sb=lb?db+8+16*axu:lblDist(b,-ux,-uy)-14, need=hz?10+lw*0.55:16+lw*axu;
    if(info.label&&len-sa-sb>=need){ var m=(sa+(len-sb))/2; h+='<text class="mid" x="'+(x1+ux*m+(axu<0.25?(x1+ux*m+lw+14>(svg.clientWidth||9999)?-1:1)*(lw/2+8):0))+'" y="'+(y1+uy*m+(hz?-8:4))+'">'+esc(info.label)+'</text>'; }
    h+='</g>'; });
  if(cab&&cab.a){ var ad=devById(cab.a.dev); if(ad) h+='<line id="rubber" x1="'+ad.x+'" y1="'+ad.y+'" x2="'+lastPt.x+'" y2="'+lastPt.y+'"/>'; }
  st.devices.forEach(function(d){ var isSel=sel&&sel.t==='dev'&&sel.id===d.id, tags=devTags(d).slice(0,3);
    h+='<g class="dev" data-dev="'+d.id+'" data-name="'+esc(d.name)+'" transform="translate('+d.x+','+d.y+')"><rect x="-34" y="-30" width="68" height="62" rx="8" fill="transparent"'+(isSel?' class="selring"':'')+'/>'+icon(d.type)+'<text class="dname" y="39">'+esc(d.name)+'</text>'+tags.map(function(t,i){ return '<text class="dtag" y="'+(52+i*12)+'">'+esc(t.length>30?t.slice(0,29)+'…':t)+'</text>'; }).join('')+'</g>'; });
  svg.innerHTML=h; svg.setAttribute('class',mode==='cable'?'cable':''); }
function pt(ev){ var r=$('canvas').getBoundingClientRect(); return {x:ev.clientX-r.left,y:ev.clientY-r.top,w:r.width,h:r.height}; }
function hitDev(x,y){ var best=null; st.devices.forEach(function(d){ if(Math.abs(d.x-x)<=34&&y>=d.y-30&&y<=d.y+44) best=d; }); return best; }
function select(s){ sel=s; renderCanvas(); renderPanel(); }
function setMode(m){ mode=m; cab=null; hidePicker(); $('bSelect').className=(m==='select')?'on':''; $('bCable').className=(m==='cable')?'on':''; if(m==='cable') hint('Cable: click the first device.',true); else hint('Drag devices to move them. Right-click a device for its settings.'); if($('canvas')) renderCanvas(); }
function hidePicker(){ $('picker').hidden=true; $('picker').innerHTML=''; }
function openPicker(d,ev,cb){ var used=E.usedPorts(st,d.id), ports=E.portsFor(st,d.type), el=$('picker'), w=$('canvasWrap').getBoundingClientRect();
  el.innerHTML='<h4>'+esc(d.name)+': pick the port</h4><div class="pg">'+ports.map(function(p){ var u=used[p]||(cab&&cab.a&&cab.a.dev===d.id&&cab.a.port===p); return '<button data-port="'+p+'"'+(u?' disabled title="already cabled"':' title="'+p+'"')+'>'+esc(E.shortPort(p))+'</button>'; }).join('')+'</div><div class="cu"><input type="text" id="pkCustom" placeholder="other port, e.g. G0/0/2" aria-label="Other port"><button id="pkOk" class="sm">Use</button></div>';
  el.hidden=false; var x=Math.min(Math.max(8,ev.clientX-w.left+12),w.width-280), y=Math.min(Math.max(44,ev.clientY-w.top+12),Math.max(44,w.height-330)); el.style.left=x+'px'; el.style.top=y+'px';
  el.onclick=function(e){ var b=e.target.closest('button[data-port]'); if(b){ if(!b.disabled){ hidePicker(); cb(b.dataset.port); } return; } if(e.target.id==='pkOk'){ var v=E.expandPort($('pkCustom').value); if(!v) return; if(used[v]){ hint(d.name+' '+E.shortPort(v)+' is already cabled.',true); return; } hidePicker(); cb(v); } };
  el.onkeydown=function(e){ if(e.key==='Enter'&&e.target.id==='pkCustom'){ e.preventDefault(); $('pkOk').click(); } }; }
function cableClick(d,ev){ if(!cab) cab={};
  if(cab.a&&cab.a.dev===d.id&&!E.portsFor(st,d.type)){ hint('Pick a different device for the other end.',true); return; }
  function chosen(port){ if(!cab||!cab.a){ cab={a:{dev:d.id,port:port}}; hint('Cable from '+d.name+(E.portsFor(st,d.type)?' '+E.shortPort(port):'')+': now click the second device.',true); renderCanvas(); }
    else { pushUndo(); var c=E.addCable(st,cab.a.dev,cab.a.port,d.id,port); cab=null; sel={t:'cab',id:c.id}; changed(); hint('Cable added. Click the next device for another cable, or press Esc.',true); } }
  var ports=E.portsFor(st,d.type);
  if(!ports){ if(d.type!=='isp'&&Object.keys(E.usedPorts(st,d.id)).length){ hint(d.name+' already has a cable. Delete it first if it is wrong.',true); return; } chosen(E.hostPort(st,d)); return; }
  openPicker(d,ev,chosen); }
function freeSpot(){ var r=$('canvas').getBoundingClientRect(), W=r.width||800, H=r.height||560; for(var y=80;y<H-70;y+=120) for(var x=90;x<W-50;x+=130){ if(!st.devices.some(function(d){return Math.abs(d.x-x)<80&&Math.abs(d.y-y)<90;})) return {x:x,y:y}; } return {x:60+Math.random()*(W-120),y:60+Math.random()*(H-140)}; }
function addDev(type,x,y){ pushUndo(); var d=E.addDevice(st,type,x,y); sel={t:'dev',id:d.id}; changed(); hint(d.name+' added. '+(E.isCfg(d)||E.isHost(d)?'Right-click it for its settings.':''),false); return d; }
function delSel(){ if(!sel) return; pushUndo(); if(sel.t==='dev') E.removeDevice(st,sel.id); else st.cables=st.cables.filter(function(c){return c.id!==sel.id;}); sel=null; changed(); }
function flashPanel(){ var p=$('panel'); p.classList.add('flash'); setTimeout(function(){ p.classList.remove('flash'); },450); if(p.getBoundingClientRect().top>window.innerHeight-80) p.scrollIntoView({block:'nearest'}); }
function bindCanvas(){ var svg=$('canvas');
  var lastDown={id:null,t:0};
  svg.addEventListener('pointerdown',function(ev){ if(ev.button===2) return; var p=pt(ev), d=hitDev(p.x,p.y), cg=ev.target.closest?ev.target.closest('.cab'):null; hidePicker();
    var ae=document.activeElement; if(ae&&ae!==document.body&&ae.blur) ae.blur();
    if(mode==='cable'){ if(d) cableClick(d,ev); return; }
    if(d){ var now=Date.now(), dbl=(lastDown.id===d.id&&now-lastDown.t<450); lastDown={id:d.id,t:now};
      sel={t:'dev',id:d.id}; drag={d:d,sx:ev.clientX,sy:ev.clientY,ox:d.x,oy:d.y,moved:false}; renderCanvas(); renderPanel(); ev.preventDefault();
      if(dbl){ drag=null; lastDown={id:null,t:0}; setTimeout(function(){ var n=document.querySelector('#panel [data-p="D.name"]'); if(n){ n.focus(); n.select(); } },30); } }
    else if(cg){ select({t:'cab',id:cg.getAttribute('data-cab')}); }
    else if(sel) select(null); });
  document.addEventListener('pointermove',function(ev){ var p=pt(ev); lastPt={x:p.x,y:p.y};
    if(drag){ var dx=ev.clientX-drag.sx, dy=ev.clientY-drag.sy; if(!drag.moved&&Math.abs(dx)+Math.abs(dy)<4) return; if(!drag.moved){ pushUndo(); drag.moved=true; }
      drag.d.x=Math.round(Math.max(36,Math.min(p.w-36,drag.ox+dx))); drag.d.y=Math.round(Math.max(32,Math.min(p.h-72,drag.oy+dy))); renderCanvas(); }
    if(pal){ var mv=Math.abs(ev.clientX-pal.sx)+Math.abs(ev.clientY-pal.sy); if(!pal.moved&&mv>5){ pal.moved=true; pal.g=document.createElement('div'); pal.g.id='ghost'; pal.g.textContent=TNAME[pal.type]; document.body.appendChild(pal.g); } if(pal.g){ pal.g.style.left=(ev.clientX+10)+'px'; pal.g.style.top=(ev.clientY+10)+'px'; } }
    if(cab&&cab.a){ var rb=$('rubber'); if(rb){ rb.setAttribute('x2',p.x); rb.setAttribute('y2',p.y); } } });
  document.addEventListener('pointerup',function(ev){ if(drag){ if(drag.moved) schedSave(); drag=null; }
    if(pal){ var p=pal; pal=null; if(p.g) p.g.remove(); var q=pt(ev);
      if(p.moved){ if(q.x>=0&&q.y>=0&&q.x<=q.w&&q.y<=q.h) addDev(p.type,Math.max(36,Math.min(q.w-36,q.x)),Math.max(32,Math.min(q.h-72,q.y))); }
      else { var f=freeSpot(); addDev(p.type,f.x,f.y); } } });
  svg.addEventListener('contextmenu',function(ev){ var p=pt(ev), d=hitDev(p.x,p.y), cg=ev.target.closest?ev.target.closest('.cab'):null; if(d||cg){ ev.preventDefault(); if(mode==='cable') setMode('select'); select(d?{t:'dev',id:d.id}:{t:'cab',id:cg.getAttribute('data-cab')}); flashPanel(); } });
  $('palette').innerHTML=TYPES.map(function(t){ return '<div class="pal" id="pal-'+t[0]+'" data-type="'+t[0]+'" role="button" tabindex="0" title="Drag onto the canvas, or click to add"><svg viewBox="-30 -26 60 52">'+icon(t[0])+'</svg>'+t[1]+(t[2]?'<small id="pm-'+t[0]+'">'+t[2]+'</small>':'')+'</div>'; }).join('');
  $('palette').addEventListener('pointerdown',function(ev){ var el=ev.target.closest('.pal'); if(!el) return; pal={type:el.dataset.type,sx:ev.clientX,sy:ev.clientY,moved:false,g:null}; ev.preventDefault(); });
  $('palette').addEventListener('keydown',function(ev){ var el=ev.target.closest('.pal'); if(el&&(ev.key==='Enter'||ev.key===' ')){ ev.preventDefault(); var f=freeSpot(); addDev(el.dataset.type,f.x,f.y); } });
  $('bSelect').onclick=function(){ setMode('select'); }; $('bCable').onclick=function(){ setMode(mode==='cable'?'select':'cable'); }; $('bDel').onclick=delSel; $('bHelp').onclick=function(){ select(null); flashPanel(); };
  document.addEventListener('keydown',function(ev){ var t=ev.target, typing=t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT');
    if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='z'&&!typing){ ev.preventDefault(); doUndo(); return; }
    if(ev.key==='Escape'){ if(!$('picker').hidden){ hidePicker(); return; } if(mode==='cable'){ setMode('select'); return; } }
    if(typing) return;
    if(ev.key==='c'||ev.key==='C'){ setMode(mode==='cable'?'select':'cable'); }
    if(ev.key==='Delete'&&sel){ ev.preventDefault(); delSel(); } }); }
function doUndo(){ if(!undo.length){ hint('Nothing to undo.'); return; } var s=JSON.parse(undo.pop()); replaceState(s); hint('Undone.'); }
