/* ICT2217 topology -> config engine. Pure functions, no DOM. */
(function(root){
'use strict';
var E = {};

/* ---------------- IP helpers ---------------- */
function ip2n(s){ if(s==null) return null; var m=String(s).trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/); if(!m) return null;
  var p=[+m[1],+m[2],+m[3],+m[4]]; if(p.some(function(x){return x>255;})) return null; return ((p[0]*16777216)+(p[1]<<16)+(p[2]<<8)+p[3])>>>0; }
function n2ip(n){ n=n>>>0; return [n>>>24,(n>>>16)&255,(n>>>8)&255,n&255].join('.'); }
function pmask(p){ return p<=0?0:((0xFFFFFFFF<<(32-p))>>>0); }
function mk(ip,p){ var n=(typeof ip==='number')?ip:ip2n(ip); if(n===null||p==null||p===''||isNaN(p)||p<0||p>32) return null; p=+p;
  var m=pmask(p), net=(n&m)>>>0, bc=(net|((~m)>>>0))>>>0;
  return {ip:n2ip(n), ipn:n, p:p, mask:n2ip(m), wc:n2ip((~m)>>>0), net:n2ip(net), netn:net, bcn:bc, bc:n2ip(bc), first:n2ip(net+1), last:n2ip(bc-1), key:n2ip(net)+'/'+p}; }
function parsePrefix(s){ if(s==null) return null; s=String(s).trim(); if(!s) return null; var m=s.match(/^\/?\s*(\d{1,2})$/); if(m){ var p=+m[1]; return p<=32?p:null; }
  var n=ip2n(s); if(n===null) return null; var c=0,x=n; while(x&0x80000000){ c++; x=(x<<1)>>>0; } return pmask(c)===n?c:null; }
/* "192.168.30.80/29 last" / "first usable" -> the real address. fbIp/fbP: what the row already knows. */
function usableWord(text,fbIp,fbP){ var m=String(text||'').replace(/[()]/g,' ').trim().match(/^(?:(\d+\.\d+\.\d+\.\d+)\s*(?:\/\s*(\d{1,2})|\s+(255\.\d+\.\d+\.\d+))?)?\s*(first|last)(?:\s+usable)?(?:\s+(?:ip\s+)?address)?$/i); if(!m) return null;
  var ip=m[1]||fbIp||null, p=m[2]!=null?+m[2]:(m[3]?parsePrefix(m[3]):parsePrefix(fbP)), net=(ip&&p!==null&&ip2n(ip)!==null)?mk(ip,p):null; if(!net||p>30) return {err:true};
  var w=m[4].toLowerCase(); return {ip:w==='first'?net.first:net.last,p:p,net:net.key,which:w}; }
function parseCidr(s){ if(!s) return null; s=String(s).trim(); var m=s.match(/^(\d+\.\d+\.\d+\.\d+)\s*(?:\/\s*(\d{1,2})|\s+(\d+\.\d+\.\d+\.\d+))$/); if(!m) return null;
  var p=(m[2]!=null)?+m[2]:parsePrefix(m[3]); return mk(m[1],p); }
function inNet(n,c){ return c && n!==null && n>=c.netn && n<=c.bcn; }
function usable(n,c){ return c.p>=31 ? inNet(n,c) : (n>c.netn && n<c.bcn); }

/* ---------------- ports ---------------- */
var IFN=['GigabitEthernet','FastEthernet','Ethernet','TenGigabitEthernet','Serial','Vlan','Loopback','Port-channel','Management'];
function expandPort(s){ if(!s) return ''; s=String(s).trim().replace(/\s+/g,''); var m=s.match(/^([A-Za-z-]+)([\d\/.]+)$/); if(!m) return s;
  var a=m[1].toLowerCase(), full=null; if(a==='ge'||a==='gig') a='g'; if(a==='ten') a='te'; if(a==='eth') a='e';
  for(var i=0;i<IFN.length;i++){ if(IFN[i].toLowerCase().indexOf(a)===0){ full=IFN[i]; break; } }
  return (full||m[1])+m[2]; }
function shortPort(s){ if(!s) return ''; return String(s).replace(/^GigabitEthernet/,'G').replace(/^FastEthernet/,'Fa').replace(/^TenGigabitEthernet/,'Te').replace(/^Ethernet/,'E').replace(/^Serial/,'S'); }
/* "G1/0/2-11, G1/0/15" -> {parts:[{base,a,b}], ports:[full...]} */
function parseRange(s){ if(!s) return null; var parts=[], ports=[], bad=false;
  String(s).replace(/[–—]/g,'-').replace(/\bto\b/gi,'-').split(/[,;]+/).forEach(function(tok){ tok=tok.trim(); if(!tok) return;
    var m=tok.match(/^([A-Za-z-]+)\s*((?:\d+\/)*)(\d+)\s*(?:-\s*(?:[A-Za-z-]*\s*(?:\d+\/)*)?(\d+))?$/); if(!m){ bad=true; return; }
    var base=expandPort(m[1]+m[2]+'0').replace(/0$/,''), a=+m[3], b=(m[4]!=null)?+m[4]:a; if(b<a){ var t=a; a=b; b=t; }
    if(b-a>200){ bad=true; return; }
    parts.push({base:base,a:a,b:b}); for(var i=a;i<=b;i++) ports.push(base+i); });
  if(!parts.length) return null; return {parts:parts, ports:ports, bad:bad}; }
function partsText(parts){ return parts.map(function(p){ return p.a===p.b ? p.base+p.a : p.base+p.a+' - '+p.b; }).join(' , '); }
function ifaceCmd(parts){ return ((parts.length>1||parts[0].a!==parts[0].b)?'interface range ':'interface ')+partsText(parts); }
function compress(ports){ var by={}, order=[]; ports.forEach(function(p){ var m=p.match(/^(.*?)(\d+)$/); if(!m) return; if(!by[m[1]]){ by[m[1]]=[]; order.push(m[1]); } by[m[1]].push(+m[2]); });
  var parts=[]; order.forEach(function(b){ var a=by[b].sort(function(x,y){return x-y;}), s=a[0], pv=a[0]; for(var i=1;i<=a.length;i++){ if(i<a.length&&a[i]===pv+1){ pv=a[i]; continue; } parts.push({base:b,a:s,b:pv}); s=a[i]; pv=a[i]; } });
  return parts; }
function ifaceCmdPorts(ports){ var parts=[]; ports.forEach(function(p){ var m=p.match(/^(.*?)(\d+)$/); parts.push(m?{base:m[1],a:+m[2],b:+m[2]}:{base:p,a:'',b:''}); }); // keep given order, one per port
  if(ports.length===1) return 'interface '+ports[0]; var c=compress(ports); return 'interface range '+partsText(c); }
function portNum(p){ var m=String(p).match(/(\d+)$/); return m?+m[1]:0; }
function portSort(a,b){ var x=String(a).replace(/\d+/g,function(d){return ('00000'+d).slice(-5);}), y=String(b).replace(/\d+/g,function(d){return ('00000'+d).slice(-5);}); return x<y?-1:x>y?1:0; }

function seq(base,a,b){ var o=[]; for(var i=a;i<=b;i++) o.push(base+i); return o; }
var MODELS={
 real:{ l2sw:{label:'C9200L',ports:seq('GigabitEthernet1/0/',1,24).concat(seq('GigabitEthernet1/1/',1,4)),main:seq('GigabitEthernet1/0/',1,24)},
        l3sw:{label:'C9300L',ports:seq('GigabitEthernet1/0/',1,24).concat(seq('GigabitEthernet1/1/',1,4)),main:seq('GigabitEthernet1/0/',1,24)},
        fw:{label:'FPR1010',ports:seq('Ethernet1/',1,8)},
        router:{label:'C8200L',ports:seq('GigabitEthernet0/0/',0,3).concat(seq('GigabitEthernet0/1/',0,1))} },
 pt:{   l2sw:{label:'2960',ports:seq('FastEthernet0/',1,24).concat(seq('GigabitEthernet0/',1,2)),main:seq('FastEthernet0/',1,24)},
        l3sw:{label:'3560',ports:seq('FastEthernet0/',1,24).concat(seq('GigabitEthernet0/',1,2)),main:seq('FastEthernet0/',1,24)},
        fw:{label:'ASA 5506',ports:seq('GigabitEthernet1/',1,8)},
        router:{label:'2911',ports:seq('GigabitEthernet0/',0,2)} }
};
function portsFor(st,type){ var m=MODELS[st.platform==='pt'?'pt':'real'][type]; return m?m.ports:null; }

/* ---------------- Appendix A ---------------- */
function appx(rack){ rack=rack||{};
  if(rack.mode==='raw'){ var r=rack.raw||{}, e=parseCidr(r.edge)||(ip2n(r.edge)!==null?mk(r.edge,30):null), pub=parseCidr(r.pub);
    var o={raw:true, ok:!!e, edge:e?e.ip:'', edgeP:e?e.p:30, edgeMask:e?e.mask:'255.255.255.252', isp:(r.isp||'').trim(), pub:pub, pool1:(r.pool1||'').trim(), pool2:(r.pool2||'').trim(), stat:(r.stat||'').trim(), label:'typed Appendix A'};
    if(e&&!o.isp){ o.isp=(e.ipn===e.netn+1)?n2ip(e.netn+2):n2ip(e.netn+1); }
    if(e&&e.p<31&&(e.ipn===e.netn||e.ipn===e.bcn)) o.bad='Appendix A (typed): the edge address '+e.ip+'/'+e.p+' is the '+(e.ipn===e.netn?'network':'broadcast')+' address of its subnet, so the router will refuse it. Type the edge interface address, e.g. 172.17.9.17/30.';
    else if(e&&pub&&e.ipn>=pub.netn&&e.ipn<=pub.bcn) o.bad='Appendix A (typed): the edge address '+e.ip+' sits inside the public block '+pub.key+'. The edge (ISP link) address and the public block are two different rows of Appendix A.';
    if(pub){ if(!o.pool1) o.pool1=n2ip(pub.netn+1); if(!o.pool2){ var pu=rack.poolUse; o.pool2=pu==='all'?n2ip(pub.bcn-1):(+pu>=1&&+pu<=pub.bcn-pub.netn-1)?n2ip(pub.netn+(+pu)):n2ip(pub.bcn-2); } if(!o.stat) o.stat=n2ip(pub.bcn-1); }
    return o; }
  var c='ABCDEF'.indexOf(String(rack.col||'D').toUpperCase())+1, row=+rack.row||1, n=row*10+c, f=n-4*row-6, b=4*f, t=8*f, q=Math.floor(t/256), m=((t%256)+256)%256, pre='203.149.'+(210+q)+'.';
  var i2=String(rack.isp||'1')==='2'; if(i2) pre='129.126.'+(142+q)+'.'; var lk=i2?'172.17.10.':'172.17.9.';
  return {raw:false, n:n, f:f, isp2:i2, ok:(f>=0&&b+3<=255&&c>0), edge:lk+(b+1), edgeP:30, edgeMask:'255.255.255.252', isp:lk+(b+2), pub:mk(pre+m,29), pool1:pre+(m+1), pool2:pre+(m+(rack.poolUse==='all'?6:(+rack.poolUse>=1&&+rack.poolUse<=6)?+rack.poolUse:5)), stat:pre+(m+6), label:'rack '+row+String(rack.col||'D').toUpperCase()+(i2?', ISP2':'')}; }

/* ---------------- state ---------------- */
var SECRETS={user:'admin',pass:'Cisco123',enable:'Cisco123',tacKey:'tackey',radKey:'radkey',domain:'netsec.lab',ntpKey:'NTPKEY',ntpKeyId:'1',vlanNames:''};
function t3def(){ return {
  aaa:{on:false,srv:'tac',scope:'con',fallback:true,authzExec:false,authzCmd:false,acctExec:false,acctTac:false,acctCmd:false,enableSrv:false,tacIp:'',radIp:''},
  ssh:{on:false,acl:false,aclNet:'',timeout:'',retries:'',sshTimeout:''},
  login:{failLog:false,okLog:false,block:false,blockFor:'120',attempts:'3',within:'60',quietNet:'',conLocal:false,pwEnc:false},
  priv:{on:false,user:'HELPDESK',level:'5',pass:'Help123',cmds:'show running-config',enLevel:false,enPass:'cisco5'},
  view:{on:false,name:'SHOWVIEW',pass:'viewpass',cmds:'all show\nping',user:'',userPass:'',superOn:false,superName:'ALLVIEWS',superPass:'superpass'},
  ntp:{mode:'off',stratum:'3',auth:true,upKey:false,server:'',serveOnly:false,serveNet:''},
  syslog:{on:false,level:'informational',ts:false,server:'',src:''},
  netflow:{on:false,port:'',both:false,tos:false,ifin:false,collector:'',udp:'2055',v9:true,src:'',cacheT:''},
  vrf:{on:false,port:'',ip:'',svc:false} }; }
function rangeDef(){ return {ports:'',vlan:'',noNet:false,tw:{on:false,dst:'',days:'weekdays',from:'08:00',to:'18:00'},d:{mac:false,dtp:false,bpdu:false,starv:false,rogue:false,dai:false,ipsg:false,ipsgm:false}}; }
function cfgDef(type){
  if(type==='l2sw'||type==='l3sw') return {ranges:[],psMax:'',psViol:'shutdown',psSticky:false,starvRate:'10',daiRate:'',snoopMac:false,errSec:'',dtag:false,nativeVlan:'',rootGuard:false,stpRoot:false,unusedShut:false,unusedVlan:'',staticHosts:[],mgmtVlan:'',mgmtIp:'',dhcpServer:false,ecMode:'active',opt82:'switch',stpPrio:'',spanSrc:'',spanDst:'',acls:[],extra:'',t3:t3def()};
  if(type==='router') return {noNat:false,natNoOverload:false,dhcpServer:false,smurf:false,antiSpoof:false,edgeIn:false,bogonIn:false,patIf:false,acls:[],extra:'',t3:t3def()};
  if(type==='fw') return {zones:{},https:false,icmp:'auto',slow:false,syn:false,idle:false,intercept:false,scan:false,shun:false,sameSec:false,synMax:'50',synPer:'5',connMax:'100',connPer:'5',idleT:'0:05:00',acls:[],extra:'',t3:t3def()};
  if(type==='pc'||type==='server'||type==='attacker') return {roles:{dhcp:false,tacacs:false,radius:false,web:false,dns:false,syslog:false,ntp:false,netflow:false,jump:false},webPublic:true,mode:'auto',noNet:false};
  return {}; }
function fill(o,d){ if(o==null||typeof o!=='object') return JSON.parse(JSON.stringify(d)); Object.keys(d).forEach(function(k){ var dv=d[k];
    if(dv!==null&&typeof dv==='object'&&!Array.isArray(dv)) o[k]=fill(o[k],dv); else if(o[k]===undefined) o[k]=Array.isArray(dv)?[]:dv; }); return o; }
function newState(){ return {v:3,platform:'real',rack:{mode:'formula',row:1,col:'D',isp:'1',raw:{edge:'',isp:'',pub:'',pool1:'',pool2:'',stat:''}},secrets:JSON.parse(JSON.stringify(SECRETS)),
  opts:{redundancy:'auto',track:false,seg:'auto',save:false,ospf:false,hsrpPri:''},devices:[],cables:[],vlans:{},addr:{},question:'',qHist:[],dismissed:{},secretsSeen:{},table:'',baseline:null,copied:{},nextId:1}; }
function normalise(st){ var d=newState(); st=fill(st,d); st.devices.forEach(function(x){ x.cfg=fill(x.cfg,cfgDef(x.type)); if(x.cfg.ranges) x.cfg.ranges.forEach(function(r){ fill(r,rangeDef()); }); }); st.cables.forEach(function(c){ if(!c.mode) c.mode='auto'; if(c.vlan==null) c.vlan=''; }); return st; }
var PREFIX={router:'R',l2sw:'SW',l3sw:'DSW',fw:'FW',pc:'PC-',server:'Server',isp:'ISP',attacker:'Attacker'};
function nextName(st,type){ var names={}; st.devices.forEach(function(d){ names[d.name.toLowerCase()]=1; }); var p=PREFIX[type]||'D';
  if(type==='pc'){ for(var i=0;i<26;i++){ var n='PC-'+String.fromCharCode(65+i); if(!names[n.toLowerCase()]) return n; } }
  if((type==='isp'||type==='attacker')&&!names[p.toLowerCase()]) return p;
  for(var k=1;k<99;k++){ var nm=p+k; if(!names[nm.toLowerCase()]) return nm; } return p+Date.now(); }
function addDevice(st,type,x,y,name){ var d={id:'d'+(st.nextId++),type:type,name:name||nextName(st,type),x:Math.round(x),y:Math.round(y),cfg:cfgDef(type)}; st.devices.push(d); return d; }
function devByName(st,name){ var n=String(name||'').trim().toLowerCase(); for(var i=0;i<st.devices.length;i++) if(st.devices[i].name.toLowerCase()===n) return st.devices[i]; return null; }
function hostPort(st,d){ // port name used for a device with no model ports
  if(d.type==='isp'){ var n=1, used={}; st.cables.forEach(function(c){ if(c.a.dev===d.id) used[c.a.port]=1; if(c.b.dev===d.id) used[c.b.port]=1; }); while(used['ISP'+n]) n++; return 'ISP'+n; } return 'NIC'; }
function usedPorts(st,devId){ var u={}; st.cables.forEach(function(c){ if(c.a.dev===devId) u[c.a.port]=c; if(c.b.dev===devId) u[c.b.port]=c; }); return u; }
function addCable(st,aId,aPort,bId,bPort){ var c={id:'c'+(st.nextId++),a:{dev:aId,port:aPort},b:{dev:bId,port:bPort},mode:'auto',vlan:''}; st.cables.push(c); return c; }
function removeDevice(st,id){ st.devices=st.devices.filter(function(d){return d.id!==id;}); st.cables=st.cables.filter(function(c){return c.a.dev!==id&&c.b.dev!==id;}); Object.keys(st.addr).forEach(function(k){ if(k.split('|')[0]===id) delete st.addr[k]; }); }

function isSwitch(d){ return d.type==='l2sw'||d.type==='l3sw'; }
function isHost(d){ return d.type==='pc'||d.type==='server'||d.type==='attacker'; }
function isRouting(d){ return d.type==='router'||d.type==='fw'||d.type==='l3sw'; }
function isCfg(d){ return d.type==='router'||d.type==='fw'||d.type==='l3sw'||d.type==='l2sw'; }
function serverish(d){ if(d.type==='server') return true; if(!isHost(d)) return false; var r=d.cfg.roles||{}; return Object.keys(r).some(function(k){return r[k];}); }
function uniq(a){ var s={},o=[]; a.forEach(function(x){ if(!s[x]){ s[x]=1; o.push(x); } }); return o; }
function vsort(a){ return a.slice().sort(function(x,y){return (+x)-(+y);}); }
function nameSort(a,b){ return a.name<b.name?-1:a.name>b.name?1:0; }

/* ---------------- union-find ---------------- */
function UF(){ this.p={}; }
UF.prototype.find=function(x){ if(this.p[x]===undefined) this.p[x]=x; while(this.p[x]!==x){ this.p[x]=this.p[this.p[x]]; x=this.p[x]; } return x; };
UF.prototype.union=function(a,b){ a=this.find(a); b=this.find(b); if(a!==b) this.p[a]=b; };

/* ================= ANALYSE ================= */
function analyse(st){
  var C={st:st,W:[],auto:[],D:{},pt:st.platform==='pt'};
  var D=C.D; st.devices.forEach(function(d){ D[d.id]=d; });
  function warn(m,dev){ C.W.push({m:m,dev:dev||''}); }
  C.warn=warn;
  C.note=function(dev,line,why){ C.auto.push({dev:dev,line:line,why:why}); };
  C.A=appx(st.rack); if(C.A&&C.A.bad) warn(C.A.bad);

  /* --- ranges + transit --- */
  C.ranges={}; C.transit={};
  st.devices.forEach(function(d){ if(!isSwitch(d)) return; C.ranges[d.id]=[];
    (d.cfg.ranges||[]).forEach(function(r){ var pr=parseRange(r.ports), v=String(r.vlan||'').trim(); if(!pr){ if(String(r.ports||'').trim()) warn('Port range "'+r.ports+'" is not readable. Write it like G1/0/2-11.',d.name); return; }
      if(pr.bad) warn('Part of the port range "'+r.ports+'" was not readable.',d.name);
      if(!v){ warn('Port range '+r.ports+' has no VLAN.',d.name); return; }
      if(!/^\d{1,4}$/.test(v)||+v<1||+v>4094){ warn('Port range '+r.ports+': "'+v+'" is not a VLAN number. The VLAN box takes a number such as 10; the ports go in the Ports box.',d.name); return; }
      C.ranges[d.id].push({r:r,pr:pr,vlan:v,set:pr.ports.reduce(function(o,p){o[p]=1;return o;},{})}); }); });
  function rangeOf(d,port){ var rs=C.ranges[d.id]||[]; for(var i=0;i<rs.length;i++) if(rs[i].set[port]) return rs[i]; return null; }
  C.rangeOf=rangeOf;
  var cabs=st.cables.filter(function(c){ return D[c.a.dev]&&D[c.b.dev]; });
  C.nbr={}; st.devices.forEach(function(d){ C.nbr[d.id]=[]; });
  cabs.forEach(function(c){ C.nbr[c.a.dev].push({port:c.a.port,od:D[c.b.dev],oport:c.b.port,c:c,side:'a'}); C.nbr[c.b.dev].push({port:c.b.port,od:D[c.a.dev],oport:c.a.port,c:c,side:'b'}); });
  st.devices.forEach(function(d){ C.transit[d.id]=(d.type==='l2sw'&&C.nbr[d.id].some(function(n){return n.od.type==='router'||n.od.type==='fw';})&&(!(C.ranges[d.id]||[]).length||C.nbr[d.id].some(function(n){return n.od.type==='l3sw'&&!rangeOf(d,n.port);}))); });

  /* --- router-on-a-stick: one router port carries several VLANs on subinterfaces (Lab 4b; 2016/17 practical layout) ---
     On when the cable is set to Trunk, when a subinterface address is typed (G0/0/1.10), or by itself when an L2-only switch group
     behind that router port holds two or more PC VLANs and the router port has no address of its own. */
  C.roas={}; C.roasCable={};
  cabs.forEach(function(c){ var a=D[c.a.dev], b=D[c.b.dev], r=null, s=null, rp, sp;
    if(a.type==='router'&&b.type==='l2sw'){ r=a; rp=c.a.port; s=b; sp=c.b.port; } else if(b.type==='router'&&a.type==='l2sw'){ r=b; rp=c.b.port; s=a; sp=c.a.port; } else return;
    var seen={}, q=[s.id], hasL3=false, vl=[]; seen[s.id]=1;
    while(q.length){ var x=q.shift(); (C.ranges[x]||[]).forEach(function(g){ vl.push(g.vlan); }); C.nbr[x].forEach(function(n){ if(n.od.type==='l3sw') hasL3=true; else if(n.od.type==='l2sw'&&!seen[n.od.id]){ seen[n.od.id]=1; q.push(n.od.id); } }); }
    vl=uniq(vl); var pre=r.id+'|'+rp+'.', typed=Object.keys(st.addr||{}).filter(function(k){ return k.indexOf(pre)===0&&/^\d{1,4}$/.test(k.slice(pre.length))&&String((st.addr[k]||{}).ip||'').trim(); }).map(function(k){ return k.slice(pre.length); });
    var own=(st.addr||{})[r.id+'|'+rp], ownTyped=!!(own&&String(own.ip||'').trim()), mode=c.mode||'auto';
    var on=(mode==='trunk')||typed.length>0||(mode==='auto'&&!hasL3&&vl.length>=2&&!ownTyped);
    if(!on) return; var all=uniq(vl.concat(typed)).sort(function(x,y){return +x-+y;}); if(!all.length) return;
    var ro={r:r,port:rp,sw:s,swPort:sp,vl:all}; C.roas[r.id+'|'+rp]=ro; C.roasCable[c.id]=ro; C.transit[s.id]=false; });

  /* --- end roles --- */
  function soleVlan(d){ var v=uniq((C.ranges[d.id]||[]).map(function(x){return x.vlan;})); return v.length===1?v[0]:null; }
  function endRole(d,port,od,c){ var cv=String(c.vlan||'').trim(), mode=c.mode||'auto';
    var ro=C.roasCable[c.id]; if(ro){ if(d===ro.r) return {role:'l3',roas:ro}; if(d===ro.sw) return {role:'trunk',roas:ro}; }
    if(isHost(d)) return {role:'host'}; if(d.type==='isp') return {role:'isp'}; if(d.type==='router'||d.type==='fw') return {role:'l3'};
    var rg=rangeOf(d,port);
    if(mode==='trunk'&&isSwitch(od)) return {role:'trunk'};
    if(mode==='routed') return d.type==='l3sw'?{role:'routed'}:{role:'access',vlan:cv||'1'};
    if(mode==='access') return {role:'access',vlan:cv||(rg?rg.vlan:'1')};
    if(rg) return {role:'access',vlan:rg.vlan,rg:rg};
    if(isSwitch(od)){
      if(d.type==='l3sw'&&od.type==='l3sw'){ var op=(c.a.dev===d.id&&c.a.port===port)?c.b.port:c.a.port, ta=st.addr[d.id+'|'+port], tb=st.addr[od.id+'|'+op]; if((ta&&String(ta.ip||'').trim())||(tb&&String(tb.ip||'').trim())) return {role:'routed'}; } /* an address typed on an L3-switch-to-L3-switch link means a routed link */
      if(d.type==='l2sw'&&C.transit[d.id]&&od.type==='l3sw') return {role:'access',vlan:cv||'1'};
      if(d.type==='l3sw'&&od.type==='l2sw'&&C.transit[od.id]) return {role:'routed'};
      return {role:'trunk'}; }
    if(od.type==='router'||od.type==='fw'||od.type==='isp'){ if(d.type==='l3sw') return {role:'routed'}; return {role:'access',vlan:cv||(C.transit[d.id]?'1':soleVlan(d))||'1'}; }
    if(d.type==='l3sw') return {role:'routed'};
    return {role:'access',vlan:cv||'1',implicit:true}; }
  C.ends={}; st.devices.forEach(function(d){ C.ends[d.id]=[]; });
  var CE=[];  // per cable: [endA,endB]
  cabs.forEach(function(c){ var a=D[c.a.dev], b=D[c.b.dev], ra=endRole(a,c.a.port,b,c), rb=endRole(b,c.b.port,a,c);
    var ea={d:a,port:c.a.port,role:ra.role,vlan:ra.vlan,rg:ra.rg||null,implicit:!!ra.implicit,c:c,roas:ra.roas||null}, eb={d:b,port:c.b.port,role:rb.role,vlan:rb.vlan,rg:rb.rg||null,implicit:!!rb.implicit,c:c,roas:rb.roas||null};
    ea.o=eb; eb.o=ea; C.ends[a.id].push(ea); C.ends[b.id].push(eb); CE.push([ea,eb]); });
  C.CE=CE;
  /* a PC on a port that no range covers, on a switch that has PC ranges: it silently lands in VLAN 1 */
  CE.forEach(function(p){ p.forEach(function(e){ if(!e.implicit||!isSwitch(e.d)||!isHost(e.o.d)||!(C.ranges[e.d.id]||[]).length||C.transit[e.d.id]) return;
    warn(e.o.d.name+' is cabled to '+e.d.name+' '+shortPort(e.port)+', but no port range of '+e.d.name+' covers '+shortPort(e.port)+', so it lands in VLAN 1. Add a range for that port with its VLAN (right-click '+e.d.name+'), or set the VLAN on the cable.',e.d.name); }); });
  /* a PC port range that swallows a cabled uplink or a port with a typed address: say so (the range wins and the link breaks silently otherwise) */
  CE.forEach(function(p){ p.forEach(function(e){ if(!e.rg||!isSwitch(e.d)) return; var od=e.o.d, ta=st.addr[e.d.id+'|'+e.port], typed=ta&&String(ta.ip||'').trim();
    var link=od.type==='router'||od.type==='fw'||od.type==='l3sw'||(isSwitch(od)&&e.o.role==='trunk');
    if(!link&&!typed) return;
    warn(e.d.name+' '+shortPort(e.port)+' is inside the PC port range '+e.rg.r.ports+' (VLAN '+e.rg.vlan+'), but it is cabled to '+od.name+(typed?' and has the address '+ta.ip+' typed':'')+'. The range makes it a PC port in VLAN '+e.rg.vlan+', so the '+(od.type==='router'||od.type==='fw'||typed?'routed link':'trunk')+' to '+od.name+' is lost. Shorten the range to leave this port out, or check the range is on the right switch.',e.d.name); }); });
  /* --- EtherChannel (ICT1013 Lab 6a): two or more trunk cables between the same two switches become one bundle ---
     Each switch has its own mode (LACP active / passive, PAgP desirable / auto, on, or none = plain parallel trunks). */
  C.bundles=[]; (function(){ var by={}; CE.forEach(function(p){ var a=p[0], b=p[1]; if(a.role!=='trunk'||b.role!=='trunk'||a.roas||b.roas||!isSwitch(a.d)||!isSwitch(b.d)) return; var k=[a.d.id,b.d.id].sort().join('~'); (by[k]=by[k]||[]).push(p); });
    var keys=Object.keys(by).filter(function(k){ return by[k].length>=2; }).sort(function(x,y){ var ax=by[x][0], ay=by[y][0]; return nameSort(ax[0].d,ay[0].d)||nameSort(ax[1].d,ay[1].d); }), n=0;
    var fam=function(m){ return (m==='active'||m==='passive')?'LACP':(m==='desirable'||m==='auto')?'PAgP':'on'; };
    keys.forEach(function(k){ var ps=by[k], d1=ps[0][0].d, d2=ps[0][1].d, m1=String(d1.cfg.ecMode||'active'), m2=String(d2.cfg.ecMode||'active'); if(m1==='none'||m2==='none') return; n++;
      if(fam(m1)!==fam(m2)) warn('EtherChannel '+d1.name+' – '+d2.name+': '+d1.name+' uses '+m1+' ('+fam(m1)+') and '+d2.name+' uses '+m2+' ('+fam(m2)+'). Both ends must use the same protocol, or the bundle never forms.',d1.name);
      else if((m1==='passive'&&m2==='passive')||(m1==='auto'&&m2==='auto')) warn('EtherChannel '+d1.name+' – '+d2.name+': both ends are '+m1+', so neither starts the negotiation. Set one end to '+(m1==='passive'?'active':'desirable')+'.',d1.name);
      var bd={n:n,devs:[d1,d2],ports:{}}; bd.ports[d1.id]=[]; bd.ports[d2.id]=[]; ps.forEach(function(p){ p.forEach(function(e){ e.po={n:n,mode:String(e.d.cfg.ecMode||'active'),b:bd}; bd.ports[e.d.id].push(e.port); }); }); C.bundles.push(bd); }); })();
  function ekey(e){ return e.d.type==='isp' ? e.d.id+'|'+e.port : e.d.id+'|'+e.port; }
  C.ekey=ekey;

  /* --- VLAN universe and L2 domains --- */
  var VS={'1':1};
  st.devices.forEach(function(d){ (C.ranges[d.id]||[]).forEach(function(x){ VS[x.vlan]=1; }); if(isSwitch(d)&&String(d.cfg.mgmtVlan||'').trim()) VS[String(d.cfg.mgmtVlan).trim()]=1; });
  CE.forEach(function(p){ p.forEach(function(e){ if(e.role==='access'&&e.vlan) VS[e.vlan]=1; }); });
  Object.keys(C.roas).forEach(function(k){ C.roas[k].vl.forEach(function(v){ VS[v]=1; }); });
  var VL=Object.keys(VS), uf=new UF();
  CE.forEach(function(p){ var a=p[0], b=p[1], A=a.role, B=b.role;
    if(a.roas||b.roas){ var ro=a.roas||b.roas; ro.vl.forEach(function(v){ uf.union('S|'+ro.sw.id+'|'+v,'E|'+ro.r.id+'|'+ro.port+'.'+v); }); return; } /* one subinterface per VLAN joins that VLAN */
    var sA=(A==='trunk'||A==='access'), sB=(B==='trunk'||B==='access');
    if(A==='trunk'&&B==='trunk'){ VL.forEach(function(v){ uf.union('S|'+a.d.id+'|'+v,'S|'+b.d.id+'|'+v); }); return; }
    if(sA&&sB){ var v=(A==='access')?a.vlan:b.vlan, v2=(B==='access')?b.vlan:a.vlan; uf.union('S|'+a.d.id+'|'+v,'S|'+b.d.id+'|'+v2);
      if(A!==B) warn('Cable '+a.d.name+' '+shortPort(a.port)+' – '+b.d.name+' '+shortPort(b.port)+': one end is a trunk and the other is an access port.'); return; }
    if(A==='trunk'||B==='trunk'){ var t=(A==='trunk')?a:b, o=(A==='trunk')?b:a; uf.union('S|'+t.d.id+'|1','E|'+ekey(o)); warn(t.d.name+' '+shortPort(t.port)+' is a trunk to '+o.d.name+', which is not a switch. Set the cable to access.',t.d.name); return; }
    if(sA){ uf.union('S|'+a.d.id+'|'+a.vlan,'E|'+ekey(b)); return; }
    if(sB){ uf.union('S|'+b.d.id+'|'+b.vlan,'E|'+ekey(a)); return; }
    uf.union('E|'+ekey(a),'E|'+ekey(b)); });
  // make sure every range has an S node
  st.devices.forEach(function(d){ (C.ranges[d.id]||[]).forEach(function(x){ uf.find('S|'+d.id+'|'+x.vlan); }); });
  // group info before SVIs
  function groupInfo(){ var G={}; Object.keys(uf.p).forEach(function(n){ var r=uf.find(n); (G[r]=G[r]||{E:[],S:[],ranges:[]}); var t=n.split('|'); if(t[0]==='E') G[r].E.push(t[1]+'|'+t.slice(2).join('|')); else G[r].S.push({dev:t[1],vlan:t[2]}); });
    st.devices.forEach(function(d){ (C.ranges[d.id]||[]).forEach(function(x){ var r=uf.find('S|'+d.id+'|'+x.vlan); G[r].ranges.push({dev:d.id,x:x}); }); }); return G; }
  /* an access switch's management VLAN counts as a VLAN the L3 switch must route (its SVI is the switch's default gateway) */
  var mg=[]; st.devices.forEach(function(d){ if(d.type!=='l2sw') return; var mv=String(d.cfg.mgmtVlan||'').trim(); if(!mv) return; uf.union('S|'+d.id+'|'+mv,'E|'+d.id+'|Vlan'+mv); mg.push(d.id+'|Vlan'+mv); });
  var G0=groupInfo(), svi=[];
  st.devices.forEach(function(d){ if(d.type!=='l3sw') return; VL.forEach(function(v){ var n='S|'+d.id+'|'+v; if(uf.p[n]===undefined) return; var g=G0[uf.find(n)]; if(g&&(g.E.length||g.ranges.length)) svi.push({d:d,v:v}); }); });
  svi.forEach(function(s){ uf.union('S|'+s.d.id+'|'+s.v,'E|'+s.d.id+'|Vlan'+s.v); });
  var G=groupInfo();

  /* --- segments --- */
  var endByKey={}; CE.forEach(function(p){ p.forEach(function(e){ endByKey[ekey(e)]=e; }); });
  C.segs=[]; C.segOf={}; C.mem={};
  Object.keys(G).forEach(function(r){ var g=G[r]; if(!g.E.length&&!g.ranges.length) return;
    var s={id:'s'+C.segs.length,members:[],sws:g.S,ranges:g.ranges,vlan:null,kind:'link',net:null,gw:null,hsrp:false,virt:null};
    g.E.forEach(function(k){ var t=k.split('|'), d=D[t[0]]; if(!d) return; var port=t.slice(1).join('|'), kind;
      var sm=/^(.+)\.(\d{1,4})$/.exec(port), isSub=!!(sm&&C.roas[d.id+'|'+sm[1]]);
      if(/^Vlan\d+$/.test(port)&&isSwitch(d)) kind=(d.type==='l3sw')?'svi':'mgmt';
      else if(isSub) kind='l3';
      else { var e=endByKey[k]; if(!e) return; kind=(e.role==='l3')?'l3':(e.role==='routed')?'routed':(e.role==='isp')?'isp':'host'; }
      var m={key:k,d:d,port:port,kind:kind,seg:s}; if(isSub) m.sub={parent:sm[1],vlan:sm[2]}; s.members.push(m); C.segOf[k]=s; C.mem[k]=m; });
    var rank={l3:0,routed:1,svi:2,mgmt:3,host:4,isp:5};
    s.members.sort(function(a,b){ return (rank[a.kind]-rank[b.kind])||nameSort(a.d,b.d)||portSort(a.port,b.port); });
    var vcount={}; g.ranges.forEach(function(x){ vcount[x.x.vlan]=(vcount[x.x.vlan]||0)+2; }); s.members.forEach(function(m){ if(m.kind==='svi'||m.kind==='mgmt'){ var v=m.port.replace('Vlan',''); vcount[v]=(vcount[v]||0)+1; } });
    var best=null; Object.keys(vcount).forEach(function(v){ if(best===null||vcount[v]>vcount[best]) best=v; });
    if(s.members.some(function(m){return m.kind==='isp';})) s.kind='wan';
    else if(g.ranges.length||s.members.some(function(m){return m.kind==='svi';})){ s.kind='vlan'; s.vlan=best; }
    s.rm=s.members.filter(function(m){ return m.kind==='l3'||m.kind==='routed'||m.kind==='svi'; });
    s.hosts=s.members.filter(function(m){ return m.kind==='host'; });
    C.segs.push(s); });
  CE.forEach(function(p){ var a=p[0], b=p[1]; if(a.d.type!=='l3sw'||b.d.type!=='l3sw'||a.role!=='routed'||b.role!=='routed'||(a.c&&a.c.mode&&a.c.mode!=='auto')) return;
    warn(a.d.name+' '+shortPort(a.port)+' – '+b.d.name+' '+shortPort(b.port)+' is a routed link because an address is typed on it. If it should carry VLANs, set the cable to Trunk.',a.d.name);
    [a,b].forEach(function(e){ var t=st.addr[e.d.id+'|'+e.port], n=t&&t.ip?ip2n(String(t.ip).trim()):null; if(n===null) return; Object.keys(st.vlans||{}).forEach(function(v){ var vi=st.vlans[v]||{}, vn=(vi.gw&&vi.prefix)?mk(String(vi.gw).trim(),+vi.prefix):null; if(vn&&n>=vn.netn&&n<=vn.bcn) warn(e.d.name+' '+shortPort(e.port)+': '+t.ip+' is inside VLAN '+v+' ('+vn.key+'). The switch will refuse it ("overlaps"). That address probably belongs on the Vlan'+v+' row, and this cable should be a trunk.',e.d.name); }); }); });
  var kr={vlan:0,link:1,wan:2};
  C.segs.sort(function(a,b){ return (kr[a.kind]-kr[b.kind])||((+a.vlan||0)-(+b.vlan||0))||0; });
  C.segs.forEach(function(s,i){ s.id='s'+i; });

  /* --- redundancy detection --- */
  var l3InVlan=0; C.segs.forEach(function(s){ if(s.kind==='vlan'){ var n=s.members.filter(function(m){return m.kind==='svi';}).length; if(n>l3InVlan) l3InVlan=n; } });
  var tuf=new UF(), loop=false; CE.forEach(function(p){ if(p[0].role==='trunk'&&p[1].role==='trunk'){ var a=tuf.find(p[0].d.id), b=tuf.find(p[1].d.id); if(a===b) loop=true; else tuf.union(a,b); } });
  C.redDetected=(l3InVlan>=2)||loop; C.loop=loop; C.hsrpPossible=l3InVlan>=2;
  C.red=(st.opts.redundancy==='auto')?C.redDetected:!!st.opts.redundancy;
  // trunk components
  C.comp={}; var compOf={};
  st.devices.forEach(function(d){ if(!isSwitch(d)) return; var r=tuf.find(d.id); (compOf[r]=compOf[r]||{sw:[],dtag:false,dtp:false,vl:{}}).sw.push(d); C.comp[d.id]=compOf[r]; });
  Object.keys(compOf).forEach(function(r){ var cp=compOf[r]; cp.sw.forEach(function(d){ if(d.cfg.dtag) cp.dtag=true; (C.ranges[d.id]||[]).forEach(function(x){ if(x.r.d&&x.r.d.dtp) cp.dtp=true; }); });
    C.segs.forEach(function(s){ s.sws.forEach(function(w){ if(C.comp[w.dev]===cp) cp.vl[w.vlan]=1; }); });
    cp.vlans=vsort(Object.keys(cp.vl)); });

  /* --- networks --- */
  function given(k){ var g=st.addr[k]||{}, n=ip2n(g.ip), p=parsePrefix(g.p); return {ip:n!==null?n2ip(n):null,ipn:n,p:p,assumed:!!g.assumed}; }
  C.given=given; C.ip={};
  C.vinfo=function(v){ return st.vlans[v]||{}; };
  C.segs.forEach(function(s){
    if(s.kind==='wan') return;
    if(s.kind==='vlan'){ var vi=st.vlans[s.vlan]||{}, gp=parsePrefix(vi.prefix), gn=ip2n(vi.gw);
      if(gn!==null&&gp===null&&!String(vi.prefix||'').trim()){ gp=24; s.pAssumed=true; warn('VLAN '+s.vlan+': no prefix typed, so /24 is assumed. Type the prefix the paper gives in the addressing grid.'); }
      if(gn!==null&&gp!==null){ s.net=mk(gn,gp); s.gw=n2ip(gn); s.assumed=!!vi.assumed; }
      else if(vi.net&&parseCidr(vi.net)){ s.net=parseCidr(vi.net); }
      if(s.net&&gn!==null&&!usable(gn,s.net)) warn('VLAN '+s.vlan+': gateway '+vi.gw+' is not a usable address in '+s.net.key+'.'); }
    if(s.kind==='vlan'&&!s.net){ var mmg=s.members.filter(function(m){ return m.kind==='mgmt'; }).map(function(m){ return parseCidr(String(m.d.cfg.mgmtIp||'')); }).filter(Boolean)[0];
      if(mmg&&mmg.p<=30){ s.net=mk(mmg.ip,mmg.p); var gwc=s.net.netn+1; if(gwc===mmg.ipn) gwc=s.net.bcn-1; s.gw=n2ip(gwc); s.assumed=true;
        warn('Management VLAN '+s.vlan+': no gateway typed, so '+s.gw+' (first usable) is used as the L3 switch\'s address and the switches\' default gateway. If the paper gives another gateway, type it in the VLAN '+s.vlan+' row of the addressing grid.'); } }
    if(!s.net){ var ips=[], ps=[]; s.members.forEach(function(m){ var g=given(m.key); if(g.ipn!==null) ips.push(g); if(g.p!==null) ps.push(g.p); });
      if(ips.length&&ps.length){ s.net=mk(ips[0].ipn,ps[0]); s.assumed=ips.every(function(g){return g.assumed;});
        if(uniq(ps).length>1) warn('Different prefixes typed on the same link ('+s.members.map(function(m){return m.d.name;}).join(', ')+').'); } } });
  // WAN
  var wans=C.segs.filter(function(s){return s.kind==='wan';});
  var firstEdgeWan=wans.filter(function(s){return s.rm[0];})[0];
  wans.forEach(function(s,i){ var em=s.rm[0], ips=[], ps=[]; s.members.forEach(function(m){ var g=given(m.key); if(g.ipn!==null) ips.push(g); if(g.p!==null) ps.push(g.p); });
    if(ips.length&&ps.length){ s.net=mk(ips[0].ipn,ps[0]); }
    else if(s===firstEdgeWan&&C.A.ok&&em){ s.net=mk(C.A.edge,C.A.edgeP); s.appx=true; }
    else if(em) warn('The link from '+em.d.name+' to the ISP has no address. Type it in the addressing grid or set Appendix A.',em.d.name); });
  C.edges=uniq(wans.reduce(function(a,s){ return a.concat(s.rm.map(function(m){return m.d.id;})); },[])).map(function(id){return D[id];});
  C.hasIsp=wans.length>0&&C.edges.length>0;

  /* --- IP assignment --- */
  function setIp(m,ipn,src,rule){ var s=m.seg; C.ip[m.key]={ip:n2ip(ipn),ipn:ipn,p:s.net.p,mask:s.net.mask,src:src,rule:rule,seg:s}; }
  C.segs.forEach(function(s){
    if(!s.net){ s.members.forEach(function(m){ var g=given(m.key); if(g.ipn!==null) C.ip[m.key]={ip:g.ip,ipn:g.ipn,p:g.p,mask:g.p!==null?mk(g.ipn,g.p).mask:null,src:'given',rule:'typed',seg:s,nonet:true}; });
      if(s.kind==='wan') return;
      if(s.kind!=='vlan'&&s.members.length&&s.members.every(function(m){return m.kind==='host';})&&s.sws.length){ s.members.forEach(function(m){ var e=endByKey[m.key]; if(e) warn(m.d.name+' is plugged into '+e.o.d.name+' '+shortPort(e.o.port)+', which is in no port range. Right-click '+e.o.d.name+' and add a port range for it.',e.o.d.name); }); return; }
      var who=(s.kind==='vlan')?('VLAN '+s.vlan):s.members.map(function(m){return m.d.name+((m.kind==='host'||m.kind==='isp')?'':' '+shortPort(m.port));}).join(' – ');
      if(s.kind==='vlan'||s.members.length>1) warn('No subnet yet for '+who+'. Type '+(s.kind==='vlan'?'the gateway and prefix':'one IP/prefix')+' in the addressing grid.');
      else if(s.members.length===1&&s.members[0].kind!=='host') warn(s.members[0].d.name+' '+shortPort(s.members[0].port)+' has no IP address yet.',s.members[0].d.name);
      return; }
    var net=s.net, used={}, todo=[];
    function free(){ for(var n=net.netn+(net.p>=31?0:1); n<=net.bcn-(net.p>=31?0:1); n++){ if(!used[n]){ used[n]=1; return n; } } return null; }
    s.members.forEach(function(m){ var g=given(m.key);
      if(m.kind==='mgmt'){ var mi=parseCidr(m.d.cfg.mgmtIp)||(ip2n(m.d.cfg.mgmtIp)!==null?mk(m.d.cfg.mgmtIp,net.p):null); if(mi){ g={ipn:mi.ipn,ip:mi.ip}; } }
      if(g.ipn!==null){ if(!inNet(g.ipn,net)) warn(m.d.name+' '+shortPort(m.port)+': '+n2ip(g.ipn)+' is outside '+net.key+'.',m.d.name);
        else if(!usable(g.ipn,net)) warn(m.d.name+' '+shortPort(m.port)+': '+n2ip(g.ipn)+' is the network or broadcast address of '+net.key+'. Usable: '+net.first+' – '+net.last+'.',m.d.name);
        if(used[g.ipn]) warn('Duplicate address '+n2ip(g.ipn)+' on '+net.key+'.');
        used[g.ipn]=1; setIp(m,g.ipn,g.assumed?'assumed':'given',g.assumed?'assumed':'typed'); }
      else todo.push(m); });
    var anyGiven=s.members.length>todo.length;
    if(s.kind==='wan'&&s.appx){ todo.forEach(function(m){ if(m.kind==='isp'){ var n=ip2n(C.A.isp); if(n!==null){ used[n]=1; setIp(m,n,'appx','Appendix A ('+C.A.label+'): ISP next hop'); } } else if(m===s.rm[0]){ var e=ip2n(C.A.edge); used[e]=1; setIp(m,e,'appx','Appendix A ('+C.A.label+')'); } });
      todo=todo.filter(function(m){return !C.ip[m.key];}); }
    if(s.kind==='vlan'&&s.gw){ var gwn=ip2n(s.gw), svis=todo.filter(function(m){return m.kind==='svi';}).sort(function(a,b){return nameSort(a.d,b.d);}), allSvi=s.members.filter(function(m){return m.kind==='svi';}), l3s=todo.filter(function(m){return m.kind==='l3'||m.kind==='routed';});
      if(C.red&&allSvi.length>=2){ s.hsrp=true; s.virt=s.gw; used[gwn]=1;
        var up=(gwn+allSvi.length<=net.bcn-1), base=up?gwn+1:gwn-allSvi.length;
        allSvi.sort(function(a,b){return nameSort(a.d,b.d);}).forEach(function(m,i){ if(C.ip[m.key]) return; var n=base+i; while(used[n]&&n>net.netn&&n<net.bcn) n+=(up?1:-1);
          if(!(n>net.netn&&n<net.bcn)){ n=free(); if(n===null){ warn('No free address left in '+net.key+' for '+m.d.name+'.'); return; } }
          used[n]=1; setIp(m,n,'auto','HSRP: gateway '+s.gw+' is the virtual IP, '+m.d.name+' = gateway '+(n>gwn?'+ ':'− ')+Math.abs(n-gwn)); }); }
      else if(svis.length){ if(!used[gwn]){ used[gwn]=1; setIp(svis[0],gwn,'auto','single L3 switch: SVI = the gateway'); svis.slice(1).forEach(function(m){ var n=free(); if(n!==null) setIp(m,n,'auto','next free address'); }); if(allSvi.length>1) warn('VLAN '+s.vlan+' has two L3 switches but Redundancy is off, so only '+svis[0].d.name+' holds the gateway address.'); }
        else svis.forEach(function(m){ var n=free(); if(n!==null) setIp(m,n,'auto','next free address'); }); }
      else if(l3s.length&&!used[gwn]){ used[gwn]=1; setIp(l3s[0],gwn,'auto','this interface is the gateway'); }
      todo=todo.filter(function(m){return !C.ip[m.key];}); }
    var pr1={l3r:0,routed:1,svi:1,l3f:2,mgmt:3,host:4,isp:5}, pr0={l3f:0,l3r:1,routed:2,svi:2,mgmt:3,host:4,isp:5};
    function cls(m){ return m.kind==='l3'?(m.d.type==='fw'?'l3f':'l3r'):m.kind; }
    var pr=anyGiven?pr1:pr0;
    todo.sort(function(a,b){ return (pr[cls(a)]-pr[cls(b)])||nameSort(a.d,b.d)||portSort(a.port,b.port); });
    /* a fixed host's row names its gateway: the first router / firewall / L3 port of the subnet that is still "suitable" takes that address */
    var rtm=s.members.filter(function(m){ return m.kind==='l3'||m.kind==='routed'||m.kind==='svi'; }), lone=rtm.length===1&&(rtm[0].d.type==='router'||rtm[0].d.type==='fw');
    var hgw=null; if(lone) s.members.forEach(function(m){ if(hgw||m.kind!=='host') return; var g=st.addr[m.key]||{}, gn=ip2n(g.gw); if(gn!==null&&gn>net.netn&&gn<net.bcn&&!used[gn]) hgw={n:gn,h:m.d.name}; });
    todo.forEach(function(m){ if(hgw&&m.kind!=='host'&&m.kind!=='isp'&&m.kind!=='mgmt'){ used[hgw.n]=1; setIp(m,hgw.n,'auto','the gateway '+hgw.h+'\'s row gives'); hgw=null; return; } if(m.kind==='host'&&hostMode(m.d,s)==='dhcp'){ C.ip[m.key]={ip:null,dhcp:true,p:net.p,mask:net.mask,src:'auto',rule:'DHCP client',seg:s}; return; }
      var n=free(); if(n===null){ warn('No free address left in '+net.key+' for '+m.d.name+'.'); return; }
      var two=(s.members.length===2&&net.p===30), rule=anyGiven?(two?'/30 link: the other usable address':(n===net.netn+1?'first usable (gateway for the hosts)':'next free address on the shared segment')):(n===net.netn+1?'first usable':'next free address');
      setIp(m,n,'auto',rule+(s.assumed?' (assumed subnet)':'')); });
    if(!s.gw){ var gm=s.rm.filter(function(m){return C.ip[m.key]&&C.ip[m.key].ip;}); gm.sort(function(a,b){ var o={fw:0,l3sw:1,router:2}; return (o[a.d.type]-o[b.d.type])||nameSort(a.d,b.d); }); if(gm.length) s.gw=C.ip[gm[0].key].ip; }
  });
  /* a VLAN made static by a PC's table row stops being static if that PC is later given a server role (Set 4: Web ticked after Apply) */
  function vlanStatic(v){ var vi=st.vlans[v]||{}; if(vi.mode!=='static') return false; if(vi.byPc){ var pd=D[vi.byPc]; if(!pd||serverish(pd)) return false; } return true; }
  C.vlanStatic=vlanStatic;
  function hostMode(d,s){ var m=d.cfg.mode||'auto'; if(m!=='auto') return m; if(serverish(d)) return 'static'; if(Object.keys(st.addr||{}).some(function(k){ return k.indexOf(d.id+'|')===0&&String((st.addr[k]||{}).ip||'').trim(); })) return 'static'; /* a typed address = a static host, whatever its VLAN does */ if(s.kind==='vlan'){ return vlanStatic(s.vlan)?'static':'dhcp'; } return 'static'; }
  C.hostMode=hostMode;
  C.devIp=function(d){ // first resolved address of a device
    var best=null; Object.keys(C.ip).forEach(function(k){ if(k.split('|')[0]===d.id&&C.ip[k].ip&&!best) best=C.ip[k].ip; }); return best; };
  C.roleIp=function(role){ var out=[]; st.devices.forEach(function(d){ if(isHost(d)&&d.cfg.roles&&d.cfg.roles[role]){ var ip=C.devIp(d); out.push({d:d,ip:ip}); } }); return out; };

  routing(C);
  zones(C);
  return C;
}

/* ================= ROUTING ================= */
function segRank(s){ if(s.kind==='vlan') return 2; if(s.kind==='wan') return 9; if(s.hosts.length&&s.rm.length<=1) return 0; return s.rm.length===2?1:3; }
function routing(C){
  var st=C.st, D=C.D;
  C.rt={}; st.devices.forEach(function(d){ if(isRouting(d)) C.rt[d.id]={d:d,conn:[],routes:[],def:null}; });
  C.segs.forEach(function(s){ s.rm.forEach(function(m){ if(C.rt[m.d.id]) C.rt[m.d.id].conn.push({seg:s,m:m}); }); });
  var R=Object.keys(C.rt).filter(function(id){ return C.rt[id].conn.length; }), adj={};
  R.forEach(function(id){ adj[id]=[]; });
  // segment HSRP (optional): two L3 switches with routed ports on one shared segment
  var sv=st.opts.seg, segMode=(sv===false||sv==='off')?'off':((sv===true||sv==='on'||st.opts.segHsrp)?'on':'auto'); C.segMode=segMode;
  C.segs.forEach(function(s){ s.shsrp=null; if(segMode==='off'||!C.red||s.kind!=='link'||!s.net) return; var ds=s.rm.filter(function(m){return m.d.type==='l3sw'&&m.kind==='routed';}).sort(function(a,b){return nameSort(a.d,b.d);});
    if(ds.length===2&&s.rm.length>=3){ var v=s.net.bcn-1, clash=Object.keys(C.ip).some(function(k){return C.ip[k].ipn===v&&C.ip[k].seg===s;}); if(clash){ C.warn('Segment HSRP needs '+n2ip(v)+' (last usable of '+s.net.key+') but it is already used.'); return; } s.shsrp={virt:n2ip(v),act:ds[0],sby:ds[1]}; } });
  C.segs.forEach(function(s){ var m=s.rm; for(var i=0;i<m.length;i++) for(var j=0;j<m.length;j++){ if(i===j||m[i].d===m[j].d) continue; if(adj[m[i].d.id]&&adj[m[j].d.id]) adj[m[i].d.id].push({to:m[j].d.id,seg:s,my:m[i],their:m[j]}); } });
  R.forEach(function(id){ adj[id].sort(function(a,b){ var k={link:0,wan:1,vlan:2}; return (k[a.seg.kind]-k[b.seg.kind])||nameSort(D[a.to],D[b.to]); }); });
  var dist={}; R.forEach(function(src){ var dd={}, q=[src]; dd[src]=0; while(q.length){ var x=q.shift(); adj[x].forEach(function(e){ if(dd[e.to]===undefined){ dd[e.to]=dd[x]+1; q.push(e.to); } }); } dist[src]=dd; });
  function firstHops(src,targets){ if(!adj[src]) return []; var best=Infinity; targets.forEach(function(t){ var x=dist[src][t]; if(x!==undefined&&x<best) best=x; }); if(best===Infinity||best===0) return [];
    var out=[]; adj[src].forEach(function(e){ var ok=targets.some(function(t){ return dist[src][t]===best&&((e.to===t&&best===1)||(dist[e.to]&&dist[e.to][t]===best-1)); }); if(ok&&!out.some(function(o){return o.to===e.to;})) out.push(e); });
    return out.sort(function(a,b){ return nameSort(D[a.to],D[b.to]); }); }
  C.firstHops=firstHops; C.adj=adj; C.dist=dist;
  function hopIp(e){ if(e.seg.shsrp&&(e.their===e.seg.shsrp.act||e.their===e.seg.shsrp.sby)&&e.my!==e.seg.shsrp.act&&e.my!==e.seg.shsrp.sby) return e.seg.shsrp.virt; var x=C.ip[e.their.key]; return x&&x.ip?x.ip:null; }
  var edgeIds=C.edges.map(function(d){return d.id;}).filter(function(id){return adj[id];});
  R.forEach(function(id){ var r=C.rt[id], d=D[id];
    if(C.hasIsp){
      if(edgeIds.indexOf(id)>=0){ var w=null, my=null; r.conn.forEach(function(c){ if(c.seg.kind==='wan'&&!w){ w=c.seg; my=c.m; } });
        var im=w?w.members.filter(function(m){return m.kind==='isp';})[0]:null, ii=im?C.ip[im.key]:null; if(ii&&ii.ip) r.def={nh:ii.ip,seg:w,my:my,isp:true}; }
      else { var fh=firstHops(id,edgeIds); var pref={fw:0,router:1,l3sw:2}; fh.sort(function(a,b){ return (pref[D[a.to].type]-pref[D[b.to].type])||nameSort(D[a.to],D[b.to]); });
        if(fh.length){ var nh=hopIp(fh[0]); if(nh) r.def={nh:nh,seg:fh[0].seg,my:fh[0].my,to:fh[0].to}; } } }
  });
  R.forEach(function(id){ var r=C.rt[id];
    C.segs.slice().sort(function(a,b){ return (segRank(a)-segRank(b))||((+a.vlan||0)-(+b.vlan||0)); }).forEach(function(s){ if(!s.net||s.kind==='wan') return; if(r.conn.some(function(c){return c.seg===s;})) return;
      var targets=uniq(s.rm.map(function(m){return m.d.id;})).filter(function(t){return adj[t];}); if(!targets.length) return;
      var fh=firstHops(id,targets); if(!fh.length) return;
      var nhs=[], hops=[]; fh.forEach(function(e){ var ip=hopIp(e); if(ip&&nhs.indexOf(ip)<0){ nhs.push(ip); hops.push(e); } }); if(!nhs.length) return;
      if(r.def&&nhs.length===1&&nhs[0]===r.def.nh) return;
      if(D[id].type==='fw'){ nhs=[nhs[0]]; hops=[hops[0]]; }
      r.routes.push({seg:s,net:s.net,nhs:nhs,hops:hops}); }); });
  C.lookup=function(id,dn){ var r=C.rt[id]; if(!r) return null;
    for(var i=0;i<r.conn.length;i++){ var c=r.conn[i]; if(c.seg.net&&inNet(dn,c.seg.net)) return {connected:true,seg:c.seg,my:c.m}; }
    var best=null; r.routes.forEach(function(x){ if(inNet(dn,x.net)&&(!best||x.net.p>best.net.p)) best=x; });
    if(best) return {nh:best.nhs[0],seg:best.hops[0].seg,my:best.hops[0].my,to:best.hops[0].to};
    if(r.def) return {nh:r.def.nh,seg:r.def.seg,my:r.def.my,to:r.def.to,isp:!!r.def.isp,def:true};
    return null; };
  C.trace=function(startId,dn,inM){ var hops=[], id=startId, seen={};
    for(var n=0;n<16;n++){ if(!C.rt[id]) return {ok:false,hops:hops,why:(D[id]?D[id].name:'?')+' does not route'}; if(seen[id]) return {ok:false,hops:hops,why:'routing loop at '+D[id].name}; seen[id]=1;
      var l=C.lookup(id,dn); if(!l){ hops.push({d:D[id],inM:inM||null,outM:null}); return {ok:false,hops:hops,why:D[id].name+' has no route to '+n2ip(dn)}; }
      hops.push({d:D[id],inM:inM||null,outM:l.my,seg:l.seg,connected:!!l.connected,isp:!!l.isp});
      if(l.connected) return {ok:true,hops:hops,last:l.seg}; if(l.isp) return {ok:true,hops:hops,isp:true,last:l.seg};
      if(!l.to) return {ok:false,hops:hops,why:D[id].name+' has no next hop'};
      inM=l.seg.rm.filter(function(m){return m.d.id===l.to;})[0]||null; id=l.to; }
    return {ok:false,hops:hops,why:'too many hops'}; };
  // gateway device of a non-routing device (host, L2 switch)
  C.gwOf=function(d){ var k=null; Object.keys(C.mem).forEach(function(x){ if(C.mem[x].d===d&&(C.mem[x].kind==='host'||C.mem[x].kind==='mgmt')) k=x; }); if(!k) return null; var s=C.mem[k].seg; if(!s.gw) return {seg:s,m:null,key:k};
    var gm=s.rm.filter(function(m){ var x=C.ip[m.key]; return x&&(x.ip===s.gw); })[0]||s.rm.sort(function(a,b){return nameSort(a.d,b.d);})[0]||null; return {seg:s,m:gm,key:k}; };
}

/* ================= FIREWALL ZONES ================= */
function zones(C){ var st=C.st; C.zone={};
  st.devices.forEach(function(F){ if(F.type!=='fw') return; var Z=C.zone[F.id]={}, mem=[];
    Object.keys(C.mem).forEach(function(k){ if(C.mem[k].d===F) mem.push(C.mem[k]); }); mem.sort(function(a,b){return portSort(a.port,b.port);});
    var list=mem.map(function(m){ var seenS={}, seenD={}, q=[m.seg], out=false, inner=false, pcs=false, rtN=null, web=false, atk=false, hostN=null; seenS[m.seg.id]=1; seenD[F.id]=1;
      while(q.length){ var x=q.shift(); if(x.kind==='wan') out=true; if(x.kind==='vlan'){ inner=true; pcs=true; }
        x.members.forEach(function(mm){ if(mm.kind==='host'){ if(mm.d.type==='attacker') atk=true; else if(!serverish(mm.d)){ inner=true; pcs=true; } else { if(mm.d.cfg.roles.web) web=true; if(!hostN) hostN=mm.d.name; } }
          if((mm.kind==='l3'||mm.kind==='routed'||mm.kind==='svi')&&!seenD[mm.d.id]){ seenD[mm.d.id]=1; if(mm.d.type!=='fw'){ inner=true; if(!rtN) rtN=mm.d.name; } (C.rt[mm.d.id]?C.rt[mm.d.id].conn:[]).forEach(function(c){ if(!seenS[c.seg.id]){ seenS[c.seg.id]=1; q.push(c.seg); } }); } }); }
      var cls=out?'outside':inner?'inside':(atk&&!hostN)?'outside':'dmz';
      if(cls==='inside'&&!pcs){ var others=mem.some(function(m2){ if(m2===m) return false; var q2=[m2.seg], sS={}; sS[m2.seg.id]=1; var sD={}; sD[F.id]=1; while(q2.length){ var y=q2.shift(); if(y.kind==='wan') return false; if(y.kind==='vlan') return true; for(var i=0;i<y.members.length;i++){ var m3=y.members[i]; if(m3.kind==='host'&&m3.d.type!=='attacker'&&!serverish(m3.d)) return true; if((m3.kind==='l3'||m3.kind==='routed'||m3.kind==='svi')&&!sD[m3.d.id]){ sD[m3.d.id]=1; (C.rt[m3.d.id]?C.rt[m3.d.id].conn:[]).forEach(function(c){ if(!sS[c.seg.id]){ sS[c.seg.id]=1; q2.push(c.seg); } }); } } } return false; });
        if(others){ cls='dmz'; if(!hostN) hostN=rtN; } } /* a port that reaches only a router (e.g. R1 as DHCP server) while another port reaches the PCs: level 50, not a second inside */
      return {m:m,port:m.port,seg:m.seg,cls:cls,web:web,hostN:hostN}; });
    var taken={}, anyWeb=list.some(function(z){return z.cls==='dmz'&&z.web;}), firstDmz=true;
    function take(n){ n=n||'zone'; var b=n,i=2; while(taken[n]) n=b+(i++); taken[n]=1; return n; }
    ['outside','dmz','inside'].forEach(function(cls){ list.filter(function(z){return z.cls===cls;}).forEach(function(z){
      if(cls==='outside'){ z.name=take('outside'); z.level=0; }
      else if(cls==='inside'){ z.name=take('inside'); z.level=100; }
      else { /* names must not move when the next question is added: the ASA refuses a name that another port still holds. The web server's zone is dmz; any other level-50 zone is named after its host */
        var want=z.web?'dmz':String(z.hostN||'dmz').toLowerCase().replace(/[^a-z0-9]/g,'').replace(/^(\d)/,'z$1'); firstDmz=false; z.name=take(want||'dmz'); z.level=50; } }); });
    list.forEach(function(z){ z.auto={name:z.name,level:z.level}; var o=(F.cfg.zones||{})[z.port]||{}; if(String(o.name||'').trim()) z.name=String(o.name).trim(); if(String(o.level==null?'':o.level).trim()!==''&&!isNaN(+o.level)) z.level=+o.level; if(z.name==='outside'||z.level===0) z.cls='outside'; else if(z.cls==='outside') z.cls=(z.level>=100?'inside':'dmz'); Z[z.m.key]=z; });
    var nm={}; list.forEach(function(z){ if(nm[z.name]) C.warn('Two zones on '+F.name+' are both named "'+z.name+'".',F.name); nm[z.name]=1; });
    F._zl=null; C.zone[F.id+'#list']=list; });
  C.zlist=function(F){ return C.zone[F.id+'#list']||[]; };
}

/* ================= DHCP ================= */
function dhcpPlan(C){ var st=C.st; C.dhcp={pools:{},helper:{},flows:[],server:null,hostSegs:[]};
  var hostSrv=C.roleIp('dhcp'), devSrv=st.devices.filter(function(d){return (d.type==='router'||d.type==='l3sw')&&d.cfg.dhcpServer;});
  if(devSrv.length&&hostSrv.length) C.warn('Both '+devSrv[0].name+' and '+hostSrv[0].d.name+' are marked as DHCP servers. '+devSrv[0].name+' is used.');
  if(devSrv.length>1) C.warn('More than one device is ticked as DHCP server. '+devSrv[0].name+' is used.');
  var missing=[];
  C.segs.forEach(function(s){ var vi=st.vlans[s.vlan]||{};
    var need=(s.kind==='vlan'&&!C.vlanStatic(s.vlan)&&(s.ranges.length||s.hosts.some(function(m){return C.hostMode(m.d,s)==='dhcp';})))||(s.kind==='link'&&s.hosts.some(function(m){return C.hostMode(m.d,s)==='dhcp';}));
    if(!need) return; s.dhcp=true; if(!s.net) return;
    if(devSrv.length){ var sv=devSrv[0]; (C.dhcp.pools[sv.id]=C.dhcp.pools[sv.id]||[]).push(s); C.dhcp.server=sv.name;
      if(!s.rm.some(function(m){return m.d===sv;})) s.rm.forEach(function(m){ var fh=C.firstHops(sv.id,[m.d.id]), ip=fh.length?C.ip[fh[0].my.key]:null; if(ip&&ip.ip) C.dhcp.helper[m.key]={ip:ip.ip,why:'DHCP requests from '+(s.vlan?'VLAN '+s.vlan:s.net.key)+' are relayed to the DHCP server '+sv.name}; else C.warn(m.d.name+' cannot reach the DHCP server '+sv.name+'.',m.d.name); }); }
    else if(hostSrv.length){ var h=hostSrv[0]; C.dhcp.server=h.d.name; C.dhcp.hostSegs.push(s); if(!h.ip){ C.warn('The DHCP server '+h.d.name+' has no IP address yet.',h.d.name); return; }
      if(!s.hosts.some(function(m){return m.d===h.d;})) s.rm.forEach(function(m){ C.dhcp.helper[m.key]={ip:h.ip,why:'DHCP requests from '+(s.vlan?'VLAN '+s.vlan:s.net.key)+' are relayed to the DHCP server '+h.d.name};
        var mi=C.ip[m.key]; if(mi&&mi.ip) C.dhcp.flows.push({from:m.d,srcIp:mi.ip,toIp:h.ip,proto:'udp',port:'bootps',what:'DHCP relay from '+m.d.name+' to '+h.d.name}); }); }
    else missing.push(s.vlan?'VLAN '+s.vlan:s.net.key); });
  if(missing.length) C.warn('No DHCP server for '+missing.join(', ')+'. Tick "DHCP server" on a router, or the DHCP role on a server.');
}

/* ================= TOPIC 3 (IOS) ================= */
function srvIp(C,d,role,typed){ var t=String(typed||'').trim(); if(t) return ip2n(t)!==null?t:null; var r=C.roleIp(role); return r.length&&r[0].ip?r[0].ip:null; }
function t3ios(C,d){ var st=C.st, S=st.secrets, KID=(/^\d{1,10}$/.test(String(st.secrets.ntpKeyId||'').trim())?String(st.secrets.ntpKeyId).trim():'1'), t=d.cfg.t3, a=t.aaa, o={pre:[],ifs:{},post:[],part2:[],ver:[],flows:[],any:false}, P=o.post, con=[], vty=[];
  function ifx(port){ port=expandPort(port); return (o.ifs[port]=o.ifs[port]||{first:[],lines:[],ip:null}); }
  var swv=isSwitch(d), VN=swv?'Mgmt-vrf':'MGMT'; if(swv&&t.vrf.on&&!String(t.vrf.port||'').trim()) t={__proto__:t,vrf:{on:true,port:'GigabitEthernet0/0',ip:t.vrf.ip,svc:t.vrf.svc}};
  var vrf=t.vrf.on&&String(t.vrf.port||'').trim(), vk=(vrf&&t.vrf.svc)?' vrf '+VN:'';
  if(vrf&&!swv){ var vpk=d.id+'|'+expandPort(t.vrf.port), vend=(C.ends[d.id]||[]).filter(function(e){ return e.port===expandPort(t.vrf.port); })[0];
    var vseg=C.mem[vpk]?C.mem[vpk].seg:null, vData=vend&&(vend.o.d.type==='fw'||vend.o.d.type==='l3sw'||(vseg&&(vseg.kind==='vlan'||vseg.members.some(function(m){ return m.d!==d&&(m.kind==='routed'||m.kind==='svi'||(m.kind==='l3'&&m.d.type==='fw')); }))));
    if(vData) C.warn(d.name+': the management VRF is on '+shortPort(expandPort(t.vrf.port))+', which is cabled to '+vend.o.d.name+' (part of the data network). Once that port is in the VRF, routes, DHCP relay and pings across it stop working. The VRF belongs on a spare port that leads only to the management PC; check the paper\'s port.',d.name); }
  if(vrf){ o.any=true; if(!swv) o.pre.push('vrf definition MGMT',' address-family ipv4',' exit-address-family',' exit'); var vi=parseCidr(t.vrf.ip), x=ifx(t.vrf.port); if(swv){ x.mgmt=true; C.note(d.name,'interface '+expandPort(t.vrf.port),'On the Catalyst switches the management port Gi0/0 already sits in the built-in VRF "Mgmt-vrf", so no VRF is created and no vrf forwarding line is needed'); } else x.first.push(' vrf forwarding MGMT'); if(vi) x.ip=' ip address '+vi.ip+' '+vi.mask; else C.warn('Management VRF: type the management IP as IP/prefix.',d.name); o.ver.push('show ip route vrf '+VN); }
  if(t.netflow.on){ o.any=true; var col=srvIp(C,d,'netflow',t.netflow.collector);
    o.pre.push('flow record NF-RECORD',' match ipv4 source address',' match ipv4 destination address',' match transport source-port',' match transport destination-port',' match ipv4 protocol');
    if(t.netflow.tos) o.pre.push(' match ipv4 tos'); if(t.netflow.ifin) o.pre.push(' match interface input');
    o.pre.push(' collect counter bytes'+((swv&&!C.pt)?' long':''),' collect counter packets'+((swv&&!C.pt)?' long':''),' exit','flow exporter NF-EXPORTER',' destination '+(col||'<COLLECTOR_IP>')); if(String(t.netflow.src||'').trim()) o.pre.push(' source '+expandPort(String(t.netflow.src).trim())); if(t.netflow.v9) o.pre.push(' export-protocol netflow-v9');
    o.pre.push(' transport udp '+(t.netflow.udp||'2055'),' exit','flow monitor NF-MONITOR',' record NF-RECORD',' exporter NF-EXPORTER'); if(/^\d+$/.test(String(t.netflow.cacheT||'').trim())) o.pre.push(' cache timeout active '+String(t.netflow.cacheT).trim()); o.pre.push(' exit');
    if(!col) C.warn('NetFlow: no collector IP. Tick the NetFlow collector role on a server or type the IP.',d.name);
    if(String(t.netflow.port||'').trim()){ var nx=ifx(t.netflow.port); nx.lines.push(' ip flow monitor NF-MONITOR input'); if(t.netflow.both) nx.lines.push(' ip flow monitor NF-MONITOR output'); } else C.warn('NetFlow: choose the interface to monitor.',d.name);
    if(col) o.flows.push({toIp:col,proto:'udp',port:String(t.netflow.udp||'2055'),what:'NetFlow export'}); o.ver.push('show flow monitor NF-MONITOR cache','show flow exporter NF-EXPORTER'); }
  if(t.ssh.on&&t.ssh.acl){ var an=parseCidr(t.ssh.aclNet); o.pre.push('ip access-list standard MGMT-ONLY',' permit '+(an?an.net+' '+an.wc:'<ALLOWED_NETWORK> <WILDCARD>'),' exit'); if(!an) C.warn('SSH access-class: type the allowed management network as network/prefix.',d.name); }
  var tacIp=null, radIp=null;
  if(a.on||t.ssh.on||t.view.on||t.login.conLocal){ o.any=true; P.push('username '+S.user+' privilege 15 secret '+S.pass); }
  if(t.login.conLocal&&!(a.on||t.view.on)) con.push(' login local');
  if(a.on||t.view.on||t.ssh.on||t.priv.on||t.login.conLocal) P.push('enable secret '+S.enable);
  if(t.ssh.on){ P.push((C.pt?'ip domain-name ':'ip domain name ')+S.domain,'crypto key generate rsa modulus 2048','ip ssh version 2'); if(/^\d+$/.test(String(t.ssh.retries||'').trim())) P.push('ip ssh authentication-retries '+String(t.ssh.retries).trim()); if(/^\d+$/.test(String(t.ssh.sshTimeout||'').trim())) P.push('ip ssh time-out '+String(t.ssh.sshTimeout).trim()); }
  if(t.login.pwEnc){ o.any=true; P.push('service password-encryption'); }
  if(a.on||t.view.on) P.push('aaa new-model');
  if(a.on){ var useT=(a.srv==='tac'||a.srv==='both'), useR=(a.srv==='rad'||a.srv==='both');
    if(useT){ tacIp=srvIp(C,d,'tacacs',a.tacIp); P.push('tacacs server TAC-SRV',' address ipv4 '+(tacIp||'<TACACS_SERVER_IP>'),' key '+S.tacKey,' exit'); if(!tacIp) C.warn('TACACS+: no server IP. Tick the TACACS+ role on a server or type the IP.',d.name); else o.flows.push({toIp:tacIp,proto:'tcp',port:'tacacs',what:'TACACS+'}); }
    if(useR){ radIp=srvIp(C,d,'radius',a.radIp); P.push('radius server RAD-SRV',' address ipv4 '+(radIp||'<RADIUS_SERVER_IP>')+' auth-port 1812 acct-port 1813',' key '+S.radKey,' exit'); if(!radIp) C.warn('RADIUS: no server IP. Tick the RADIUS role on a server or type the IP.',d.name); else { o.flows.push({toIp:radIp,proto:'udp',port:'1812',what:'RADIUS authentication'}); if(a.acctExec&&!(a.acctTac&&useT)) o.flows.push({toIp:radIp,proto:'udp',port:'1813',what:'RADIUS accounting'}); } }
    var grp=(useT?'group tacacs+':'')+(useT&&useR?' ':'')+(useR?'group radius':''), meth=(grp+(a.fallback||!grp?' local':'')).trim();
    if(a.scope==='con'){ P.push('aaa authentication login CON-AUTH '+meth); con.push(' login authentication CON-AUTH'); }
    else if(a.scope==='vty'){ P.push('aaa authentication login VTY-AUTH '+meth,'aaa authentication login CON-AUTH local'); con.push(' login authentication CON-AUTH'); vty.push(' login authentication VTY-AUTH'); }
    else P.push('aaa authentication login default '+meth);
    if(a.enableSrv&&grp) P.push('aaa authentication enable default '+grp+' enable');
    if(a.authzExec) P.push('aaa authorization exec default '+meth);
    if(a.authzCmd){ if(useT) P.push('aaa authorization commands 15 default group tacacs+'+(a.fallback?' local':'')); else C.warn('Command authorization needs TACACS+ (RADIUS cannot do it).',d.name); }
    if(a.acctExec&&grp) P.push('aaa accounting exec default start-stop '+((a.acctTac&&useT)?'group tacacs+':grp));
    if(a.acctCmd){ if(useT) P.push('aaa accounting commands 15 default stop-only group tacacs+'); else C.warn('Command accounting needs TACACS+ (RADIUS cannot do it).',d.name); }
    o.ver.push('show aaa servers'); if(useT) o.ver.push('test aaa group tacacs+ <server user> <password> new-code'); if(useR) o.ver.push('test aaa group radius <server user> <password> new-code');
    o.ver.push(a.scope==='vty'?'log in over SSH with a server user':'exit the console, then log in again with a server user'); }
  if(t.login.failLog){ o.any=true; P.push('login on-failure log'); } if(t.login.okLog){ o.any=true; P.push('login on-success log'); }
  if(t.login.block){ o.any=true; P.push('login block-for '+(t.login.blockFor||'120')+' attempts '+(t.login.attempts||'3')+' within '+(t.login.within||'60')); o.ver.push('show login');
    if(String(t.login.quietNet||'').trim()){ var qn=parseCidr(t.login.quietNet); if(qn){ o.pre.push('ip access-list standard LOGIN-OK',' permit '+qn.net+' '+qn.wc,' exit'); P.push('login quiet-mode access-class LOGIN-OK'); } else C.warn('Login block: type the network that may still log in as network/prefix (e.g. 10.10.10.0/24).',d.name); } }
  if(t.priv.on){ o.any=true; P.push('username '+t.priv.user+' privilege '+t.priv.level+' secret '+t.priv.pass); String(t.priv.cmds||'').split(/\n+/).forEach(function(c){ c=c.trim(); if(c) P.push('privilege exec level '+t.priv.level+' '+c); });
    if(t.priv.enLevel) P.push('enable secret level '+t.priv.level+' '+t.priv.enPass);
    if(P.indexOf('aaa new-model')>=0&&!P.some(function(l){return /^aaa authorization exec default/.test(l);})) P.push('aaa authorization exec default local'); /* with aaa new-model the user's privilege level is ignored without this */
    o.ver.push('show privilege'); }
  if(t.syslog.on){ o.any=true; var sy=srvIp(C,d,'syslog',t.syslog.server); if(t.syslog.ts) P.push('service timestamps log datetime msec'); P.push('logging host '+(sy||'<SYSLOG_SERVER_IP>')+vk,'logging trap '+(t.syslog.level||'informational'));
    if(String(t.syslog.src||'').trim()) P.push('logging source-interface '+expandPort(t.syslog.src)); if(!sy) C.warn('Syslog: no server IP. Tick the Syslog role on a server or type the IP.',d.name); else o.flows.push({toIp:sy,proto:'udp',port:'syslog',what:'syslog'}); o.ver.push('show logging'); }
  if(t.ntp.mode==='master'){ o.any=true; P.push('ntp master '+(t.ntp.stratum||'3')); if(t.ntp.auth) P.push('ntp authentication-key '+KID+' md5 '+S.ntpKey,'ntp trusted-key '+KID);
    if(t.ntp.serveOnly){ var sn=parseCidr(t.ntp.serveNet); P.push('access-list 20 permit '+(sn?sn.net+' '+sn.wc:'<CLIENT_NETWORK> <WILDCARD>'),'ntp access-group serve-only 20'); if(!sn) C.warn('NTP serve-only: type the client network as network/prefix.',d.name); }
    o.ver.push('show ntp status','show ntp associations'); }
  if(t.ntp.mode==='client'){ o.any=true; var ns=String(t.ntp.server||'').trim()||null;
    if(!ns){ var r=C.roleIp('ntp'); if(r.length&&r[0].ip) ns=r[0].ip; }
    if(!ns){ var ms=st.devices.filter(function(x){return x!==d&&x.cfg.t3&&x.cfg.t3.ntp.mode==='master';})[0]||st.devices.filter(function(x){ return x!==d&&x.cfg.t3&&x.cfg.t3.ntp.mode==='client'&&String(x.cfg.t3.ntp.server||'').trim()&&C.rt[x.id]&&C.rt[x.id].conn.some(function(c){ return c.seg.members.some(function(m){return m.d===d;}); }); })[0]; /* a neighbour that itself syncs upstream can serve us */ if(ms){ var fh=C.firstHops(ms.id,[d.id]); if(fh.length&&C.ip[fh[0].my.key]) ns=C.ip[fh[0].my.key].ip; else { var same=null; (C.rt[ms.id]?C.rt[ms.id].conn:[]).forEach(function(c){ if(c.seg.members.some(function(m){return m.d===d;})&&C.ip[c.m.key]) same=C.ip[c.m.key].ip; }); ns=same||C.devIp(ms); } } }
    var nsN=ns?ip2n(ns):null, nsName=!!(ns&&nsN===null&&/[a-z]/i.test(ns)&&/\./.test(ns)), extNtp=!!(ns&&(nsN!==null||nsName)&&!vk&&C.edges.indexOf(d)>=0&&(nsName||!C.segs.some(function(sg){ return sg.kind!=='wan'&&sg.net&&nsN>=sg.net.netn&&nsN<=sg.net.bcn; }))&&!(t.ntp.auth&&t.ntp.upKey));
    if(nsName&&!extNtp) C.warn(d.name+': the NTP server "'+ns+'" is a name. Only the edge router can use an Internet name (it gets ip name-server). Here, type the server\'s IP address instead.',d.name);
    if(nsName&&extNtp){ var dnsS=(function(){ var v=Object.keys(st.vlans||{}).map(function(k){return String((st.vlans[k]||{}).dns||'').trim();}).filter(function(x){return ip2n(x)!==null;})[0]; return v||'8.8.8.8'; })();
      C.warn(d.name+': the NTP server "'+ns+'" is a name, so ip name-server '+dnsS+' is added. Check: ping '+ns+' must show an address. If the name does not resolve on the rack, type an IP instead (216.239.35.0 synced on rack 1D).',d.name); }
    if(extNtp){ /* Internet time source: it does not share the key, and the edge router's own ISP-link address is not translated by NAT (rack 1D, 29 Nov: ping from it fails) */
      var inP=null; Object.keys(C.mem).forEach(function(k){ var mm=C.mem[k]; if(!inP&&mm.d===d&&mm.seg.kind!=='wan'&&mm.kind!=='mgmt'&&C.ip[k]&&C.ip[k].ip) inP=mm.port; });
      if(nsName){ P.push('ip name-server '+dnsS); if(inP&&!d.cfg.noNat) P.push('ip domain lookup source-interface '+inP);
        C.note(d.name,'ip name-server '+dnsS+(inP&&!d.cfg.noNat?' + ip domain lookup source-interface '+inP:''),'The NTP server is given as a name ('+ns+'), so '+d.name+' needs a DNS server.'+(inP&&!d.cfg.noNat?' The lookup is sent from the inside port so NAT translates it (the ISP-link address does not reach the Internet).':'')); }
      if(t.ntp.auth) P.push('ntp authentication-key '+KID+' md5 '+S.ntpKey,'ntp trusted-key '+KID);
      if(inP&&!d.cfg.noNat) P.push('ntp source '+inP); P.push('ntp server '+ns);
      C.note(d.name,'ntp server '+ns+' without key, ntp source '+(inP||'-'),'An Internet time source does not have your key, so '+d.name+' syncs to it unauthenticated and still serves authenticated time (key '+KID+') to the devices behind it.'+(d.cfg.noNat?'':' ntp source sends from an inside address so NAT translates it.'));
      C.warn(d.name+': the NTP server '+ns+' is on the Internet. Check it answers: ping '+ns+(d.cfg.noNat?'':' source '+(inP||'<inside port>'))+', then show ntp associations. ntp authenticate is left out on purpose: with it, '+d.name+' refuses a server that does not have your key, and then nothing behind it syncs. Say so if the examiner asks.',d.name); }
    else { if(t.ntp.auth) P.push('ntp authentication-key '+KID+' md5 '+S.ntpKey,'ntp trusted-key '+KID,'ntp authenticate');
    if(t.ntp.auth&&ns){ var sd=null; Object.keys(C.ip).forEach(function(k){ if(!sd&&C.ip[k]&&C.ip[k].ip===ns&&C.mem[k]) sd=C.mem[k].d; });
      var sn=sd&&sd.cfg&&sd.cfg.t3?sd.cfg.t3.ntp:null;
      if(sd&&sd!==d&&!isHost(sd)&&(!sn||sn.mode==='off'||!sn.auth)) C.warn(d.name+' authenticates its NTP server '+sd.name+' ('+ns+') with key '+KID+', but '+sd.name+' '+(!sn||sn.mode==='off'?'has no NTP set (tick NTP master or NTP client on it)':'has no key (tick "Authenticated" on its NTP)')+'. Without the same key on both, '+d.name+' never syncs.',d.name); }
    P.push('ntp server'+vk+' '+(ns||'<NTP_SERVER_IP>')+(t.ntp.auth?' key '+KID:'')); } if(!ns) C.warn('NTP client: no server IP. Set another device as NTP master, tick the NTP role on a server, or type the IP.',d.name); else o.flows.push({toIp:ns,proto:'udp',port:'ntp',what:'NTP'});
    o.ver.push('show ntp status','show ntp associations'); }
  if(con.length) P.push.apply(P,['line console 0'].concat(con,[' exit']));
  if(t.ssh.on||vty.length){ var v=['line vty 0 15']; if(vty.length) v=v.concat(vty); else if(t.ssh.on&&!(a.on||t.view.on)) v.push(' login local');
    if(t.ssh.on){ v.push(' transport input ssh'); if(t.ssh.acl) v.push(' access-class MGMT-ONLY in'+(vrf?' vrf-also':'')); if(String(t.ssh.timeout||'').trim()) v.push(' exec-timeout '+t.ssh.timeout+' 0'); o.ver.push('show ip ssh'); }
    v.push(' exit'); P.push.apply(P,v); }
  if(t.view.on){ o.any=true; var q=o.part2; q.push('configure terminal','parser view '+t.view.name,' secret '+t.view.pass); String(t.view.cmds||'').split(/\n+/).forEach(function(c){ c=c.trim(); if(c) q.push(' commands exec include '+c); }); q.push(' exit');
    if(String(t.view.user||'').trim()) q.push('username '+t.view.user+' view '+t.view.name+' secret '+(t.view.userPass||S.pass));
    if(String(t.view.user||'').trim()&&!P.some(function(l){return /^aaa authorization exec default/.test(l);})) P.push('aaa authorization exec default local'); /* without it a view user does not land in the view at login */
    if(t.view.superOn) q.push('parser view '+t.view.superName+' superview',' secret '+t.view.superPass,' view '+t.view.name,' exit');
    q.push('end'); o.ver.push('show parser view','enable view '+t.view.name); }
  return o; }
function weakRun(pw){ pw=String(pw||''); for(var i=0;i+2<pw.length;i++){ var x=pw.charCodeAt(i), y=pw.charCodeAt(i+1), z=pw.charCodeAt(i+2); if((y-x===1&&z-y===1)||(y-x===-1&&z-y===-1)||(x===y&&y===z)) return true; } return false; }
function t3asa(C,d,zoneFor){ var st=C.st, S=st.secrets, KID=(/^\d{1,10}$/.test(String(st.secrets.ntpKeyId||'').trim())?String(st.secrets.ntpKeyId).trim():'1'), t=d.cfg.t3, a=t.aaa, P=[], ver=[], any=false;
  function zn(ip){ var z=zoneFor(ip); return z?z.name:'<NAMEIF>'; }
  var fwPass=S.pass, swapped=false; if(!C.pt&&S.pass===SECRETS.pass&&weakRun(S.pass)){ fwPass='Cisco135'; swapped=true; } /* the untouched default is refused by the lab firewall: use the form it accepted on rack 1D */
  if(t.ssh.on||a.on){ any=true; P.push('username '+S.user+' password '+fwPass+' privilege 15'); if(swapped) C.note(d.name,'username '+S.user+' password Cisco135','The default password Cisco123 is refused by the lab firewall (3 characters counting up), so the firewall gets Cisco135. The routers and switches keep Cisco123. If the paper gives a password, type it in "Names and secrets"'); }
  if((t.ssh.on||a.on)&&!C.pt&&!swapped&&weakRun(S.pass)) C.warn(d.name+': the lab firewall refuses the password "'+S.pass+'" because it has 3 characters in a row that repeat or count up or down (like 123, cba, aaa). Seen on rack 1D, 29 Nov. Change the password in "Names and secrets", for example Cisco135.',d.name);
  if(t.ssh.on){ P.push('domain-name '+S.domain,'crypto key generate rsa modulus 2048'); }
  var grp=null;
  if(a.on){ var role=(a.srv==='rad')?'radius':'tacacs', ip=srvIp(C,d,role,role==='radius'?a.radIp:a.tacIp); grp=(role==='radius')?'RADGRP':'TACGRP';
    P.push('aaa-server '+grp+' protocol '+(role==='radius'?'radius':'tacacs+'),'aaa-server '+grp+' ('+(ip?zn(ip):'<NAMEIF>')+') host '+(ip||'<SERVER_IP>'),' key '+(role==='radius'?S.radKey:S.tacKey),' exit');
    if(!ip) C.warn('AAA on '+d.name+': no server IP. Tick the role on a server or type the IP.',d.name); if(a.srv==='both') C.warn(d.name+' (ASA): only the TACACS+ group is written. Add RADIUS by hand if the question needs both.',d.name);
    var m=grp+(a.fallback?' LOCAL':'');
    var pre=(!C.pt&&m!=='LOCAL')?['no aaa authentication ssh console LOCAL']:[]; /* the lab firewall starts with the LOCAL form and refuses a second form until it is removed (rack 1D, 29 Nov) */
    if(a.scope==='con') P.push('aaa authentication serial console '+m); else if(a.scope==='vty') P.push.apply(P,pre.concat(['aaa authentication ssh console '+m,'aaa authentication serial console LOCAL'])); else P.push.apply(P,pre.concat(['aaa authentication ssh console '+m,'aaa authentication serial console '+m]));
    if(a.acctExec) P.push('aaa accounting ssh console '+grp); ver.push('show aaa-server','test aaa-server authentication '+grp+' host '+(ip||'<SERVER_IP>')+' username <user> password <password>'); }
  if(t.ssh.on){ if(!a.on||a.scope==='con') P.push('aaa authentication ssh console LOCAL'); var an=parseCidr(t.ssh.aclNet), inz=C.zlist(d).filter(function(z){return z.cls==='inside';})[0];
    if(!an&&inz&&inz.seg.net) an=inz.seg.net; var zname=an?(function(){ var z=zoneFor(an.first); return z?z.name:(inz?inz.name:'inside'); })():'<NAMEIF>';
    P.push('ssh '+(an?an.net+' '+an.mask:'<ALLOWED_NETWORK> <MASK>')+' '+zname); if(C.pt) P.push('ssh version 2'); ver.push('show ssh'); }
  if(t.syslog.on){ any=true; var sy=srvIp(C,d,'syslog',t.syslog.server); P.push('logging enable'); if(t.syslog.ts) P.push('logging timestamp'); P.push('logging host '+(sy?zn(sy):'<NAMEIF>')+' '+(sy||'<SYSLOG_SERVER_IP>'),'logging trap '+(t.syslog.level||'informational')); if(!sy) C.warn('Syslog on '+d.name+': no server IP.',d.name); ver.push('show logging'); }
  if(t.ntp.mode==='client'){ any=true; var ns=String(t.ntp.server||'').trim()||null; if(!ns){ var r=C.roleIp('ntp'); if(r.length&&r[0].ip) ns=r[0].ip; }
    if(ns&&ip2n(ns)===null&&/[a-z]/i.test(ns)) C.warn(d.name+': the NTP server "'+ns+'" is a name. On the firewall type the IP of its server (usually the edge router\'s inside address); leave the server box empty and the tool picks it.',d.name);
    if(!ns){ var ms=st.devices.filter(function(x){return x!==d&&x.cfg.t3&&x.cfg.t3.ntp.mode==='master';})[0]||st.devices.filter(function(x){ return x!==d&&x.cfg.t3&&x.cfg.t3.ntp.mode==='client'&&String(x.cfg.t3.ntp.server||'').trim()&&C.rt[x.id]&&C.rt[x.id].conn.some(function(c){ return c.seg.members.some(function(m){return m.d===d;}); }); })[0]; /* a neighbour that itself syncs upstream can serve us */ if(ms){ var fh=C.firstHops(ms.id,[d.id]); if(fh.length&&C.ip[fh[0].my.key]) ns=C.ip[fh[0].my.key].ip; } }
    if(t.ntp.auth) P.push('ntp authentication-key '+KID+' md5 '+S.ntpKey,'ntp trusted-key '+KID,'ntp authenticate');
    P.push('ntp server '+(ns||'<NTP_SERVER_IP>')+(t.ntp.auth?' key '+KID:'')+(ns?' source '+zn(ns):'')); if(!ns) C.warn('NTP on '+d.name+': no server IP.',d.name); ver.push('show ntp status'); }
  if(t.ntp.mode==='master'||t.netflow.on||t.priv.on||t.view.on||t.vrf.on||t.login.block||t.login.failLog) C.warn(d.name+' is an ASA: NTP master, NetFlow, privilege levels, parser views, VRF and login block are not generated for it.',d.name);
  return {post:P,ver:ver,any:any||a.on||t.ssh.on}; }


/* ---- custom ACLs (Lab 2.1): one rule per line, /prefix is turned into a wildcard (IOS) or a mask (ASA) ---- */
function aclRule(line,asa,std){ var t=String(line).trim().replace(/\s+/g,' ').split(' '); if(!t[0]) return null;
  if(/^remark$/i.test(t[0])) return t.join(' ');
  if(/^\d+$/.test(t[0])&&/^(permit|deny)$/i.test(t[1]||'')&&!asa){ var r0=aclRule(t.slice(1).join(' '),asa,std); return r0?t[0]+' '+r0:null; }
  if(!/^(permit|deny)$/i.test(t[0])) return null;
  var out=[t[0].toLowerCase()], i=1, prev='';
  if(!std){ if(t[i]&&/^(ip|tcp|udp|icmp|ospf|eigrp|gre|esp|ahp|\d+)$/i.test(t[i])&&!/^\d+\.\d+/.test(t[i])){ out.push(t[i].toLowerCase()); i++; } else out.push('ip'); }
  for(;i<t.length;i++){ var x=t[i], m, low=x.toLowerCase();
    if((m=x.match(/^(\d+\.\d+\.\d+\.\d+)\/(\d{1,2})$/))&&ip2n(m[1])!==null&&+m[2]<=32){ var net=mk(m[1],+m[2]); out.push(+m[2]===32?'host '+m[1]:net.net+' '+(asa?net.mask:net.wc)); prev='addr'; continue; }
    if(/^\d+\.\d+\.\d+\.\d+$/.test(x)){ var nx=t[i+1]||''; if(prev==='host'){ out.push(x); prev='addr'; continue; }
      if(/^\d+\.\d+\.\d+\.\d+$/.test(nx)&&/^(0|255)\./.test(nx)){ out.push(x+' '+nx); i++; } else out.push('host '+x); prev='addr'; continue; }
    if(/^\d+$/.test(x)&&!/^(eq|gt|lt|neq|range|num)$/.test(prev)){ out.push('eq '+x); prev='num'; continue; }
    if(/^(www|http|https|ssh|telnet|ftp|domain|dns|smtp|tftp|ntp|snmp|syslog|bootps|bootpc|tacacs)$/.test(low)&&!/^(eq|gt|lt|neq|range)$/.test(prev)){ out.push('eq '+(low==='http'?'www':low==='dns'?'domain':(low==='https'&&!asa)?'443':low)); prev='num'; continue; }
    out.push(low==='any'||low==='host'||/^(eq|gt|lt|neq|range|log|established|echo|echo-reply)$/.test(low)?low:x); prev=/^\d+$/.test(x)?'num':low; }
  return out.join(' '); }
/* ================= GENERATE ================= */
function generate(C){
  var st=C.st, D=C.D, pt=C.pt, S=st.secrets, met=pt?' 1':'';
  var HP=(function(){ var n=parseInt(String(st.opts.hsrpPri||'').trim(),10); return (n>100&&n<=255)?n:110; })(), HDEC=Math.max(20,HP-90); /* tracking must drop the active switch below the standby's 100 */
  dhcpPlan(C);
  var T3={}; st.devices.forEach(function(d){ if(d.type==='router'||isSwitch(d)) T3[d.id]=t3ios(C,d); });
  /* Option 82 fixed on the relay (Lab 1.5 notes p17): the snooping switch keeps adding option 82, and the first L3 device of each snooped VLAN trusts it */
  var relayTrust={}; st.devices.forEach(function(d){ if(!isSwitch(d)||d.cfg.opt82!=='relay') return; var sv=uniq((C.ranges[d.id]||[]).filter(function(x){ var q=x.r.d; return q.starv||q.rogue||q.dai||q.ipsg||q.ipsgm; }).map(function(x){return x.vlan;}));
    C.segs.forEach(function(s){ if(s.kind!=='vlan'||sv.indexOf(String(s.vlan))<0) return; s.members.forEach(function(m){ if((m.kind==='svi'||m.kind==='l3')&&(m.d.type==='l3sw'||m.d.type==='router')) relayTrust[m.d.id]=1; }); }); });
  function byPort(a,b){ return portSort(a.port,b.port); }
  function Cfg(d){ return {d:d,name:d.name,type:d.type,L:[],ver:[],part2:[],role:'',noted:{}}; }
  function A(K,s,why,quiet){ var o={s:s}; if(/\s!PT\s*$/.test(s)) o.pt=true; if(why){ o.auto=why; if(!quiet&&!K.noted[why]){ K.noted[why]=1; C.note(K.name,s.replace(/\s+!PT\s*$/,'').trim(),why); } } K.L.push(o); }
  function AA(K,arr,why){ arr.forEach(function(s,i){ A(K,s,why,i>0); }); }
  function memOf(d,kinds){ var o=[]; Object.keys(C.mem).forEach(function(k){ var m=C.mem[k]; if(m.d===d&&(!kinds||kinds.indexOf(m.kind)>=0)) o.push(m); }); return o.sort(function(a,b){return portSort(a.port,b.port);}); }
  function ipS(key){ var x=C.ip[key]; return (x&&x.ip&&x.mask)?x:null; }
  function vrfPort(d,p){ var v=d&&d.cfg&&d.cfg.t3&&d.cfg.t3.vrf; return !!(v&&v.on&&expandPort(v.port)===p); }
  var insideSegs=C.segs.filter(function(s){return s.net&&s.kind!=='wan'&&!s.rm.some(function(m){return vrfPort(m.d,m.port);});}).sort(function(a,b){ return (segRank(a)-segRank(b))||((+a.vlan||0)-(+b.vlan||0)); });
  function insideFor(d){ return insideSegs.filter(function(s){ if(s.rm.some(function(m){return m.d===d;})) return true; var t=uniq(s.rm.map(function(m){return m.d.id;})); return t.length>0&&C.firstHops(d.id,t).length>0; }); }
  /* cable components: a web server on a separate question's devices must not leak into this question's NAT or firewall lists (Set 4 run, 30 Nov) */
  var compOf={}; (function(){ var adj={}; st.cables.forEach(function(c){ (adj[c.a.dev]=adj[c.a.dev]||[]).push(c.b.dev); (adj[c.b.dev]=adj[c.b.dev]||[]).push(c.a.dev); }); var n=0; st.devices.forEach(function(d){ if(compOf[d.id]!=null) return; n++; var q=[d.id]; compOf[d.id]=n; while(q.length){ var x=q.shift(); (adj[x]||[]).forEach(function(y){ if(compOf[y]==null){ compOf[y]=n; q.push(y); } }); } }); })();
  var sameComp=function(a,b){ return a&&b&&compOf[a.id]===compOf[b.id]; };
  var webs=st.devices.filter(function(d){ return isHost(d)&&d.cfg.roles.web; }).map(function(d){ return {d:d,ip:C.devIp(d),pub:d.cfg.webPublic!==false,reach:C.edges.some(function(e){return sameComp(e,d);})}; });
  var pubWebs=webs.filter(function(w){return w.pub&&w.ip&&w.reach;}); /* for the edge: NAT, EDGE-IN */
  /* the address outsiders use for a web server: its own if it is already public (or No NAT), else the static NAT address */
  C.webOut=function(w){ var n=ip2n(w.ip), pb=C.A.pub, nn=C.edges.some(function(e){return e.cfg&&e.cfg.noNat&&sameComp(e,w.d);}); if(nn||(pb&&n!==null&&n>=pb.netn&&n<=pb.bcn)) return w.ip; return C.A.stat||null; };

  /* ---- firewall policy: which flows need a permit ---- */
  var FX={}; st.devices.forEach(function(F){ if(F.type==='fw') FX[F.id]={acl:{},order:[],same:null}; });
  function zk(F,key){ return (C.zone[F.id]||{})[key]||null; }
  function aclName(z){ return z.name==='outside'?'OUTSIDE-IN':z.name.toUpperCase()+'-IN'; }
  function addAcl(F,z,rule,why){ var x=FX[F.id], n=aclName(z), s='access-list '+n+' extended '+rule; if(!x.acl[n]){ x.acl[n]={zone:z,lines:[]}; x.order.push(n); } if(!x.acl[n].lines.some(function(l){return l.s===s;})) x.acl[n].lines.push({s:s,why:why}); }
  C.flows=[];
  function flow(startDev,srcIp,dstIp,proto,port,what){ var dn=ip2n(dstIp); if(dn===null) return; var start=startDev, inM=null;
    if(!C.rt[startDev.id]||!C.rt[startDev.id].conn.length){ var g=C.gwOf(startDev); if(!g||!g.m){ C.flows.push({what:what,from:startDev.name,to:dstIp,ok:false,why:startDev.name+' has no gateway yet'}); return; } if(inNet(dn,g.seg.net||{netn:1,bcn:0})){ C.flows.push({what:what,from:startDev.name,to:dstIp,ok:true,text:'same subnet'}); return; } start=g.m.d; inM=g.m; }
    var tr=C.trace(start.id,dn,inM), notes=[];
    tr.hops.forEach(function(h){ if(h.d.type!=='fw'||h.d===startDev||!h.inM||!h.outM) return; var zi=zk(h.d,h.inM.key), zo=zk(h.d,h.outM.key); if(!zi||!zo||zi===zo) return;
      if(zi.level<zo.level){ addAcl(h.d,zi,'permit '+proto+' host '+srcIp+' host '+dstIp+' eq '+port, what+' from '+startDev.name+' enters '+h.d.name+' on '+zi.name+' (level '+zi.level+') and must reach '+zo.name+' (level '+zo.level+'). Lower to higher is dropped unless an ACL permits it'); notes.push(h.d.name+': permit added on '+zi.name); }
      else if(zi.level===zo.level){ FX[h.d.id].same=what+' crosses between '+zi.name+' and '+zo.name+', which have the same security level'; notes.push(h.d.name+': same-security permit added'); }
      else notes.push(h.d.name+': '+zi.name+' → '+zo.name+' allowed (higher to lower)'); });
    C.flows.push({what:what,from:startDev.name,to:dstIp,ok:tr.ok,why:tr.why,tr:tr,notes:notes,src:srcIp}); }
  function srcIpFor(d,dstIp){ var dn=ip2n(dstIp); if(C.rt[d.id]&&C.rt[d.id].conn.length){ var l=C.lookup(d.id,dn); return l&&C.ip[l.my.key]?C.ip[l.my.key].ip:null; } var g=C.gwOf(d); return g&&C.ip[g.key]?C.ip[g.key].ip:null; }
  st.devices.forEach(function(F){ if(F.type!=='fw') return; webs.filter(function(w){return w.pub&&w.ip&&sameComp(w.d,F);}).forEach(function(w){ var l=C.lookup(F.id,ip2n(w.ip)); if(!l||!l.my) return; var zo=zk(F,l.my.key); if(!zo) return;
      C.zlist(F).forEach(function(zi){ if(zi.cls!=='outside'||zi.level>=zo.level) return; var why='Outside users must reach the web server '+w.d.name+'. '+zi.name+' (level '+zi.level+') to '+zo.name+' (level '+zo.level+') is dropped unless an ACL permits it. The ACL uses the real (private) server IP';
        addAcl(F,zi,'permit tcp any host '+w.ip+' eq www',why); if(F.cfg.https) addAcl(F,zi,'permit tcp any host '+w.ip+' eq https',why); }); }); });

  C.dhcp.flows.forEach(function(f){ flow(f.from,f.srcIp,f.toIp,f.proto,f.port,f.what); });
  st.devices.forEach(function(d){ var t=T3[d.id]; if(!t) return; t.flows.forEach(function(f){ var sip=srcIpFor(d,f.toIp); if(!sip){ C.warn(d.name+' needs an IP address to reach '+f.toIp+' ('+f.what+').'+(d.type==='l2sw'?' Give it a management VLAN and IP.':''),d.name); return; } flow(d,sip,f.toIp,f.proto,f.port,f.what); }); });
  /* ---- shared pieces ---- */
  /* addresses the paper keeps out of a DHCP pool: the VLAN's "keep out" box (".1-.10, .250-.254, first 20") and ranges read from the question */
  function exclFor(s){ var net=s.net, out=[], bad=[], txt=[]; if(!net) return {nums:out,bad:bad,text:''}; var base=net.netn-(net.netn%256);
    function addr(t){ t=String(t).trim(); if(/^\d+\.\d+\.\d+\.\d+$/.test(t)) return ip2n(t); var m=t.match(/^\.?(\d{1,3})$/); if(m&&+m[1]<=255) return base+(+m[1]); return null; }
    function add(a,b,label){ if(a===null||b===null||b<a||b-a>4096){ bad.push(label); return; } if(a<=net.netn||b>=net.bcn){ if(b<=net.netn||a>=net.bcn){ bad.push(label); return; } a=Math.max(a,net.netn+1); b=Math.min(b,net.bcn-1); } for(var n=a;n<=b;n++) out.push(n); txt.push(n2ip(a)+(b!==a?' - '+n2ip(b):'')); }
    var items=String((st.vlans[s.vlan]||{}).excl||'').split(/[,;]+/).map(function(x){return x.trim();}).filter(Boolean);
    items.forEach(function(it){ var m;
      if((m=it.match(/^first\s+(\d+)/i))) add(net.netn+1,net.netn+(+m[1]),it);
      else if((m=it.match(/^last\s+(\d+)/i))) add(net.bcn-(+m[1]),net.bcn-1,it);
      else if((m=it.match(/^(\S+?)\s*(?:-|to|–)\s*(\S+)$/i))) add(addr(m[1]),addr(m[2]),it);
      else { var a=addr(it); add(a,a,it); } });
    (st.exclPending||[]).forEach(function(x){ var a=ip2n(x.a), b=ip2n(x.b); if(a!==null&&b!==null&&a>net.netn&&b<net.bcn) add(a,b,x.a+'-'+x.b); });
    return {nums:out,bad:bad,text:txt.join(', ')}; }
  function dhcpPools(K,d){ var ps=C.dhcp.pools[d.id]||[]; ps.forEach(function(s,i){ var used=[]; s.members.forEach(function(m){ var x=C.ip[m.key]; if(x&&x.ip) used.push(x.ipn); }); if(s.virt) used.push(ip2n(s.virt)); if(s.gw) used.push(ip2n(s.gw));
      var ex=exclFor(s); ex.nums.forEach(function(n){ used.push(n); }); ex.bad.forEach(function(b){ C.warn('VLAN '+s.vlan+' DHCP keep-out "'+b+'" is not inside '+s.net.key+' (or not readable): it is left out.',d.name); });
      if(ex.nums.length) C.note(K.name,'ip dhcp excluded-address (VLAN '+s.vlan+')','Kept out of the pool as the paper says: '+ex.text);
      used=uniq(used).sort(function(a,b){return a-b;}); var a0=null, pv=null; used.concat([null]).forEach(function(n){ if(a0===null){ a0=n; pv=n; return; } if(n!==null&&n===pv+1){ pv=n; return; } A(K,'ip dhcp excluded-address '+n2ip(a0)+(pv!==a0?' '+n2ip(pv):'')); a0=n; pv=n; });
      var vi=st.vlans[s.vlan]||{}, dns=String(vi.dns||'').trim(); if(!dns){ var dr=C.roleIp('dns'); if(dr.length&&dr[0].ip) dns=dr[0].ip; }
      A(K,'ip dhcp pool '+(s.vlan?'VLAN'+s.vlan+'-POOL':'LAN'+(i+1)+'-POOL')); A(K,' network '+s.net.net+' '+s.net.mask); if(s.gw) A(K,' default-router '+s.gw); if(dns) A(K,' dns-server '+dns); A(K,' exit'); });
    if(ps.length) K.ver.push('show ip dhcp binding','show ip dhcp pool'); }
  /* OSPF area 0 (ICT1013 Lab 7b) when the paper asks for it: routers and L3 switches exchange their routes, so the static routes between them are left out.
     A firewall and the ISP do not speak OSPF here: routes whose next hop is one of those stay static, and a static default route is handed to the others. */
  function routes(K,d){ var r=C.rt[d.id]; if(!r) return; var n=0, isO=function(id){ var x=D[id]; return !!(x&&(x.type==='router'||x.type==='l3sw')); };
    /* only devices that have an OSPF neighbour run it: an edge router whose only inside neighbour is the firewall keeps its static routes */
    var osp=!!st.opts.ospf&&(d.type==='router'||d.type==='l3sw')&&r.conn.some(function(c){ return c.seg.net&&c.seg.kind!=='wan'&&!vrfPort(d,c.m.port)&&c.seg.rm.some(function(m){ return m.d!==d&&isO(m.d.id); }); });
    var keepDef=!!r.def&&(!osp||!!r.def.isp||!isO(r.def.to));
    if(osp){ var nets=[], pas=[]; r.conn.forEach(function(c){ if(!c.seg.net||c.seg.kind==='wan'||vrfPort(d,c.m.port)) return; if(nets.indexOf(c.seg.net.key)<0){ nets.push(c.seg.net.key); if(nets.length===1) A(K,'router ospf 1'); A(K,' network '+c.seg.net.net+' '+c.seg.net.wc+' area 0'); }
        var nb=c.seg.rm.some(function(m){ return m.d!==d&&isO(m.d.id); }); if(c.seg.kind==='vlan'||!nb) pas.push(c.m.port); });
      if(nets.length){ uniq(pas).forEach(function(p){ A(K,' passive-interface '+p,'No OSPF messages towards the PCs, or on a link with no OSPF neighbour'); }); if(keepDef) A(K,' default-information originate','This device holds the static default route; OSPF hands it to the others'); A(K,' exit'); C.note(K.name,'router ospf 1','"Routing by OSPF" is ticked: every connected network is announced in area 0, and no static route is written towards another router or L3 switch'); K.ver.push('show ip ospf neighbor','show ip route ospf'); } }
    if(keepDef){ A(K,'ip route 0.0.0.0 0.0.0.0 '+r.def.nh); n++; }
    r.routes.forEach(function(x){ x.nhs.forEach(function(nh,i){ if(osp&&x.hops[i]&&isO(x.hops[i].to)) return; A(K,'ip route '+x.net.net+' '+x.net.mask+' '+nh); n++; }); });
    if(n){ C.note(K.name,n+' static route'+(n>1?'s':''),'One route to every subnet '+K.name+' is not connected to'+(r.def?(r.def.isp?', and a default route to the ISP':', and a default route towards the Internet'):'')+'. Worked out from the cabling'); K.ver.push('show ip route'); } }
  function t3merge(K,t3,port,lines,ipLine){ var x=t3&&t3.ifs[port]; if(!x) return ipLine?lines.concat([ipLine]):lines; x.done=true; return lines.concat(x.first,[x.ip||ipLine].filter(Boolean)); }
  function t3rest(K,t3){ if(!t3) return; Object.keys(t3.ifs).forEach(function(p){ var x=t3.ifs[p]; if(x.done) return; A(K,'interface '+p); if(isSwitch(K.d)&&!x.mgmt&&(x.ip||x.first.length)) A(K,' no switchport'); x.first.forEach(function(l){A(K,l);}); if(x.ip) A(K,x.ip); x.lines.forEach(function(l){A(K,l);}); A(K,' no shutdown'); A(K,' exit'); }); }


  /* "No Internet" for a VLAN (port-range tick) or a fixed-address host (host tick): an ACL in on each gateway of that subnet.
     Private destinations (our own networks) and multicast (HSRP / OSPF hellos) stay allowed; anything else from the subnet is dropped. */
  var NN={}; (function(){ var vs={}; st.devices.forEach(function(d){ (d.cfg.ranges||[]).forEach(function(r){ var v=String(r.vlan||'').trim(); if(r.noNet&&v) vs[v]=1; }); });
    var hostDone={};
    C.segs.forEach(function(s){ if(s.kind==='wan') return; var srcs=[], label='';
      if(s.kind==='vlan'&&s.vlan&&vs[String(s.vlan)]&&s.net){ srcs=[s.net.key]; label='VLAN '+s.vlan; delete vs[String(s.vlan)]; }
      else { var hn=[]; s.hosts.forEach(function(h){ if(!h.d.cfg||!h.d.cfg.noNet) return; hostDone[h.d.id]=1; var x=C.ip[h.key]; if(x&&x.ip){ srcs.push(x.ip+'/32'); hn.push(h.d.name); } else C.warn(h.d.name+' gets its address by DHCP, so "No Internet" cannot block just this PC (its address can change). Tick "No Internet for this VLAN" on its port range instead.',h.d.name); });
        label=hn.join(', '); }
      if(!srcs.length) return;
      if(!s.rm.length){ C.warn('No Internet for '+label+': no gateway (router, L3 switch or firewall interface) found in that subnet.'); return; }
      s.rm.forEach(function(m){ (NN[m.d.id]=NN[m.d.id]||[]).push({m:m,s:s,srcs:srcs,label:label}); }); });
    Object.keys(vs).forEach(function(v){ C.warn('No Internet for VLAN '+v+': that VLAN has no subnet or gateway yet, so nothing was written.'); });
    st.devices.forEach(function(d){ if(isHost(d)&&d.cfg&&d.cfg.noNet&&!hostDone[d.id]) C.warn(d.name+': "No Internet" is ticked but the PC is not cabled into a subnet yet.',d.name); }); })();

  /* Time-limited access (Lab 2.1 time-based ACL): a VLAN may reach a host / subnet (or the Internet) only on set days and hours.
     With a destination: the ACL goes in on the port of the destination's router that faces the VLAN (that router's clock decides).
     Without one (the Internet): on the VLAN's own gateway, like No Internet. */
  var TW={}, twClock={};
  (function(){ function tnorm(x){ x=String(x||'').trim().replace('.',':'); var m=x.match(/^(\d{1,2}):?(\d{2})$/); return m&&+m[1]<24&&+m[2]<60?(+m[1])+':'+m[2]:null; }
    st.devices.forEach(function(sw){ (sw.cfg.ranges||[]).forEach(function(r){ var w=r.tw, v=String(r.vlan||'').trim(); if(!w||!w.on||!v) return;
      var seg=C.segs.filter(function(s){ return s.kind==='vlan'&&String(s.vlan)===v&&s.net; })[0]; if(!seg){ C.warn('Time-limited access for VLAN '+v+': that VLAN has no subnet yet.'); return; }
      var f=tnorm(w.from), t=tnorm(w.to), days=/^(weekdays|weekend|daily)$/.test(w.days)?w.days:'weekdays'; if(!f||!t){ C.warn('Time-limited access for VLAN '+v+': type the times as hh:mm (e.g. 08:00 and 18:00).'); return; }
      var key=v+'|'+(w.dst||'')+'|'+days+'|'+f+'|'+t; if(TW['#'+key]) return; TW['#'+key]=1;
      var src=seg.net.key, dstTxt=String(w.dst||'').trim(), dst=null, dn=null;
      if(dstTxt){ var dd=devByName(st,dstTxt); if(dd){ var ipd=C.devIp(dd); if(ipd){ dst=ipd+'/32'; dn=ip2n(ipd); } } else { var cc=parseCidr(dstTxt); if(cc){ dst=cc.key; dn=cc.netn; } else if(ip2n(dstTxt)!==null){ dst=dstTxt+'/32'; dn=ip2n(dstTxt); } }
        if(!dst){ C.warn('Time-limited access for VLAN '+v+': "'+dstTxt+'" is not a device with an address or an IP / subnet.'); return; } }
      var item={v:v,src:src,dst:dst,days:days,from:f,to:t,label:'VLAN '+v+(dst?' to '+(dd?dd.name+' ('+dst.replace('/32','')+')':dst):' to the Internet')};
      var places=[];
      if(dst){ var dseg=C.segs.filter(function(s){ return s.net&&dn>=s.net.netn&&dn<=s.net.bcn; })[0];
        var gws=dseg?dseg.rm.filter(function(m){ return m.d.type==='router'||m.d.type==='l3sw'; }):[];
        if(!gws.length){ C.warn('Time-limited access for '+item.label+': no router or L3 switch is the gateway of the destination (a firewall here?). Add the time-range lines by hand.'); return; }
        gws.forEach(function(g){ var lk=C.lookup(g.d.id,seg.net.netn); if(lk&&lk.my&&!places.some(function(p){return p.m===lk.my;})) places.push({m:lk.my}); }); }
      else seg.rm.filter(function(m){ return m.d.type==='router'||m.d.type==='l3sw'; }).forEach(function(m){ places.push({m:m}); });
      if(!places.length){ C.warn('Time-limited access for '+item.label+': no place found for the ACL.'); return; }
      places.forEach(function(p){ (TW[p.m.d.id]=TW[p.m.d.id]||[]).push({m:p.m,it:item}); twClock[p.m.d.id]=1; }); }); }); })();
  function timeWin(K,d){ var L=TW[d.id]; if(!L) return; var n=0;
    A(K,'clock timezone SGT 8 0','Time ranges follow this device\'s own clock: local time (SGT), and check show clock before the demo');
    L.forEach(function(x){ var it=x.it, ifn=expandPort(x.m.port), tr='TR-VLAN'+it.v+(n?'-'+n:''), nm='TIME-VLAN'+it.v+(n?'-'+n:''); n++;
      var rules=[]; if(!it.dst){ ['10.0.0.0/8','172.16.0.0/12','192.168.0.0/16','224.0.0.0/4'].forEach(function(p){ rules.push(aclRule('permit ip '+it.src+' '+p,false,false)); }); }
      var dstS=it.dst||'any'; rules.push(aclRule('permit ip '+it.src+' '+dstS,false,false)+' time-range '+tr); rules.push(aclRule('deny ip '+it.src+' '+dstS,false,false));
      var why='Time-limited access, '+it.label+': '+it.days+' '+it.from+' to '+it.to+' only (time-range '+tr+'), checked against '+d.name+'\'s clock';
      A(K,'time-range '+tr,why); A(K,' periodic '+it.days+' '+it.from+' to '+it.to); A(K,' exit');
      var exist=null, cur=null; K.L.forEach(function(o){ var s=o.s, mm; if(/^interface /.test(s)){ cur=s.slice(10).trim(); return; } if(!/^\s/.test(s)) cur=null; if(cur===ifn&&(mm=s.match(/^\s+ip access-group (\S+) in\s*$/))) exist=mm[1]; });
      if(exist){ C.warn('Time-limited access, '+it.label+': '+d.name+' '+shortPort(x.m.port)+' already has the ACL '+exist+' in. The time-range '+tr+' was written; add "'+rules[rules.length-2]+'" and "'+rules[rules.length-1]+'" at the top of '+exist+' by hand.',d.name); return; }
      A(K,'ip access-list extended '+nm,why); rules.forEach(function(r){ A(K,' '+r); }); A(K,' permit ip any any'); A(K,' exit'); A(K,'interface '+ifn); A(K,' ip access-group '+nm+' in'); A(K,' exit');
      K.ver.push('show clock','show time-range','show access-lists '+nm); }); }
  function noNet(K,d){ var L=NN[d.id]; if(!L) return; var asa=d.type==='fw';
    /* allowed: our own networks (private ranges, plus any inside subnet that uses public addresses, e.g. no NAT) and multicast; the ISP link is the Internet side */
    function priv(k){ var n=ip2n(k.split('/')[0]); return n!==null&&(((n>>>24)===10)||((n>>>20)===((172<<4)|1))||((n>>>16)===((192<<8)|168))); }
    var wanN=[], pubIn=[]; C.segs.forEach(function(s0){ if(!s0.net) return; if(s0.kind==='wan'){ if(wanN.indexOf(s0.net.key)<0) wanN.push(s0.net.key); } else if(!priv(s0.net.key)&&pubIn.indexOf(s0.net.key)<0) pubIn.push(s0.net.key); });
    function rulesFor(srcs){ var r=[]; srcs.forEach(function(src){ wanN.forEach(function(w){ r.push(aclRule('deny ip '+src+' '+w,asa,false)); }); ['10.0.0.0/8','172.16.0.0/12','192.168.0.0/16'].concat(pubIn,['224.0.0.0/4']).forEach(function(dst){ r.push(aclRule('permit ip '+src+' '+dst,asa,false)); }); }); srcs.forEach(function(src){ r.push(aclRule('deny ip '+src+' any',asa,false)); }); return r; }
    if(asa){ /* firewall: filter on the way OUT of the outside zone, so the security levels between the other zones stay as they are */
      var srcs=[], labels=[]; L.forEach(function(x){ x.srcs.forEach(function(s0){ if(srcs.indexOf(s0)<0) srcs.push(s0); }); if(labels.indexOf(x.label)<0) labels.push(x.label); });
      var outs=(C.zlist(d)||[]).filter(function(z){ return z.cls==='outside'||z.level===0; }); if(!outs.length){ C.warn('No Internet for '+labels.join(', ')+': '+d.name+' has no outside zone to filter on.',d.name); return; }
      var rules=rulesFor(srcs), whyF='No Internet for '+labels.join(', ')+': '+d.name+' drops anything from it that leaves through the outside zone to a public address. Our own (private) networks stay reachable, and the other zones keep their normal security levels';
      var made=false;
      outs.forEach(function(z){ var exist=null; K.L.forEach(function(o){ var mm=o.s.match(/^access-group (\S+) out interface (\S+)\s*$/); if(mm&&mm[2]===z.name) exist=mm[1]; });
        if(exist){ rules.forEach(function(r,i){ A(K,'access-list '+exist+' line '+(i+1)+' extended '+r,i?null:whyF); }); K.ver.push('show access-list '+exist); return; }
        if(!made){ rules.concat(['permit ip any any']).forEach(function(r,i){ A(K,'access-list NO-INTERNET extended '+r,i?null:whyF); }); made=true; }
        A(K,'access-group NO-INTERNET out interface '+z.name); });
      if(made) K.ver.push('show access-list NO-INTERNET'); return; }
    L.forEach(function(x){ var ifn=expandPort(x.m.port), rules=rulesFor(x.srcs);
      var why='No Internet for '+x.label+': '+d.name+' (its gateway) drops anything from it to a public address. Our own (private) networks and multicast stay allowed, so DHCP, HSRP, the gateway and the other PCs still work';
      var exist=null, cur=null; K.L.forEach(function(o){ var s=o.s, mm; if(/^interface /.test(s)){ cur=s.slice(10).trim(); return; } if(!/^\s/.test(s)) cur=null; if(cur===ifn&&(mm=s.match(/^\s+ip access-group (\S+) in\s*$/))) exist=mm[1]; });
      if(exist&&!/^ANTI-SPOOF/i.test(exist)){ C.warn('No Internet for '+x.label+': '+d.name+' '+shortPort(x.m.port)+' already has the ACL '+exist+' in. Adding permits to it could reopen what it blocks, so nothing was written. Add the No Internet lines to '+exist+' by hand, or tick it on another gateway.',d.name); return; }
      if(exist){ /* the interface already has ANTI-SPOOF in: put these lines at its top instead of a second ACL */
        /* free sequence numbers that all land before the list's first "permit ip" line */
        var used={}, firstIp=Infinity, inL=false, k0=0; K.L.forEach(function(o){ var s=o.s; if(/^ip access-list extended /.test(s)){ inL=(s.slice(24).trim()===exist); return; } if(!inL) return; if(!/^\s/.test(s)||/^\s*exit\s*$/.test(s)){ inL=false; return; }
          var mq=s.trim().match(/^(\d+)\s+(.*)$/), sq=mq?+mq[1]:(k0+1)*10, body=mq?mq[2]:s.trim(); k0=Math.max(k0,Math.floor(sq/10)); used[sq]=1; if(/^permit ip /.test(body)&&sq<firstIp) firstIp=sq; });
        var seqs=[], n=1; while(seqs.length<rules.length&&n<firstIp){ if(!used[n]) seqs.push(n); n++; }
        if(seqs.length<rules.length){ C.warn('No Internet for '+x.label+': no room before the permits of '+exist+' on '+d.name+'. Tick it on another gateway, or add the lines by hand.',d.name); return; }
        A(K,'ip access-list extended '+exist,why); rules.forEach(function(r,i){ A(K,' '+seqs[i]+' '+r); }); A(K,' exit'); K.ver.push('show access-lists '+exist); return; }
      var name='NO-INTERNET'+(/^VLAN /.test(x.label)?'-'+x.label.slice(5):'-'+shortPort(x.m.port).replace(/[\/.]/g,'-'));
      A(K,'ip access-list extended '+name,why); rules.forEach(function(r){ A(K,' '+r); }); A(K,' permit ip any any'); A(K,' exit'); A(K,'interface '+ifn); A(K,' ip access-group '+name+' in'); A(K,' exit'); K.ver.push('show access-lists '+name); }); }
  function acls(K,d){ var asa=d.type==='fw', list=(d.cfg.acls||[]).filter(function(a){return String(a.name||'').trim()&&String(a.rules||'').trim();});
    list.forEach(function(a){ var name=String(a.name).trim().replace(/\s+/g,'-'), std=!asa&&a.kind==='standard', rules=[], bad=[];
      String(a.rules).split(/\r?\n/).forEach(function(l){ if(!l.trim()) return; var r=aclRule(l,asa,std); if(r) rules.push(r); else bad.push(l.trim()); });
      if(bad.length) C.warn('ACL '+name+': could not read "'+bad[0]+'". Start each rule with permit or deny.',d.name); if(!rules.length) return;
      var port=String(a.port||'').trim(), dir=a.dir==='out'?'out':'in';
      if(asa){ rules.forEach(function(r){ A(K,'access-list '+name+' extended '+r); }); if(port) A(K,'access-group '+name+' '+dir+' interface '+port); else C.warn('ACL '+name+' is not applied to any zone yet.',d.name); K.ver.push('show access-list'); }
      else { A(K,'ip access-list '+(std?'standard':'extended')+' '+name); rules.forEach(function(r){ A(K,' '+r); }); A(K,' exit');
        if(port==='vty'){ A(K,'line vty 0 15'); A(K,' access-class '+name+' '+dir); A(K,' exit'); }
        else if(port){ A(K,'interface '+expandPort(port)); A(K,' ip access-group '+name+' '+dir); A(K,' exit'); } else C.warn('ACL '+name+' is not applied to any interface yet. Choose the interface and direction.',d.name);
        K.ver.push('show access-lists'); } }); }
  function extraLines(K,d){ String(d.cfg.extra||'').split(/\r?\n/).forEach(function(l){ if(l.trim()) A(K,l.replace(/\s+$/,'')); }); }
  /* ---- switches ---- */
  function genSwitch(d){ var K=Cfg(d), cfg=d.cfg, isL3=d.type==='l3sw', ends=C.ends[d.id]||[], rs=C.ranges[d.id]||[], comp=C.comp[d.id]||{vlans:[],dtag:false,dtp:false,sw:[d]}, t3=T3[d.id];
    var trunks=ends.filter(function(e){return e.role==='trunk';}).sort(byPort), routed=ends.filter(function(e){return e.role==='routed';}).sort(byPort), acc=ends.filter(function(e){return e.role==='access';}).sort(byPort);
    function anyD(k){ return rs.some(function(x){return x.r.d&&x.r.d[k];}); }
    var snoopV=vsort(uniq(rs.filter(function(x){var q=x.r.d; return q.starv||q.rogue||q.dai||q.ipsg||q.ipsgm;}).map(function(x){return x.vlan;})));
    var daiV=vsort(uniq(rs.filter(function(x){return x.r.d.dai;}).map(function(x){return x.vlan;})));
    var transit=C.transit[d.id], routes3=isL3&&C.rt[d.id]&&C.rt[d.id].conn.length>0;
    var own=uniq(rs.map(function(x){return x.vlan;}).concat(acc.map(function(e){return e.vlan;}))).filter(function(v){return v&&v!=='1';});
    var vl=vsort(uniq((trunks.length?comp.vlans:[]).filter(function(v){return v!=='1';}).concat(own)));
    var NAT=(comp.sw.filter(function(x){return x.cfg.dtag;}).map(function(x){return String(x.cfg.nativeVlan||'').trim();}).filter(function(v){return /^\d+$/.test(v);})[0])||'999';
    var UNU=/^\d+$/.test(String(cfg.unusedVlan||'').trim())?String(cfg.unusedVlan).trim():(comp.dtag?(NAT==='100'?'101':'100'):'999');
    var natInUse=comp.dtag&&comp.vlans.indexOf(NAT)>=0;
    var allowed=vsort(uniq(comp.vlans.concat(comp.dtag?[NAT]:[])));
    if(natInUse&&!C.natWarned){ C.natWarned=1; C.warn('Double tagging: the native VLAN '+NAT+' is a VLAN in use (it has PC ports or a gateway). The defence needs a native VLAN that no port uses, otherwise the attack still works. Pick an unused number (e.g. 999) in the switch\'s Native VLAN box. If the paper itself says '+NAT+', point this out to the examiner.',d.name); }
    K.role=isL3?'L3 distribution switch':(transit?'plain L2 switch on a shared segment':(rs.length?'access switch':'L2 switch'));
    A(K,'enable'); A(K,'configure terminal'); A(K,'hostname '+d.name);
    if(routes3) A(K,'ip routing');
    if(relayTrust[d.id]) A(K,'ip dhcp relay information trust-all','The access switch keeps option 82 (the paper asks for it), so this relay must trust DHCP messages that carry it (Lab 1.5 notes)');
    var stp=(C.red&&trunks.length>0)||anyD('bpdu');
    if(stp) A(K,'spanning-tree mode rapid-pvst');
    var VN={}; String(S.vlanNames||'').replace(/(\d{1,4})\s*[=:]?\s*([A-Za-z][\w-]*)/g,function(_,n,nm){ VN[n]=nm; return _; });
    vl.forEach(function(v){ A(K,'vlan '+v); A(K,' name '+(VN[v]||('VLAN'+v)),VN[v]?'VLAN '+v+' is named '+VN[v]+' as the paper asks (Names and secrets)':null,true); A(K,' exit'); });
    if(comp.dtag&&!natInUse){ A(K,'vlan '+NAT,!cfg.dtag?'Double tagging defence: the unused native VLAN '+NAT+' must exist on every switch of the trunk':null); A(K,' name NATIVE-UNUSED'); A(K,' exit'); }
    if(cfg.unusedShut&&!(comp.dtag&&UNU===NAT)){ A(K,'vlan '+UNU,(comp.dtag&&!/^\d+$/.test(String(cfg.unusedVlan||'').trim()))?'Unused ports go into their own VLAN '+UNU+': the native VLAN '+NAT+' must not be given to any access port':null); A(K,' name UNUSED'); A(K,' exit'); }
    if(comp.dtag) A(K,'vlan dot1q tag native',!cfg.dtag?'Double tagging defence is ticked on another switch of this trunk group; it must match on both ends':null);
    var l3s=comp.sw.filter(function(x){return x.type==='l3sw';}).sort(nameSort), pvl=allowed.filter(function(v){return v!==NAT&&v!=='1';});
    var rootAuto=isL3&&C.red&&trunks.length&&pvl.length, rootV=pvl.length?pvl:['1'];
    var prio=String(cfg.stpPrio||'').trim(); if(prio&&(!/^\d+$/.test(prio)||+prio%4096!==0||+prio>61440)){ C.warn(d.name+': STP priority "'+prio+'" must be a multiple of 4096 from 0 to 61440 (e.g. 4096, 8192, 24576). It is left out.',d.name); prio=''; }
    if(prio) A(K,'spanning-tree vlan '+(pvl.length?pvl:['1']).join(',')+' priority '+prio,'The paper gives a bridge priority number: lower wins the root election (root primary would pick 24576 or less by itself)');
    else if(cfg.stpRoot) A(K,'spanning-tree vlan '+rootV.join(',')+' root primary');
    else if(rootAuto) A(K,'spanning-tree vlan '+pvl.join(',')+' root '+(l3s[0]===d?'primary':'secondary'));
    else if(cfg.rootGuard&&!comp.sw.some(function(x){return x.cfg.stpRoot;})) A(K,'spanning-tree vlan '+rootV.join(',')+' root primary','Root guard blocks a port that hears a better root. This switch must therefore be the root itself, or its own downlinks would be blocked');
    var hsrpSegs=C.segs.filter(function(s){return s.hsrp&&s.members.some(function(m){return m.d===d&&m.kind==='svi';});});
    var active=function(s){ var sv=s.members.filter(function(m){return m.kind==='svi';}).sort(function(a,b){return nameSort(a.d,b.d);}); return sv[0]&&sv[0].d===d; };
    var trackOn=isL3&&st.opts.track&&hsrpSegs.some(active), up=null;
    if(trackOn){ var rr=C.rt[d.id]; up=(rr&&rr.def&&rr.def.my&&rr.def.my.kind==='routed')?rr.def.my.port:(routed[0]?routed[0].port:null); if(up){ A(K,'track 1 interface '+up+' line-protocol'); A(K,' exit'); } else trackOn=false; }
    /* uplink HSRP active switch: also track its PC VLAN interfaces, so a pulled downlink moves the uplink address too (rack 1D test, 29 Nov) */
    var svTrack=[]; if(isL3&&st.opts.track){ var upSeg=null; routed.forEach(function(e){ var s0=C.segOf[d.id+'|'+e.port]; if(s0&&s0.shsrp&&s0.shsrp.act.key===d.id+'|'+e.port) upSeg=s0; });
      if(upSeg) hsrpSegs.filter(active).filter(function(s1){ /* only VLANs whose SVI can really go down: not carried on a trunk to the other L3 switch */ return !C.CE.some(function(p){ var me=p[0].d===d?p[0]:(p[1].d===d?p[1]:null), ot=me===p[0]?p[1]:p[0]; return me&&ot.d.type==='l3sw'&&me.role==='trunk'&&ot.role==='trunk'; }); }).forEach(function(s1,i){ var n=i+2; A(K,'track '+n+' interface Vlan'+s1.vlan+' line-protocol','If a cable to the access switch is pulled, this switch loses VLAN '+s1.vlan+'. Tracking it lowers this switch\'s uplink priority so the other L3 switch takes over the uplink address and the replies follow.'); A(K,' exit'); svTrack.push(n); }); }
    if(snoopV.length){ var sw=(anyD('dai')||anyD('ipsg')||anyD('ipsgm'))&&!(anyD('starv')||anyD('rogue'))?'DAI and IP Source Guard check packets against the DHCP snooping table, so snooping must be on for the same VLAN':null;
      A(K,'ip dhcp snooping',sw); A(K,'ip dhcp snooping vlan '+snoopV.join(','),sw,true); if(cfg.opt82!=='relay') A(K,'no ip dhcp snooping information option','Stops option 82 being added, which would make the DHCP relay drop the requests'); else C.note(d.name,'(option 82 kept)','The paper wants option 82 kept on this switch: the relay trusts it instead (ip dhcp relay information trust-all on the gateway)'); if(cfg.snoopMac) A(K,'ip dhcp snooping verify mac-address'); K.ver.push('show ip dhcp snooping','show ip dhcp snooping binding'); }
    if(daiV.length){ A(K,'ip arp inspection vlan '+daiV.join(',')); K.ver.push('show ip arp inspection vlan '+daiV.join(',')); }
    var sh=(cfg.staticHosts||[]).filter(function(h){return ip2n(h.ip)!==null&&String(h.mac||'').trim();});
    var shD=sh.filter(function(h){return daiV.indexOf(String(h.vlan))>=0;});
    sh.forEach(function(h){ Object.keys(st.vlans||{}).forEach(function(v){ var g=String((st.vlans[v]||{}).gw||'').trim(); if(g&&g===String(h.ip).trim()) C.warn('Static host '+h.ip+' is the gateway of VLAN '+v+'. Type the PC\'s own address here (e.g. PC-A), not its gateway, or the switch will drop the PC\'s ARP.',d.name); }); });
    if(shD.length){ A(K,'arp access-list STATIC-HOSTS'); shD.forEach(function(h){ A(K,' permit ip host '+h.ip+' mac host '+h.mac); }); A(K,' exit'); uniq(shD.map(function(h){return String(h.vlan);})).forEach(function(v){ A(K,'ip arp inspection filter STATIC-HOSTS vlan '+v); }); }
    sh.forEach(function(h){ var rg=h.port?rangeOfPort(rs,expandPort(h.port)):null; if(rg&&(rg.r.d.ipsg||rg.r.d.ipsgm)) A(K,'ip source binding '+h.mac+' vlan '+rg.vlan+' '+h.ip+' interface '+expandPort(h.port)); });
    var err=String(cfg.errSec||'').trim();
    if(err){ var n0=K.L.length; if((anyD('mac')||anyD('ipsgm'))&&(cfg.psViol||'shutdown')==='shutdown') A(K,'errdisable recovery cause psecure-violation'); if(anyD('bpdu')) A(K,'errdisable recovery cause bpduguard'); if(anyD('starv')) A(K,'errdisable recovery cause dhcp-rate-limit'); if(anyD('dai')&&String(cfg.daiRate||'').trim()) A(K,'errdisable recovery cause arp-inspection');
      if(K.L.length>n0) A(K,'errdisable recovery interval '+err); else C.warn(anyD('dai')?'No recovery line was written. DAI only shuts a port when a PC sends more than 15 ARP packets a second (an ARP flood); forged ARP replies are just dropped. To cover that case too, type 15 in "DAI rate" on this switch: the tool then adds errdisable recovery cause arp-inspection and the interval.':'Errdisable recovery is set but no defence that shuts a port is ticked.',d.name); K.ver.push('show interfaces status err-disabled'); }
    if(t3) t3.pre.forEach(function(l){A(K,l);});
    // routed ports (L3 switch)
    routed.forEach(function(e){ var x=ipS(d.id+'|'+e.port), s=C.segOf[d.id+'|'+e.port]; A(K,'interface '+e.port); A(K,' no switchport');
      t3merge(K,t3,e.port,[],x?' ip address '+x.ip+' '+x.mask:null).forEach(function(l){A(K,l);});
      if(s&&s.shsrp&&(s.shsrp.act.key===d.id+'|'+e.port||s.shsrp.sby.key===d.id+'|'+e.port)){ var w='Must still work when one L3 switch is down. The router and firewall send to one virtual address ('+s.shsrp.virt+', the last usable address) that whichever switch is alive answers. With one route per switch, replies can go to the dead one. To turn it off: right-click the L3 switch, Uplink HSRP = Off'; A(K,' standby version 2',w,true); A(K,' standby 1 ip '+s.shsrp.virt,w); if(s.shsrp.act.key===d.id+'|'+e.port) A(K,' standby 1 priority '+HP,w,true); A(K,' standby 1 preempt',w,true); if(s.shsrp.act.key===d.id+'|'+e.port) svTrack.forEach(function(n){ A(K,' standby 1 track '+n+' decrement 20','Uplink HSRP follows the PC VLANs: see the track lines above.'); }); }
      if(t3&&t3.ifs[e.port]) t3.ifs[e.port].lines.forEach(function(l){A(K,l);});
      A(K,' no shutdown'); A(K,' exit'); });
    // trunks, grouped
    var groups=[], gmap={}, pos={};
    function grp(key,port,lines){ if(!gmap[key]){ gmap[key]={ports:[],lines:lines}; groups.push(gmap[key]); } gmap[key].ports.push(port); }
    trunks.forEach(function(e){ var a=[]; if(pt&&isL3) a.push({s:' switchport trunk encapsulation dot1q   !PT'}); a.push({s:' switchport mode trunk'}); if(allowed.length) a.push({s:' switchport trunk allowed vlan '+allowed.join(',')});
      if(comp.dtp&&anyD('dtp')) a.push({s:' switchport nonegotiate'});
      if(comp.dtag) a.push({s:' switchport trunk native vlan '+NAT,why:cfg.dtag?null:'Double tagging defence: the native VLAN must be the unused VLAN '+NAT+' on both ends of every trunk'});
      if(cfg.rootGuard&&e.o.d.type==='l2sw') a.push({s:' spanning-tree guard root'});
      if(snoopV.length) a.push({s:' ip dhcp snooping trust',why:'Uplinks must be trusted or DHCP offers are dropped and no PC gets an address'});
      if(daiV.length) a.push({s:' ip arp inspection trust',why:'Uplinks must be trusted or ARP replies from the gateway are dropped'});
      if(e.po){ /* member ports carry only the trunk settings and the channel-group; everything else (trust, root guard) goes on the Port-channel */
        var sw=a.filter(function(x){ return /^ switchport /.test(x.s); }), mem=sw.concat([{s:' channel-group '+e.po.n+' mode '+e.po.mode,why:'EtherChannel '+e.po.n+' to '+e.o.d.name+': '+(e.po.mode==='on'?'fixed mode, no negotiation':(e.po.mode==='active'||e.po.mode==='passive'?'LACP':'PAgP')+', this end '+e.po.mode)},{s:' no shutdown'},{s:' exit'}]);
        grp('M'+e.po.n+mem.map(function(x){return x.s;}).join('|'),e.port,mem); if(!pos[e.po.n]) pos[e.po.n]=a.concat([{s:' exit'}]); return; }
      a.push({s:' no shutdown'},{s:' exit'}); grp('T'+a.map(function(x){return x.s;}).join('|'),e.port,a); });
    // access ports to routers / firewall / L3 switch routed ports (shared segment), and hosts outside any range
    acc.forEach(function(e){ if(e.rg) return; var host=isHost(e.o.d), a=[{s:' switchport mode access'},{s:' switchport access vlan '+e.vlan}]; if(host) a.push({s:' spanning-tree portfast'});
      var trustIt=!host||(e.o.d.cfg.roles&&e.o.d.cfg.roles.dhcp);
      if(trustIt&&snoopV.indexOf(e.vlan)>=0) a.push({s:' ip dhcp snooping trust',why:'The port towards the DHCP server / gateway must be trusted'}); if(!host&&daiV.indexOf(e.vlan)>=0) a.push({s:' ip arp inspection trust',why:'The port towards the gateway must be trusted'});
      a.push({s:' no shutdown'},{s:' exit'}); grp('A'+a.map(function(x){return x.s;}).join('|'),e.port,a); });
    groups.forEach(function(g){ A(K,ifaceCmdPorts(g.ports)); g.lines.forEach(function(x){ A(K,x.s,x.why); }); });
    Object.keys(pos).sort(function(x,y){return +x-+y;}).forEach(function(n){ A(K,'interface Port-channel'+n,'The bundle itself. Settings typed here apply to every cable in it'); pos[n].forEach(function(x){ A(K,x.s,x.why); }); K.ver.push('show etherchannel summary'); });
    // PC ranges
    rs.forEach(function(x){ var q=x.r.d; A(K,ifaceCmd(x.pr.parts)); A(K,' switchport mode access'); A(K,' switchport access vlan '+x.vlan); A(K,' spanning-tree portfast');
      if(q.dtp) A(K,' switchport nonegotiate'); if(q.bpdu) A(K,' spanning-tree bpduguard enable');
      if(q.mac||q.ipsgm) A(K,' switchport port-security',(q.ipsgm&&!q.mac)?'IP + MAC spoofing: IP Source Guard can only check MAC addresses when port security is on':null);
      if(q.mac){ if(/^\d+$/.test(String(cfg.psMax||'').trim())) A(K,' switchport port-security maximum '+String(cfg.psMax).trim()); A(K,' switchport port-security violation '+(cfg.psViol||'shutdown')); if(cfg.psSticky) A(K,' switchport port-security mac-address sticky'); }
      else if(q.ipsgm){ if(/^\d+$/.test(String(cfg.psMax||'').trim())&&String(cfg.psMax).trim()!=='1') A(K,' switchport port-security maximum '+String(cfg.psMax).trim()); if(cfg.psViol&&cfg.psViol!=='shutdown') A(K,' switchport port-security violation '+cfg.psViol,'IP + MAC spoofing: the paper wants the port kept up, so a violation only drops (and logs, with restrict)'); }
      if(q.starv) A(K,' ip dhcp snooping limit rate '+(cfg.starvRate||'10'));
      if(q.dai&&String(cfg.daiRate||'').trim()) A(K,' ip arp inspection limit rate '+cfg.daiRate);
      if(q.ipsgm) A(K,' ip verify source mac-check'); else if(q.ipsg) A(K,' ip verify source');
      A(K,' no shutdown'); A(K,' exit');
      if(q.ipsg||q.ipsgm) K.ver.push('show ip verify source'); if(q.mac||q.ipsgm) K.ver.push('show port-security interface '+x.pr.ports[0]); if(q.bpdu) K.ver.push('show spanning-tree interface '+x.pr.ports[0]+' detail'); });
    acc.forEach(function(e){ if(!e.rg||!isHost(e.o.d)) return; var q=e.rg.r.d; if(!(q.dai||q.ipsg||q.ipsgm)) return; var hs=C.segOf[e.o.d.id+'|'+e.o.port]; if(!hs||C.hostMode(e.o.d,hs)!=='static') return;
      var hip=C.devIp(e.o.d), listed=(cfg.staticHosts||[]).some(function(h){ return (h.port&&expandPort(h.port)===e.port)||(hip&&h.ip===hip); }); if(!listed) C.warn(e.o.d.name+' has a static IP on '+shortPort(e.port)+', where '+(q.dai?'ARP poisoning defence (DAI)':'IP Source Guard')+' is ticked. It is not in the DHCP snooping table, so the switch will block it. Right-click '+d.name+' → Switch-wide options → add it under "Hosts with a static IP" (IP, MAC, VLAN, port).',d.name); });
    // ports inside a range that go to a server / router and need trust
    acc.forEach(function(e){ if(!e.rg) return; var host=isHost(e.o.d), need=(host&&e.o.d.cfg.roles&&e.o.d.cfg.roles.dhcp)||!host; if(!need) return; var a=[]; if(snoopV.indexOf(e.vlan)>=0) a.push(' ip dhcp snooping trust'); if(!host&&daiV.indexOf(e.vlan)>=0) a.push(' ip arp inspection trust'); if(!a.length) return;
      A(K,'interface '+e.port); a.forEach(function(l){ A(K,l,e.o.d.name+' is plugged into this port, so it must be trusted'); }); A(K,' exit'); });
    if(cfg.unusedShut){ var model=MODELS[pt?'pt':'real'][d.type], usedP={}; ends.forEach(function(e){usedP[e.port]=1;}); rs.forEach(function(x){ x.pr.ports.forEach(function(p){usedP[p]=1;}); });
      var un=(model.main||model.ports).filter(function(p){return !usedP[p];}); if(un.length){ A(K,ifaceCmd(compress(un))); A(K,' switchport mode access'); A(K,' switchport access vlan '+UNU); A(K,' shutdown'); A(K,' exit'); } }
    // SVIs (L3 switch)
    if(isL3) memOf(d,['svi']).sort(function(a,b){return (+a.port.replace('Vlan',''))-(+b.port.replace('Vlan',''));}).forEach(function(m){ var x=ipS(m.key), s=m.seg, v=m.port.replace('Vlan',''); A(K,'interface '+m.port); if(x) A(K,' ip address '+x.ip+' '+x.mask);
      var h=C.dhcp.helper[m.key]; if(h) A(K,' ip helper-address '+h.ip,h.why);
      if(s.hsrp){ A(K,' standby version 2',+v>255?'HSRP version 1 only has groups 0 to 255':'As in ICT1013 Lab 6d: HSRP version 2 on every HSRP interface (same version on both L3 switches)'); A(K,' standby '+v+' ip '+s.virt); if(active(s)) A(K,' standby '+v+' priority '+HP); A(K,' standby '+v+' preempt'); if(trackOn&&active(s)) A(K,' standby '+v+' track 1 decrement '+HDEC+''); }
      A(K,' no shutdown'); A(K,' exit'); });
    // management SVI (L2 switch)
    if(!isL3){ var mm=memOf(d,['mgmt'])[0]; if(mm){ var mx=ipS(mm.key); if(mx){ A(K,'interface '+mm.port); A(K,' ip address '+mx.ip+' '+mx.mask); A(K,' no shutdown'); A(K,' exit'); if(mm.seg.gw){ A(K,'ip default-gateway '+mm.seg.gw); A(K,'ip route 0.0.0.0 0.0.0.0 '+mm.seg.gw,'ip default-gateway is ignored when the switch has IP routing on; this route covers that case and is harmless otherwise',true); } } else C.warn('Management VLAN '+d.cfg.mgmtVlan+': type the management IP as IP/prefix.',d.name); } }
    t3rest(K,t3);
    if(String(cfg.spanSrc||'').trim()&&String(cfg.spanDst||'').trim()){ A(K,'monitor session 1 source interface '+expandPort(cfg.spanSrc)); A(K,'monitor session 1 destination interface '+expandPort(cfg.spanDst)); K.ver.push('show monitor session 1'); }
    if(isL3){ dhcpPools(K,d); routes(K,d); }
    if(t3){ t3.post.forEach(function(l){A(K,l);}); K.part2=t3.part2; K.ver=K.ver.concat(t3.ver); if(t3.any&&!isL3&&!memOf(d,['mgmt']).length&&t3.flows.length) C.warn(d.name+' has no IP address. Give it a management VLAN and IP (right-click it) so it can reach the server.',d.name); }
    timeWin(K,d); noNet(K,d); acls(K,d); extraLines(K,d); A(K,'end'); if(st.opts.save) A(K,'copy running-config startup-config');
    if(trunks.length) K.ver.unshift('show interfaces trunk'); if(stp) K.ver.push('show spanning-tree vlan '+(pvl[0]||own[0]||'1')); if(hsrpSegs.length) K.ver.push('show standby brief'); if(routes3) K.ver.unshift('show ip interface brief'); if(rs.length||vl.length) K.ver.unshift('show vlan brief');
    if(transit){ K.ver.push('show interfaces status'); }
    K.ver=uniq(K.ver); return K; }
  function rangeOfPort(rs,port){ for(var i=0;i<rs.length;i++) if(rs[i].set[port]) return rs[i]; return null; }

  /* ---- routers ---- */
  function genRouter(d){ var K=Cfg(d), cfg=d.cfg, t3=T3[d.id], isEdge=C.edges.indexOf(d)>=0, mem=memOf(d,['l3']), A0=C.A;
    mem.sort(function(a,b){ return ((a.seg.kind==='wan'?0:1)-(b.seg.kind==='wan'?0:1))||portSort(a.port,b.port); });
    K.role=isEdge?'edge router (ISP link, NAT)':(cfg.dhcpServer?'internal router, DHCP server':'internal router');
    A(K,'enable'); A(K,'configure terminal'); A(K,'hostname '+d.name);
    if(!C.pt&&mem.some(function(m){return m.port==='GigabitEthernet0/1/1';})) C.warn(d.name+' G0/1/1 is cabled. On the SSNL lab routers G0/1/1 is the lab management port: move this cable to G0/0/1 on the canvas (and on the rack) unless the examiner says otherwise.',d.name);
    if(relayTrust[d.id]) A(K,'ip dhcp relay information trust-all','The access switch keeps option 82 (the paper asks for it), so this router must trust DHCP messages that carry it (Lab 1.5 notes)');
    var poolOk=!!(A0.pub&&A0.pool1&&A0.pool2)&&!cfg.patIf, pubNet=A0.pub, statUsed={};
    var inPubN=function(n){ return pubNet&&n!==null&&n>=pubNet.netn&&n<=pubNet.bcn; };
    /* inside subnets that already use public addresses (e.g. PC-C on a public /30): kept out of NAT and out of the pool */
    var pubSegs=(isEdge&&pubNet&&!cfg.noNat)?insideSegs.filter(function(s){ return s.net&&inPubN(s.net.netn); }):[];
    var pool1=A0.pool1, pool2=A0.pool2; if(pubSegs.length&&poolOk){ var a1=ip2n(A0.pool1), a2=ip2n(A0.pool2), bad=function(n){ return pubSegs.some(function(s){ return n>=s.net.netn&&n<=s.net.bcn; }); }, best=null, cur=null;
      var scan=(a1!==null&&a2!==null&&a2>=a1&&a2-a1<=1024); if(!scan&&a1!==null&&a2!==null) best=[a1,a2]; /* a huge or odd typed pool is left as typed, never walked address by address */
      for(var n=a1;scan&&n<=a2;n++){ if(bad(n)){ cur=null; continue; } if(!cur) cur=[n,n]; else cur[1]=n; if(!best||cur[1]-cur[0]>best[1]-best[0]) best=cur.slice(); }
      if(best){ pool1=n2ip(best[0]); pool2=n2ip(best[1]); C.note(d.name,'ip nat pool PUBLIC '+pool1+' '+pool2,'The rest of the public block is used inside ('+pubSegs.map(function(s){return s.net.key;}).join(', ')+'), so the pool stops before it'); } else { poolOk=false; C.warn(d.name+': the whole NAT pool overlaps inside public subnets '+pubSegs.map(function(s){return s.net.key;}).join(', ')+'. Set the pool by hand in the Appendix A box.',d.name); } }
    if(isEdge&&poolOk){ var p1=ip2n(A0.pool1), p2=ip2n(A0.pool2), sn=ip2n(A0.stat); if(sn!==null&&p1!==null&&p2!==null&&sn>=p1&&sn<=p2&&pubWebs.length) C.warn('The web server\'s public address '+A0.stat+' is inside the NAT pool '+A0.pool1+' – '+A0.pool2+'. Keep it outside: end the pool one address earlier, or pick another static address (Appendix A box).',d.name); if(pubNet&&p2!==null&&(p2>=pubNet.bcn||p1<=pubNet.netn)) C.warn('The NAT pool '+A0.pool1+' – '+A0.pool2+' includes the network or broadcast address of '+pubNet.key+'. Usable: '+pubNet.first+' – '+pubNet.last+'.',d.name); }
    var asl=[];
    if(cfg.antiSpoof){ var inM=mem.filter(function(m){ return m.seg.kind!=='wan'&&!vrfPort(d,m.port); });
      inM.forEach(function(m,i){ var segs=insideSegs.filter(function(s){ if(s===m.seg) return true; if(s.rm.some(function(x){return x.d===d;})) return false; var l=C.lookup(d.id,ip2n(s.net.first)); return !!(l&&l.my&&l.my.key===m.key&&!l.isp); });
        asl.push({name:inM.length>1?'ANTI-SPOOF-'+(i+1):'ANTI-SPOOF',m:m,segs:segs}); });
      asl.forEach(function(a){ A(K,'ip access-list extended '+a.name); var n=10; if(a.m.seg.dhcp&&a.m.seg.kind==='vlan'||(a.m.seg.hosts||[]).some(function(h){ return C.hostMode(h.d,a.m.seg)==='dhcp'; })){ A(K,' 5 permit udp any eq bootpc any eq bootps','DHCP requests come from 0.0.0.0, so they must be permitted before the anti-spoofing rules'); }
        a.segs.forEach(function(s){ A(K,' '+n+' permit ip '+s.net.net+' '+s.net.wc+' any'); n+=10; }); A(K,' '+Math.max(100,n)+' deny ip any any log'); A(K,' exit'); });
      if(asl.length>1) C.note(K.name,'ANTI-SPOOF-1 … '+asl.length,'One list per inside interface: each port only accepts the subnets that really sit behind it, so one inside subnet cannot spoof another'); if(asl.length) K.ver.push('show access-lists'); }
    var bogon=[' 5 permit ip host '+(A0.isp||'<ISP_IP>')+' any',' 10 deny ip host 0.0.0.0 any',' 15 deny ip 127.0.0.0 0.255.255.255 any',' 20 deny ip 192.0.2.0 0.0.0.255 any',' 25 deny ip 224.0.0.0 31.255.255.255 any',' 30 deny ip 10.0.0.0 0.255.255.255 any',' 35 deny ip 172.16.0.0 0.15.255.255 any',' 40 deny ip 192.168.0.0 0.0.255.255 any'].concat(pubNet?[' 50 deny ip '+pubNet.net+' '+pubNet.wc+' any']:[]);
    var atkPorts=(cfg.edgeIn&&!isEdge)?mem.filter(function(m){ return m.seg.members.some(function(x){return x.d.type==='attacker';}); }):[];
    if(cfg.edgeIn&&!isEdge){ if(!atkPorts.length) C.warn('Ping sweep / port scan defence on '+d.name+': it has no ISP link. Cable an Attacker to the port the scans come from, and the ACL is applied there.',d.name);
      else { A(K,'ip access-list extended EDGE-IN'); webs.filter(function(w){return w.ip;}).forEach(function(w){ A(K,' permit tcp any host '+w.ip+' eq www'); });
        insideSegs.filter(function(s){ return atkPorts.every(function(m){return m.seg!==s;})&&(s.rm.some(function(x){return x.d===d;})||C.firstHops(d.id,uniq(s.rm.map(function(x){return x.d.id;}))).length); }).forEach(function(s){ A(K,' permit tcp any '+s.net.net+' '+s.net.wc+' established'); });
        A(K,' deny ip any any'); A(K,' exit'); K.ver.push('show access-lists'); } }
    var wanM=mem.filter(function(m){return m.seg.kind==='wan';})[0], wanIp=wanM?ipS(wanM.key):null, tgt=(cfg.patIf&&wanIp)?('host '+wanIp.ip):(pubNet?pubNet.net+' '+pubNet.wc:null);
    if(cfg.edgeIn&&isEdge){ A(K,'ip access-list extended EDGE-IN'); if(cfg.bogonIn) bogon.forEach(function(l){A(K,l);});
      uniq(pubWebs.map(function(w){return C.webOut(w);}).filter(Boolean)).forEach(function(wa){ A(K,' permit tcp any host '+wa+' eq www'); }); if(tgt){ A(K,' permit tcp any '+tgt+' established'); A(K,' permit udp any eq domain '+tgt); A(K,' permit icmp any '+tgt+' echo-reply'); }
      if(t3) t3.flows.forEach(function(f){ var l=C.lookup(d.id,ip2n(f.toIp)); if(l&&(l.isp||(l.connected&&l.seg.kind==='wan'))) A(K,' permit '+f.proto+' host '+f.toIp+' eq '+f.port+' any','EDGE-IN would drop the '+f.what+' replies from '+f.toIp+', so they are permitted'); });
      A(K,' deny ip any any'); A(K,' exit'); K.ver.push('show access-lists'); if(!tgt) C.warn('EDGE-IN needs the public address block from Appendix A.',d.name); }
    else if(cfg.bogonIn&&isEdge){ A(K,'ip access-list extended EDGE-ANTISPOOF'); bogon.forEach(function(l){A(K,l);}); A(K,' 60 permit ip any any'); A(K,' exit'); K.ver.push('show access-lists'); }
    if(t3) t3.pre.forEach(function(l){A(K,l);});
    Object.keys(C.roas||{}).forEach(function(k){ var ro=C.roas[k]; if(ro.r!==d) return; A(K,'interface '+ro.port,'Router-on-a-stick: this port carries VLAN '+ro.vl.join(', ')+' to '+ro.sw.name+' on subinterfaces. The physical port has no address, but it must be up'); A(K,' no ip address'); A(K,' no shutdown'); A(K,' exit'); });
    mem.forEach(function(m){ var x=ipS(m.key), wan=m.seg.kind==='wan'; A(K,'interface '+m.port); if(m.sub) A(K,' encapsulation dot1Q '+m.sub.vlan,'The subinterface answers for VLAN '+m.sub.vlan+'. This line must come before the IP address');
      t3merge(K,t3,m.port,[],x?' ip address '+x.ip+' '+x.mask:null).forEach(function(l){A(K,l);});
      if(isEdge&&!cfg.noNat&&!vrfPort(d,m.port)) A(K,wan?' ip nat outside':' ip nat inside');
      if(vrfPort(d,m.port)){}
      else if(wan){ if(cfg.edgeIn&&isEdge){ A(K,' ip access-group EDGE-IN in'); A(K,' no ip unreachables'); } else if(cfg.bogonIn) A(K,' ip access-group EDGE-ANTISPOOF in'); }
      else { var mya=asl.filter(function(a){return a.m===m;})[0]; if(mya) A(K,' ip access-group '+mya.name+' in'); if(atkPorts.indexOf(m)>=0){ A(K,' ip access-group EDGE-IN in'); A(K,' no ip unreachables'); } if(cfg.smurf) A(K,' no ip directed-broadcast'); }
      var h=C.dhcp.helper[m.key]; if(h) A(K,' ip helper-address '+h.ip,h.why);
      if(t3&&t3.ifs[m.port]) t3.ifs[m.port].lines.forEach(function(l){A(K,l);});
      A(K,' no shutdown'); A(K,' exit'); });
    Object.keys(st.addr||{}).forEach(function(k){ var mm=/^(.+)\|(Loopback\d+)$/.exec(k); if(!mm||mm[1]!==d.id) return; var g=st.addr[k], n=ip2n(g.ip); if(n===null) return; var lp=(String(g.p||'').trim()===''?32:+g.p), mk0=mk(g.ip,lp); A(K,'interface '+mm[2],'A loopback from the table: a test address that is always up'); A(K,' ip address '+g.ip+' '+mk0.mask); A(K,' exit'); });
    t3rest(K,t3);
    dhcpPools(K,d);
    if(isEdge&&!cfg.noNat&&pubNet){ var inPub=[]; st.devices.forEach(function(x){ Object.keys(C.mem).forEach(function(k){ var mm=C.mem[k]; if(mm.d!==x) return; var ip=C.ip[k]&&C.ip[k].ip, n=ip?ip2n(ip):null; if(n!==null&&n>=pubNet.netn&&n<=pubNet.bcn&&mm.seg.kind!=='wan') inPub.push(x.name+' '+ip); }); }); if(inPub.length) C.warn(d.name+': inside addresses are in the public block ('+inPub.slice(0,3).join(', ')+'). Those subnets are left out of NAT-INSIDE and the pool, and are routed as they are. Tick "No NAT" only if the paper says "without the use of NAT".',d.name); }
    if(isEdge&&!cfg.noNat&&C.A.raw&&pubNet){ [['static NAT',C.A.stat],['pool start',C.A.pool1],['pool end',C.A.pool2]].forEach(function(x){ var n=ip2n(String(x[1]||'')); if(x[1]&&(n===null||n<=pubNet.netn||n>=pubNet.bcn)) C.warn(d.name+': the '+x[0]+' address '+x[1]+' is not a usable address of the public block '+pubNet.key+' ('+pubNet.first+' – '+pubNet.last+'). The ISP only routes that block to you, so it will not work. If the paper itself gives '+x[1]+', point this out to the examiner.',d.name); }); }
    if(isEdge&&cfg.patIf&&!cfg.noNat&&!C.pt) C.warn(d.name+': PAT on the ISP interface address is accepted, but on the SSNL racks the ISP only carries the public block to the Internet (seen on rack 1D, 30 Nov). Inside hosts then reach the ISP but not 8.8.8.8. Use it only if the paper asks for it; otherwise leave it unticked so the public pool is used.',d.name);
    if(isEdge&&cfg.noNat&&pubNet) pubWebs.forEach(function(w){ if(!inPubN(ip2n(w.ip))) C.warn(d.name+' has No NAT ticked, but the web server '+w.d.name+' ('+w.ip+') has a private address, so nobody outside can reach it. Give it an address from the public block '+pubNet.key+': type '+pubNet.last+'/'+pubNet.p+' in its address box (the firewall or router port in front of it then takes '+pubNet.first+').',d.name); });
    if(isEdge&&cfg.noNat) C.note(K.name,'no ip nat lines','"No NAT" is ticked: inside hosts use public addresses, routed by '+K.name+' (the ISP routes the public block to it)');
    if(isEdge&&!cfg.noNat){ var wm=mem.filter(function(m){return m.seg.kind==='wan';})[0];
      var ins=insideFor(d); if(ins.length){ A(K,'ip access-list standard NAT-INSIDE'); ins.filter(function(s){ return pubSegs.indexOf(s)<0; }).forEach(function(s){ A(K,' permit '+s.net.net+' '+s.net.wc); }); A(K,' exit');
        if(poolOk){ C.poolOut={p1:pool1,p2:pool2}; A(K,'ip nat pool PUBLIC '+pool1+' '+pool2+' netmask '+(pubNet?pubNet.mask:'255.255.255.248')); A(K,'ip nat inside source list NAT-INSIDE pool PUBLIC'+(cfg.natNoOverload?'':' overload'),cfg.natNoOverload?'No overload: each inside host takes a whole public address (the paper asks for one host per address). Only as many hosts as the pool has addresses get out at the same time':null); }
        else if(wm){ A(K,'ip nat inside source list NAT-INSIDE interface '+wm.port+' overload'); C.patIfOut=K.name;
          if(!cfg.patIf&&!C.pt) C.warn(d.name+': no public address block is known, so NAT falls back to PAT on '+shortPort(wm.port)+'. On the SSNL racks that reaches the ISP but not 8.8.8.8 (the ISP only carries the public block). Set the rack in step 3 (Appendix A) or type the public block, so the public pool is used.',d.name); }
        C.note(K.name,'NAT-INSIDE + PUBLIC pool (overload)','Inside hosts reach the Internet through '+K.name+'. Every inside subnet is in NAT-INSIDE; the pool is the Appendix A public block'); }
      pubWebs.filter(function(w){ return !inPubN(ip2n(w.ip)); }).forEach(function(w,i){ if(i===0&&A0.stat) A(K,'ip nat inside source static '+w.ip+' '+A0.stat,'Outside users reach the web server '+w.d.name+' at the public address '+A0.stat+' (the address outside the pool)'); else C.warn('Only one public static address is known. Add the static NAT for '+w.d.name+' by hand.',d.name); });
      K.ver.push('show ip nat translations'); }
    routes(K,d);
    if(t3){ t3.post.forEach(function(l){A(K,l);}); K.part2=t3.part2; K.ver=K.ver.concat(t3.ver); }
    timeWin(K,d); noNet(K,d); acls(K,d); extraLines(K,d); A(K,'end'); if(st.opts.save) A(K,'copy running-config startup-config'); K.ver.unshift('show ip interface brief'); K.ver=uniq(K.ver); return K; }

  /* ---- firewall ---- */
  function genFw(F){ var K=Cfg(F), cfg=F.cfg, zl=C.zlist(F).slice(), x=FX[F.id], r=C.rt[F.id], isEdge=C.edges.indexOf(F)>=0, A0=C.A; K.role='firewall';
    var co={outside:0,dmz:1,inside:2}; zl.sort(function(a,b){ return (co[a.cls]-co[b.cls])||portSort(a.port,b.port); });
    function zoneForIp(ip){ var l=C.lookup(F.id,ip2n(ip)); return l&&l.my?zk(F,l.my.key):null; }
    A(K,'enable'); A(K,'configure terminal'); A(K,'hostname '+F.name);
    if(!pt&&zl.some(function(z){return z.name==='inside';})) AA(K,['interface Vlan1',' no nameif',' no security-level',' no ip address',' exit'],'After a reset the FPR1010 keeps "nameif inside" on Vlan1. It must be cleared before a physical port can be named inside');
    var outElse=!pt&&zl.some(function(z){return z.name==='outside'&&z.port!=='Ethernet1/1';}), e11=zl.filter(function(z){return z.port==='Ethernet1/1';})[0];
    if(outElse&&e11){ zl=[e11].concat(zl.filter(function(z){return z!==e11;})); } /* Ethernet1/1 gets its new name first, which frees the name outside; an update block then never strips it (PY7 then PY8, Set 1) */
    if(outElse&&!e11) AA(K,['interface Ethernet1/1',' no nameif',' no security-level',' no ip address',' exit'],'After a reset the FPR1010 keeps "nameif outside" and a DHCP address on Ethernet1/1. This paper puts outside on another port, and a name can sit on one interface only, so the old one is cleared first');
    if(!pt) A(K,'clear configure nat','A factory-default FPR1010 has "nat (any,outside) dynamic interface". With it, outside users cannot reach a server behind the firewall. This clears it; it does nothing if the rule is not there');
    zl.forEach(function(z){ var ip=ipS(z.m.key); A(K,'interface '+z.port); if(!pt) A(K,' no switchport'); A(K,' nameif '+z.name); A(K,' security-level '+z.level); if(ip) A(K,' ip address '+ip.ip+' '+ip.mask); A(K,' no shutdown'); A(K,' exit'); });
    if(x.same) A(K,'same-security-traffic permit inter-interface',x.same.charAt(0).toUpperCase()+x.same.slice(1)+'. That is dropped unless this command is set'); else if(cfg.sameSec) A(K,'same-security-traffic permit inter-interface');
    var nr=0;
    if(r&&r.def){ var dz=zk(F,r.def.my.key); A(K,'route '+(dz?dz.name:'outside')+' 0.0.0.0 0.0.0.0 '+r.def.nh+met); nr++; }
    if(r) r.routes.forEach(function(q){ var z=zk(F,q.hops[0].my.key); A(K,'route '+(z?z.name:'inside')+' '+q.net.net+' '+q.net.mask+' '+q.nhs[0]+met); nr++; });
    if(nr) C.note(K.name,nr+' route'+(nr>1?'s':''),'A default route towards the Internet and one route to every inside subnet '+K.name+' is not connected to. Worked out from the cabling');
    if(isEdge){ var oz=zl.filter(function(z){return z.cls==='outside';})[0], kz={}, k=0; insideFor(F).forEach(function(s){ var z=zoneForIp(s.net.first); if(!z||!oz||z===oz) return; k++; var n=(kz[z.name]=(kz[z.name]||0)+1); AA(K,['object network '+(z.name.toUpperCase())+'-NET'+(n>1?'-'+n:''),' subnet '+s.net.net+' '+s.net.mask,' nat ('+z.name+','+oz.name+') dynamic interface',' exit'],k===1?K.name+' faces the ISP itself, so the NAT is written on the firewall':null); });
      pubWebs.forEach(function(w,i){ var z=zoneForIp(w.ip); if(!z||!oz||i>0||!A0.stat) return; AA(K,['object network WEB-SERVER',' host '+w.ip,' nat ('+z.name+','+oz.name+') static '+A0.stat,' exit'],'Outside users reach the web server at the public address '+A0.stat); }); }
    x.order.forEach(function(n){ var a=x.acl[n]; a.lines.forEach(function(l){ A(K,l.s,l.why); }); });
    if(pt&&!cfg.scan){ var oz2=zl.filter(function(z){return z.cls==='outside';})[0]; if(oz2){ if(!x.acl['OUTSIDE-IN']){ x.acl['OUTSIDE-IN']={zone:oz2,lines:[]}; x.order.push('OUTSIDE-IN'); } A(K,'access-list OUTSIDE-IN extended permit icmp any any   !PT'); } }
    x.order.forEach(function(n){ var a=x.acl[n]; A(K,'access-group '+n+' in interface '+a.zone.name); if(a.zone.cls!=='outside') C.warn(F.name+': the ACL '+n+' on zone '+a.zone.name+' replaces the default "higher to lower is allowed" rule for that zone. Traffic that '+a.zone.name+' starts towards lower zones now also needs a permit line.',F.name); });
    if(pt){ zl.forEach(function(z){ if(z.cls!=='dmz') return; var n=z.name.toUpperCase()+'-IN'; if(x.acl[n]) return; var web=z.web; (web?['access-list '+n+' extended permit tcp any eq www any   !PT']:['access-list '+n+' extended permit udp any eq 67 any   !PT','access-list '+n+' extended permit tcp any eq 49 any   !PT']).concat(['access-list '+n+' extended permit icmp any any   !PT','access-group '+n+' in interface '+z.name+'   !PT']).forEach(function(l){A(K,l);}); }); }
    var ozn=(zl.filter(function(z){return z.cls==='outside';})[0]||{name:'outside'}).name;
    if(cfg.scan){ A(K,'icmp deny any '+ozn); if(cfg.shun){ A(K,'threat-detection basic-threat'); A(K,'threat-detection scanning-threat shun'); A(K,'threat-detection scanning-threat shun duration 3600'); } }
    if((cfg.slow||cfg.syn)&&pt) C.warn('Packet Tracer\'s ASA has no connection limits, so the '+(cfg.syn?'SYN flood':'Slowloris')+' defence is left out in Packet Tracer mode. Switch Platform to Real rack to see those lines, and test them on the rack.',F.name);
    if((cfg.slow||cfg.syn)&&!pt){ var ws=webs.filter(function(w){return w.ip&&sameComp(w.d,F);}); if(!ws.length) C.warn((cfg.slow?'Slowloris':'SYN flood')+' defence needs the web server: tick the Web role on the server and give it an IP.',F.name);
      else { ws.forEach(function(w){ A(K,'access-list WEB-TRAFFIC extended permit tcp any host '+w.ip+' eq www'); if(cfg.https) A(K,'access-list WEB-TRAFFIC extended permit tcp any host '+w.ip+' eq https'); }); A(K,'class-map WEB-CLASS'); A(K,' match access-list WEB-TRAFFIC'); A(K,' exit'); A(K,'policy-map WEB-POLICY'); A(K,' class WEB-CLASS');
        function nv(v,dflt){ v=String(v==null?'':v).trim(); return /^\d+$/.test(v)?v:dflt; }
        if(cfg.syn) A(K,'  set connection embryonic-conn-max '+nv(cfg.synMax,'50')+' per-client-embryonic-max '+nv(cfg.synPer,'5')); if(cfg.slow) A(K,'  set connection conn-max '+nv(cfg.connMax,'100')+' per-client-max '+nv(cfg.connPer,'5')); if(cfg.idle) A(K,'  set connection timeout idle '+(/^\d+:\d\d:\d\d$/.test(String(cfg.idleT||'').trim())?String(cfg.idleT).trim():'0:05:00'));
        A(K,'  exit'); A(K,' exit'); A(K,'service-policy WEB-POLICY interface '+ozn); if(cfg.intercept) A(K,'threat-detection statistics tcp-intercept'); K.ver.push('show service-policy interface '+ozn); } }
    var icmp=(cfg.icmp===true||cfg.icmp==='on')||((cfg.icmp==='auto'||cfg.icmp==null)&&zl.length>=2);
    if(icmp){ var w2=(cfg.icmp==='auto'||cfg.icmp==null)?'Ping replies are dropped by the firewall unless ICMP is inspected. Untick it on '+F.name+' if pings through the firewall are not tested':null;
      if(pt){ A(K,'class-map inspection_default   !PT'); A(K,' match default-inspection-traffic   !PT'); A(K,' exit'); }
      A(K,'policy-map global_policy',w2); A(K,' class inspection_default',w2,true); A(K,'  inspect icmp',w2,true); A(K,'  exit',w2,true); if(!pt) A(K,' exit',w2,true); /* Packet Tracer leaves both levels with one exit */ if(pt) A(K,'service-policy global_policy global   !PT'); }
    var t3=t3asa(C,F,zoneForIp); t3.post.forEach(function(l){A(K,l);}); if(t3.any) C.note(K.name,'Topic 3 on the firewall','These lines use ASA syntax (Master Blocks T2, T8, T9-ASA, T10-B). It differs from the router syntax, so test it on the rack');
    noNet(K,F); acls(K,F); extraLines(K,F); A(K,'end'); if(st.opts.save) A(K,'write memory');
    K.ver=['show interface ip brief','show nameif','show route'].concat(x.order.length?['show access-list']:[],['show conn'],K.ver,t3.ver); K.ver=uniq(K.ver); return K; }

  /* ---- order + build ---- */
  var order=[];
  var l2=st.devices.filter(function(d){return d.type==='l2sw';}).sort(nameSort);
  l2.filter(function(d){return (C.ranges[d.id]||[]).length;}).forEach(function(d){order.push(d);}); l2.filter(function(d){return !(C.ranges[d.id]||[]).length;}).forEach(function(d){order.push(d);});
  st.devices.filter(function(d){return d.type==='l3sw';}).sort(nameSort).forEach(function(d){order.push(d);});
  st.devices.filter(function(d){return d.type==='router'&&C.edges.indexOf(d)<0;}).sort(nameSort).forEach(function(d){order.push(d);});
  st.devices.filter(function(d){return d.type==='fw';}).sort(nameSort).forEach(function(d){order.push(d);});
  st.devices.filter(function(d){return d.type==='router'&&C.edges.indexOf(d)>=0;}).sort(nameSort).forEach(function(d){order.push(d);});
  var configs=order.map(function(d){ return isSwitch(d)?genSwitch(d):d.type==='fw'?genFw(d):genRouter(d); });
  if(C.red&&st.opts.redundancy==='auto') C.note('Topology','Redundancy: rapid-pvst + STP root'+(C.hsrpPossible?' + HSRP':''),'Auto-detected: '+(C.hsrpPossible?'two L3 switches serve the same VLANs':'the switches form a loop')+'. Untick Redundancy on the L3 switch if the question does not ask for it');
  if(C.pt) C.warn('Packet Tracer mode: lines ending in !PT are PT-only. Never type them on the real rack.');
  Object.keys(S).forEach(function(k){ if(k!=='ntpKeyId'&&k!=='vlanNames'&&!(st.secretsSeen&&st.secretsSeen[k])&&S[k]===SECRETS[k]){ var used=configs.some(function(c){return c.L.some(function(l){return l.s.indexOf(S[k])>=0;})||c.part2.some(function(l){return l.indexOf(S[k])>=0;});}); if(used) C.assumedSecrets=(C.assumedSecrets||[]).concat([k]); } });
  if(C.assumedSecrets) C.warn('Assumed values still in the configs ('+C.assumedSecrets.map(function(k){return {user:'username',pass:'password',enable:'enable secret',tacKey:'TACACS+ key',radKey:'RADIUS key',domain:'domain name',ntpKey:'NTP key'}[k];}).join(', ')+'). Change them in "Names and secrets" if the paper gives its own.');
  C.FX=FX; C.webs=webs;
  return {configs:configs,order:order};
}

/* ================= CHECKS: path trace ================= */
function rlabel(parts){ return shortPort(partsText(parts)).replace(/GigabitEthernet/g,'G').replace(/FastEthernet/g,'Fa').replace(/ - /g,'-').replace(/ , /g,', '); }
function srcLabel(C,s){ if(s.kind==='vlan'){ var rg=s.ranges.map(function(x){ return C.D[x.dev].name+' '+rlabel(x.x.pr.parts); }); return 'PCs in VLAN '+s.vlan+(rg.length?' ('+rg.join(', ')+')':''); } return s.hosts.map(function(m){return m.d.name;}).join(', '); }
function checks(C){ var st=C.st, P=[];
  function zk(F,key){ return (C.zone[F.id]||{})[key]||null; }
  function hopText(tr,natDev){ return tr.hops.map(function(h){ var s=h.d.name; if(h.d.type==='fw'&&h.inM&&h.outM){ var zi=zk(h.d,h.inM.key), zo=zk(h.d,h.outM.key); if(zi&&zo&&zi!==zo) s+=' ('+zi.name+' → '+zo.name+')'; } if(natDev&&h.d===natDev) s+=(h.d.cfg&&h.d.cfg.noNat)?' (routed, no NAT)':' (NAT)'; return s; }).join(' → '); }
  function fwBlock(tr,allowLow){ for(var i=0;i<tr.hops.length;i++){ var h=tr.hops[i]; if(h.d.type!=='fw'||!h.inM||!h.outM) continue; var zi=zk(h.d,h.inM.key), zo=zk(h.d,h.outM.key); if(!zi||!zo||zi===zo) continue;
      if(zi.level<zo.level&&!allowLow) return h.d.name+' drops it: '+zi.name+' (level '+zi.level+') to '+zo.name+' (level '+zo.level+') needs an ACL'; if(zi.level===zo.level&&!C.FX[h.d.id].same) return h.d.name+' drops it: '+zi.name+' and '+zo.name+' have the same security level'; } return null; }
  var srcs=C.segs.filter(function(s){ return (s.kind==='vlan'&&(s.ranges.length||s.hosts.length))||(s.kind==='link'&&s.hosts.some(function(m){return m.d.type==='pc';})); });
  srcs.forEach(function(s){ var who=srcLabel(C,s);
    if(!s.net){ P.push({from:who,to:'gateway',ok:false,text:'no subnet yet: fill in the addressing grid'}); return; }
    var gm=s.rm.filter(function(m){ var x=C.ip[m.key]; return x&&x.ip; }).sort(function(a,b){return nameSort(a.d,b.d);});
    if(!gm.length){ P.push({from:who,to:'gateway',ok:false,text:'no routing device is on this subnet (no L3 switch SVI or router interface)'}); return; }
    P.push({from:who,to:'gateway '+s.gw,ok:true,text:s.hsrp?('HSRP virtual IP on '+gm.map(function(m){return m.d.name;}).join(' and ')+' ('+gm[0].d.name+' active)'):('on '+gm[0].d.name+' '+shortPort(gm[0].port))});
    if(s.dhcp){ var hp=gm.map(function(m){return C.dhcp.helper[m.key];}).filter(Boolean), srvOn=C.dhcp.pools&&Object.keys(C.dhcp.pools).some(function(id){return C.dhcp.pools[id].indexOf(s)>=0&&s.rm.some(function(m){return m.d.id===id;});});
      if(!C.dhcp.server) P.push({from:who,to:'DHCP server',ok:false,text:'no DHCP server is set'});
      else if(srvOn) P.push({from:who,to:'DHCP server '+C.dhcp.server,ok:true,text:'the gateway itself is the DHCP server'});
      else if(hp.length){ var tr=C.trace(gm[0].d.id,ip2n(hp[0].ip),gm[0]), b=tr.ok?fwBlock(tr,true):tr.why; P.push({from:who,to:'DHCP server '+C.dhcp.server+' ('+hp[0].ip+')',ok:tr.ok&&!b,text:(tr.ok&&!b)?('relayed by '+gm.map(function(m){return m.d.name;}).join(' / ')+': '+hopText(tr)+' → '+C.dhcp.server):b}); }
      else P.push({from:who,to:'DHCP server '+C.dhcp.server,ok:true,text:'the server is on the same subnet'}); }
    var eids=C.edges.map(function(e){return e.id;});
    if(C.hasIsp&&eids.indexOf(gm[0].d.id)<0&&!C.firstHops(gm[0].d.id,eids).length){ P.push({from:who,to:'Internet',ok:true,na:true,text:'this part is not cabled to the ISP side yet'}); }
    else if(C.hasIsp){ var t2=C.trace(gm[0].d.id,ip2n('8.8.8.8'),gm[0]), edge=t2.hops.length?t2.hops[t2.hops.length-1].d:null, bl=t2.ok?fwBlock(t2,false):t2.why, ok=t2.ok&&t2.isp&&!bl, txt;
      if(ok){ var back=C.trace(edge.id,s.net.netn+1,null); if(!back.ok){ ok=false; txt='goes out, but '+back.why+' for the replies'; } else if(edge.cfg&&edge.cfg.noNat&&C.A.pub&&!(s.net.netn>=C.A.pub.netn&&s.net.bcn<=C.A.pub.bcn)){ ok=false; txt=edge.name+' has No NAT ticked, but '+s.net.key+' is private: the replies cannot come back. Use the public block '+C.A.pub.key+', or untick No NAT.'; } else txt=hopText(t2,edge)+' → ISP'; } else txt=bl||'does not reach the ISP';
      P.push({from:who,to:'Internet',ok:ok,text:txt}); } });
  (C.webs||[]).forEach(function(w){ if(!w.pub||!w.reach||!C.hasIsp) return; if(!w.ip){ P.push({from:'Internet',to:'web server '+w.d.name,ok:false,text:'the web server has no IP address yet'}); return; }
    C.edges.forEach(function(e){ var tr=C.trace(e.id,ip2n(w.ip),null), ok=tr.ok, txt; if(ok){ var miss=null; tr.hops.forEach(function(h){ if(h.d.type!=='fw'||!h.inM||!h.outM) return; var zi=zk(h.d,h.inM.key), zo=zk(h.d,h.outM.key); if(zi&&zo&&zi.level<zo.level){ var x=C.FX[h.d.id], has=Object.keys(x.acl).some(function(n){return x.acl[n].lines.some(function(l){return l.s.indexOf('host '+w.ip+' eq www')>=0;});}); if(!has) miss=h.d.name+' has no permit for www to '+w.ip; } });
        var wn=ip2n(w.ip); if(!miss&&e.cfg&&e.cfg.noNat&&C.A.pub&&!(wn>=C.A.pub.netn&&wn<=C.A.pub.bcn)) miss=e.name+' has No NAT ticked, but the web server '+w.ip+' is private, so the Internet cannot reach it. Give it an address in '+C.A.pub.key+' (type '+C.A.pub.key+' last in its box).'; ok=!miss; txt=miss||('http://'+((C.webOut&&C.webOut(w))||'<public IP>')+' → '+e.name+((e.cfg&&e.cfg.noNat)?' (routed, no NAT)':((C.webOut&&C.webOut(w))===w.ip?' (routed: the server has its own public address)':' (static NAT to '+w.ip+')'))+' → '+tr.hops.slice(1).map(function(h){return h.d.name;}).concat([w.d.name]).join(' → ')); } else txt=tr.why;
      P.push({from:'Internet',to:'web server '+w.d.name,ok:ok,text:txt}); }); });
  (C.flows||[]).forEach(function(f){ if(/^DHCP relay/.test(f.what)) return; P.push({from:f.from,to:f.what+' server '+f.to,ok:!!f.ok,text:f.ok?(f.tr?hopText(f.tr)+(f.notes&&f.notes.length?'. '+f.notes.join('; '):''):f.text):f.why}); });
  return P; }

/* ================= GRID + ADDRESSING TABLE ================= */
function gridRows(C){ var st=C.st, rows=[];
  C.segs.forEach(function(s){ var title;
    if(s.kind==='vlan') title='VLAN '+s.vlan+(s.net?' · '+s.net.key:''); else if(s.kind==='wan') title='ISP link (Appendix A)'+(s.net?' · '+s.net.key:''); else title=(s.members.length>2?'Shared segment ':'Link ')+uniq(s.members.map(function(m){return m.d.name;})).join(' – ')+(s.net?' · '+s.net.key:'');
    var outsideOnly=s.members.every(function(m){return m.d.type==='isp'||m.d.type==='attacker';}); if(outsideOnly) title='Outside the rack (Internet / campus Wi-Fi): no address needed';
    rows.push({t:'head',title:title,seg:s.id,unres:!s.net&&!outsideOnly});
    if(s.kind==='vlan'){ var vi=st.vlans[s.vlan]||{}; rows.push({t:'vlan',excl:String(vi.excl||''),vlan:s.vlan,dev:'PC ports',iface:s.ranges.length?s.ranges.map(function(x){return C.D[x.dev].name+' '+rlabel(x.x.pr.parts);}).join(', '):'(hosts)',ip:'DHCP',mode:(vi.mode==='static'&&!C.vlanStatic(s.vlan))?'dhcp':(vi.mode||'dhcp'),prefix:vi.prefix||'',gw:vi.gw||'',dns:vi.dns||'',assumed:!!vi.assumed}); }
    s.members.forEach(function(m){ var g=st.addr[m.key]||{}, x=C.ip[m.key]||{}, isAuto=!(String(g.ip||'').trim());
      rows.push({t:'if',key:m.key,kind:m.kind,dev:m.d.name,iface:(m.kind==='host'||m.kind==='isp')?'–':shortPort(m.port),ip:g.ip||'',p:g.p||'',autoIp:x.dhcp?'DHCP':(x.ip||''),autoP:(x.p!=null&&x.p!==undefined)?'/'+x.p:'',src:isAuto?(x.src||''):(g.assumed?'assumed':'given'),rule:isAuto?(x.rule||''):(g.assumed?'assumed':'typed'),gw:(m.kind==='host'||m.kind==='mgmt')?(s.gw||''):'',fixed:m.kind==='mgmt'}); }); });
  return rows; }
function addrTable(C){ var rows=[];
  C.st.devices.slice().sort(function(a,b){ var o={router:0,fw:1,l3sw:2,l2sw:3,server:4,pc:5,attacker:6,isp:7}; return (o[a.type]-o[b.type])||nameSort(a,b); }).forEach(function(d){
    Object.keys(C.mem).filter(function(k){return C.mem[k].d===d;}).sort(function(a,b){return portSort(C.mem[a].port,C.mem[b].port);}).forEach(function(k){ var m=C.mem[k], x=C.ip[k]||{}, s=m.seg, z=(d.type==='fw'&&C.zone[d.id])?C.zone[d.id][k]:null;
      rows.push({dev:d.name,iface:(m.kind==='host'||m.kind==='isp')?'–':m.port,ip:x.dhcp?'DHCP':(x.ip||'?'),mask:x.mask||(s.net?s.net.mask:'?'),prefix:s.net?'/'+s.net.p:'?',wc:s.net?s.net.wc:'?',net:s.net?s.net.net:'?',gw:(m.kind==='host'||m.kind==='mgmt')?(s.gw||'?'):'–',src:x.src||'',rule:x.rule||'',note:z?('zone '+z.name+', level '+z.level):(s.hsrp&&m.kind==='svi'?'HSRP virtual '+s.virt:(s.shsrp&&(s.shsrp.act===m||s.shsrp.sby===m)?'HSRP virtual '+s.shsrp.virt+' (next hop for the router and firewall)':''))}); }); });
  C.segs.forEach(function(s){ if(s.kind==='vlan'&&s.net) rows.push({dev:'PCs VLAN '+s.vlan,iface:s.ranges.map(function(x){return C.D[x.dev].name+' '+rlabel(x.x.pr.parts);}).join(', ')||'–',ip:s.dhcp?'DHCP':'static',mask:s.net.mask,prefix:'/'+s.net.p,wc:s.net.wc,net:s.net.net,gw:s.gw||'?',src:'',rule:'',note:(C.st.vlans[s.vlan]||{}).dns?'DNS '+C.st.vlans[s.vlan].dns:''}); });
  return rows; }

/* ================= DEMO CHECKLIST ================= */
/* ===== "Explain to the examiner": plain sentences built from the lines that will be pasted ===== */
function sayList(configs,CC){ var out=[], seen={};
  function add(t,d,s){ var k=t+'|'+d+'|'+s; if(seen[k]) return; seen[k]=1; out.push({t:t,d:d,s:s}); }
  /* Time-limited access */
  configs.forEach(function(K){ var trs={}, cur=null; K.L.forEach(function(o){ var m; if((m=o.s.match(/^time-range (\S+)/))){ cur=m[1]; return; } if(cur&&(m=o.s.match(/^\s+periodic (\S+) (\S+) to (\S+)/))){ trs[cur]=m[1]+' '+m[2]+' to '+m[3]; cur=null; } });
    var inL=null; K.L.forEach(function(o){ var m; if((m=o.s.match(/^ip access-list extended (\S+)/))){ inL=m[1]; return; } if(/^\S/.test(o.s)) inL=null;
      if(inL&&(m=o.s.match(/^\s+(?:\d+\s+)?permit ip (\S+ \S+|host \S+) (\S+ \S+|host \S+|any) time-range (\S+)/))) add('Time-limited access',K.name,'Access list '+inL+' on '+K.name+': '+nnWho(m[1])+' may reach '+(m[2]==='any'?'the Internet':nnWho(m[2]))+' only '+(trs[m[3]]||'in time-range '+m[3])+' (time-range '+m[3]+', '+K.name+'\'s clock, SGT). Outside that window the next line denies it. Show it: show clock, show time-range (active / inactive), show access-lists '+inL+'.'); }); });
  /* No Internet ACLs (own list, or lines merged into an existing list) */
  function nnWho(x){ x=String(x).replace(/^host /,''); var m=x.match(/^(\S+) (\S+)$/); if(!m) return x; var q=m[2].split('.').map(Number), wc=q[0]<128&&q[0]!==255?true:(q[0]===0); var bits=q.reduce(function(a,o){ var c=0; for(var b=o;b;b>>=1) c+=b&1; return a+c; },0); return m[1]+'/'+(wc?32-bits:bits); }
  configs.forEach(function(K){ var inL=null; K.L.forEach(function(o){ var l=o.s, m;
      if((m=l.match(/^ip access-list extended (\S+)/))){ inL=(o.auto&&/^No Internet/.test(o.auto))?m[1]:null; return; } if(/^\S/.test(l)) inL=null;
      if((m=l.match(/^access-list (NO-INTERNET\S*) extended deny ip (.+?) any$/))){ add('No Internet',K.name,'NO-INTERNET on '+K.name+' (out on the outside zone): '+nnWho(m[2])+' may still reach our own private networks, but anything it sends to a public address (the Internet) is dropped. The other zones keep their normal security levels. Show it: ping 8.8.8.8 from that PC fails; show access-list NO-INTERNET counts the drops.'); return; }
      if(inL&&(m=l.match(/^\s+(?:\d+\s+)?deny ip (\S+ \S+|host \S+) any$/))){ var who=nnWho(m[1]); add('No Internet',K.name,'Access list '+inL+' on '+K.name+' (in on the gateway of '+who+'): that subnet may still reach our own private networks (other PCs, the gateway, the DHCP server) and multicast (HSRP hellos), but anything it sends to a public address is dropped. permit ip any any at the end keeps DHCP requests (source 0.0.0.0) working. Show it: ping 8.8.8.8 from that PC fails, ping the other PC works; show access-lists '+inL+' counts the drops.'); } }); });
  function sp(p){ return String(p||'').replace(/^range\s+/,'').replace(/TenGigabitEthernet/g,'Te').replace(/GigabitEthernet/g,'G').replace(/FastEthernet/g,'Fa').replace(/Ethernet/g,'E').replace(/Port-channel/g,'Po').replace(/\s+-\s+/g,'-').replace(/\s*,\s*/g,', '); }
  function bits(m){ var p=String(m).split('.').map(Number); if(p.length!==4) return null; return p.reduce(function(a,x){ var b=0; while(x&128){ b++; x=(x<<1)&255; } return a+b; },0); }
  function names(a){ return a.length<=1?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1]; }
  var D=configs.map(function(K){ var L=K.L.filter(function(l){return !l.pt;}).map(function(l){return l.s;}).concat(K.part2||[]), g=[], ifs={}, ord=[], cur=null;
    L.forEach(function(s){ if(/^interface /.test(s)){ cur=s.slice(10).trim(); if(!ifs[cur]){ ifs[cur]=[]; ord.push(cur); } return; }
      if(/^\s*exit\s*$/.test(s)){ if(/^ exit/.test(s)||/^exit/.test(s)) cur=null; return; }
      if(/^\s/.test(s)&&cur){ ifs[cur].push(s.trim()); return; }
      if(!/^\s/.test(s)) cur=null; g.push(s.trim()); });
    return {n:K.name,type:K.type,g:g,ifs:ifs,ord:ord,all:L.map(function(s){return s.trim();})}; });
  function gl(d,re){ for(var i=0;i<d.g.length;i++){ var m=d.g[i].match(re); if(m) return m; } return null; }
  function glAll(d,re){ var r=[]; d.g.forEach(function(s){ var m=s.match(re); if(m) r.push(m); }); return r; }
  function ifWith(d,re){ return d.ord.filter(function(p){ return d.ifs[p].some(function(s){return re.test(s);}); }); }
  function ifm(d,p,re){ for(var i=0;i<d.ifs[p].length;i++){ var m=d.ifs[p][i].match(re); if(m) return m; } return null; }

  function n2(x){ var v=ip2n(x); return v===null?null:v>>>0; }
  var pools=[]; D.forEach(function(d){ var cp=null; d.all.forEach(function(s){ var m; if(/^ip dhcp pool /.test(s)){ cp={}; pools.push(cp); return; } if(cp&&(m=s.match(/^network (\S+) (\S+)/))){ cp.n=n2(m[1]); cp.m=n2(m[2]); return; } if(!/^(network|default-router|dns-server|domain-name|lease)/.test(s)) cp=null; }); });
  var dhcpV={}; D.forEach(function(d){ d.ord.forEach(function(p){ var vm=/^Vlan(\d+)$/.exec(p), sm=ifm(d,p,/^encapsulation dot1Q (\d+)/), v=vm?vm[1]:sm?sm[1]:null; if(!v) return; if(ifm(d,p,/^ip helper-address/)) dhcpV[v]=1; var a=ifm(d,p,/^ip address (\S+) (\S+)/); if(a){ var an=n2(a[1]), am=n2(a[2]); pools.forEach(function(pl){ if(pl.n!=null&&((an&am)>>>0)===pl.n&&am===pl.m) dhcpV[v]=1; }); } }); });
  var srvIps=[]; try{ srvIps=(CC&&CC.roleIp?CC.roleIp('dhcp'):[]).map(function(r){return n2(r.ip);}).filter(function(x){return x!==null;}); }catch(e){}
  D.forEach(function(d){ d.ord.forEach(function(p){ var vm=/^Vlan(\d+)$/.exec(p), sm=ifm(d,p,/^encapsulation dot1Q (\d+)/), v=vm?vm[1]:sm?sm[1]:null, a=v?ifm(d,p,/^ip address (\S+) (\S+)/):null; if(!a) return; var an=n2(a[1]), am=n2(a[2]); srvIps.forEach(function(x){ if(((x&am)>>>0)===((an&am)>>>0)) dhcpV[v]=1; }); }); });
  var anyDhcpSrv=false, STV=(CC&&CC.st&&CC.st.vlans)||{}; Object.keys(STV).forEach(function(v){ if(STV[v]&&STV[v].mode&&STV[v].mode!=='static') dhcpV[v]=1; });
  /* ---- redundancy ---- */
  var hs={}; D.forEach(function(d){ d.ord.forEach(function(p){ var m=ifm(d,p,/^standby (\d+) ip (\S+)/); if(!m) return; var k=m[2]; hs[k]=hs[k]||{v:k,grp:m[1],port:p,devs:[]}; var pr=ifm(d,p,new RegExp('^standby '+m[1]+' priority (\\d+)')); var tr=ifm(d,p,new RegExp('^standby '+m[1]+' track (\\d+) decrement (\\d+)')); hs[k].devs.push({n:d.n,pri:pr?+pr[1]:100,tr:tr,d:d}); }); });
  var hm={}; Object.keys(hs).forEach(function(k){ var h=hs[k]; if(h.devs.length<2) return; var vm0=/^Vlan(\d+)$/.exec(h.port); if(!vm0) return; var act0=h.devs.slice().sort(function(a,b){return b.pri-a.pri;})[0], key=h.devs.map(function(x){return x.n;}).join(',')+'|'+act0.n; hm[key]=hm[key]||[]; hm[key].push(h); });
  Object.keys(hm).forEach(function(key){ var L=hm[key]; if(L.length<2) return; var h=L[0], act=h.devs.slice().sort(function(a,b){return b.pri-a.pri;})[0], all=h.devs.map(function(x){return x.n;}), oth=all.filter(function(x){return x!==act.n;}); L.forEach(function(x){ x.merged=1; });
    add('HSRP (gateway redundancy)',names(all),'The PC gateways '+L.map(function(x){ return x.v+' (VLAN '+/^Vlan(\d+)$/.exec(x.port)[1]+', group '+x.grp+')'; }).join(', ')+' are shared by '+names(all)+' with HSRP version 2. '+act.n+' is active (priority '+act.pri+', preempt) and '+names(oth)+' is standby. If '+act.n+' or its cable fails, '+names(oth)+' takes over the same gateway addresses within about 10 seconds, so the PCs need no change. Show it: show standby brief on both.'); });
  Object.keys(hs).forEach(function(k){ var h=hs[k]; if(h.devs.length<2) return; var act=h.devs.slice().sort(function(a,b){return b.pri-a.pri;})[0], oth=h.devs.filter(function(x){return x!==act;}).map(function(x){return x.n;}), all=h.devs.map(function(x){return x.n;});
    var vm=/^Vlan(\d+)$/.exec(h.port);
    if(vm&&!h.merged) add('HSRP (gateway redundancy)',names(all),'VLAN '+vm[1]+' gateway '+h.v+' is shared by '+names(all)+' (HSRP group '+h.grp+', version 2). '+act.n+' is active (priority '+act.pri+', preempt) and '+names(oth)+' is standby. If '+act.n+' or its cable fails, '+names(oth)+' takes over the same gateway address within about 10 seconds, so the PCs need no change. Show it: show standby brief on both.');
    else if(!vm) add('HSRP on the uplink',names(all),'The router or firewall on that link sends traffic for the PC VLANs to one shared address '+h.v+' (HSRP group '+h.grp+'). Whichever L3 switch is alive answers it, so traffic still flows with '+act.n+' or '+names(oth)+' down.');
    h.devs.forEach(function(x){ if(!x.tr) return; var tm=gl(x.d,new RegExp('^track '+x.tr[1]+' interface (\\S+) line-protocol')); add('HSRP tracking (cable pull)',x.n,'If '+x.n+' '+(tm?sp(tm[1]):'its tracked port')+' goes down, its HSRP priority drops by '+x.tr[2]+' (to '+(x.pri-(+x.tr[2]))+'), below the other switch, so the other switch becomes active. This covers a pulled cable, not only a switch that is off.'); }); });
  var ec={}; D.forEach(function(d){ d.ord.forEach(function(p){ var m=ifm(d,p,/^channel-group (\d+) mode (\S+)/); if(m){ ec[m[1]]=ec[m[1]]||[]; ec[m[1]].mode=m[2]; if(ec[m[1]].indexOf(d.n)<0) ec[m[1]].push(d.n); } }); });
  Object.keys(ec).forEach(function(n){ add('EtherChannel',names(ec[n]),names(ec[n])+' bundle their parallel cables into Port-channel '+n+(/^(active|passive)$/.test(ec[n].mode)?' with LACP':/^(desirable|auto)$/.test(ec[n].mode)?' with PAgP':' (static, mode on)')+'. Both cables carry traffic; if one is pulled, traffic stays on the other. Show it: show etherchannel summary (SU, ports P).'); });

  /* ---- DHCP ---- */
  D.forEach(function(d){ var pools=[], curP=null; d.all.forEach(function(s){ var m; if((m=s.match(/^ip dhcp pool (\S+)/))){ curP={n:m[1]}; pools.push(curP); return; } if(curP&&(m=s.match(/^network (\S+) (\S+)/))){ curP.net=m[1]+'/'+bits(m[2]); return; } if(curP&&(m=s.match(/^default-router (\S+)/))){ curP.gw=m[1]; return; } if(curP&&(m=s.match(/^dns-server (\S+)/))){ curP.dns=m[1]; return; } if(!/^(network|default-router|dns-server|domain-name|lease)/.test(s)) curP=null; });
    if(!pools.length) return; var ex=glAll(d,/^ip dhcp excluded-address (\S+)(?: (\S+))?/).map(function(m){return m[2]?m[1]+' to '+m[2]:m[1];});
    add('DHCP server',d.n,d.n+' is the DHCP server: '+pools.map(function(p){return 'pool '+p.n+' gives out '+(p.net||'?')+(p.gw?' with gateway '+p.gw:'')+(p.dns?' and DNS '+p.dns:'');}).join('; ')+'.'+(ex.length?' ip dhcp excluded-address keeps '+ex.join(', ')+' (gateway, switch or fixed-host addresses) out of the pool.':'')+' Show it: show ip dhcp binding.'); });
  var rel={}; D.forEach(function(d){ d.ord.forEach(function(p){ var m=ifm(d,p,/^ip helper-address (\S+)/); if(!m) return; var vm=/^Vlan(\d+)$/.exec(p), key=vm?'VLAN '+vm[1]:sp(p); rel[key]=rel[key]||[]; rel[key].push({n:d.n,p:sp(p),to:m[1]}); }); });
  var rg2={}; Object.keys(rel).forEach(function(k){ var r=rel[k], key=r.map(function(x){return x.n+'>'+x.to;}).join(','); rg2[key]=rg2[key]||{r:r,v:[]}; rg2[key].v.push(k); });
  Object.keys(rg2).forEach(function(kk){ var r=rg2[kk].r, devs=r.map(function(x){return x.n;}), vl=rg2[kk].v; add('DHCP relay',names(devs),'A PC asks for an address by broadcast, and a broadcast stops at its gateway. ip helper-address on '+names(devs)+' ('+vl.join(', ')+') sends the request on to the DHCP server ('+r.map(function(x){return x.to;}).filter(function(v,i,a){return a.indexOf(v)===i;}).join(' / ')+') as a normal unicast packet.'+(r.length>1?' Both relay, so DHCP still works with either one down.':'')); });

  /* ---- routing ---- */
  var osp=D.filter(function(d){ return gl(d,/^router ospf/); }).map(function(d){return d.n;});
  if(osp.length) add('OSPF',names(osp),names(osp)+' run OSPF area 0 and learn each other\'s networks by themselves. If a link or switch fails, the routes move to the other path without anyone typing a route. Show it: show ip ospf neighbor (FULL) and show ip route (O routes).');
  D.forEach(function(d){ var subs=d.ord.filter(function(p){ return ifm(d,p,/^encapsulation dot1Q \d+/); }); if(!subs.length) return; add('Router-on-a-stick',d.n,d.n+' routes between the VLANs over one trunk cable: '+subs.map(function(p){ return sp(p)+' for VLAN '+ifm(d,p,/^encapsulation dot1Q (\d+)/)[1]; }).join(', ')+'. Each subinterface is the gateway of its VLAN.'); });

  D.forEach(function(d){ var rs=glAll(d,/^ip route (\S+) (\S+) (\S+)/), fr=glAll(d,/^route (\S+) (\S+) (\S+) (\S+)/); if(!rs.length&&!fr.length) return; var by={};
    rs.forEach(function(m){ var k=m[1]==='0.0.0.0'?'the Internet (default route)':m[1]+'/'+bits(m[2]); (by[k]=by[k]||[]).push(m[3]); });
    fr.forEach(function(m){ var k=m[2]==='0.0.0.0'?'the Internet (default route)':m[2]+'/'+bits(m[3]); (by[k]=by[k]||[]).push(m[4]+' ('+m[1]+')'); });
    add('Routes',d.n,'Static routes on '+d.n+': '+Object.keys(by).map(function(k){ return k+' via '+by[k].join(' or '); }).join('; ')+'.'+(Object.keys(by).some(function(k){return by[k].length>1;})?' Two next hops for one network share the traffic, and one is dropped if its link goes down.':'')); });
  /* ---- switch defences ---- */
  D.forEach(function(d){ if(d.type!=='l2sw'&&d.type!=='l3sw') return; var n=d.n;
    var sv=gl(d,/^ip dhcp snooping vlan (\S+)/), trust=ifWith(d,/^ip dhcp snooping trust$/).map(sp), lim=ifWith(d,/^ip dhcp snooping limit rate \d+/);
    if(sv){ var svl=String(sv[1]).split(','), daiOrIpsg=!!(gl(d,/^ip arp inspection vlan/)||ifWith(d,/^ip verify source/).length), hasD=anyDhcpSrv||!daiOrIpsg||svl.some(function(v){return dhcpV[v.trim()];});
      if(hasD){ add('DHCP snooping',n,'DHCP snooping on '+n+' VLAN '+sv[1]+': only '+(trust.length?names(trust):'the trusted uplinks')+' may carry DHCP server replies, so a fake DHCP server on a PC port is ignored. The switch also keeps a table of which IP DHCP gave to which MAC on which port (DAI and IP Source Guard read it). Show it: show ip dhcp snooping binding.');
        if(gl(d,/^no ip dhcp snooping information option/)) add('DHCP snooping',n,'no ip dhcp snooping information option: '+n+' does not add option 82 to the requests. Without it, the relay drops every request and no PC gets an address.'); }
      else add('DHCP snooping',n,'DHCP snooping is on for '+n+' VLAN '+sv[1]+' only because '+(gl(d,/^ip arp inspection vlan/)?'DAI':'IP Source Guard')+' reads its table. No PC in that VLAN uses DHCP here'+(gl(d,/^ip arp inspection filter/)?', so a fixed-IP PC passes by its ARP ACL entry':'')+'.'); }
    lim.forEach(function(p){ var r=ifm(d,p,/^ip dhcp snooping limit rate (\d+)/)[1]; add('DHCP starvation',n,'Each PC port ('+sp(p)+') may send at most '+r+' DHCP packets per second. A starvation tool (yersinia) sends hundreds with fake MACs, so the port is shut down (err-disabled, dhcp-rate-limit) before the pool runs out. Show it: show interfaces status err-disabled.'); });
    var rc=glAll(d,/^errdisable recovery cause (\S+)/).map(function(m){return m[1];}), ri=gl(d,/^errdisable recovery interval (\d+)/); if(rc.length) add('Auto recovery',n,'A port shut by '+rc.join(' or ')+' comes back by itself after '+(ri?ri[1]:'300')+' seconds (errdisable recovery). Show it: show errdisable recovery.');
    var dai=gl(d,/^ip arp inspection vlan (\S+)/); if(dai){ var dt=ifWith(d,/^ip arp inspection trust$/).map(sp), fl=gl(d,/^ip arp inspection filter (\S+) vlan/); add('ARP poisoning (DAI)',n,'Dynamic ARP Inspection on '+n+' VLAN '+dai[1]+': every ARP from a PC port is checked against '+(fl?'the ARP ACL '+fl[1]+' first, then ':'')+'the DHCP snooping table (which IP belongs to which MAC). A forged ARP reply (the attacker claiming the gateway\'s IP with its own MAC) is dropped and logged, so no one can sit in the middle.'+(dt.length?' '+names(dt)+' are trusted (uplinks).':'')+(fl?' The PC with a fixed IP is in the ARP ACL with its own IP and MAC, because it has no DHCP entry.':'')+' Show it: show ip arp inspection statistics.'); }
    var al=ifWith(d,/^ip arp inspection limit rate \d+/); al.forEach(function(p){ add('ARP rate limit',n,sp(p)+': at most '+ifm(d,p,/^ip arp inspection limit rate (\d+)/)[1]+' ARP packets per second; an ARP flood shuts the port.'); });
    ifWith(d,/^ip verify source/).forEach(function(p){ var mc=ifm(d,p,/^ip verify source mac-check/); add(mc?'IP and MAC spoofing (IP Source Guard)':'IP spoofing (IP Source Guard)',n,sp(p)+': IP Source Guard lets each PC send only from the IP'+(mc?' and MAC':'')+' that DHCP gave it (the snooping table). A packet with a spoofed source is dropped.'+(mc?' Port security is on there because the MAC check needs it.':'')+' Show it: show ip verify source.'); });
    ifWith(d,/^switchport port-security$/).forEach(function(p){ var mxm=ifm(d,p,/^switchport port-security maximum (\d+)/), vi0=ifm(d,p,/^switchport port-security violation (\S+)/), st0=ifm(d,p,/^switchport port-security mac-address sticky/); if(!mxm&&!vi0&&!st0&&ifm(d,p,/^ip verify source mac-check/)) return; var mx=mxm?mxm[1]:'1', vi=ifm(d,p,/^switchport port-security violation (\S+)/), v=vi?vi[1]:'shutdown', st=ifm(d,p,/^switchport port-security mac-address sticky/);
      add('MAC flooding (port security)',n,sp(p)+': at most '+mx+' MAC address'+(mx==='1'?'':'es')+' per port'+(st?', learnt and kept (sticky)':'')+'. A MAC flooding tool (macof) sends thousands of fake MACs to fill the MAC table; here the first extra MAC '+(v==='shutdown'?'shuts the port down (err-disabled)':v==='restrict'?'is dropped and logged and the port stays up (restrict)':'is dropped silently and the port stays up (protect)')+'. Show it: show port-security interface '+sp(p).split(/[-,]/)[0]+'.'); });
    var bg=ifWith(d,/^spanning-tree bpduguard enable/).map(sp); if(bg.length) add('STP attack (BPDU guard)',n,names(bg)+' are PC ports with PortFast and BPDU guard. A device there that sends BPDUs (an attacker pretending to be a switch so it becomes the root bridge) gets its port shut down at once. Show it: show spanning-tree interface '+bg[0].split(/[-,]/)[0]+' detail (Bpdu guard is enabled).');
    var rp=gl(d,/^spanning-tree vlan (\S+) root (primary|secondary)/); if(rp) add('Root bridge',n,rp[2]==='primary'?n+' is the root bridge for VLAN '+rp[1]+' (root primary): spanning tree builds its paths from '+n+', so a redundant link is blocked away from it and opens by itself when a cable is pulled. Stopping an attacker from becoming root is the job of BPDU guard or root guard, not this line. Show it: show spanning-tree vlan '+String(rp[1]).split(/[,-]/)[0]+' (This bridge is the root).':n+' is root secondary for VLAN '+rp[1]+': it becomes the root only if the primary one fails.');
    var pr=gl(d,/^spanning-tree vlan (\S+) priority (\d+)/); if(pr) add('Root bridge',n,n+' has bridge priority '+pr[2]+' for VLAN '+pr[1]+' (lower wins), so it stays the root bridge.');
    var rg=ifWith(d,/^spanning-tree guard root/).map(sp); if(rg.length) add('Root guard',n,'Root guard on '+n+' '+names(rg)+': if a better BPDU arrives from below, the port is blocked (root-inconsistent) instead of the root moving.');
    var ng=ifWith(d,/^switchport nonegotiate/).map(sp); if(ng.length) add('Switch spoofing (DTP off)',n,n+' '+names(ng)+': each port is fixed as access or trunk and DTP is off (nonegotiate), so an attacker cannot negotiate a trunk and reach every VLAN.');
    var nv=null; d.ord.forEach(function(p){ var m=ifm(d,p,/^switchport trunk native vlan (\d+)/); if(m) nv=m[1]; }); if(nv) add('Double tagging',n,'Trunks on '+n+' use native VLAN '+nv+', which no PC port uses. A double-tagged frame needs the attacker\'s VLAN to be the native VLAN, so it goes nowhere.'+(gl(d,/^vlan dot1q tag native/)?' vlan dot1q tag native also tags the native VLAN.':''));
    else if(gl(d,/^vlan dot1q tag native/)) add('Double tagging',n,'vlan dot1q tag native: '+n+' tags the native VLAN too, so the outer tag of a double-tagged frame is never stripped.');
    var un=d.ord.filter(function(p){ return d.ifs[p].indexOf('shutdown')>=0&&ifm(d,p,/^switchport access vlan \d+/); }); if(un.length) add('Unused ports',n,n+' '+names(un.map(sp))+' are shut down and parked in VLAN '+ifm(d,un[0],/^switchport access vlan (\d+)/)[1]+', which nothing else uses.');
    if(ifWith(d,/^storm-control/).length) add('Storm control',n,n+': storm control caps broadcast traffic per port; past the limit the extra traffic is dropped.');
    var ms=gl(d,/^monitor session (\d+) source interface (.+)/), md=gl(d,/^monitor session \d+ destination interface (.+)/); if(ms&&md) add('SPAN',n,n+' copies the traffic of '+sp(ms[2])+' to '+sp(md[1])+', where Wireshark runs. Show it: show monitor session '+ms[1]+'.');
  });

  /* ---- firewall ---- */
  var natRouter=D.some(function(d){ return d.type!=='fw'&&gl(d,/^ip nat inside source/); });
  D.forEach(function(d){ if(d.type!=='fw') return; var n=d.n, z=[];
    d.ord.forEach(function(p){ var nm=ifm(d,p,/^nameif (\S+)/), lv=ifm(d,p,/^security-level (\d+)/); if(nm&&lv) z.push(nm[1]+' ('+lv[1]+') on '+sp(p)); });
    if(z.length) add('Firewall zones',n,n+' zones: '+z.join(', ')+'. Traffic from a higher level to a lower one is allowed by itself; traffic from outside comes in only if an access list permits it.');
    if(gl(d,/^clear configure nat/)) add('Firewall zones',n,'clear configure nat removes the lab\'s default NAT on '+n+'.'+(natRouter&&!gl(d,/^nat \(/)?' The edge router does the address translation, so '+n+' sees the real inside addresses.':''));
    var acc={}; glAll(d,/^access-group (\S+) in interface (\S+)/).forEach(function(m){ acc[m[1]]=m[2]; });
    Object.keys(acc).forEach(function(a){ var pm=glAll(d,new RegExp('^access-list '+a.replace(/[-]/g,'\\-')+' extended permit (\\S+) (\\S+(?: \\S+)?) host (\\S+)(?: eq (\\S+))?')); if(!pm.length) return; add('Firewall access list',n,'From '+acc[a]+', '+n+' lets in only: '+pm.map(function(m){ return (m[4]?m[4]+' ('+m[1]+')':m[1])+' to '+m[3]; }).join(', ')+' ('+a+'). Everything else from '+acc[a]+' is dropped.'); });
    if(d.all.indexOf('inspect icmp')>=0) add('Firewall access list',n,'inspect icmp lets ping replies come back in through '+n+', so the PCs can ping the Internet.');
    var cm=gl(d,/^set connection\b.*?\sconn-max (\d+)/), pc=gl(d,/^set connection\b.*?\sper-client-max (\d+)/), em=gl(d,/^set connection .*embryonic-conn-max (\d+)/), pe=gl(d,/^set connection .*per-client-embryonic-max (\d+)/), spn=gl(d,/^service-policy (\S+) interface (\S+)/);
    if(cm||pc) add('Slowloris',n,'Slowloris opens many connections to the web server and keeps each one open by sending the request very slowly, until the server has none left. '+n+' caps them: at most '+(cm?cm[1]:'-')+' connections to the server and '+(pc?pc[1]:'-')+' per client'+(spn?' ('+spn[1]+' on '+spn[2]+')':'')+', so one attacker cannot take them all and the page still opens. Show it: show service-policy interface '+(spn?spn[2]:'outside')+'.');
    if(em||pe) add('SYN flood',n,'A SYN flood sends masses of TCP SYNs and never finishes the handshake. '+n+' allows at most '+(em?em[1]:'-')+' half-open (embryonic) connections to the web server and '+(pe?pe[1]:'-')+' per client; past that it answers the SYNs itself (TCP intercept), so the server is not filled up.');
    if(gl(d,/^icmp deny any (\S+)/)) add('Ping sweep / port scan',n,n+' does not answer pings on '+gl(d,/^icmp deny any (\S+)/)[1]+' (icmp deny any), so a ping sweep finds nothing. '+(function(){ var ps=[]; glAll(d,/^access-list \S+ extended permit (?:tcp|udp) any (?:host \S+|\S+ \S+|any) eq (\S+)/).forEach(function(m){ if(ps.indexOf(m[1])<0) ps.push(m[1]); }); return ps.length?'Only the permitted port'+(ps.length>1?'s are':' is')+' open from outside ('+ps.join(', ')+'), so a port scan shows only '+(ps.length>1?'those':'that')+' open.':'Nothing is permitted in from outside, so a port scan finds no open port.'; })());
    if(gl(d,/^threat-detection scanning-threat shun/)) add('Ping sweep / port scan',n,'threat-detection scanning-threat shun: a host that scans '+n+' is blocked (shunned) automatically for a while.');
  });

  /* ---- edge router ---- */
  D.forEach(function(d){ if(d.type==='fw') return; var n=d.n;
    var pool=gl(d,/^ip nat pool (\S+) (\S+) (\S+)/), src=gl(d,/^ip nat inside source list (\S+) (pool \S+|interface \S+)( overload)?/), stt=glAll(d,/^ip nat inside source static (\S+) (\S+)/);
    if(src){ var how=/^interface/.test(src[2])?'share '+n+'\'s own ISP-link address (PAT)':pool?'leave the site as '+pool[2]+' to '+pool[3]+(src[3]?' (overload: many PCs share these addresses, told apart by port)':' (no overload: one public address per inside host)'):'are translated';
      add('NAT',n,'NAT on '+n+': inside addresses '+how+'.'+(stt.length?' '+stt.map(function(m){return 'The web server '+m[1]+' is always '+m[2];}).join('; ')+' (static NAT), so the Internet reaches it at that address.':'')+' Show it: show ip nat translations.'); }
    else if(stt.length) add('NAT',n,stt.map(function(m){return m[1]+' is always '+m[2];}).join('; ')+' (static NAT on '+n+').');
    d.ord.forEach(function(p){ var ag=ifm(d,p,/^ip access-group (\S+) (in|out)/); if(!ag) return; var a=ag[1];
      if(/^ANTI-SPOOF$/i.test(a)) add('IP spoofing out to the Internet',n,'ANTI-SPOOF on '+n+' '+sp(p)+' ('+ag[2]+'): only packets whose source is one of our inside networks may go out. A packet with a forged source address is dropped, so our users cannot attack others with a fake address. Show it: show access-lists ANTI-SPOOF.');
      else if(/^EDGE-IN$/i.test(a)) add('Ping sweep / port scan',n,'EDGE-IN on '+n+' '+sp(p)+' ('+ag[2]+'): from the Internet only web traffic to the server and replies to our own traffic get in; pings and scans are dropped.');
      else if(/^EDGE-ANTISPOOF$/i.test(a)) add('Spoofed sources from the Internet',n,'EDGE-ANTISPOOF on '+n+' '+sp(p)+' ('+ag[2]+'): packets from the Internet that claim a private or reserved source (10/8, 172.16/12, 192.168/16, 127/8 and so on) are dropped. The ISP\'s own address is permitted first so the link still works.');
      else if(/^NO-INTERNET/i.test(a)) return;
      else add('Access list',n,'Access list '+a+' on '+n+' '+sp(p)+' ('+ag[2]+'), written from the paper\'s rules.'); });
    var db=ifWith(d,/^no ip directed-broadcast/).map(sp); if(db.length) add('Smurf',n,n+' '+names(db)+': no ip directed-broadcast, so a ping sent to a subnet\'s broadcast address is not turned into a broadcast (no smurf amplification).');
  });

  /* ---- management (Topic 3) ---- */
  D.forEach(function(d){ var n=d.n;
    var ma=gl(d,/^ntp master (\d+)/); if(ma) add('NTP',n,n+' is the NTP master (stratum '+ma[1]+') and gives time to the other devices'+(gl(d,/^ntp authentication-key (\d+)/)?', signed with key '+gl(d,/^ntp authentication-key (\d+)/)[1]:'')+'.');
    var sv=gl(d,/^ntp server (?:vrf \S+ )?(\S+)(?: key (\d+))?/); if(sv){ var au=gl(d,/^ntp authenticate/), tk=gl(d,/^ntp trusted-key (\d+)/);
      if(sv[2]&&au) add('NTP',n,n+' gets its time from '+sv[1]+' and accepts it only when it is signed with key '+sv[2]+' (ntp authenticate). Show it: show ntp status (Clock is synchronized).');
      else if(tk&&!au) add('NTP',n,n+' gets its time from '+sv[1]+' without the key: an Internet time server does not have our key, so with ntp authenticate '+n+' would refuse it and nothing behind it would sync. '+n+' still holds key '+tk[1]+' and signs the time it gives to the devices behind it, which check the key.'+(gl(d,/^ntp source (\S+)/)?' ntp source '+sp(gl(d,/^ntp source (\S+)/)[1])+' sends the requests from the inside port so NAT translates them.':'')+' Show it: show ntp associations (* = synced).');
      else add('NTP',n,n+' gets its time from '+sv[1]+'. Show it: show ntp status.'); }
    var aa=gl(d,/^aaa authentication login (\S+) (group \S+)?(?: ?(local))?/)||gl(d,/^aaa authentication (ssh|serial) console (\S+)(?: (LOCAL))?/);
    if(aa){ var ip=(gl(d,/^address ipv4 (\S+)/)||gl(d,/^aaa-server \S+ \(\S+\) host (\S+)/)||gl(d,/^(?:tacacs|radius)-server host (\S+)/)||[])[1], rad=/radius/i.test(d.all.join('\n'))&&!/tacacs/i.test(d.all.join('\n'));
      var lst=aa[1], ctx=null, where={}; d.all.forEach(function(s){ var m; if(/^line con/.test(s)) ctx='con'; else if(/^line vty/.test(s)) ctx='vty'; else if(!/^login |^password|^transport|^exec-timeout|^logging|^privilege/.test(s)) ctx=null; if(ctx&&(m=s.match(/^login authentication (\S+)/))&&m[1]===lst) where[ctx]=1; });
      var scopeTxt=/^(ssh|serial)$/.test(lst)?(lst==='ssh'?'SSH logins':'Console logins'):lst==='default'?'All logins (console and remote)':where.con&&where.vty?'Console and remote (vty) logins':where.con?'Console logins':where.vty?'Remote (vty / SSH) logins':'Logins';
      var grpOnly=/^(LOCAL|local)$/.test(String(aa[2]||'').replace(/^group /,'')), az=!!gl(d,/^aaa authorization (exec|commands)/), ac=!!gl(d,/^aaa accounting/), extra=[]; if(az) extra.push('decides what the user may run (authorization)'); if(ac) extra.push('records what they do (accounting)');
      if(grpOnly&&!ip) add('AAA',n,scopeTxt+' on '+n+' are checked against its own local user list.');
      else add('AAA',n,scopeTxt+' on '+n+' are checked by the '+(rad?'RADIUS':'TACACS+')+' server'+(ip?' '+ip:'')+(aa[3]||/\blocal\b/i.test(aa[0])?'; if it cannot be reached, the local user still works (local fallback)':'')+'.'+(extra.length?' The server also '+extra.join(' and ')+'.':'')); }
    if(d.all.indexOf('transport input ssh')>=0) add('SSH',n,n+': remote login by SSH only (encrypted); Telnet is refused.');
    if(d.type==='fw'){ var sshL=glAll(d,/^ssh (\d+\.\d+\.\d+\.\d+) (\d+\.\d+\.\d+\.\d+) (\S+)/); if(sshL.length) add('SSH',n,'SSH to '+n+' is allowed only from '+sshL.map(function(m){ return m[1]+'/'+bits(m[2])+' on '+m[3]; }).join(', ')+'.');
      var nl=glAll(d,/^nat \((\S+),(\S+)\) (.+)/); if(nl.length) add('NAT',n,n+' translates addresses itself: '+nl.map(function(m){ return m[1]+' to '+m[2]+' ('+m[3]+')'; }).join('; ')+'.');
      if(gl(d,/^same-security-traffic permit inter-interface/)) add('Firewall zones',n,'same-security-traffic permit inter-interface: interfaces with the same security level may talk to each other (normally they cannot).'); }
    var acl=null, lc=null; d.all.forEach(function(s){ var m; if(/^line vty/.test(s)) lc='vty'; else if(/^line /.test(s)) lc='o'; else if(lc==='vty'&&(m=s.match(/^access-class (\S+) in/))) acl=m[1]; else if(!/^(login|password|transport|exec-timeout|logging|privilege|access-class)/.test(s)) lc=null; }); if(acl) add('Remote access limit',n,'Remote logins to '+n+' are accepted only from the addresses in access list '+acl+' (access-class on line vty).');
    var vfp=d.ord.filter(function(p){ return ifm(d,p,/^(?:ip )?vrf forwarding \S+/); }), vrf=vfp.length?ifm(d,vfp[0],/^(?:ip )?vrf forwarding (\S+)/):null; if(vrf) add('Out-of-band management',n,n+' keeps management traffic on '+names(vfp.map(sp))+' in its own routing table (VRF '+vrf[1]+'), separate from the data network.');
    var lb=gl(d,/^login block-for (\d+) attempts (\d+) within (\d+)/); if(lb) add('Login protection',n,n+': after '+lb[2]+' failed logins within '+lb[3]+' seconds, all logins are blocked for '+lb[1]+' seconds (stops password guessing).');
    var pe=gl(d,/^privilege exec level (\d+) (.+)/); glAll(d,/^username (\S+) privilege (\d+)/).forEach(function(pu){ if(pu[2]==='15'||!pe) return; add('Privilege level',n,'User '+pu[1]+' logs in at privilege level '+pu[2]+': the normal user commands plus the ones moved to level '+pe[1]+' ('+glAll(d,/^privilege exec level \d+ (.+)/).map(function(m){return m[1];}).join(', ')+'), and nothing else. Show it: log in as '+pu[1]+', then show privilege.'); });
    var pv=gl(d,/^parser view (\S+)/); if(pv&&!/superview/.test(pv[0])) add('Role-based CLI (view)',n,'Parser view '+pv[1]+' on '+n+': its user can run only the commands listed in the view.'+(gl(d,/^parser view \S+ superview/)?' The superview groups several views.':''));
    var lh=gl(d,/^logging host (?:\S+ )?(\d+\.\d+\.\d+\.\d+)/)||gl(d,/^logging host (\S+)/), lt=gl(d,/^logging trap (\S+)/); if(lh) add('Syslog',n,n+' sends its log messages'+(lt?' (level '+lt[1]+' and more severe)':'')+' to the syslog server '+lh[1]+', with timestamps.');
    var fx=gl(d,/^flow exporter (\S+)/); if(fx){ var fd=gl(d,/^destination (\S+)/), fi=d.ord.filter(function(p){return ifm(d,p,/^ip flow monitor \S+ (input|output)/);}).map(sp); add('NetFlow',n,n+' records the traffic flows'+(fi.length?' on '+names(fi):'')+' and exports them to the NetFlow collector'+(fd?' '+fd[1]:'')+'.'); }
  });
  return out; }
function demo(C,configs){ var st=C.st, s1=[], s2=[], proofs=[], hints=[];
  var vsegs=C.segs.filter(function(s){return s.kind==='vlan'&&s.net&&s.ranges.length;});
  vsegs.forEach(function(s){ var r=s.ranges[0], sw=C.D[r.dev].name, port=shortPort(r.x.pr.ports[0]); s1.push(s.dhcp?'Plug a PC into '+sw+' '+port+' (VLAN '+s.vlan+'). Run ipconfig /renew. Expect an address in '+s.net.key+' with gateway '+s.gw+'. Then ping '+s.gw+'.':'Plug the fixed-IP PC into '+sw+' '+port+' (VLAN '+s.vlan+'). Set its address in '+s.net.key+' with gateway '+s.gw+' (PC setup card). Then ping '+s.gw+'.'); });
  if(vsegs.length>1) s1.push('Ping between a VLAN '+vsegs[0].vlan+' PC and a VLAN '+vsegs[1].vlan+' PC (inter-VLAN routing).');
  if(C.red){ var pull=[]; C.CE.forEach(function(p){ if(p[0].role==='trunk'&&p[1].role==='trunk'){ var a=p[0], b=p[1]; if((a.d.type==='l2sw'&&b.d.type==='l3sw')||(a.d.type==='l3sw'&&b.d.type==='l2sw')) pull.push(a.d.name+' '+shortPort(a.port)+' – '+b.d.name+' '+shortPort(b.port)); } });
    var qm=/cable\s+(?:between|from|connecting)\s+([A-Za-z][\w-]*)\s+(?:and|to|with)\s+([A-Za-z][\w-]*)/i.exec(String(st.question||'')), named=null;
    if(qm) C.CE.forEach(function(p){ if(named) return; var n1=p[0].d.name.toLowerCase(), n2=p[1].d.name.toLowerCase(), a=qm[1].toLowerCase(), b=qm[2].toLowerCase(); if((n1===a&&n2===b)||(n1===b&&n2===a)) named=p[0].d.name+' '+shortPort(p[0].port)+' – '+p[1].d.name+' '+shortPort(p[1].port); });
    if(!named&&pull.length>1){ var dsw=vsegs.filter(function(s){return s.dhcp;}).map(function(s){return C.D[s.ranges[0].dev].name;}); pull.sort(function(x,y){ var ax=dsw.some(function(n){return x.indexOf(n+' ')===0||x.indexOf('– '+n+' ')>0;})?0:1, ay=dsw.some(function(n){return y.indexOf(n+' ')===0||y.indexOf('– '+n+' ')>0;})?0:1; return ax-ay; }); }
    var pc=named||pull[0]; if(pc) s1.push('Cable pull: unplug '+pc+(named?' (the cable the question names)':'')+'. Wait about 10 seconds. The PC runs ipconfig /renew again and pings its gateway: both must still work.');
    if(C.hsrpPossible) s1.push('If the examiner powers off one L3 switch: check show standby brief on the other one (it must say Active), then renew and ping again.'); }
  var edge=C.edges[0];
  var webAddr=function(w){ return (C.webOut&&C.webOut(w))||'<public IP>'; };
  if(C.hasIsp&&edge){ var isp=C.A.isp; C.segs.forEach(function(s){ if(s.kind==='wan'){ var im=s.members.filter(function(m){return m.kind==='isp';})[0]; if(im&&C.ip[im.key]) isp=C.ip[im.key].ip; } });
    s2.push('From a PC: ping '+isp+' (the ISP). If the rack has Internet, also ping 8.8.8.8.');
    if(edge.type==='router'&&!(edge.cfg&&edge.cfg.noNat)&&C.patIfOut===edge.name) s2.push('On '+edge.name+': show ip nat translations. Expect a PC address mapped to the ISP-link address (PAT on the ISP interface). ping 8.8.8.8 fails on the SSNL racks with this form; the ISP ping works.');
    else if(edge.type==='router'&&!(edge.cfg&&edge.cfg.noNat)) s2.push('On '+edge.name+': show ip nat translations. Expect a PC address mapped to '+(C.poolOut?C.poolOut.p1+' – '+C.poolOut.p2:(C.A.pool1?C.A.pool1+' – '+C.A.pool2:'the public address'))+'.'+((C.A.stat&&(C.webs||[]).some(function(w){return w.pub&&w.ip&&w.reach&&webAddr(w)===C.A.stat;}))?' The web server always shows as '+C.A.stat+' (its static address).':''));
    (C.webs||[]).forEach(function(w){ if(w.pub&&w.ip&&w.reach) s2.push('From an outside host: browse to http://'+webAddr(w)+' and get the web page of '+w.d.name+' ('+w.ip+').'); }); }
  configs.forEach(function(K){ var d=K.d, rs=C.ranges[d.id]||[];
    rs.forEach(function(x){ var q=x.r.d, p0=x.pr.ports[0], where=rlabel(x.pr.parts), vg=String((st.vlans[x.vlan]||{}).gw||'').trim()||'<gateway IP>', rec=String(d.cfg.errSec||'').trim();
      if(q.starv) proofs.push({dev:K.name,what:'DHCP starvation (VLAN '+x.vlan+')',cmd:'show ip dhcp snooping',expect:'snooping on VLAN '+x.vlan+'; rate limit '+(d.cfg.starvRate||'10')+' on '+where+'; uplinks trusted',atk:'sudo timeout 10 yersinia dhcp -attack 1 -interface eth0',after:'show interfaces status err-disabled lists the attacker port (dhcp-rate-limit'+((q.mac||q.ipsgm)?' or psecure-violation':'')+'). show ip dhcp snooping binding still holds only the real PCs. A normal PC on another port still gets an address.',ws:'dhcp'});
      if(q.rogue) proofs.push({dev:K.name,what:'Rogue DHCP (VLAN '+x.vlan+')',cmd:'show ip dhcp snooping',expect:'snooping on VLAN '+x.vlan+'; only the uplinks are trusted',atk:'sudo timeout 60 dnsmasq -d --port=0 --interface=eth0 --bind-interfaces --dhcp-range=<fake first IP>,<fake last IP>,60s --dhcp-option=3,<attacker IP> --dhcp-authoritative',after:'A PC on another port runs ipconfig /release and /renew during the 60 s: it still gets the real gateway '+vg+'. show ip dhcp snooping statistics: drops on the untrusted port.',ws:'dhcp'});
      if(q.dai) proofs.push({dev:K.name,what:'ARP poisoning (VLAN '+x.vlan+')',cmd:'show ip arp inspection vlan '+x.vlan,expect:'Configuration Enabled, Operation Active. During an attack: show ip arp inspection statistics shows drops',atk:'sudo timeout 30 arpspoof -i eth0 -t <victim PC IP> '+vg,after:'show ip arp inspection statistics vlan '+x.vlan+': Dropped rises. The switch console prints %SW_DAI-4-DHCP_SNOOPING_DENY with the attacker MAC. On the victim, arp -a still shows the real MAC for '+vg+'.',ws:'arp'});
      if(q.ipsg||q.ipsgm) proofs.push({dev:K.name,what:(q.ipsgm?'IP + MAC':'IP')+' spoofing (VLAN '+x.vlan+')',cmd:'show ip verify source',expect:'filter type '+(q.ipsgm?'ip-mac':'ip')+' on '+where+', with the PC\'s leased address',atk:'sudo nmcli device set eth0 managed no ; sudo ip address flush dev eth0 ; sudo ip address add <unused IP in the VLAN>/<prefix> dev eth0 ; ping -c 3 '+vg,after:'0 replies: the switch only lets the leased address through. Put the PC back on DHCP and the ping works again.'+(q.ipsgm?' MAC part: a second MAC on the port (a laptop with a bridged VM) shuts the port: show port-security interface '+shortPort(p0)+'.':''),ws:'arp || icmp'});
      if(q.mac||q.ipsgm) proofs.push({dev:K.name,what:q.mac?'MAC flooding':'port security for mac-check',cmd:'show port-security interface '+p0,expect:'Port Security Enabled'+(q.mac?', maximum '+(d.cfg.psMax||'1')+', violation '+(d.cfg.psViol||'shutdown'):''),atk:q.mac?'sudo timeout 10 macof -i eth0':'',after:q.mac?('Security Violation Count rises'+((d.cfg.psViol||'shutdown')==='shutdown'?'; Port Status Secure-shutdown; show interfaces status err-disabled lists the port (psecure-violation)':'; the port stays up and the extra MACs are dropped')+'. show mac address-table count stays small.'+(rec?' About '+rec+' s later the console prints %PM-4-ERR_RECOVER and the port is connected again.':'')):'',ws:q.mac?'tcp.flags.syn==1':''});
      if(q.bpdu) proofs.push({dev:K.name,what:'STP attack',cmd:'show spanning-tree interface '+p0+' detail',expect:'Bpdu guard is enabled',atk:'sudo timeout 10 yersinia stp -attack 0 -interface eth0',after:'Console: %SPANTREE-2-BLOCK_BPDUGUARD, and the port goes err-disabled (bpduguard). show spanning-tree root is unchanged. Use a real Kali boot: a VM bridge can drop BPDUs before they reach the switch.',ws:'stp'});
      if(q.dtp) proofs.push({dev:K.name,what:'Switch spoofing (DTP)',cmd:'show interfaces '+p0+' switchport',expect:'Administrative Mode: static access, Negotiation of Trunking: Off',atk:'sudo timeout 20 yersinia dtp -attack 1 -interface eth0',after:'show interfaces trunk does not list the attacker port. show interfaces '+shortPort(p0)+' switchport still says static access.',ws:'dtp'}); });
    if(isSwitch(d)){ var rc=String(d.cfg.errSec||'').trim(); if(rc) proofs.push({dev:K.name,what:'Auto-recovery after '+rc+' s',cmd:'show errdisable recovery',expect:'the causes you use say Enabled; Timer interval: '+rc+' seconds',atk:'trigger one violation (see the rows above), then wait',after:'About '+rc+' s after the shutdown the console prints %PM-4-ERR_RECOVER and show interfaces status shows the port connected again. If the cause is still there, it trips again: that is expected.',ws:''});
      if(d.cfg.spanSrc&&d.cfg.spanDst) proofs.push({dev:K.name,what:'SPAN (port mirroring)',cmd:'show monitor session 1',expect:'Source Ports Both: '+d.cfg.spanSrc+'; Destination Ports: '+d.cfg.spanDst,atk:'Wireshark on the PC cabled to '+d.cfg.spanDst+', while the PC on '+d.cfg.spanSrc+' pings its gateway',after:'Wireshark shows the other PC\'s pings (ICMP it would normally never see). The monitoring PC itself loses its network access on that port: normal for a SPAN destination.',ws:'icmp'});
      if(d.cfg.dtag) proofs.push({dev:K.name,what:'Double tagging',cmd:'show interfaces trunk',expect:'Native vlan '+(d.cfg.nativeVlan||'999')+' on every trunk, and that VLAN has no PC ports',atk:'sudo python3 -c "from scapy.all import *; sendp(Ether(dst=\'ff:ff:ff:ff:ff:ff\')/Dot1Q(vlan=<old native VLAN>)/Dot1Q(vlan=<target VLAN>)/IP(dst=\'<target broadcast>\')/ICMP(),iface=\'eth0\',count=20)"',after:'show mac address-table vlan <target VLAN> has no entry for the attacker MAC, and a PC in the target VLAN running Wireshark sees none of the 20 pings.',ws:'vlan || icmp'});
      if(d.cfg.unusedShut) proofs.push({dev:K.name,what:'Unused ports shut',cmd:'show interfaces status',expect:'every unused port says disabled, in VLAN '+(d.cfg.unusedVlan||(d.cfg.dtag?'100':'999')),atk:'',after:'',ws:''});
      if(d.cfg.daiRate) proofs.push({dev:K.name,what:'ARP rate limit',cmd:'show ip arp inspection interfaces',expect:'Rate (pps) '+d.cfg.daiRate+' on the untrusted PC ports',atk:'',after:'',ws:''}); }
    if(d.type==='fw'){ var wpub=(C.webs||[]).filter(function(w){return w.pub&&w.ip&&w.reach;})[0]||(C.webs||[]).filter(function(w){return w.pub&&w.ip;})[0], wtar=wpub?(webAddr(wpub)==='<public IP>'?wpub.ip:webAddr(wpub)):'<web server public IP>';
      if(d.cfg.syn) proofs.push({dev:K.name,what:'SYN flood',cmd:'show service-policy interface outside',expect:'WEB-POLICY: embryonic-conn-max and per-client-embryonic-max, with counters',atk:'sudo timeout 20 hping3 -S -p 80 --flood '+wtar,after:'The web page still opens from another outside PC during the flood. show service-policy interface outside: current embryonic conns stays at or under the limit and the drop counters rise.',ws:'tcp.flags.syn==1 && tcp.flags.ack==0'});
      if(d.cfg.slow) proofs.push({dev:K.name,what:'Slowloris',cmd:'show service-policy interface outside',expect:'WEB-POLICY: conn-max and per-client-max, with counters',atk:'slowhttptest -c 50 -H -i 10 -r 10 -t GET -u http://'+wtar+'/ -x 24 -p 3 -l 60',after:'The tool reports service available: YES and most connections closed. show conn address '+(wpub?wpub.ip:'<web server IP>')+' never lists more than per-client-max from the attacker. The page still opens from another PC.',ws:'http || tcp.port==80'});
      if(false) proofs.push({dev:K.name,what:(d.cfg.slow?'Slowloris':'')+(d.cfg.slow&&d.cfg.syn?' + ':'')+(d.cfg.syn?'SYN flood':''),cmd:'show service-policy interface outside',expect:'WEB-POLICY with the set connection limits and counters'});
      if(d.cfg.scan) proofs.push({dev:K.name,what:'Ping sweep / port scan',cmd:'show access-list',expect:'only www to the web server is permitted from outside; everything else hits the implicit deny',atk:'sudo nmap -sn -PE '+(C.A.pub?C.A.pub.key:'<public block>')+' ; sudo nmap -sS -p 1-1024 '+wtar,after:'The sweep finds no host. The port scan shows only 80/tcp open, the rest filtered. show access-list: hits on the www line only.',ws:'icmp || tcp.flags.syn==1'}); }
    if(d.type==='router'){ if(d.cfg.antiSpoof) proofs.push({dev:K.name,what:'IP spoofing out to the Internet',cmd:'show access-lists ANTI-SPOOF',expect:'permits for the real inside subnets; the deny line counts spoofed packets',atk:'sudo timeout 5 hping3 -1 -a 1.2.3.4 8.8.8.8   (from an inside PC)',after:'show access-lists ANTI-SPOOF: the deny line count rises. A normal ping 8.8.8.8 from the same PC still works and counts on a permit line.',ws:'ip.src==1.2.3.4'});
      if(d.cfg.edgeIn) proofs.push({dev:K.name,what:'Ping sweep / port scan',cmd:'show access-lists EDGE-IN',expect:'www, established, DNS replies, echo-reply permitted; deny counts the scans',atk:'sudo nmap -sn -PE '+(C.A.pub?C.A.pub.key:'<public block>')+' ; sudo nmap -sS -p 1-1024 '+((function(){ var w0=(C.webs||[]).filter(function(w){return w.pub&&w.ip&&w.reach;})[0]; return (w0&&C.webOut&&C.webOut(w0))||C.A.stat||'<web server public IP>'; })())+'   (from outside, e.g. campus Wi-Fi)',after:'The sweep finds no host; the scan shows only 80/tcp open. show access-lists EDGE-IN: the deny line count rises, www still counts when you browse.',ws:'icmp || tcp.flags.syn==1'});
      if(d.cfg.bogonIn) proofs.push({dev:K.name,what:'Spoofed sources from the Internet',cmd:'show access-lists EDGE-ANTISPOOF',expect:'the ISP host permitted first, private and reserved sources denied, permit ip any any last; applied in on the ISP port',atk:'',after:'Hard to attack from outside in the lab (the ISP drops such sources first). Show the list, and that the Internet still works.',ws:''});
      if(d.cfg.smurf) proofs.push({dev:K.name,what:'Smurf attack',cmd:'show ip interface <inside port> | include irected',expect:'Directed broadcast forwarding is disabled',atk:'sudo timeout 10 hping3 -1 --flood -a <victim IP> <subnet broadcast address>',after:'The victim receives no flood of echo replies (Wireshark on the victim: no burst of ICMP replies).',ws:'icmp.type==0'}); }
    var tn=d.cfg.t3; if(tn&&tn.ntp&&tn.ntp.mode&&tn.ntp.mode!=='off') proofs.push({dev:K.name,what:'NTP'+(tn.ntp.auth?' with authentication':''),cmd:'show ntp status',expect:'Clock is synchronized, with a stratum one higher than its server. show ntp associations: a * in front of the server'+(d.type==='fw'?'. On the firewall the * can lag a few minutes behind the status line: it jumps its clock first (seen on rack 1D).':'. Allow 1 to 3 minutes after pasting.'),atk:'',after:'',ws:'ntp'});
    var t=d.cfg.t3; if(t&&t.aaa&&t.aaa.on) proofs.push({dev:K.name,what:'AAA ('+(t.aaa.srv==='rad'?'RADIUS':t.aaa.srv==='both'?'TACACS+ then RADIUS':'TACACS+')+', '+(t.aaa.scope==='con'?'console':t.aaa.scope==='vty'?'vty':'console + vty')+')',cmd:d.type==='fw'?'show aaa-server':'test aaa group '+(t.aaa.srv==='rad'?'radius':'tacacs+')+' <server user> <password> new-code',expect:'User successfully authenticated. Then log out and log in on the '+(t.aaa.scope==='vty'?'SSH session':'console')+' with the server user'}); });
  configs.forEach(function(K){ var tl=null; K.L.forEach(function(o){ var m; if(!tl&&(m=o.s.match(/^ip access-list extended (TIME-\S+)/))) tl=m[1]; }); if(tl) proofs.push({dev:K.name,what:'Time-limited access',cmd:'show time-range',expect:'the time-range shows (active) inside the window, (inactive) outside; show access-lists '+tl+' counts the permit line inside the window',atk:'From a PC of that VLAN: ping the allowed host (works only inside the window)'}); });
  configs.forEach(function(K){ var nm=null, who=null; K.L.forEach(function(o){ var m; if(o.auto&&/^No Internet/.test(o.auto)){ m=o.s.match(/^(?:ip access-list extended |access-list )(\S+)/); if(m) nm=m[1]; } if(nm&&!who&&(m=o.s.match(/deny ip (\S+(?: \S+)?) any$/))) who=m[1]; });
    if(nm) proofs.push({dev:K.name,what:'No Internet'+(who?' ('+(function(x){ x=String(x).replace(/^host /,''); var m=x.match(/^(\S+) (\S+)$/); if(!m) return x; var q=m[2].split('.').map(Number), bits=q.reduce(function(a,o){ var c=0; for(var b=o;b;b>>=1) c+=b&1; return a+c; },0); return m[1]+'/'+(q[0]===255?bits:32-bits); })(who)+')':''),cmd:(K.type==='fw'?'show access-list ':'show access-lists ')+nm,expect:'the deny line counts packets from that subnet to public addresses; the permits for private networks keep working',atk:'From that PC: ping 8.8.8.8 (fails) and ping the other PC (works)'}); });
  if(C.segs.some(function(s){return s.dhcp;})&&st.devices.some(function(d){return d.type==='fw';})&&C.roleIp('dhcp').length) hints.push('If PCs get no lease through the firewall: on the L3 switch run debug ip dhcp server packet, and on the firewall run show conn. The relay sends from the SVI address, so the server needs a gateway (the firewall interface) to answer it.');
  if(C.hsrpPossible&&C.segMode==='off'&&C.segs.some(function(s){return s.kind==='link'&&s.rm.filter(function(m){return m.d.type==='l3sw';}).length===2&&s.rm.length>=3;})) hints.push('The router has one static route through each L3 switch. If one L3 switch is powered off, some replies can still pick the dead one. Set "Uplink HSRP" back to Auto on the L3 switch: the routes then point at one virtual address.');
  if(st.devices.some(function(d){return d.type==='router'&&d.cfg.edgeIn;})) hints.push('With the ping sweep / port scan ACL (EDGE-IN) on a router, test pings from a PC. Pings typed on that router itself can fail, because their replies come back in through the same ACL.');
  if(st.devices.some(function(d){return d.type==='fw';})&&!C.pt) hints.push('Firewall: type enable and configure terminal by hand. A reset firewall asks for a new enable password and a yes/no question there, and pasted lines would be swallowed.');
  if(!C.pt) st.devices.forEach(function(d){ if(d.type==='fw'&&d.cfg.t3&&d.cfg.t3.ssh&&d.cfg.t3.ssh.on) hints.push(d.name+': Copy leaves out "crypto key generate rsa modulus 2048". Type it yourself after the paste. The lab firewall already has a key and asks "Do you really want to replace them? [yes/no]": answer no, the existing key is enough for SSH.'); });
  hints.push('Only 1 try per question: run every verify command before you call the examiner.');
  /* PC and server setup lines (Kali and Windows) with the real addresses */
  var hosts=[];
  Object.keys(C.mem).forEach(function(k){ var m=C.mem[k]; if(m.kind!=='host') return; var d=m.d, s=m.seg, x=C.ip[k]||{}, r=d.cfg.roles||{}, vi=(s.kind==='vlan'&&st.vlans[s.vlan])||{}, dns=vi.dns||'', p=s.net?s.net.p:null, mask=s.net?s.net.mask:'', gw=s.gw||'';
    var dh=!!x.dhcp, kali=[], win=[], check=[], note='';
    if(dh){ kali=['sudo nmcli device set eth0 managed yes','sudo nmcli device disconnect eth0','sudo nmcli device connect eth0','ip -brief address show eth0']; win=['ipconfig /release','ipconfig /renew','ipconfig'];
      note='Gets its address by DHCP'+(s.net?': expect one in '+s.net.key+(gw?', gateway '+gw:''):'')+'.'; }
    else if(x.ip&&p!=null){ kali=['sudo nmcli device set eth0 managed no','sudo ip address flush dev eth0','sudo ip address add '+x.ip+'/'+p+' dev eth0','sudo ip link set eth0 up']; if(gw) kali.push('sudo ip route replace default via '+gw); if(dns) kali.push("echo 'nameserver "+dns+"' | sudo tee /etc/resolv.conf"); kali.push('ip -brief address show eth0');
      win=['netsh interface ipv4 set address name="Ethernet" static '+x.ip+' '+mask+(gw?' '+gw:'')]; if(dns) win.push('netsh interface ipv4 set dnsservers name="Ethernet" static '+dns+' primary'); win.push('ipconfig');
      note='Static address '+x.ip+' /'+p+' (mask '+mask+')'+(gw?', gateway '+gw:', no gateway known yet')+(dns?', DNS '+dns:'')+'.'; }
    else note='No address yet: fill it in on the Addresses step.';
    var outsideHost=(d.type==='attacker'&&s.members.every(function(x){return x.d.type==='isp'||x.d.type==='attacker';}));
    if(outsideHost){ kali=[]; win=[]; check=[]; note='Outside the rack: a PC or phone on campus Wi-Fi (Wi-Fi ON, no cable to the rack). It needs no address from you.'; }
    else if(!C.pt){ kali.unshift('nmcli radio wifi off'); win.unshift('netsh interface set interface name="Wi-Fi" admin=disabled'); }
    if(gw){ check.push('ping '+gw); if(!dh) kali.push('ping -c 3 '+gw); }
    if(r.dhcp&&C.dhcp&&C.dhcp.server===d.name&&C.dhcp.hostSegs.length){ var rg=[], op=[], tg=0; C.dhcp.hostSegs.forEach(function(s2){ if(!s2.net) return; var usedN={}, g2=ip2n(s2.gw||''); if(g2!==null) usedN[g2]=1; s2.members.forEach(function(mm){ var q=C.ip[mm.key]; if(q&&q.ip) usedN[ip2n(q.ip)]=1; }); if(s2.hsrp&&s2.virt) usedN[ip2n(s2.virt)]=1;
        var a=null, b=null, ca=null; if(s2.net.bcn-s2.net.netn>4096){ a=s2.net.netn+1; b=s2.net.bcn-1; if(g2===b) b--; else if(g2===a) a++; } else for(var nn=s2.net.netn+1;nn<=s2.net.bcn-1;nn++){ if(usedN[nn]){ ca=null; continue; } if(ca===null) ca=nn; if(a===null||nn-ca>b-a){ a=ca; b=nn; } } if(a===null) return; /* the longest run of addresses no device or static host uses */
        var t='s'+(++tg); rg.push('--dhcp-range=set:'+t+','+n2ip(a)+','+n2ip(b)+','+s2.net.mask); if(s2.gw) op.push('--dhcp-option=tag:'+t+',3,'+s2.gw); });
      if(rg.length){ var dv=''; C.dhcp.hostSegs.some(function(s2){ var v2=st.vlans[s2.vlan]||{}; if(v2.dns){ dv=v2.dns; return true; } return false; }); if(!dv&&C.hasIsp) dv='8.8.8.8'; kali.push('sudo dnsmasq --no-daemon --port=0 --interface=eth0 --bind-interfaces '+rg.join(' ')+' '+op.join(' ')+(dv?' --dhcp-option=6,'+dv:'')+' --log-dhcp'); check.push('DHCP server: leave the dnsmasq window open; each lease shows DHCPDISCOVER, DHCPOFFER, DHCPREQUEST, DHCPACK'); } }
    if(r.web){ kali.push('sudo systemctl start apache2'); kali.push('curl -sI http://localhost | head -1'); check.push('web server: the last line must say HTTP/1.1 200 OK'); }
    hosts.push({name:d.name,web:!!r.web,dhcp:dh,note:note,kali:kali,win:win,check:check,ip:x.ip||'',seg:s}); });
  hosts.sort(function(a,b){ return a.name<b.name?-1:a.name>b.name?1:0; });
  /* ---- Test steps, in order, built from the canvas ---- */
  var tests=[], isNet=function(d){ return d.type==='router'||d.type==='l3sw'||d.type==='l2sw'||d.type==='fw'; }, isL3=function(d){ return d.type==='router'||d.type==='l3sw'||d.type==='fw'; };
  var adj={}; C.CE.forEach(function(p){ var a=p[0].d.id, b=p[1].d.id; (adj[a]=adj[a]||{})[b]=1; (adj[b]=adj[b]||{})[a]=1; });
  function reach(from,to){ if(!from||!to) return false; var seen={}, q=[from.id]; seen[from.id]=1; while(q.length){ var x=q.shift(); if(x===to.id) return true; Object.keys(adj[x]||{}).forEach(function(y){ if(!seen[y]){ seen[y]=1; q.push(y); } }); } return false; }
  var ports={}; C.CE.forEach(function(p){ p.forEach(function(e){ if(isNet(e.d)) (ports[e.d.id]=ports[e.d.id]||[]).push(e.port); }); });
  // 1. cables
  var t1=[]; st.devices.forEach(function(d){ var ps=ports[d.id]; if(!ps||!ps.length) return; ps=ps.slice().sort(portSort); var list=ps.map(shortPort).join(', ');
    if(d.type==='l2sw'||d.type==='l3sw'){ var vl=[]; C.CE.forEach(function(pp){ var me=pp[0].d===d?pp[0]:(pp[1].d===d?pp[1]:null), ot=me===pp[0]?pp[1]:pp[0]; if(!me||!isHost(ot.d)) return; (C.ranges[d.id]||[]).forEach(function(r){ if(r.set[me.port]) vl.push(shortPort(me.port)+' = VLAN '+r.vlan+' ('+ot.d.name+')'); }); });
      t1.push({dev:d.name,cmd:'show interfaces status | include connected',expect:list+' must be in the list. A cabled port that is missing (notconnect) has its other end in the wrong place: check with show cdp neighbors.'+(vl.length?' Check the Vlan column: '+vl.join(', ')+'. A PC port still showing VLAN 1 means the paste lost lines: paste that switch\'s block again.':'')}); }
    else if(d.type==='router') t1.push({dev:d.name,cmd:'show ip interface brief',expect:list+': up / up'});
    else if(d.type==='fw') t1.push({dev:d.name,cmd:'show interface ip brief',expect:list+': up / up'}); });
  if(t1.length) tests.push({title:'1. Cables (before anything else)',rows:t1});
  // 2. links
  var t2=[]; C.segs.forEach(function(s){ if(s.kind==='vlan'||s.kind==='wan') return; var ms=s.members.filter(function(m){ return C.ip[m.key]&&C.ip[m.key].ip; });
    for(var i=0;i<ms.length;i++){ if(!isL3(ms[i].d)) continue; for(var j=0;j<ms.length;j++){ if(i===j) continue; var a=ms[i], b=ms[j]; if(isL3(b.d)&&j<i) continue; /* one direction is enough between two network devices */
        var bip=C.ip[b.key].ip, what=b.d.name+(b.kind==='host'?' (works once that PC is set up)':b.kind==='isp'?' (the ISP)':' '+shortPort(b.port)); var fo=function(m){ var z=m.d.type==='fw'&&m.d.cfg.scan&&C.zone[m.d.id]&&C.zone[m.d.id][m.key]; return !!(z&&z.cls==='outside'); };
        if(fo(a)||fo(b)) t2.push({dev:a.d.name,cmd:'ping '+bip,expect:'.....  fails, and that is normal: the ping sweep defence (icmp deny any outside) also drops pings to and from the firewall\'s outside port. Check this link with show arp instead: an entry for the other end means the link works.'}); else t2.push({dev:a.d.name,cmd:'ping '+bip,expect:'!!!!!  '+what}); } }
    if(s.shsrp&&s.shsrp.virt){ var from=ms.filter(function(m){ return m.d.type==='router'||m.d.type==='fw'; })[0]; if(from) t2.push({dev:from.d.name,cmd:'ping '+s.shsrp.virt,expect:'!!!!!  the HSRP virtual address of the two L3 switches'}); } });
  st.devices.forEach(function(d){ if(d.type==='l3sw'&&C.segs.some(function(s){ return (s.hsrp||s.shsrp)&&s.members.some(function(m){return m.d===d;}); })) t2.push({dev:d.name,cmd:'show standby brief',expect:'every group says Active on one L3 switch and Standby on the other. None says Init.'}); });
  if(t2.length) tests.push({title:'2. Every link, device to device',rows:t2});
  // 3. Internet
  var t3=[], ispIp=C.A.isp; C.segs.forEach(function(s){ if(s.kind==='wan'){ var im=s.members.filter(function(m){return m.kind==='isp';})[0]; if(im&&C.ip[im.key]) ispIp=C.ip[im.key].ip; } });
  if(C.hasIsp&&edge){ if(edge.cfg&&edge.cfg.edgeIn) t3.push({dev:edge.name,cmd:'ping '+ispIp,expect:'.....  fails, and that is normal: EDGE-IN on the ISP port drops the ISP\'s reply (it only lets replies to the public block in). Test the Internet with the next line instead. To check the cable itself: show ip interface brief, the ISP port must be up / up.'}); else t3.push({dev:edge.name,cmd:'ping '+ispIp,expect:'!!!!!  If it fails: the ISP cable goes in the '+(C.A.isp2?'second ID port on the rack panel (ISP2, Lab 1.6 Appendix A)':'first left-most ID port on the rack panel (ISP1, Lab 1.6 Appendix A)')+'.'});
    var noNat=!!(edge.cfg&&edge.cfg.noNat);
    var pat=C.patIfOut===edge.name, wanIp=null; Object.keys(C.mem).forEach(function(k){ var m=C.mem[k]; if(!wanIp&&m.d===edge&&m.seg.kind==='wan'&&C.ip[k]) wanIp=C.ip[k].ip; });
    var patFail='.....  with PAT on the ISP interface this fails on the SSNL racks (the ISP only carries the public block to the Internet). Ping the ISP '+ispIp+' instead: that must reply.';
    var inM=null; Object.keys(C.mem).forEach(function(k){ var m=C.mem[k]; if(!inM&&m.d===edge&&m.seg.kind!=='wan'&&m.kind!=='mgmt'&&C.ip[k]&&C.ip[k].ip) inM=m; });
    if(noNat){ t3.push({dev:'A PC or server with a public address',cmd:'ping 8.8.8.8',expect:'replies. With no NAT, only public addresses reach the Internet. Do not test with ping 8.8.8.8 from '+edge.name+' source '+(inM?shortPort(inM.port):'its inside port')+' or from the firewall: their link addresses are private, so those pings fail and that is normal.'}); }
    else if(edge.type==='router'&&pat){ if(inM) t3.push({dev:edge.name,cmd:'ping 8.8.8.8 source '+inM.port,expect:patFail}); }
    else if(edge.type==='router'){ if(inM) t3.push({dev:edge.name,cmd:'ping 8.8.8.8 source '+inM.port,expect:noNat?'!!!!!  (no NAT: this works only if the ISP routes the public block back to '+edge.name+')':'!!!!!  A plain "ping 8.8.8.8" typed on '+edge.name+' fails and that is normal: it leaves with the ISP-link address, which NAT does not translate.'}); }
    var hasDef={}; configs.forEach(function(K){ hasDef[K.d.id]=K.L.some(function(l){ return /^(ip route|route \S+) 0\.0\.0\.0 0\.0\.0\.0 /.test(l.s); }); });
    if(!noNat) st.devices.forEach(function(d){ if(d===edge||!isL3(d)||!reach(d,edge)||!hasDef[d.id]) return; t3.push({dev:d.name,cmd:'ping 8.8.8.8',expect:pat?patFail:(d.type==='fw'&&d.cfg.scan)?'.....  fails, and that is normal with the ping sweep defence on this firewall (icmp deny any outside drops the replies to its own pings). Test the Internet from a PC instead.':'!!!!!'}); });
    if(edge.type==='router'&&!noNat&&pat) t3.push({dev:edge.name,cmd:'show ip nat translations',expect:'inside addresses shown as '+(wanIp||'the ISP-link address')+' (PAT on the ISP interface)'+(C.A.stat&&(C.webs||[]).some(function(w){return w.pub&&w.ip&&w.reach;})?'; the web server as its static address':'')});
    else if(edge.type==='router'&&!noNat) t3.push({dev:edge.name,cmd:'show ip nat translations',expect:'inside addresses shown as '+(C.poolOut?C.poolOut.p1+' to '+C.poolOut.p2:(C.A.pool1?C.A.pool1+' to '+C.A.pool2:'a public address'))+((C.A.stat&&(C.webs||[]).some(function(w){return w.pub&&w.ip&&w.reach&&webAddr(w)===C.A.stat;}))?'; the web server always as '+C.A.stat:'')}); }
  if(t3.length) tests.push({title:(edge&&edge.cfg&&edge.cfg.noNat)?'3. Internet (routed, no NAT)':'3. Internet through NAT',rows:t3});
  // 4. PCs
  var t4=[]; vsegs.forEach(function(s){ var r=s.ranges[0], sw=C.D[r.dev], far=(C.hasIsp&&edge&&reach(sw,edge)); t4.push({dev:'PC on '+sw.name+' '+shortPort(r.x.pr.ports[0])+' (VLAN '+s.vlan+')',cmd:(s.dhcp?'ipconfig /release · ipconfig /renew · ':'')+'ping '+s.gw+(far?' · ping 8.8.8.8':''),expect:(s.dhcp?'an address in '+s.net.key+', gateway '+s.gw+'. ':'')+'Replies.'+(far&&edge&&C.patIfOut===edge.name?' (ping 8.8.8.8 fails on the SSNL racks with PAT on the ISP interface; ping the ISP instead.)':'')}); });
  hosts.forEach(function(h){ if(h.dhcp||!h.check.length) return; var hd=st.devices.filter(function(d){return d.name===h.name;})[0], far=(C.hasIsp&&edge&&hd&&reach(hd,edge)); t4.push({dev:h.name,cmd:h.check[0]+(far?' · ping 8.8.8.8':''),expect:'Replies.'}); });
  hosts.forEach(function(h){ if(h.dhcp||!h.ip||!h.seg||h.seg.kind!=='vlan') return; var o=vsegs.filter(function(s){ return s!==h.seg&&s.vlan!==h.seg.vlan&&s.dhcp; })[0]; if(!o) return; var r=o.ranges[0], sw=C.D[r.dev];
    t4.push({dev:'PC on '+sw.name+' '+shortPort(r.x.pr.ports[0])+' (VLAN '+o.vlan+')',cmd:'ping '+h.ip,expect:'Replies from '+h.name+' in VLAN '+h.seg.vlan+': routing between the VLANs works. If only this fails, turn off the Windows firewall on '+h.name+'.'}); });
  (C.webs||[]).forEach(function(w){ if(w.pub&&w.ip&&w.reach&&C.hasIsp) t4.push({dev:'A PC outside the rack (campus Wi-Fi)',cmd:'browse to http://'+webAddr(w),expect:'the web page of '+w.d.name}); });
  if(t4.length) tests.push({title:'4. PCs (Wi-Fi OFF on every PC that is cabled to the rack)',rows:t4});
  // 5. failover
  var t5=[]; if(C.hsrpPossible){ var l3s=st.devices.filter(function(d){ return d.type==='l3sw'&&C.segs.some(function(s){ return (s.hsrp||s.shsrp)&&s.members.some(function(m){return m.d===d;}); }); });
    var beyond=null; C.segs.forEach(function(s){ if(beyond||s.kind!=='link') return; if(!s.members.some(function(m){return m.d.type==='l3sw';})) return; var rms=s.members.filter(function(m){ return (m.d.type==='router'||m.d.type==='fw')&&C.ip[m.key]&&C.ip[m.key].ip; }), rm=rms.filter(function(m){return m.d.type==='router';})[0]||rms[0]; if(rm) beyond=C.ip[rm.key].ip; });
    var beyondFor=function(d){ var c=null; C.segs.forEach(function(s){ if(c||s.kind==='vlan'||s.kind==='wan') return; var has=s.members.some(function(m){return m.d===d;}), otherL3=s.members.some(function(m){return m.d.type==='l3sw'&&m.d!==d;}); if(has&&!otherL3) return; /* a link only this switch sits on goes down with it */ var rms=s.members.filter(function(m){ return (m.d.type==='router'||m.d.type==='fw')&&C.ip[m.key]&&C.ip[m.key].ip; }), rm=rms.filter(function(m){return m.d.type==='router';})[0]||rms[0]; if(rm) c=C.ip[rm.key].ip; }); return c; };
    if(l3s.length===2) l3s.forEach(function(d,i){ beyond=beyondFor(d); var other=l3s[1-i], ps=(ports[d.id]||[]).slice().sort(portSort).map(shortPort).join(', '); t5.push({dev:d.name+' down',cmd:'Unplug at '+d.name+': '+ps+'. Wait 15 seconds. PC: ipconfig /release · ipconfig /renew'+(beyond?' · ping '+beyond:'')+'. On '+other.name+': show standby brief',expect:'The PC still gets an address and pings. '+other.name+' says Active for every group. Plug the cables back and wait 30 seconds before the next test.'}); }); }
  if(t5.length) tests.push({title:'5. One L3 switch down (pull its cables, do not power it off)',rows:t5});
  if(!C.pt){ hints.unshift('Turn Wi-Fi off on every PC that is cabled to the rack. With Wi-Fi on, pings can leave through Wi-Fi: a rack address then fails, and 8.8.8.8 can succeed while the rack is broken.');
    hints.push('A link shows up/up but nothing answers (no ARP entry on the firewall or router): unplug and replug that cable at both ends, then ping again. Seen on FW1 E1/2, 30 Nov.');
    hints.push('Kali live USB says "Input/output error" when you start dnsmasq or apache2: the USB stick could not be read. Move it to another USB port or use another PC; it is not a config fault.');
    hints.push('Static host lines for DAI / IP Source Guard: type the PC\'s own IP and MAC (ipconfig /all), not its gateway.');
    hints.push('SSNL rack: the devices reload the lab\'s basic config about 60 seconds after every boot. After a reboot wait for "Config Replace is Done" before pasting, and never power a device off to test (your config is not saved).');
    st.devices.forEach(function(d){ if(d.type==='router'&&(ports[d.id]||[]).indexOf('GigabitEthernet0/1/1')>=0) hints.push(d.name+' G0/1/1: on the SSNL lab routers this port carries the lab\'s own management link (seen on rack 1D, 29 Nov). If the paper names it, ask before unplugging the lab\'s cable; otherwise use G0/0/1.'); }); }
  var say=[]; try{ say=sayList(configs,C); }catch(e){ say=[]; }
  return {s1:s1,s2:s2,proofs:proofs,hints:hints,hosts:hosts,tests:tests,say:say}; }

/* ================= BASELINE DIFF (new lines for the next question) ================= */
var STRUCT={'enable':1,'configure terminal':1,'end':1,'copy running-config startup-config':1,'write memory':1};
function parseCfg(lines){ var g=[], blocks=[], cur=null; lines.forEach(function(s){ if(/^\s/.test(s)){ if(cur) cur.body.push(s); return; } cur=null; if(STRUCT[s]) return; cur={head:s,body:[]}; blocks.push(cur); });
  var out={globals:{},glist:[],ports:{},blk:{},order:[]};
  blocks.forEach(function(b){ if(!b.body.length){ out.globals[b.head]=1; out.glist.push(b.head); out.order.push({g:b.head}); return; }
    var m=b.head.match(/^interface (range )?(.+)$/);
    if(m){ var pr=m[1]?parseRange(m[2].replace(/\s*-\s*/g,'-').replace(/\s*,\s*/g,',')):{ports:[m[2]]}; var ports=pr?pr.ports:[m[2]]; ports.forEach(function(p){ var o=(out.ports[p]=out.ports[p]||{set:{},list:[]}); b.body.forEach(function(l){ if(!o.set[l]){ o.set[l]=1; o.list.push(l); } }); }); out.order.push({i:ports,body:b.body}); }
    else { var o2=(out.blk[b.head]=out.blk[b.head]||{set:{},list:[]}); b.body.forEach(function(l){ if(!o2.set[l]){ o2.set[l]=1; o2.list.push(l); } }); out.order.push({b:b.head,body:b.body}); } });
  return out; }
function diffCfg(base,cur){ var B=parseCfg(base||[]), N=parseCfg(cur), inc=[], gone=[], isNew={};
  B.glist.forEach(function(g){ if(!N.globals[g]){ if(/^(ip route|route) /.test(g)) inc.push('no '+g); else gone.push(g); } });
  N.order.forEach(function(o){
    if(o.g){ if(!B.globals[o.g]){ inc.push(o.g); isNew[o.g]=1; } return; }
    if(o.b){ var old=B.blk[o.b]; var fresh=o.body.filter(function(l){return !old||!old.set[l];}); if(!fresh.length) return;
      var seqOf=function(l){ var q=/^\s*(\d+)\s/.exec(l); return q?q[1]:null; }, oldSeq={}; if(old) old.list.forEach(function(l){ var q=seqOf(l); if(q) oldSeq[q]=l; });
      var clash=fresh.some(function(l){ var q=seqOf(l); return q&&oldSeq[q]&&oldSeq[q]!==l; }), tail=old&&old.list.some(function(l){ return /\bdeny\b/.test(l)&&!seqOf(l); })&&fresh.some(function(l){ return /\b(permit|deny)\b/.test(l)&&!seqOf(l); });
      if(old&&/^ip access-list extended /.test(o.b)&&(clash||tail)){ /* a reused sequence number is refused, and an un-numbered line would land after the deny: only then the list is removed and sent whole. New numbers that fit before the deny are simply added (past Q3 join, rack 1D) */ inc.push('no '+o.b); inc.push(o.b); o.body.filter(function(l){return l.trim()!=='exit';}).forEach(function(l){inc.push(l);}); inc.push(' exit'); isNew[o.b]='all'; return; }
      var nested=o.body.some(function(l){return /^\s{2,}/.test(l);});
      inc.push(o.b); (old&&!nested?fresh.filter(function(l){return l.trim()!=='exit';}):o.body.filter(function(l){return l.trim()!=='exit'||nested;})).forEach(function(l){inc.push(l);}); if(!nested) inc.push(' exit'); isNew[o.b]=old?fresh:'all'; return; }
    var groups=[], gm={}; o.i.forEach(function(p){ var old=B.ports[p]; var fresh=o.body.filter(function(l){ return l.trim()!=='exit'&&(!old||!old.set[l]); }); if(!fresh.length) return; if(fresh.some(function(l){return /vrf forwarding/.test(l);})) fresh=o.body.filter(function(l){return l.trim()!=='exit';}); /* vrf forwarding deletes the address: send the whole block */ var k=fresh.join('|'); if(!gm[k]){ gm[k]={ports:[],lines:fresh}; groups.push(gm[k]); } gm[k].ports.push(p); isNew['P:'+p]=fresh; });
    groups.forEach(function(g){ inc.push(ifaceCmdPorts(g.ports)); g.lines.forEach(function(l){inc.push(l);}); inc.push(' exit'); }); });
  return {inc:inc,gone:gone,isNew:isNew}; }
function markNew(base,K){ // returns per-line booleans for the full config
  var B=parseCfg(base||[]), flags=[], head=null, ports=null, blk=null;
  K.forEach(function(s){ if(!/^\s/.test(s)){ head=s; ports=null; blk=null; if(STRUCT[s]){ flags.push(false); return; }
      var m=s.match(/^interface (range )?(.+)$/); if(m){ var pr=m[1]?parseRange(m[2].replace(/\s*-\s*/g,'-').replace(/\s*,\s*/g,',')):{ports:[m[2]]}; ports=pr?pr.ports:[m[2]]; flags.push(ports.some(function(p){return !B.ports[p];})); return; }
      if(B.blk[s]){ blk=B.blk[s]; flags.push(false); return; } if(B.globals[s]){ flags.push(false); return; } blk='new'; flags.push(true); return; }
    if(s.trim()==='exit'){ flags.push(false); return; }
    if(ports){ flags.push(ports.some(function(p){return !B.ports[p]||!B.ports[p].set[s];})); return; }
    if(blk==='new'||!blk){ flags.push(true); return; } flags.push(!blk.set[s]); });
  return flags; }

/* ================= RUN ================= */
/* Question vs ticks: run the question reader on a copy and list what it would still set */
function qCheck(C,st){ var q=String(st.question||'').trim(); if(!q) return; var cl=JSON.parse(JSON.stringify(st)), r=detect(cl,q), out={};
  var KN={'IP + MAC spoofing':'ipsgm','IP spoofing':'ipsg','DHCP starvation':'starv','Rogue DHCP':'rogue','ARP poisoning (DAI)':'dai','MAC flooding':'mac','Switch spoofing (DTP)':'dtp','STP / BPDU guard':'bpdu'};
  function flagSet(vlan,key){ return st.devices.some(function(d){ return (d.cfg.ranges||[]).some(function(x){ return (!vlan||String(x.vlan)===String(vlan))&&x.d&&x.d[key]; }); }); }
  r.acts.forEach(function(a){ var L=a.label; if(/\(already set\)\s*$/.test(L)||/^Rack |^Appendix A/.test(L)) return;
    if(/: ports .* = VLAN /.test(L)||/DHCP keeps out/.test(L)) return; /* where ranges and keep-outs go is the student's call; the config shows them */
    var m=L.match(/^\S+ \/ VLAN (\S+) → (.+)$/); if(m&&KN[m[2]]&&flagSet(m[1],KN[m[2]])) return;
    out['a:'+L]='The question asks for this, but it is not set yet: '+L+'. Check it against the paper and set it by hand. If you left it out on purpose, ignore this.'; });
  r.hints.forEach(function(h){ if(!/add a |by hand|tick it on|add the range/i.test(h)) return;
    var m=h.match(/^(.+?)(?: on VLAN (\d+))?: tick it on the right switch range by hand/); if(m&&KN[m[1]]&&flagSet(m[2],KN[m[1]])) return;
    var m2=h.match(/has no port range(?: in VLAN (\d+))? yet: add the range, then press Detect again \((.+)\)\.$/); if(m2&&KN[m2[2]]&&flagSet(m2[1],KN[m2[2]])) return;
    if(/^Port range .* add it on the switch by hand/.test(h)) return;
    var any=function(f){ return st.devices.some(f); };
    if(/^Double tagging: tick it/.test(h)&&any(function(d){return d.cfg&&d.cfg.dtag;})) return;
    if(/^Ping sweep \/ port scan: tick it/.test(h)&&any(function(d){return d.cfg&&(d.cfg.scan||d.cfg.edgeIn);})) return;
    if(/^Smurf: tick it/.test(h)&&any(function(d){return d.cfg&&d.cfg.smurf;})) return;
    if(/^NAT without overload: tick it/.test(h)&&any(function(d){return d.cfg&&d.cfg.natNoOverload;})) return;
    if(/mentioned: tick AAA on the device by hand/.test(h)&&any(function(d){return d.cfg&&d.cfg.t3&&d.cfg.t3.aaa&&d.cfg.t3.aaa.on;})) return;
    if(/^The paper wants some ports shut down/.test(h)) return;
    if(/^Not in the tool/.test(h)){ var q1=h.match(/"([^"]+)"/); if(q1){ var key=q1[1].replace(/<[^>]*>/g,'').trim().split(/\s+/).slice(0,2).join(' ').toLowerCase(); if(key&&st.devices.some(function(d){ return String(d.cfg&&d.cfg.extra||'').toLowerCase().indexOf(key)>=0; })) return; } }
    out['h:'+h]='From the question, still to do: '+h; });
  Object.keys(out).forEach(function(k){ C.warn(out[k]); }); }
/* Two equal static routes through two L3 switches, where one switch has a single cable into the PC VLAN: pulling that cable can black-hole replies */
function pullCheck(C,configs,st,quiet){ var anyRisk=false; if(st.opts.ospf){ if(quiet) return false; if(st.opts.track) return; /* OSPF + HSRP: the active L3 switch's own uplink */
    configs.forEach(function(K){ if(K.type!=='l3sw') return; var L=K.L.map(function(l){return l.s;}); if(!L.some(function(s){return /^ standby \d+ priority 1\d\d/.test(s);})) return; if(L.some(function(s){return /^track /.test(s);})) return;
      var routed=0, cur=null, isR=false, hasIp=false; L.concat(['interface _end']).forEach(function(s){ if(/^interface /.test(s)){ if(cur&&isR&&hasIp) routed++; cur=s; isR=false; hasIp=false; return; } if(/^ no switchport/.test(s)) isR=true; if(/^ ip address /.test(s)) hasIp=true; if(!/^\s/.test(s)){ if(cur&&isR&&hasIp) routed++; cur=null; } });
      if(routed===1) C.warn(K.name+' is the active HSRP gateway and has one routed uplink. With OSPF, if only that uplink cable is pulled, '+K.name+' stays active but has no route out: PCs still get DHCP (the other switch relays) but cannot ping past the gateway. Tick "Cable-pull tracking" so the other switch takes over (proven on rack 1D).',K.name); }); return; } var ipDev={}; Object.keys(C.ip||{}).forEach(function(k){ var x=C.ip[k]; if(x&&x.ip&&C.D[k.split('|')[0]]) ipDev[x.ip]=C.D[k.split('|')[0]]; });
  var byName={}; configs.forEach(function(K){ byName[K.name]=K; });
  function n2(s){ return ip2n(s)>>>0; }
  function blocks(K){ var b={}, cur=null; K.L.forEach(function(l){ var s=l.s; if(/^interface /.test(s)){ cur=s.slice(10).trim(); b[cur]=b[cur]||[]; return; } if(/^\s/.test(s)&&cur){ if(!/^\s*exit\s*$/.test(s)) b[cur].push(s.trim()); return; } cur=null; }); return b; }
  function inList(v,list){ return String(list).split(',').some(function(p){ var m=p.trim().match(/^(\d+)(?:-(\d+))?$/); return m&&+v>=+m[1]&&+v<=+(m[2]||m[1]); }); }
  configs.forEach(function(K){ var by={}; K.L.forEach(function(l){ var m=l.s.match(/^ip route (\S+) (\S+) (\S+)$/); if(m&&m[1]!=='0.0.0.0'){ var k=m[1]+' '+m[2]; (by[k]=by[k]||[]).push(m[3]); } });
    Object.keys(by).forEach(function(k){ var nh=by[k], ds=[], risky=[]; nh.forEach(function(h){ var dv=ipDev[h]; if(dv&&dv.type==='l3sw'&&ds.indexOf(dv)<0) ds.push(dv); }); if(ds.length<2) return;
      var net=k.split(' '), nn=n2(net[0]), mm=n2(net[1]);
      ds.forEach(function(dv){ var DK=byName[dv.name]; if(!DK) return; var B=blocks(DK), vlan=null;
        Object.keys(B).forEach(function(p){ var vm=/^Vlan(\d+)$/.exec(p); if(!vm) return; B[p].forEach(function(s){ var a=s.match(/^ip address (\S+) (\S+)/); if(a&&((n2(a[1])&mm)>>>0)===nn) vlan=vm[1]; }); }); if(!vlan) return;
        var ports=[]; Object.keys(B).forEach(function(p){ var L=B[p], tr=L.indexOf('switchport mode trunk')>=0, al=null, ac=null; L.forEach(function(s){ var m; if((m=s.match(/^switchport trunk allowed vlan (\S+)/))) al=m[1]; if((m=s.match(/^switchport access vlan (\d+)/))) ac=m[1]; }); if(L.indexOf('shutdown')>=0) return;
          if((tr&&(al===null||inList(vlan,al)))||ac===vlan) ports.push(/^range /.test(p)?p+' (2+)':p); });
        if(ports.length===1&&!/\(2\+\)$/.test(ports[0])) risky.push({dv:dv,port:ports[0],vlan:vlan}); if(false) C.warn(K.name+' reaches '+net[0]+'/'+(function(m){ var b=0; while(m&0x80000000){ b++; m=(m<<1)>>>0; } return b; })(mm)+' (VLAN '+vlan+') through '+ds.map(function(x){return x.name;}).join(' and ')+' with equal static routes. If only '+dv.name+' '+ports[0].replace(/GigabitEthernet/g,'G')+' (its one cable into VLAN '+vlan+') is pulled, '+dv.name+' loses VLAN '+vlan+' but '+K.name+' still sends about half of the replies to it, and they are dropped: DHCP and pings can fail. A switch that is off or a pulled '+K.name+' cable is fine. To survive any single cable pull, tick "Routing by OSPF area 0" and "Cable-pull tracking" on an L3 switch (OSPF and tracking both proven on rack 1D).',dv.name); });
      if(risky.length&&quiet){ anyRisk=true; return; } if(risky.length){ var nb=(function(m){ var b=0; while(m&0x80000000){ b++; m=(m<<1)>>>0; } return b; })(mm); C.warn('Only matters if the examiner pulls just one access cable: '+K.name+' reaches '+net[0]+'/'+nb+' through '+ds.map(function(x){return x.name;}).join(' and ')+' with equal static routes. If only '+risky.map(function(x){ return x.dv.name+' '+x.port.replace(/GigabitEthernet/g,'G'); }).join(' or ')+' (that switch\'s one cable into VLAN '+risky[0].vlan+') is pulled, that switch loses the VLAN but '+K.name+' still sends a share of the replies to it, and they are dropped. A switch that is off, or a pulled '+K.name+' cable, is fine, so the paper\'s own "switch down" test passes as is. To cover the cable pull too, tick "Routing by OSPF area 0" and "Cable-pull tracking" (both proven on rack 1D) and be ready to say why OSPF is there.',risky.map(function(x){return x.dv.name;}).join(', ')); } }); }); return anyRisk; }
/* Suggestions: things the tool can see should probably change. Shown as a pop-up; nothing changes until "Apply". */
function suggestions(C,configs,st){ var out=[], dis=st.dismissed||{}, idx={}, QT=[];
  (st.qHist||[]).concat([st.question]).forEach(function(t){ t=String(t||'').trim(); if(t&&QT.indexOf(t)<0) QT.push(t); }); var q=QT.join('\n');
  st.devices.forEach(function(d,i){ idx[d.id]=i; });
  function add(id,title,text,apply){ if(dis[id]) return; out.push({id:id,title:title,text:text,apply:apply}); }
  var wantsStatic=/\bstatic (?:and default )?routes?\b|\bstatic routing\b/i.test(q)&&!/\b(?:no|not|without|never)\b[^.]{0,25}\bstatic (?:and default )?rout/i.test(q), saysOspf=/\bOSPF/i.test(q)&&!/\b(?:no|not|without|never)\b[^.]{0,15}\bOSPF|\bOSPF\b[^.]{0,12}\b(?:is|are|must|should|shall|may)\s+not\b/i.test(q), saysPull=/cable[^.]{0,80}(?:disconnect|pull|remov|unplug)|(?:disconnect|pull|remov|unplug)[^.]{0,40}cable/i.test(q);
  var nRt=configs.filter(function(K){ return K.type==='router'||K.type==='l3sw'; }).length;
  /* 0. the question names the routing */
  if(saysOspf&&!st.opts.ospf&&nRt>=2) add('qOspf','Turn OSPF on?','The question mentions OSPF, but OSPF is off (the tool is using static routes). Apply turns on OSPF area 0 on the routers and L3 switches.',[['opts.ospf',true]]);
  if(wantsStatic&&!saysOspf&&st.opts.ospf) add('qStatic','Turn OSPF off (static routes)?','The question asks for static routes, but OSPF is on. Apply goes back to static routes.',[['opts.ospf',false]]);
  /* 1. cable-pull layout with static routes */
  if(!st.opts.ospf&&!wantsStatic){ var risk=false; try{ risk=pullCheck({warn:function(){},ip:C.ip,D:C.D},configs,st,true); }catch(e){}
    if(risk) add('ospfTrack','Use OSPF + Cable-pull tracking?',(saysPull?'The question says a cable may be disconnected. ':'')+'The router reaches the PC VLANs through two L3 switches that each have one cable into the VLAN. With static routes, pulling only one of those cables can drop replies (a switch that is off is fine). OSPF + Cable-pull tracking survives any single cable pull (both proven on rack 1D).'+(saysPull?'':' Choose this if the examiner may pull a cable.'),[['opts.ospf',true],['opts.track',true]]); }
  /* 2. OSPF + HSRP without tracking */
  if(st.opts.ospf&&!st.opts.track&&configs.some(function(K){ return K.type==='l3sw'&&K.L.some(function(l){ return /^ standby \d+ priority 1\d\d/.test(l.s); }); }))
    add('track','Add Cable-pull tracking?','OSPF is on and there are two HSRP switches. Without tracking, pulling only the active switch\'s uplink leaves it active with no way out: PCs get DHCP but cannot ping past the gateway. Tracking hands the gateway to the other switch.',[['opts.track',true]]);
  /* 3. defences ticked that the question does not ask for (read the question once, with every defence cleared) */
  var QL=null; function qLines(){ if(QL) return QL; var cl=JSON.parse(JSON.stringify(st)); cl.devices.forEach(function(d){ (d.cfg.ranges||[]).forEach(function(r){ r.d={}; }); ['scan','syn','slow','edgeIn','antiSpoof','bogonIn','smurf','dtag'].forEach(function(k){ if(d.cfg[k]) d.cfg[k]=false; }); });
    QL=[]; QT.forEach(function(t){ var c2=JSON.parse(JSON.stringify(cl)), r=detect(c2,t); QL=QL.concat(r.acts.map(function(a){return a.label;}),r.hints); }); return QL; }
  function asks(re,vlan){ return qLines().some(function(L){ if(!re.test(L)) return false; if(vlan==null) return true; var m=L.match(/ VLAN (\d+)/); return !m||String(m[1])===String(vlan); }); }
  /* plain keyword guard: any of these words in the question counts as asking, even if the reader did not tick it */
  var KW={starv:/starv|exhaust|snooping|rate[- ]limit/i,rogue:/rogue|dhcp spoof|unauthori[sz]ed|fake|illegitimate|snooping/i,dai:/\bARP\b|\bDAI\b|arp inspection/i,ipsg:/\bIP (?:address )?spoof|source guard|IPSG|ip verify/i,ipsgm:/MAC (?:address )?spoof|IP \+ MAC|IP and MAC|source guard|IPSG/i,mac:/MAC (?:address )?flood|\bCAM\b|MAC (?:address )?table (?:overflow|flood)|port[- ]security|maximum (?:of )?\d+ MAC/i,dtp:/switch spoof|\bDTP\b|VLAN hopping|trunk(?:ing)? negotiat|dynamic trunking|nonegotiate/i,bpdu:/\bSTP\b|spanning|BPDU|root bridge|root guard|portfast/i,
    scan:/scan|sweep|reconnaiss/i,edgeIn:/scan|sweep|reconnaiss/i,syn:/\bSYN\b/i,slow:/slowloris|slow (?:http|read|post)/i,antiSpoof:/spoof/i,bogonIn:/bogon|special-use|martian|spoof[^.]{0,80}(?:into\s+(?:your|our|the)\s+network|from\s+(?:the\s+)?internet|external)|(?:external|outside|internet)[^.]{0,80}spoof|private\s+(?:source\s+)?address/i,smurf:/smurf|directed broadcast/i,dtag:/double[- ]?tag|VLAN hopping|native VLAN/i};
  function kw(k){ return KW[k]?KW[k].test(q):false; }
  /* only judge a tick against text that is a real security section and names that device: Detect is often pressed on one sentence (e.g. the NAT one) */
  var hasAtk=/defen[cd]|attack|security|protect|prevent/i.test(q);
  function named(d){ var nm=String(d.name||'').replace(/[-\/\\^$*+?.()|[\]{}]/g,'\\$&'); if(nm&&new RegExp('(^|[^\\w-])'+nm+'(?![\\w-])','i').test(q)) return true;
    if(d.type==='l2sw'||d.type==='l3sw') return /\b(?:access |distribution |layer[ -]?[23] )?switch(?:es)?\b/i.test(q); if(d.type==='fw') return /\bfirewall\b/i.test(q); if(d.type==='router') return /\b(?:edge )?router\b/i.test(q); return false; }
  if(q&&hasAtk){ var KN={ipsgm:['IP + MAC spoofing',/IP \+ MAC spoofing/],ipsg:['IP spoofing',/→ IP spoofing$|^IP spoofing(?! out)/],starv:['DHCP starvation',/DHCP starvation/],rogue:['Rogue DHCP',/Rogue DHCP/],dai:['ARP poisoning',/ARP poisoning/],mac:['MAC flooding',/MAC flooding/],dtp:['Switch spoofing (DTP)',/Switch spoofing/],bpdu:['STP / BPDU guard',/STP \/ BPDU guard/]};
    var DV={scan:['Ping sweep / port scan',/Ping sweep \/ port scan/],edgeIn:['Ping sweep / port scan',/Ping sweep \/ port scan/],syn:['TCP SYN flood',/SYN flood/],slow:['Slowloris',/Slowloris/],antiSpoof:['IP spoofing out',/IP spoofing out/],bogonIn:['Spoofed sources from the Internet',/Spoofed sources from the Internet/],smurf:['Smurf',/Smurf/],dtag:['Double tagging',/Double tagging/]};
    st.devices.forEach(function(d){ var nmd=named(d); (d.cfg.ranges||[]).forEach(function(r,j){ Object.keys(KN).forEach(function(k){ if(!nmd||!r.d||!r.d[k]||kw(k)||asks(KN[k][1])) return;
        add('unask:'+d.id+':'+j+':'+k,'Untick '+KN[k][0]+' on '+d.name+' '+r.ports+'?','The question text does not seem to ask for '+KN[k][0]+'. Unasked defences can cost marks ("dumping"). Keep it if the paper asks for it in other words.',[['devices.'+idx[d.id]+'.cfg.ranges.'+j+'.d.'+k,false]]); }); });
      Object.keys(DV).forEach(function(k){ if(!nmd||!d.cfg[k]||kw(k)||asks(DV[k][1])) return; add('unaskd:'+d.id+':'+k,'Untick '+DV[k][0]+' on '+d.name+'?','The question text does not seem to ask for '+DV[k][0]+'. Unasked defences can cost marks. Keep it if the paper asks for it in other words.',[['devices.'+idx[d.id]+'.cfg.'+k,false]]); }); });
  }
  /* 4. NTP authentication when the NTP text gives no key */
  if(/\bntp\b|\bclock\b|time source/i.test(q)&&!/\bkey\b|authenticat|\bmd5\b|password|secret/i.test(q)){ var na=[]; st.devices.forEach(function(d){ var t=d.cfg.t3&&d.cfg.t3.ntp; if(t&&t.mode&&t.mode!=='off'&&t.auth) na.push(d); });
      if(na.length) add('ntpNoKey','Untick NTP "Authenticated"?','NTP is on with a key on '+na.map(function(d){return d.name;}).join(', ')+', but the question gives no key and does not ask for authentication. The key lines would be unasked.',na.map(function(d){ return ['devices.'+idx[d.id]+'.cfg.t3.ntp.auth',false]; })); }
  /* 6. a VLAN turned static by one fixed PC's table row, while a DHCP server is set */
  var hasDhcpSrv=st.devices.some(function(d){ return (d.cfg&&d.cfg.dhcpServer)||(d.cfg&&d.cfg.roles&&d.cfg.roles.dhcp); });
  Object.keys(st.vlans||{}).forEach(function(v){ var vi=st.vlans[v]||{}; if(vi.mode!=='static'||!vi.byPc||!hasDhcpSrv) return; var pc=st.devices.filter(function(d){return d.id===vi.byPc;})[0]; if(!pc) return;
    /* only when the question puts this VLAN on DHCP, or another PC in it has no fixed address */
    var vSaysDhcp=q.split(/(?<=[.;])\s+/).some(function(se){ return new RegExp('\\bVLAN\\s*'+v+'\\b','i').test(se)&&/dhcp|obtain|lease|dynamic/i.test(se)&&!/fixed|static/i.test(se); });
    var otherDyn=(C.segs||[]).some(function(s0){ return s0.kind==='vlan'&&String(s0.vlan)===String(v)&&s0.hosts.some(function(h){ return h.d!==pc&&h.d.type!=='attacker'&&!(st.addr[h.key]&&st.addr[h.key].ip); }); });
    if(!vSaysDhcp&&!otherDyn) return;
    add('vstat:'+v,'VLAN '+v+' back to DHCP?','VLAN '+v+' has no DHCP pool or relay because '+pc.name+'\'s table row gives it a fixed address. If the other PCs in VLAN '+v+' get their address by DHCP, set it back to DHCP ('+pc.name+' keeps its fixed address; keep it out of the pool in the grid).',[['vlans.'+v+'.mode','dhcp'],['vlans.'+v+'.byPc',null]]); });
  /* 5. DHCP defences on a VLAN whose PCs use fixed addresses */
  st.devices.forEach(function(d){ (d.cfg.ranges||[]).forEach(function(r,j){ if(!r.d||!(r.d.starv||r.d.rogue)) return; if(!(C.vlanStatic?C.vlanStatic(r.vlan):((st.vlans||{})[r.vlan]||{}).mode==='static')) return;
    if(q&&((r.d.starv&&asks(/DHCP starvation/,r.vlan))||(r.d.rogue&&asks(/Rogue DHCP/,r.vlan)))&&qLines().some(function(L){ return new RegExp(' VLAN '+r.vlan+'\\b').test(L); })) return;
    add('nodhcp:'+d.id+':'+j,'Untick the DHCP defences on '+d.name+' '+r.ports+'?','VLAN '+r.vlan+' has no DHCP (its PCs use fixed addresses), so DHCP starvation / rogue DHCP there protect nothing and look like dumping.',[].concat(r.d.starv?[['devices.'+idx[d.id]+'.cfg.ranges.'+j+'.d.starv',false]]:[],r.d.rogue?[['devices.'+idx[d.id]+'.cfg.ranges.'+j+'.d.rogue',false]]:[])); }); });
  return out; }
/* one ACL per interface per direction: a second access-group silently replaces the first */
function aclClash(C,configs){ configs.forEach(function(K){ var cur=null, seen={};
  K.L.forEach(function(l){ var s=l.s, m;
    if(/^interface /.test(s)){ cur=s.slice(10).trim(); return; } if(/^line /.test(s)){ cur=s; return; } if(!/^\s/.test(s)) cur=null;
    if(cur&&(m=s.match(/^\s+ip access-group (\S+) (in|out)\s*$/))){ var k=cur+'|'+m[2]; (seen[k]=seen[k]||[]); if(seen[k].indexOf(m[1])<0) seen[k].push(m[1]); }
    else if(cur&&(m=s.match(/^\s+access-class (\S+) (in|out)/))){ var k3=cur+'|'+m[2]; (seen[k3]=seen[k3]||[]); if(seen[k3].indexOf(m[1])<0) seen[k3].push(m[1]); }
    else if((m=s.match(/^access-group (\S+) (in|out) interface (\S+)/))){ var k2='zone '+m[3]+'|'+m[2]; (seen[k2]=seen[k2]||[]); if(seen[k2].indexOf(m[1])<0) seen[k2].push(m[1]); } });
  Object.keys(seen).forEach(function(k){ var L=seen[k]; if(L.length<2) return; var p=k.split('|');
    C.warn(p[0]+' '+p[1]+' gets two ACLs ('+L.join(' and ')+'). An interface takes only one ACL per direction, so '+L[L.length-1]+' replaces '+L.slice(0,-1).join(', ')+' and that defence stops working. Put your ACL on another interface (for example the PCs\' gateway: the VLAN interface or subinterface), or add its rules into the existing ACL with "Extra lines".',K.name); }); }); }
function run(st){ var C=analyse(st), G=generate(C), paths=checks(C), base=st.baseline;
  try{ qCheck(C,st); }catch(e){} try{ pullCheck(C,G.configs,st); }catch(e){}
  var sug=[]; try{ sug=suggestions(C,G.configs,st); }catch(e){ sug=[]; }
  try{ aclClash(C,G.configs); }catch(e){}
  var configs=G.configs.map(function(K){ var lines=K.L.map(function(l){return l.s;}), o={name:K.name,type:K.type,role:K.role,L:K.L,lines:lines,ver:K.ver,part2:K.part2};
    if(base){ var b=base[K.name]; o.hasBase=!!b; var d=diffCfg(b||[],lines); o.inc=d.inc.length?['enable','configure terminal'].concat(d.inc,['end'],st.opts.save?[K.type==='fw'?'write memory':'copy running-config startup-config']:[]):[]; o.gone=d.gone; var f=markNew(b||[],lines); K.L.forEach(function(l,i){ l.isNew=f[i]; }); }
    return o; });
  return {C:C,configs:configs,warns:C.W,auto:C.auto,paths:paths,grid:gridRows(C),table:addrTable(C),demo:demo(C,G.configs),A:C.A,suggest:sug}; }
function snapshot(st){ var r=run(st), b={}; r.configs.forEach(function(k){ b[k.name]=k.lines.slice(); }); return b; }

/* ================= QUESTION DETECTOR ================= */
function getPath(o,p){ var a=p.split('.'); for(var i=0;i<a.length;i++){ if(o==null) return undefined; o=o[a[i]]; } return o; }
function setPath(o,p,v){ var a=p.split('.'); for(var i=0;i<a.length-1;i++){ if(o[a[i]]==null) o[a[i]]={}; o=o[a[i]]; } o[a[a.length-1]]=v; }
function detect(st,raw){ var acts=[], hints=[], t=String(raw||'').replace(/[–—]/g,'-').replace(/\s+/g,' ');
  t=t.replace(/\bswitch\s?ports\b/gi,'ports').replace(/\b((?:GigabitEthernet|Gi|G)\s?(\d+\/\d+\/)(\d+))\s+to\s+(?:(?:GigabitEthernet|Gi|G)\s?(\d+\/\d+\/))?(\d+)\b(?=[^.;]{0,40}\bvlan\b)/gi,function(all,a,pre,n1,pre2,n2){ return (pre2&&pre2!==pre)||(+n2<=+n1)?all:a+' - '+n2; });
  function esc(s){ return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); }
  var C=analyse(st), m;
  var ment=[]; st.devices.forEach(function(d){ var re=new RegExp('(^|[^A-Za-z0-9])'+esc(d.name)+'(?![A-Za-z0-9])','gi'), x; while((x=re.exec(t))){ ment.push({pos:x.index+x[1].length,d:d}); if(re.lastIndex===x.index) re.lastIndex++; } });
  ment.sort(function(a,b){return a.pos-b.pos;});
  function lastBefore(pos,pred){ var best=null; ment.forEach(function(x){ if(x.pos<pos&&pred(x.d)) best=x.d; }); return best; }
  function nearest(pos,pred,back,fwd){ var best=null, bd=1e9; ment.forEach(function(x){ if(!pred(x.d)) return; var dd=pos-x.pos; if(dd>=0&&dd<=back&&dd<bd){ bd=dd; best=x.d; } else if(dd<0&&-dd<=fwd&&-dd+back<bd){ bd=-dd+back; best=x.d; } }); return best; }
  var anch=[], re1=/(?:security|defen[cs]es?|protection)\s+(?:on|at|in)\s+(?:the\s+)?(?:(?:access\s+|edge\s+|distribution\s+)?(?:switch|router|firewall)\s+)?([A-Za-z][\w-]*)/gi;
  while((m=re1.exec(t))){ var d1=devByName(st,m[1]); if(d1) anch.push({pos:m.index,d:d1}); }
  var re2=/configure\s+([A-Za-z][\w-]*)\s+to\s+(?:defend|prevent|protect|stop|mitigate)/gi; while((m=re2.exec(t))){ var d2=devByName(st,m[1]); if(d2) anch.push({pos:m.index,d:d2}); }
  var re3=/\b(?:and\s+)?on\s+(?:the\s+)?(?:(?:access|edge|distribution)\s+)?(?:switch\s+|router\s+|firewall\s+)?([A-Za-z][\w-]*)\s+to\s+(?:defend|prevent|protect|stop|mitigate)/gi; while((m=re3.exec(t))){ var d3=devByName(st,m[1]); if(d3&&!anch.some(function(a){ return a.d===d3&&Math.abs(a.pos-m.index)<12; })) anch.push({pos:m.index,d:d3}); } anch.sort(function(a,b){return a.pos-b.pos;});
  anch.sort(function(a,b){return a.pos-b.pos;});
  function anchor(pos,pred){ var a=null; anch.forEach(function(x){ if(x.pos<pos) a=x.d; }); return (a&&pred(a))?a:null; }
  function tick(obj,path,val,label){ var old=getPath(obj,path); if(old===val){ acts.push({label:label+' (already set)',undo:null}); return; } setPath(obj,path,val); acts.push({label:label,undo:function(){ setPath(obj,path,old); }}); }
  function only(list){ return list.length===1?list[0]:null; }

  var rk=t.match(/rack\s*(?:no\.?|number)?\s*([1-9])\s*([a-f])(?![\w-])/i);
  var typedA=st.rack.mode==='raw'&&String((st.rack.raw||{}).edge||'').trim();
  if(rk&&typedA){ var lbl=rk[1]+rk[2].toUpperCase(); if(+rk[1]!==+st.rack.row||rk[2].toUpperCase()!==String(st.rack.col).toUpperCase()) { var or0=JSON.parse(JSON.stringify(st.rack)); st.rack.row=+rk[1]; st.rack.col=rk[2].toUpperCase(); acts.push({label:'Rack '+lbl+' noted; your typed Appendix A values are kept',undo:function(){ st.rack=or0; }}); }
    else acts.push({label:'Rack '+lbl+': your typed Appendix A values are kept',undo:null}); }
  else if(rk){ var or=JSON.parse(JSON.stringify(st.rack)); st.rack.mode='formula'; st.rack.row=+rk[1]; st.rack.col=rk[2].toUpperCase(); acts.push({label:'Rack '+rk[1]+rk[2].toUpperCase()+' → Appendix A set',undo:function(){ st.rack=or; }}); }
  else if(/appendix\s+a/i.test(t)) hints.push('Appendix A with no rack named: rack '+st.rack.row+st.rack.col+' is used. Change it in step 3 if needed.');

  // port ranges "any port G1/0/2-11 ... VLAN 10". The switch is the one named next to the range: inside "(VLAN 10, SW1 ports ...)",
  // between the range and its VLAN ("ports X on SW1 (VLAN 10)"), after it in the same sentence ("... (VLAN 20) on access switch SW1"),
  // or just before it ("On SW1 and on SW2, ports X are in VLAN 10"). Only when none of these is found is the last switch named earlier used.
  var PRT='(?:GigabitEthernet|FastEthernet|Ethernet|Gig|Gi|G|Fa|F|Eth|E)\\s?\\d+(?:\\/\\d+)+\\s*-\\s*(?:[A-Za-z]*\\d+\\/)*\\d+';
  var swM=ment.filter(function(x){ return isSwitch(x.d); }), used=[];
  function sentEnd(pos){ var e=t.slice(pos).search(/\.(?:\s|$)/); return e<0?t.length:pos+e; }
  function sentStart(pos){ var s0=t.slice(0,pos).search(/\.\s[^.]*$/); return s0<0?0:s0+2; }
  function addRange(sws,prText,vlan,how){ var pr=parseRange(prText.replace(/\s+/g,'')); if(!pr||!sws.length){ hints.push('Port range '+prText+' = VLAN '+vlan+': add it on the switch by hand.'); return; }
    sws.forEach(function(sw){ var has=(sw.cfg.ranges||[]).some(function(r){ var p2=parseRange(r.ports); return p2&&String(r.vlan)===vlan&&p2.ports.join()===pr.ports.join(); });
      if(has){ acts.push({label:sw.name+': ports '+shortPort(partsText(pr.parts))+' = VLAN '+vlan+' (already set)',undo:null}); return; }
      var r=rangeDef(); r.ports=shortPort(partsText(pr.parts)).replace(/\s/g,''); r.vlan=vlan; sw.cfg.ranges.push(r); acts.push({label:sw.name+': ports '+r.ports+' = VLAN '+vlan,undo:function(){ sw.cfg.ranges=sw.cfg.ranges.filter(function(x){return x!==r;}); }});
      if(how==='guess') hints.push('Ports '+r.ports+' (VLAN '+vlan+') were put on '+sw.name+' because it is the last switch named before them. If the paper means another switch, delete the range there and add it on the right switch.'); }); }
  // 1) "VLAN 10 (SW1 ports G1/0/1-10)" or "VLAN 10 (SITE-A, ports G1/0/2-12 of DSW1)"
  var rp1=new RegExp('vlan\\s*(\\d+)\\s*\\(([^()]{0,40}?)\\bports?\\s+('+PRT+')([^()]{0,40})\\)','gi');
  while((m=rp1.exec(t))){ var a1=m.index, b1=m.index+m[0].length, inP=swM.filter(function(x){ return x.pos>a1&&x.pos<b1; }).map(function(x){return x.d;});
    var sw1=inP.length?[inP[0]]:[]; if(!sw1.length){ var lb=lastBefore(a1,isSwitch); if(lb) sw1=[lb]; }
    addRange(sw1,m[3],m[1],inP.length?'named':'guess'); used.push([a1,b1]); }
  var rr=new RegExp('(?:\\bports?\\s+|\\b(?:or|and)\\s+|,\\s*)('+PRT+')([^.;]{0,90}?)vlan\\s*(\\d+)','gi'), lastC=null;
  while((m=rr.exec(t))){ var mi=m.index, me=m.index+m[0].length; if(used.some(function(u){ return mi>=u[0]&&mi<u[1]; })) { continue; }
    var rStart=m.index+m[0].indexOf(m[1]), rEnd=rStart+m[1].length, sws=[], how='named';
    // a) between the range and its VLAN
    var mid=swM.filter(function(x){ return x.pos>=rEnd&&x.pos<me; }); if(mid.length) sws=[mid[0].d];
    // b) after the VLAN, in the same sentence: "on/of (the) (access|distribution) (switch) SWn"
    if(!sws.length){ var se=sentEnd(me), tail=t.slice(me,se), cut=tail.search(/\bports?\b|\b(?:GigabitEthernet|Gi|G)\s?\d+\/\d+\/\d+|,\s*and\b|;/i); if(cut>=0) tail=tail.slice(0,cut); var om=/\b(?:on|of|at)\s+(?:the\s+)?(?:(?:access|distribution|layer\s*3|l3)\s+)?(?:switch\s+)?([A-Za-z][\w-]*)/gi, y;
      while((y=om.exec(tail))){ var dy=devByName(st,y[1]); if(dy&&isSwitch(dy)){ sws=[dy]; break; } } }
    // c) just before the range: "On SW1 and on SW2, ports ...", "SW1 ports ...", "any port of SW1 ..."
    if(!sws.length){ var ss=Math.max(sentStart(rStart),rStart-45), prevEnd=0; used.forEach(function(u){ if(u[1]<=rStart&&u[1]>prevEnd) prevEnd=u[1]; });
      sws=swM.filter(function(x){ return x.pos>=Math.max(ss,prevEnd)&&x.pos<rStart; }).map(function(x){return x.d;}).filter(function(d,i,a){ return a.indexOf(d)===i; });
      if(!sws.length&&lastC&&lastC.sent===sentStart(rStart)) sws=lastC.sws.slice();   // "On SW1 and on SW2, ports X are in VLAN 10 and ports Y are in VLAN 20"
      if(sws.length) lastC={sent:sentStart(rStart),sws:sws}; }
    if(!sws.length){ how='guess'; var lb2=lastBefore(rStart,isSwitch)||only(st.devices.filter(function(d){return d.type==='l2sw';})); if(lb2) sws=[lb2]; }
    addRange(sws,m[1],m[3],how); used.push([rStart,rEnd]);
    if(rr.lastIndex>rEnd+6) rr.lastIndex=rEnd+6; }

  // Option 82 kept on the snooping switch ("SW1 must go on adding its own information ... do not turn this off"): fix it on the relay
  t.split(/(?<=\.)\s+/).forEach(function(se){ if(!/(?:go\s+on|keep|continue)\s+(?:adding|inserting|to\s+add|to\s+insert)[^.]{0,40}(?:own\s+information|option\s*82|information)|option\s*82[^.]{0,40}(?:must\s+not|should\s+not|do\s+not)\s+(?:be\s+)?(?:turn|disabl|remov|switch)/i.test(se)) return;
    var sw=null; swM.forEach(function(x){ if(!sw&&se.indexOf(x.d.name)>=0) sw=x.d; }); if(!sw) sw=only(st.devices.filter(function(d){ return d.type==='l2sw'&&(d.cfg.ranges||[]).length; }));
    if(sw) tick(sw.cfg,'opt82','relay',sw.name+': option 82 kept; the relay trusts it (ip dhcp relay information trust-all)'); else hints.push('Option 82 must stay on the access switch: set "Option 82" to "keep it" in that switch\'s options.'); });
  // NAT without overload ("one host per public address", "an address is not shared")
  if(/one\s+(?:inside\s+)?(?:host|user|pc)\s+per\s+(?:public\s+)?(?:ip\s+)?address|address\s+is\s+not\s+shared|without\s+(?:overload|port\s+address\s+translation|pat)\b/i.test(t)){ var Rno=C.edges.filter(function(d){return d.type==='router';})[0]||only(st.devices.filter(function(d){return d.type==='router';})); if(Rno) tick(Rno.cfg,'natNoOverload',true,Rno.name+' → NAT without overload (one host per public address)'); else hints.push('NAT without overload: tick it on the edge router.'); }
  // NAT pool size from the question ("NAT pool overload with all the usable addresses" / "the first five usable addresses of the public block")
  (function(){ var se=t.split(/\.\s+/).filter(function(x){ return /\bnat\b|\bpool\b|public\s+ip/i.test(x); }).join('. '), W={one:1,two:2,three:3,four:4,five:5,six:6};
    var ma=/\ball\s+(?:of\s+)?(?:the\s+)?(?:\d+\s+)?usable\s+(?:public\s+)?(?:ip\s+)?addresses/i.exec(se), mf=/\bfirst\s+(\d|one|two|three|four|five|six)\s+usable\s+(?:public\s+)?(?:ip\s+)?addresses/i.exec(se);
    if(ma) tick(st.rack,'poolUse','all','NAT pool: all the usable addresses of the public block');
    else if(mf){ var nn=String(W[mf[1].toLowerCase()]||+mf[1]); tick(st.rack,'poolUse',nn,'NAT pool: the first '+nn+' usable addresses of the public block'); } })();
  // STP bridge priority ("DSW1 must be the root bridge ... with bridge priority 4096")
  (function(){ var re9=/[^.]*?(?:bridge\s+)?priority\s+(\d{1,5})[^.]*/gi, pm=null, x9; while((x9=re9.exec(t))){ if(/root|spanning|stp|bridge/i.test(x9[0])&&!/hsrp|standby|active\s+gateway/i.test(x9[0])){ pm=x9; break; } } if(!pm) return; var d0=null; swM.forEach(function(x){ if(!d0&&pm[0].indexOf(x.d.name)>=0) d0=x.d; }); if(d0) tick(d0.cfg,'stpPrio',pm[1],d0.name+': STP priority '+pm[1]); else hints.push('STP priority '+pm[1]+': type it in the root switch\'s "STP priority number" box.'); })();
  // NetFlow export source ("the exports of R1 must carry the address of R1 G0/0/0 as their source")
  (function(){ var nm=/[^.]*(?:export|netflow|flow)[^.]*?(?:source|from)[^.]*/i.exec(t); if(!nm) return; var pm2=nm[0].match(/\b(G(?:i(?:gabitEthernet)?)?\s?\d+\/\d+\/\d+)\b/i); if(!pm2) return; var dn=null; st.devices.forEach(function(d){ if(!dn&&(d.type==='router'||isSwitch(d))&&new RegExp('\\b'+esc(d.name)+'\\b').test(nm[0])) dn=d; });
    if(dn&&dn.cfg.t3&&dn.cfg.t3.netflow){ tick(dn.cfg,'t3.netflow.src',expandPort(pm2[1].replace(/\s/g,'')),dn.name+': NetFlow export source '+pm2[1]); } })();

  // NTP key number and key text: "MD5 authentication with key number 5 and key string NTP6E", "key 1 SUPERSECRET"
  t.split(/(?<=\.)\s+/).forEach(function(se){ if(!/\bntp\b|clock|\btime\b/i.test(se)) return; var km=se.match(/\bkey\s*(?:number|id|no\.?)?\s*(\d{1,5})\b(?:,?\s+(?!and\b|with\b|for\b|on\b|to\b|is\b|as\b|the\b|string\b|text\b|md5\b|key\b|named\b|called\b|on\b|between\b|must\b|should\b)["']?([A-Za-z0-9!@#$%^&*_\-]{3,})["']?)?/i), ks=se.match(/(?:key\s+string|key\s+text|string|password|named|called)\s+(?:of\s+|is\s+)?["']?([A-Za-z0-9!@#$%^&*_\-]{3,})["']?/i);
    if(km&&String(st.secrets.ntpKeyId||'1')!==km[1]){ var o1=st.secrets.ntpKeyId; st.secrets.ntpKeyId=km[1]; acts.push({label:'NTP key number '+km[1],undo:function(){ st.secrets.ntpKeyId=o1; }}); }
    var kx=se.match(/\b(?:authentication\s+)?key\s+(?!(?:number|id|no|string|text|chain|and|with|for|on|to|is|as|the|of|that|in|md5|sha\w*|authenticat\w*|password|must|should|will|be|value|named|called|used|between|from)\b)["']?([A-Za-z][A-Za-z0-9!@#$%^&*_\-]{2,})["']?/i);
    var kt=(ks&&ks[1])||(km&&km[2])||(kx&&kx[1]); if(kt&&st.secrets.ntpKey!==kt){ var o2=st.secrets.ntpKey; st.secrets.ntpKey=kt; acts.push({label:'NTP key text '+kt,undo:function(){ st.secrets.ntpKey=o2; }}); } });

  // DHCP addresses the paper keeps out of the pool: "the addresses 192.168.20.1 to 192.168.20.50 are kept for fixed hosts",
  // "the first 30 IP addresses of each of these two VLANs are not handed out", ".250 - .254 are excluded"
  (function(){ var KEEP=/exclud|reserv|\bkept\b|\bkeep\b|not\s+(?:be\s+)?(?:handed|leased|assigned|given|allocated|issued|used)|must\s+not\s+(?:hand|lease|give|assign)|fixed\s+(?:ip\s+)?address|static/i;
    var sents=t.split(/(?<=\.)\s+(?=[A-Z0-9])/), off=0, prevV=[];
    function vlansIn(x){ var r=[], y, re=/vlan\s*(\d{1,4})/gi; while((y=re.exec(x))) if(r.indexOf(y[1])<0) r.push(y[1]); return r; }
    function allV(){ var r=[]; st.devices.forEach(function(d){ (d.cfg.ranges||[]).forEach(function(g){ if(r.indexOf(String(g.vlan))<0) r.push(String(g.vlan)); }); }); return r; }
    function put(v,item){ var vi=st.vlans[v]=st.vlans[v]||{}, old=vi.excl, cur=String(old||'').split(/[,;]+/).map(function(x){return x.trim();}).filter(Boolean); if(cur.indexOf(item)>=0){ acts.push({label:'VLAN '+v+': DHCP keeps out '+item+' (already set)',undo:null}); return; }
      cur.push(item); vi.excl=cur.join(', '); acts.push({label:'VLAN '+v+': DHCP keeps out '+item,undo:function(){ if(old===undefined) delete vi.excl; else vi.excl=old; }}); }
    sents.forEach(function(se){ var vs=vlansIn(se); if(KEEP.test(se)){ var y, rr2=/(\d+\.\d+\.\d+\.\d+)\s*(?:-|to|through|until)\s*(\d+\.\d+\.\d+\.\d+)/gi, hitAny=false;
        while((y=rr2.exec(se))){ var a=ip2n(y[1]), b=ip2n(y[2]); if(a===null||b===null||b<a||b-a>4096) continue; hitAny=true;
          var v=null; Object.keys(st.vlans||{}).forEach(function(k){ var g=st.vlans[k]||{}, c=parseCidr(String(g.gw||'')+'/'+String(g.prefix||'')); if(c&&a>=c.netn&&b<=c.bcn) v=k; });
          if(!v&&vs.length===1) v=vs[0];
          if(v) put(v,y[1]+'-'+y[2]); else { st.exclPending=(st.exclPending||[]).filter(function(x){ return !(x.a===y[1]&&x.b===y[2]); }); st.exclPending.push({a:y[1],b:y[2]}); acts.push({label:'DHCP keeps out '+y[1]+' - '+y[2]+' (in whichever pool holds them)',undo:null}); } }
        var fm=se.match(/\b(first|last)\s+(\d{1,4})\s+(?:usable\s+)?(?:ip\s+)?(?:host\s+)?addresses/i);
        if(fm&&!hitAny){ var tv=vs.length?vs:(/\b(each|every|all|both)\b/i.test(se)?(prevV.length?prevV:allV()):[]); if(!tv.length) tv=allV().length===1?allV():[];
          if(tv.length) tv.forEach(function(v){ put(v,fm[1].toLowerCase()+' '+fm[2]); }); else hints.push('The paper keeps the '+fm[1].toLowerCase()+' '+fm[2]+' addresses out of DHCP: type "'+fm[1].toLowerCase()+' '+fm[2]+'" in the VLAN\'s "DHCP keep out" box on the Addresses step.'); } }
      if(vs.length) prevV=vs; });
  })();

  // roles
  var rd=/([A-Za-z][\w-]*)\s+(?:is\s+to\s+(?:function|act|serve)|functions|acts|serves|will\s+(?:function|act|serve))\s+as\s+(?:an?\s+|the\s+)?dhcp\s+server|([A-Za-z][\w-]*)\s+is\s+the\s+dhcp\s+server|dhcp\s+server\s+(?:running\s+|hosted\s+)?(?:at|on)\s+(?:the\s+)?(?:router\s+|server\s+)?([A-Za-z][\w-]*)/gi, seenD={};
  while((m=rd.exec(t))){ var dd=devByName(st,m[1]||m[2]||m[3]); if(!dd||seenD[dd.id]) continue; seenD[dd.id]=1; if(dd.type==='router'||dd.type==='l3sw') tick(dd.cfg,'dhcpServer',true,dd.name+' = DHCP server'); else if(isHost(dd)) tick(dd.cfg,'roles.dhcp',true,dd.name+' = DHCP server'); }
  /* "R1 is the edge router towards the ISP and functions as DHCP server", "DSW1 is the gateway and the DHCP server for both VLANs": the sentence's subject */
  t.split(/(?<=\.)\s+/).forEach(function(se){ var ph=/(?:functions?|acts?|serves?|is\s+to\s+(?:function|act|serve))\s+as\s+(?:an?\s+|the\s+)?dhcp\s+server|\band\s+(?:also\s+)?(?:the\s+|a\s+)?dhcp\s+server\b|\bis\s+(?:also\s+)?(?:the\s+|a\s+)?dhcp\s+server\b/i.exec(se); if(!ph) return;
    var first=null, bestPos=-1; st.devices.forEach(function(d){ if(!(d.type==='router'||d.type==='l3sw'||(isHost(d)&&d.type!=='attacker'))) return; var re=new RegExp('(^|[^A-Za-z0-9])'+esc(d.name)+'(?![A-Za-z0-9])','gi'), x; while((x=re.exec(se))){ if(x.index<ph.index&&x.index>bestPos){ bestPos=x.index; first=d; } if(re.lastIndex===x.index) re.lastIndex++; } });
    if(!first||seenD[first.id]) return; seenD[first.id]=1; if(first.type==='router'||first.type==='l3sw') tick(first.cfg,'dhcpServer',true,first.name+' = DHCP server'); else if(isHost(first)) tick(first.cfg,'roles.dhcp',true,first.name+' = DHCP server'); });
  var rp=/dhcp\s+pools?\s+on\s+(?:the\s+)?(?:router\s+)?([A-Za-z][\w-]*)/gi; while((m=rp.exec(t))){ var dp=devByName(st,m[1]); if(dp&&!seenD[dp.id]&&(dp.type==='router'||dp.type==='l3sw')){ seenD[dp.id]=1; tick(dp.cfg,'dhcpServer',true,dp.name+' = DHCP server'); } }
  var rv=/recover\w*(?:\s+(?:automatically|by\s+itself|itself|on\s+its\s+own|again))?\s+(?:after|in|within)\s+(\d+)\s*(?:s\b|sec|seconds)/i.exec(t); if(rv){ var swr=anchor(rv.index,isSwitch)||lastBefore(rv.index,isSwitch)||only(st.devices.filter(function(d){return d.type==='l2sw';})); if(swr) tick(swr.cfg,'errSec',String(rv[1]),swr.name+': auto-recover after '+rv[1]+' s'); else hints.push('Auto recovery after '+rv[1]+' s: type '+rv[1]+' in "Auto-recover after (s)" on the switch.'); }
  var rsu=/[^.]*(?:port\s+(?:must|should|is\s+to)\s+(?:stay|remain)\s+(?:up|enabled)|(?:must|should)\s+not\s+(?:be\s+)?shut\s*down|without\s+shutting|port\s+stays\s+up)[^.]*/i.exec(t);
  if(rsu&&t.split(/\.\s+/).some(function(se){ return se.indexOf(rsu[0].trim().slice(0,30))<0&&/\bmac\b/i.test(se)&&/(?:should|must|will|is\s+to)\s+be\s+shut\s*down|shuts?\s+(?:the\s+)?port\s+down/i.test(se); })){ hints.push('The paper wants some ports shut down and others kept up on a violation. The tool has one port security violation mode per switch: set it for the bigger range, and type the other range\'s "switchport port-security violation ..." line by hand.'); rsu=null; }
  function swBefore(pos,win){ var a=Math.max(0,pos-(win||140)), seg=t.slice(a,pos), best=null, bi=-1; st.devices.forEach(function(d){ if(!isSwitch(d)) return; var re=new RegExp('(^|[^\\w-])'+d.name.replace(/[-]/g,'\\-')+'(?![\\w-])','gi'), mx; while((mx=re.exec(seg))){ if(mx.index>bi){ bi=mx.index; best=d; } } }); return best; }
  if(rsu){ var vio=/\blog/i.test(rsu[0])?'restrict':'protect', kw0=rsu[0].search(/port\s+(?:must|should|is\s+to)\s+(?:stay|remain)|must\s+not\s+(?:be\s+)?shut|without\s+shutting|port\s+stays\s+up/i), sws2=swBefore(rsu.index+(kw0<0?0:kw0),160)||anchor(rsu.index,isSwitch)||lastBefore(rsu.index+rsu[0].length,isSwitch)||only(st.devices.filter(function(d){return d.type==='l2sw';}));
    if(sws2) tick(sws2.cfg,'psViol',vio,sws2.name+': port security violation '+vio+' (port stays up'+(vio==='restrict'?', drop + log':', drop only')+')'); else hints.push('"Port stays up": set port security violation to '+vio+' on the switch.'); }
  var rw=/web\s+server\s+(?:hosted\s+|running\s+)?(?:at|on)\s+(?:the\s+)?([A-Za-z][\w-]*)/gi, seenW={};
  while((m=rw.exec(t))){ var dw=devByName(st,m[1]); if(dw&&isHost(dw)&&!seenW[dw.id]){ seenW[dw.id]=1; tick(dw.cfg,'roles.web',true,dw.name+' = web server (reachable from outside)'); } }
  if(!Object.keys(seenW).length&&t.split(/\.\s+/).some(function(se){ return /(?:visit|access|reach|browse\s+to|open)\s+(?:the\s+)?web\s*(?:server|page|site)\b/i.test(se)&&/\bexternal|\binternet\b|\boutside\b|\bpublic\b/i.test(se); })&&!st.devices.some(function(d){ return d.cfg&&d.cfg.roles&&d.cfg.roles.web; })){
    var wc=st.devices.filter(function(d){ return isHost(d)&&/web|www/i.test(d.name); }); if(!wc.length) wc=st.devices.filter(function(d){ return d.type==='server'; });
    if(wc.length===1) tick(wc[0].cfg,'roles.web',true,wc[0].name+' = web server (reachable from outside)'); else hints.push('Web server: tick the Web role on the right PC or server by hand.'); }

  // attacks
  var work=t.toLowerCase(), found=[];
  function scan(re,kind){ var x; re.lastIndex=0; while((x=re.exec(work))){ found.push({pos:x.index,end:x.index+x[0].length,kind:kind}); work=work.slice(0,x.index)+new Array(x[0].length+1).join('#')+work.slice(x.index+x[0].length); } }
  scan(/ip\s+(?:add\w*\s+)?and\s+mac\s+(?:add\w*\s+)?spoof\w*|mac\s+(?:add\w*\s+)?and\s+ip\s+(?:add\w*\s+)?spoof\w*|mac\s+(?:add\w*\s+)?spoof\w*/g,'ipsgm');
  scan(/spoof\w*\s+(?:source\s+)?(?:ip\s+)?add\w*[^.#]{0,40}?from\s+the\s+internet|(?:ip\s+)?(?:add\w*\s+)?spoof\w*[^.#]{0,60}?from\s+the\s+internet/g,'spoofin');
  scan(/ip\s+(?:add\w*\s+)?spoof\w*[^.#]{0,60}?to\s+the\s+internet/g,'spoofout');
  scan(/spoof\w*\s+(?:source\s+)?(?:ip\s+)?add\w*[^.#]{0,40}?(?:out\s+)?to\s+the\s+internet/g,'spoofout');
  scan(/spoof\w*\s+ip\s+add\w*[^.#]{0,40}?to\s+the\s+internet/g,'spoofout');
  scan(/without\s+(?:the\s+)?(?:use\s+of\s+)?nat\b|no\s+nat\s+is\s+(?:used|allowed)/g,'nonat'); scan(/\bisp\s*2\b/g,'isp2');
  scan(/ip\s+(?:add\w*\s+)?spoof\w*/g,'ipsg');
  scan(/dhcp\s+starvation/g,'starv'); scan(/rogue\s+dhcp|dhcp\s+(?:server\s+)?spoof\w*/g,'rogue'); scan(/arp\s+(?:poison\w*|spoof\w*)/g,'dai');
  scan(/mac\s+(?:add\w*\s+)?(?:table\s+)?flood\w*|cam\s+(?:table\s+)?overflow/g,'mac'); scan(/switch\s+spoof\w*|\bdtp\b|vlan\s+hopping/g,'dtp'); scan(/double[\s-]*tagg?\w*/g,'dtag');
  scan(/\bstp\b[^.#]{0,20}attack|bpdu|root\s+bridge\s+attack|spanning[\s-]tree[^.#]{0,20}attack/g,'bpdu');
  scan(/slowloris|slow\s+http/g,'slow'); scan(/syn\s+flood\w*/g,'syn'); scan(/ping\s+sweep\w*(?:\s+and\s+port\s+scan\w*)?|port\s+scan\w*/g,'scan'); scan(/smurf|directed[\s-]broadcast|amplification/g,'smurf');
  found.sort(function(a,b){return a.pos-b.pos;}); var defSw={};
  var L2N={ipsgm:'IP + MAC spoofing',ipsg:'IP spoofing',starv:'DHCP starvation',rogue:'Rogue DHCP',dai:'ARP poisoning (DAI)',mac:'MAC flooding',dtp:'Switch spoofing (DTP)',bpdu:'STP / BPDU guard'};
  var fws=st.devices.filter(function(d){return d.type==='fw';}), rts=st.devices.filter(function(d){return d.type==='router';});
  found.forEach(function(f,i){ var nextPos=(found[i+1]?found[i+1].pos:t.length), tail=t.slice(f.end,Math.min(nextPos,f.end+80)), vm=tail.match(/(?:on|in|for)\s+vlan\s*(\d+)/i), vlan=vm?vm[1]:null;
    if(L2N[f.kind]){ /* "DHCP starvation attack on SW1": the switch named right after the attack wins */
      var tm=tail.match(/^\s*(?:server\s+)?(?:attacks?\s+)?(?:on|at|in|of)\s+(?:(?:every|all|each|any)\s+(?:of\s+the\s+)?)?(?:(?:PC|access|user|host|edge)\s+)?(?:ports?\s+)?(?:(?:of|on)\s+)?(?:the\s+)?(?:(?:access\s+)?switch(?:es)?\s+)?([A-Za-z][\w-]*(?:\s*(?:,|and)\s*[A-Za-z][\w-]*)*)/i);
      var tsws=tm?tm[1].split(/\s*(?:,|\band\b)\s*/i).map(function(n){ return devByName(st,n); }).filter(function(x,i,a){ return x&&isSwitch(x)&&a.indexOf(x)===i; }):[], tsw=tsws[0]||null;
      if(tsws.length>1){ tsws.forEach(function(sx){ var rx=(sx.cfg.ranges||[]).filter(function(r){return !vlan||String(r.vlan)===vlan;}); if(!rx.length){ hints.push(sx.name+' has no port range'+(vlan?' in VLAN '+vlan:'')+' yet: add the range, then press Detect again ('+L2N[f.kind]+').'); return; } rx.forEach(function(r){ tick(r.d,f.kind,true,sx.name+' / VLAN '+r.vlan+' → '+L2N[f.kind]); }); defSw[sx.id]=sx; }); return; }
      var sw=tsw||anchor(f.pos,isSwitch), cand=st.devices.filter(function(d){ return isSwitch(d)&&(d.cfg.ranges||[]).some(function(r){return !vlan||String(r.vlan)===vlan;}); });
      if(!sw) sw=only(cand); if(!sw){ hints.push(L2N[f.kind]+(vlan?' on VLAN '+vlan:'')+': tick it on the right switch range by hand.'); return; }
      var rs=(sw.cfg.ranges||[]).filter(function(r){return !vlan||String(r.vlan)===vlan;});
      /* the sentence names ports ("MAC flooding attack on any port G1/0/2 - 12"): tick only the ranges that hold those ports */
      var pm3=tail.match(new RegExp('\\bports?\\s+(?:G1\\/0\\/\\d+\\s*-\\s*(?:G1\\/0\\/)?\\d+|'+PRT+'|(?:GigabitEthernet|Gi|G)\\s?\\d+\\/\\d+\\/\\d+)','i'));
      if(pm3){ var want=parseRange(pm3[0].replace(/^ports?\s+/i,'').replace(/\s+/g,'')); if(want&&!want.bad){ var rs2=rs.filter(function(r){ var pr=parseRange(r.ports); return pr&&pr.ports.some(function(p){ return want.ports.indexOf(p)>=0; }); }); if(rs2.length) rs=rs2; } } if(!rs.length){ hints.push(sw.name+' has no port range'+(vlan?' in VLAN '+vlan:'')+' yet: add the range, then press Detect again ('+L2N[f.kind]+').'); return; }
      rs.forEach(function(r){ tick(r.d,f.kind,true,sw.name+' / VLAN '+r.vlan+' → '+L2N[f.kind]); }); defSw[sw.id]=sw; return; }
    if(f.kind==='dtag'){ var s2=anchor(f.pos,isSwitch)||only(st.devices.filter(function(d){return d.type==='l2sw'&&(d.cfg.ranges||[]).length;}))||st.devices.filter(function(d){return d.type==='l2sw'&&(d.cfg.ranges||[]).length;})[0]||null; var nvm=t.slice(f.pos,Math.min(t.length,f.end+120)).match(/native\s+vlan\s*(\d{1,4})/i); if(s2&&nvm&&nvm[1]!=='999') tick(s2.cfg,'nativeVlan',nvm[1],s2.name+': native VLAN '+nvm[1]); if(s2) tick(s2.cfg,'dtag',true,s2.name+' → Double tagging (native VLAN 999 on all trunks)'); else hints.push('Double tagging: tick it on a switch by hand.'); return; }
    if(f.kind==='slow'||f.kind==='syn'){ var F=anchor(f.pos,function(d){return d.type==='fw';})||only(fws); if(F) tick(F.cfg,f.kind,true,F.name+' → '+(f.kind==='slow'?'Slowloris':'TCP SYN flood')+' defence'); else hints.push((f.kind==='slow'?'Slowloris':'SYN flood')+': add a firewall, then tick it.'); return; }
    if(f.kind==='scan'){ var ar=anchor(f.pos,function(d){return d.type==='router';}), F2=anchor(f.pos,function(d){return d.type==='fw';})||(!ar?only(fws):null);
      if(ar) tick(ar.cfg,'edgeIn',true,ar.name+' → Ping sweep / port scan (EDGE-IN)'); else if(F2) tick(F2.cfg,'scan',true,F2.name+' → Ping sweep / port scan defence'); else { var e0=C.edges.filter(function(d){return d.type==='router';})[0]||only(rts); if(e0) tick(e0.cfg,'edgeIn',true,e0.name+' → Ping sweep / port scan (EDGE-IN)'); else hints.push('Ping sweep / port scan: tick it on the firewall or edge router.'); } return; }
    if(f.kind==='nonat'){ var Rn=C.edges.filter(function(d){return d.type==='router';})[0]||anchor(f.pos,function(d){return d.type==='router';})||only(rts); if(Rn) tick(Rn.cfg,'noNat',true,Rn.name+' → No NAT (inside hosts use the public block)'); else hints.push('"Without NAT": right-click the edge router and tick No NAT.'); return; }
    if(f.kind==='isp2'){ if(st.rack.mode!=='raw') tick(st.rack,'isp','2','Appendix A → ISP2 (second ID port)'); else hints.push('ISP2: type the ISP2 values in the typed Appendix A boxes.'); return; }
    if(f.kind==='spoofin'){ var Ri=anchor(f.pos,function(d){return d.type==='router';})||C.edges.filter(function(d){return d.type==='router';})[0]||only(rts); if(Ri) tick(Ri.cfg,'bogonIn',true,Ri.name+' → Spoofed sources from the Internet (bogon list in on the ISP port)'); else hints.push('Spoofed sources from the Internet: tick the bogon list on the edge router.'); return; }
    if(f.kind==='spoofout'){ var R=anchor(f.pos,function(d){return d.type==='router';})||C.edges.filter(function(d){return d.type==='router';})[0]||only(rts); if(R) tick(R.cfg,'antiSpoof',true,R.name+' → IP spoofing out to the Internet (ANTI-SPOOF)'); else hints.push('IP spoofing out to the Internet: tick ANTI-SPOOF on the edge router.'); return; }
    if(f.kind==='smurf'){ var R2=anchor(f.pos,function(d){return d.type==='router';})||only(rts); if(R2) tick(R2.cfg,'smurf',true,R2.name+' → Smurf defence (no ip directed-broadcast)'); else hints.push('Smurf: tick it on the router by hand.'); return; } });

  // AAA / SSH
  var ra=/tacacs\+?|radius/gi, aaaDev={};
  while((m=ra.exec(t))){ var dA=nearest(m.index,isCfg,200,90)||only(st.devices.filter(isCfg)); if(!dA){ hints.push(m[0]+' mentioned: tick AAA on the device by hand.'); continue; }
    var a=(aaaDev[dA.id]=aaaDev[dA.id]||{d:dA,tac:false,rad:false,pos:m.index}); if(/tacacs/i.test(m[0])) a.tac=true; else a.rad=true; }
  Object.keys(aaaDev).forEach(function(id){ var a=aaaDev[id], win=t.slice(Math.max(0,a.pos-140),a.pos+160).toLowerCase(), con=/console/.test(win), vty=/\bssh\b|\bvty\b|telnet|remote/.test(win), scope=(con&&!vty)?'con':(vty&&!con)?'vty':'all', srv=(a.tac&&a.rad)?'both':a.rad?'rad':'tac', o=JSON.parse(JSON.stringify(a.d.cfg.t3.aaa));
    var same=!!(o.on&&o.srv===srv&&o.scope===scope); a.d.cfg.t3.aaa.on=true; a.d.cfg.t3.aaa.srv=srv; a.d.cfg.t3.aaa.scope=scope;
    acts.push({label:a.d.name+' → '+(srv==='both'?'TACACS+ then RADIUS':srv==='rad'?'RADIUS':'TACACS+')+', '+(scope==='con'?'console only':scope==='vty'?'vty (SSH) only':'console + vty')+(same?' (already set)':''),undo:same?null:function(){ a.d.cfg.t3.aaa=o; }}); });
  (function(){ var rk=/(tacacs\+?|radius)[^.]{0,160}?\b(?:shared\s+)?(?:secret\s+)?key\s+(?:of\s+|is\s+)?["']?([A-Za-z0-9!@#$%^&*_\-]{4,})/gi, x;
    while((x=rk.exec(t))){ var isR=/radius/i.test(x[1]); tick(st.secrets,isR?'radKey':'tacKey',x[2],(isR?'RADIUS':'TACACS+')+' key '+x[2]); }
    var rh=/(tacacs\+?|radius)\s+server\s+(?:(?:is\s+)?(?:running|hosted|located)\s+)?(?:at|on)\s+(?:the\s+)?([A-Za-z][\w-]*)(\s+server)?/gi;
    while((x=rh.exec(t))){ var role=/radius/i.test(x[1])?'radius':'tacacs', hd=devByName(st,x[2]+(x[3]||''))||devByName(st,x[2]);
      if(!hd&&/^web$/i.test(x[2])) hd=st.devices.filter(function(d){ return d.cfg&&d.cfg.roles&&d.cfg.roles.web; })[0]||null;
      if(hd&&isHost(hd)) tick(hd.cfg,'roles.'+role,true,hd.name+' = '+(role==='radius'?'RADIUS':'TACACS+')+' server'); else hints.push((role==='radius'?'RADIUS':'TACACS+')+' server: tick its role on the right PC or server by hand.'); } })();
  var rs2=/\bssh\b|secure\s+remote\s+(?:access|management)/gi, sshSeen={};
  while((m=rs2.exec(t))){ var dS=nearest(m.index,isCfg,160,90); if(dS&&!sshSeen[dS.id]){ sshSeen[dS.id]=1; tick(dS.cfg,'t3.ssh.on',true,dS.name+' → SSH'); } }
  if(/redundan|is down|cable[^.]{0,30}(?:pull|remov|unplug|disconnect)/i.test(t)) hints.push('Redundancy: the tool ticks it by itself when two L3 switches share the VLANs or the switches form a loop.');
  if(/surf the internet|access the internet|reach the internet/i.test(t)) hints.push('Internet access: NAT and routes are written automatically once an ISP is cabled to the edge device.');
  if(/syslog|\bntp\b|netflow|parser view|privilege level|out-of-band|\bvrf\b/i.test(t)) hints.push('Syslog / NTP / NetFlow / views / privilege / VRF mentioned: tick them under Topic 3 on the device.');
  /* "PC-B must not be able to access the Internet", "PCs in VLAN 40 cannot access the Internet", "PC-A can access the Internet but PC-B cannot":
     only when the subject stands right before the negation and the verb is followed by "the Internet" */
  (function(){ var SUBJ="((?:PCs?|hosts?|users?)\\s+(?:in|on|of)\\s+VLAN\\s*\\d+|VLAN\\s*\\d+(?:\\s+(?:PCs?|hosts?|users?))?|[A-Za-z][\\w-]*\\d[\\w-]*|[A-Za-z]+-[A-Za-z0-9][\\w-]*)";
    var NEG="(?:must\\s+not|cannot|can\\s+not|can't|should\\s+not|shall\\s+not|may\\s+not|(?:is|are)\\s+not\\s+(?:allowed|permitted|able)\\s+to|(?:is|are)\\s+(?:blocked|denied|prevented)\\s+from|(?:is|are)\\s+unable\\s+to)";
    var VERB="(?:be\\s+able\\s+to\\s+)?(?:access(?:ing)?|reach(?:ing)?|brows(?:e|ing)|surf(?:ing)?|us(?:e|ing)|connect(?:ing)?\\s+to|go(?:ing)?\\s+out\\s+to)\\s+(?:the\\s+)?internet\\b(?!\\s+(?:with|using|unless|without|through|via|except|by|if|when)\\b)";
    var SUBJI="(?:"+SUBJ.slice(1,-1)+")", SUBJ2="("+SUBJI+"(?:\\s*(?:,|and)\\s*"+SUBJI+")*)";
    var re1=new RegExp(SUBJ2+"\\s+"+NEG+"\\s+"+VERB,"gi"), re2=new RegExp("\\b(?:access|reach|browse|use)\\s+(?:the\\s+)?internet\\b[^.;]{0,60}?\\b(?:but|while|whereas)\\s+"+SUBJ2+"\\s+(?:is\\s+not|are\\s+not|isn't|aren't|cannot|can't|can\\s+not|must\\s+not|does\\s+not|do\\s+not|should\\s+not)(?:\\s+(?:be\\s+)?(?:able|allowed|permitted)(?:\\s+to)?)?\\s*(?=[.;,)]|$)","gi"), mm, subs=[];
    function split(x){ return x.split(/\s*(?:,|\band\b)\s*/i).filter(function(y){ return y&&y.trim(); }); }
    while((mm=re1.exec(t))) subs=subs.concat(split(mm[1])); while((mm=re2.exec(t))) subs=subs.concat(split(mm[1]));
    var re3=new RegExp("\\b(?:block|prevent|stop|bar|deny)\\s+"+SUBJ2+"\\s+from\\s+(?:accessing|reaching|using|browsing)\\s+(?:the\\s+)?internet\\b(?!\\s+(?:with|using|unless|without|through|via|except|by|if|when)\\b)","gi"); while((mm=re3.exec(t))) subs=subs.concat(split(mm[1]));
    if(!subs.length&&/\binternet\b/i.test(t)&&/\bbut\s+not\s+(?:to\s+)?(?:the\s+)?internet\b|\bno\s+(?:internet\s+access|access\s+to\s+the\s+internet)\b|\bdenied\s+(?:internet\s+access|access\s+to\s+the\s+internet)\b|\bblocked\s+from\s+(?:the\s+)?internet\b|\bwithout\s+internet\s+access\b/i.test(t)) hints.push('Some PC may be barred from the Internet: if so, tick "No Internet for this VLAN" on its port range (or "No Internet" on a fixed-address PC).');
    function hostRange(h){ var hit=null; st.cables.forEach(function(c){ if(hit) return; var me=c.a.dev===h.id?c.a:(c.b.dev===h.id?c.b:null), ot=me===c.a?c.b:c.a; if(!me) return; var sw=st.devices.filter(function(x){return x.id===ot.dev;})[0]; if(!sw||!isSwitch(sw)) return;
        (sw.cfg.ranges||[]).forEach(function(r){ var pr=parseRange(r.ports); if(!hit&&pr&&!pr.bad&&pr.ports.indexOf(expandPort(ot.port))>=0) hit={sw:sw,r:r}; }); }); return hit; }
    subs.forEach(function(sj){ var vm=sj.match(/vlan\s*(\d+)/i);
      if(vm){ var v=vm[1], any=false; st.devices.forEach(function(sw){ if(!isSwitch(sw)) return; (sw.cfg.ranges||[]).forEach(function(r){ if(String(r.vlan)===v){ tick(r,'noNet',true,sw.name+' / VLAN '+v+' → No Internet'); any=true; } }); });
        if(!any) hints.push('VLAN '+v+' must not reach the Internet: add its port range, then tick "No Internet for this VLAN" by hand.'); return; }
      var h=devByName(st,sj); if(!h||!isHost(h)||h.type==='attacker') return;
      var fixed=st.addr[h.id+'|NIC']&&st.addr[h.id+'|NIC'].ip, hr=hostRange(h);
      if(fixed||(!hr&&h.type==='server')){ tick(h.cfg,'noNet',true,h.name+' → No Internet'); return; }
      if(hr){ tick(hr.r,'noNet',true,hr.sw.name+' / VLAN '+hr.r.vlan+' ('+h.name+'\'s ports) → No Internet'); return; }
      hints.push(h.name+' must not reach the Internet: tick "No Internet for this VLAN" on its port range by hand.'); });
    var on=/\bonly\s+(?:[A-Za-z][\w-]*\d[\w-]*|[A-Za-z]+-[A-Za-z0-9][\w-]*|(?:PCs?|hosts?|users?)\s+in\s+VLAN\s*\d+)\s+(?:can|may|is\s+allowed\s+to|are\s+allowed\s+to)\s+(?:access|reach|use|browse)\s+(?:the\s+)?internet\b/i.exec(t);
    if(on) hints.push('"Only … can access the Internet": tick "No Internet" on the port ranges of the other PCs.'); })();
  /* "PCs in VLAN 20 may reach PC-S only on weekdays from 08:00 to 18:00" -> Time-limited access on VLAN 20's port ranges */
  t.split(/(?<=\.)\s+/).forEach(function(se){ if(!/\bonly\b/i.test(se)) return; var vm=se.match(/\bVLAN\s*(\d+)/i), tm=se.match(/(\d{1,2}[:.]?\d{2})\s*(?:to|-|until|and|till)\s*(\d{1,2}[:.]?\d{2})/i), dm=se.match(/\b(weekdays?|monday\s+to\s+friday|mon(?:day)?\s*-\s*fri(?:day)?|weekends?|saturday\s+and\s+sunday|daily|every\s+day)\b/i);
    if(!vm||!tm||!dm) return; var days=/week\s*end|saturday/i.test(dm[1])?'weekend':/daily|every/i.test(dm[1])?'daily':'weekdays';
    var am=se.match(/\b(?:reach|access|connect\s+to|use)\s+(?:the\s+)?([A-Za-z][\w-]*|\d+\.\d+\.\d+\.\d+(?:\/\d+)?)/i), dst=''; if(am&&!/^internet$/i.test(am[1])){ var dv=devByName(st,am[1]); dst=dv?dv.name:(ip2n(am[1].split('/')[0])!==null?am[1]:''); if(!dst) return; }
    var fx=function(x){ x=x.replace('.',':'); return /:/.test(x)?x:x.slice(0,-2)+':'+x.slice(-2); }, f=fx(tm[1]), to=fx(tm[2]), any=false;
    st.devices.forEach(function(sw){ if(!isSwitch(sw)) return; (sw.cfg.ranges||[]).forEach(function(r){ if(String(r.vlan)!==vm[1]) return; any=true; r.tw=r.tw||{};
      if(r.tw.on&&r.tw.dst===dst&&r.tw.days===days&&r.tw.from===f&&r.tw.to===to){ acts.push({label:sw.name+' / VLAN '+vm[1]+' → Time-limited access (already set)',undo:null}); return; }
      var old=JSON.parse(JSON.stringify(r.tw)); r.tw={on:true,dst:dst,days:days,from:f,to:to}; acts.push({label:sw.name+' / VLAN '+vm[1]+' → Time-limited access to '+(dst||'the Internet')+', '+days+' '+f+'-'+to,undo:function(){ r.tw=old; }}); }); });
    if(!any) hints.push('Time-limited access for VLAN '+vm[1]+': add its port range first, then press Detect again.'); });
  /* more switch and Topic 3 wordings (Paper G): port-security maximum, root guard, unused ports, SSH only from a VLAN, domain, local user, privilege level, parser view, VLAN names, quiet-mode */
  (function(){ function sentOf(i){ var a=t.lastIndexOf('.',i)+1, b=t.indexOf('.',i); return t.slice(a,b<0?t.length:b+1); }
    function swIn(se){ return st.devices.filter(function(d){ return isSwitch(d)&&new RegExp('(^|[^\\w-])'+d.name.replace(/[-]/g,'\\-')+'(?![\\w-])','i').test(se); }); }
    function vnet(v){ var vi=(st.vlans||{})[v]||{}, c=parseCidr(String(vi.gw||'')+'/'+String(vi.prefix||'')); return c?c.net+'/'+c.p:null; }
    var mm;
    var pm=/(?:at\s+most|maximum\s+(?:of\s+)?|max\.?\s+|up\s+to|no\s+more\s+than)\s*(\d{1,3})\s+MAC\s+address/i.exec(t); if(pm){ var w1b=swBefore(pm.index,120), w1=w1b?[w1b]:swIn(sentOf(pm.index)); if(w1.length===1) tick(w1[0].cfg,'psMax',pm[1],w1[0].name+': port security maximum '+pm[1]); else hints.push('Port security maximum '+pm[1]+': type it in "Port-security max" on the switch.'); }
    var rg=/(?:refuse|reject|block|stop|prevent|ignore)[^.]{0,60}\b(?:better|superior|lower|new|another|rogue|different)\s+root\b|\broot\s+guard\b/i.exec(t); if(rg){ var se1=sentOf(rg.index), w2=st.devices.filter(function(d){ return isSwitch(d)&&new RegExp('(^|[^\\w-])'+d.name.replace(/[-]/g,'\\-')+'(?![\\w-])','i').test(se1.split(/\b(?:from|offered by|sent by)\b/i)[0]); });
      if(!w2.length) w2=st.devices.filter(function(d){ return d.type==='l3sw'; }).slice(0,1); if(w2.length) w2.forEach(function(x){ tick(x.cfg,'rootGuard',true,x.name+' → Root guard on its downlinks'); }); else hints.push('Root guard: tick it on the root switch.'); }
    var un=/[^.]*\bunused\s+(?:switch\s*)?ports?\b[^.]*/i.exec(t); if(un&&/shut/i.test(un[0])){ var w3=swIn(un[0]); if(!w3.length) w3=st.devices.filter(function(d){ return d.type==='l2sw'; }); var uv=un[0].match(/\bVLAN\s*(\d{1,4})/i);
      w3.forEach(function(x){ tick(x.cfg,'unusedShut',true,x.name+' → Shut the unused ports'+(uv?' (VLAN '+uv[1]+')':'')); if(uv) tick(x.cfg,'unusedVlan',uv[1],x.name+': unused ports in VLAN '+uv[1]); }); }
    var so=/\bSSH\b[^.]*?\bonly\s+from\s+(?:the\s+)?(?:PCs?\s+|hosts?\s+|users?\s+)?(?:in|on|of)?\s*VLAN\s*(\d{1,4})|\bonly\s+from\s+(?:the\s+)?(?:PCs?\s+|hosts?\s+)?(?:in|on)\s+VLAN\s*(\d{1,4})[^.]*\bSSH\b/i.exec(t);
    if(so){ var v1=so[1]||so[2], dS=nearest(so.index,isCfg,200,120), net=vnet(v1); if(dS){ tick(dS.cfg,'t3.ssh.on',true,dS.name+' → SSH'); tick(dS.cfg,'t3.ssh.acl',true,dS.name+' → SSH only from VLAN '+v1); if(net) tick(dS.cfg,'t3.ssh.aclNet',net,dS.name+': SSH allowed from '+net); else hints.push('SSH only from VLAN '+v1+': type that VLAN\'s network in "Allowed network" (set the VLAN\'s gateway first).'); } }
    st.secretsSeen=st.secretsSeen||{}; var dm=/\bdomain(?:\s+name)?\s+(?:of\s+|is\s+)?["']?([a-z0-9-]+(?:\.[a-z0-9-]+)+)["']?/i.exec(t); if(dm){ st.secretsSeen.domain=true; if(st.secrets.domain!==dm[1]) tick(st.secrets,'domain',dm[1],'Domain name '+dm[1]); }
    var lu=/\blocal\s+user(?:name)?\s+["']?([A-Za-z][\w-]*)["']?\s*\(?\s*(?:with\s+(?:the\s+)?)?(?:secret|password)\s+["']?([^\s,;)"']+)/i.exec(t);
    if(lu){ st.secretsSeen.user=true; st.secretsSeen.pass=true; if(st.secrets.user!==lu[1]) tick(st.secrets,'user',lu[1],'Local username '+lu[1]); if(st.secrets.pass!==lu[2]) tick(st.secrets,'pass',lu[2],'Local password '+lu[2]); }
    var pv=/\buser\s+["']?([A-Za-z][\w-]*)["']?\s*\(?\s*(?:secret|password)\s+["']?([^\s,;)"']+)["']?\s*\)?\s*(?:logs?\s+in\s+)?at\s+privilege\s+level\s+(\d{1,2})(?:[^.]*?\b(?:can\s+)?run\s+([^.]+?))?\./i.exec(t);
    if(pv){ var dP=nearest(pv.index,isCfg,260,160)||only(st.devices.filter(function(d){return d.type==='router';})); if(dP){ tick(dP.cfg,'t3.priv.on',true,dP.name+' → privilege level '+pv[3]+' user '+pv[1]); tick(dP.cfg,'t3.priv.user',pv[1],dP.name+': privilege user '+pv[1]); tick(dP.cfg,'t3.priv.pass',pv[2],dP.name+': privilege user secret'); tick(dP.cfg,'t3.priv.level',pv[3],dP.name+': privilege level '+pv[3]);
      if(pv[4]){ var cm=pv[4].replace(/\s+and\s+/gi,'\n').replace(/\s*,\s*/g,'\n').trim(); tick(dP.cfg,'t3.priv.cmds',cm,dP.name+': level '+pv[3]+' may run '+cm.replace(/\n/g,', ')); } } }
    var vw=/\b(?:parser\s+|CLI\s+)?view\s+["']?([A-Za-z][\w-]*)["']?\s+(?:lets|allows|for)\s+(?:the\s+)?user\s+["']?([A-Za-z][\w-]*)["']?\s*\(?\s*(?:secret|password)\s+["']?([^\s,;)"']+)["']?\s*\)?\s*(?:to\s+)?run\s+(?:only\s+)?([^.]+?)\./i.exec(t);
    if(vw){ var dV=nearest(vw.index,isCfg,260,160)||only(st.devices.filter(function(d){return d.type==='router';})); if(dV){ var vc=vw[4].replace(/\s+and\s+/gi,'\n').replace(/\s*,\s*/g,'\n').trim(); tick(dV.cfg,'t3.view.on',true,dV.name+' → parser view '+vw[1]); tick(dV.cfg,'t3.view.name',vw[1],dV.name+': view '+vw[1]); tick(dV.cfg,'t3.view.user',vw[2],dV.name+': view user '+vw[2]); tick(dV.cfg,'t3.view.userPass',vw[3],dV.name+': view user secret'); tick(dV.cfg,'t3.view.cmds',vc,dV.name+': view commands '+vc.replace(/\n/g,', ')); } }
    var vn=[]; var rvn=/\bname\s+VLAN\s*(\d{1,4})\s+["']?([A-Za-z][\w-]*)["']?|\bVLAN\s*(\d{1,4})\s+(?:is\s+)?(?:named|called)\s+["']?([A-Za-z][\w-]*)["']?/gi; while((mm=rvn.exec(t))) vn.push((mm[1]||mm[3])+' '+(mm[2]||mm[4]));
    var rvn2=/\band\s+VLAN\s*(\d{1,4})\s+["']?([A-Z][\w-]*)["']?/g; if(vn.length){ var vt=t.slice(rvn.lastIndex||0); } (t.match(/\bname\s+VLAN\s*\d{1,4}\s+["']?[A-Za-z][\w-]*["']?\s+and\s+VLAN\s*\d{1,4}\s+["']?[A-Za-z][\w-]*/gi)||[]).forEach(function(x){ var y=x.match(/and\s+VLAN\s*(\d{1,4})\s+["']?([A-Za-z][\w-]*)/i); if(y) vn.push(y[1]+' '+y[2]); });
    if(vn.length){ var cur={}; String(st.secrets.vlanNames||'').replace(/(\d{1,4})\s*[=:]?\s*([A-Za-z][\w-]*)/g,function(_,n,nm){ cur[n]=nm; return _; }); vn.forEach(function(x){ var p=x.split(' '); cur[p[0]]=p[1]; }); var vs=Object.keys(cur).map(function(k){ return k+' '+cur[k]; }).join(', '); if(vs!==st.secrets.vlanNames) tick(st.secrets,'vlanNames',vs,'VLAN names: '+vs); }
    var qm=/\b(?:block|blocks|blocked)\b[^.]*\b(?:but|except)\b[^.]*?\b(?:PCs?|hosts?|users?)\s+(?:in|on)\s+VLAN\s*(\d{1,4})[^.]*\b(?:still|able|allowed)\b/i.exec(t);
    if(qm){ var dQ=nearest(qm.index,isCfg,220,120)||only(st.devices.filter(function(d){return d.type==='router';})), qn=vnet(qm[1]); if(dQ){ tick(dQ.cfg,'t3.login.block',true,dQ.name+' → login block'); if(qn) tick(dQ.cfg,'t3.login.quietNet',qn,dQ.name+': VLAN '+qm[1]+' may still log in during the block (quiet-mode)'); else hints.push('Login quiet-mode: type VLAN '+qm[1]+'\'s network in "Still allowed to log in during the block".'); } }
    var lb=/after\s+(\d+)\s+failed\s+login\s+attempts?\s+within\s+(\d+)\s+seconds?[^.]*?\bblocks?\b[^.]*?\bfor\s+(\d+)\s+seconds?/i.exec(t);
    if(lb){ var dL=nearest(lb.index,isCfg,220,120)||only(st.devices.filter(function(d){return d.type==='router';})); if(dL){ tick(dL.cfg,'t3.login.block',true,dL.name+' → login block'); tick(dL.cfg,'t3.login.attempts',lb[1],dL.name+': '+lb[1]+' attempts'); tick(dL.cfg,'t3.login.within',lb[2],dL.name+': within '+lb[2]+' s'); tick(dL.cfg,'t3.login.blockFor',lb[3],dL.name+': block for '+lb[3]+' s'); } } })();
  /* HSRP priority, NetFlow export interval, syslog, NetFlow, NTP (Topic 3 wordings) */
  (function(){ var mm;
    var hp=/\bHSRP\b[^.]*?\bpriority\s+(?:of\s+|value\s+)?(\d{3})\b|\bpriority\s+(?:of\s+|value\s+)?(\d{3})\b[^.]*?\bHSRP\b|\bactive\s+(?:gateway|router|switch)\b[^.]*?\bpriority\s+(?:of\s+)?(\d{3})\b/i.exec(t);
    if(hp){ var pv=hp[1]||hp[2]||hp[3]; if(+pv>100&&+pv<=255) tick(st.opts,'hsrpPri',pv,'HSRP priority '+pv+' on the active switch'); }
    var ct=/(?:cache\s+timeout|cache\b[^.]{0,30}\bexport\w*\s+every|export\w*\s+(?:the\s+)?(?:netflow\s+)?cache\s+every|active\s+timeout|every\s+\d+\s+seconds?[^.]{0,40}\b(?:netflow|cache|flows?)\b|\b(?:netflow|flows?)\b[^.]{0,60}every\s+\d+\s+seconds?)[^.]*/i.exec(t);
    var nfDevs=st.devices.filter(function(d){ return isCfg(d)&&d.type!=='fw'; });
    if(ct){ var cs=ct[0].match(/(\d+)\s*(?:s\b|sec|seconds)/i)||t.slice(Math.max(0,ct.index-60),ct.index+ct[0].length).match(/(\d+)\s*(?:s\b|sec|seconds)/i), dC=nearest(ct.index,isCfg,200,120)||only(st.devices.filter(function(d){return d.cfg&&d.cfg.t3&&d.cfg.t3.netflow&&d.cfg.t3.netflow.on;}))||only(st.devices.filter(function(d){return d.type==='router';}));
      if(cs&&dC){ tick(dC.cfg,'t3.netflow.on',true,dC.name+' → NetFlow'); tick(dC.cfg,'t3.netflow.cacheT',cs[1],dC.name+': NetFlow export every '+cs[1]+' s (cache timeout active)'); } else hints.push('NetFlow export interval: type the seconds in "Export every N seconds" on the NetFlow device.'); }
    var LV={'0':'emergencies','1':'alerts','2':'critical','3':'errors','4':'warnings','5':'notifications','6':'informational','7':'debugging'};
    var sl=/\b(?:sends?|forwards?|logs?|reports?)\b[^.]*?\b(?:syslog|log)\s*(?:messages?)?[^.]*?\b(?:severity|level)\s+(?:of\s+|level\s+)?(emergencies|alerts|critical|errors|warnings|notifications|informational|debugging|[0-7])\b[^.]*?\bto\s+(?:the\s+)?(?:syslog\s+server\s+)?([A-Za-z][\w-]*|\d+\.\d+\.\d+\.\d+)/i.exec(t)||/\bsyslog\s+messages?\s+(?:of\s+)?(?:severity\s+)?(emergencies|alerts|critical|errors|warnings|notifications|informational|debugging|[0-7])\b[^.]*?\bto\s+(?:the\s+)?([A-Za-z][\w-]*|\d+\.\d+\.\d+\.\d+)/i.exec(t);
    if(sl){ var dSl=nearest(sl.index,isCfg,40,200)||nearest(sl.index,isCfg,200,120), lvl=LV[sl[1]]||sl[1].toLowerCase(), se=t.slice(sl.index,t.indexOf('.',sl.index)<0?t.length:t.indexOf('.',sl.index));
      if(dSl){ tick(dSl.cfg,'t3.syslog.on',true,dSl.name+' → syslog'); tick(dSl.cfg,'t3.syslog.level',lvl,dSl.name+': syslog level '+lvl+' and above'); if(/timestamp/i.test(se)) tick(dSl.cfg,'t3.syslog.ts',true,dSl.name+': timestamps on log messages');
        var sv=devByName(st,sl[2]); if(sv&&isHost(sv)) tick(sv.cfg,'roles.syslog',true,sv.name+' = syslog server'); else if(ip2n(sl[2])!==null) tick(dSl.cfg,'t3.syslog.server',sl[2],dSl.name+': syslog server '+sl[2]); } }
    var nf=/\b(?:records?|monitors?|captures?|collects?|meters?)\b[^.]*?\btraffic\s+(entering|coming\s+in(?:to)?|arriving\s+(?:on|at)|received\s+on|inbound\s+on|on|leaving|exiting|sent\s+out\s+of|in\s+both\s+directions\s+on)\s+(?:interface\s+)?((?:GigabitEthernet|Gi|G)\s?\d+\/\d+\/\d+)[^.]*?\bNetFlow\b[^.]*?\b(?:to|at)\s+(?:the\s+)?(?:collector\s+)?([A-Za-z][\w-]*|\d+\.\d+\.\d+\.\d+)(?:[^.]*?\bUDP\s+(?:port\s+)?(\d+))?/i.exec(t);
    if(nf){ var dN=nearest(nf.index,isCfg,40,200)||nearest(nf.index,isCfg,200,120);
      if(dN){ tick(dN.cfg,'t3.netflow.on',true,dN.name+' → NetFlow'); tick(dN.cfg,'t3.netflow.port',expandPort(nf[2]),dN.name+': NetFlow on '+shortPort(expandPort(nf[2]))); if(/both/i.test(nf[1])) tick(dN.cfg,'t3.netflow.both',true,dN.name+': NetFlow both directions'); if(nf[4]) tick(dN.cfg,'t3.netflow.udp',nf[4],dN.name+': NetFlow UDP '+nf[4]);
        var cv=devByName(st,nf[3]); if(cv&&isHost(cv)) tick(cv.cfg,'roles.netflow',true,cv.name+' = NetFlow collector'); else if(ip2n(nf[3])!==null) tick(dN.cfg,'t3.netflow.collector',nf[3],dN.name+': NetFlow collector '+nf[3]);
        if(/leaving|exiting|sent\s+out/i.test(nf[1])) hints.push('NetFlow on outgoing traffic: the tool monitors input; tick "Both directions" or type "ip flow monitor NF-MONITOR output" under the interface.'); } }
    var nm=/\b([A-Za-z][\w-]*\d[\w-]*)\s+is\s+(?:to\s+be\s+|acts?\s+as\s+)?(?:the\s+)?NTP\s+(?:master|server)\b(?:[^.]{0,20}?stratum\s+(\d{1,2}))?/i.exec(t);
    if(nm){ var dM=devByName(st,nm[1]); if(dM&&isCfg(dM)&&dM.type!=='fw'){ tick(dM.cfg,'t3.ntp.mode','master',dM.name+' = NTP master'); if(nm[2]) tick(dM.cfg,'t3.ntp.stratum',nm[2],dM.name+': NTP stratum '+nm[2]); } }
    var rc=/\b([A-Za-z][\w-]*\d[\w-]*)\s+(?:is\s+|must\s+be\s+|should\s+be\s+)?(?:synchroni[sz](?:es|ing|e)|syncs?|gets?)\s+its\s+(?:clock|time)\s+(?:with|from|to)\s+(?:a\s+suitable\s+|an?\s+)?(Internet\s+time\s+source|Internet\s+NTP\s+server|public\s+NTP\s+server|[A-Za-z][\w-]*\d[\w-]*|\d+\.\d+\.\d+\.\d+)/gi;
    while((mm=rc.exec(t))){ var dc=devByName(st,mm[1]); if(!dc||!isCfg(dc)) continue; tick(dc.cfg,'t3.ntp.mode','client',dc.name+' = NTP client'+(/internet|public/i.test(mm[2])?' of an Internet time source':' of '+mm[2]));
      if(/internet|public/i.test(mm[2])&&dc.type==='router') tick(dc.cfg,'t3.ntp.server','216.239.35.0',dc.name+': NTP server 216.239.35.0 (Google)'); else if(ip2n(mm[2])!==null) tick(dc.cfg,'t3.ntp.server',mm[2],dc.name+': NTP server '+mm[2]);
      var up=devByName(st,mm[2]); if(up&&isCfg(up)&&up.type!=='fw'&&up.cfg.t3.ntp.mode==='off') tick(up.cfg,'t3.ntp.mode','master',up.name+' = NTP master (serves '+dc.name+')'); } })();
  /* things the tool cannot write: remind, with the line to type in "Extra lines" */
  [[/\bntp\s+peer|\bpeer\s+with\b[^.]*\bntp|\bntp\b[^.]*\bpeers?\b/i,'NTP peer: not a tool setting. Extra lines: "ntp peer <address>".','ntp peer'],
   [/\bprefer(?:red)?\b[^.]*\bntp|\bntp\b[^.]*\bprefer/i,'NTP preferred server: not a tool setting. Extra lines: "ntp server <address> prefer".',' prefer'],
   [/\bntp\s+broadcast|\bbroadcast\b[^.]*\bntp/i,'NTP broadcast: not a tool setting. Extra lines under the interface: "ntp broadcast" (client: "ntp broadcast client").','ntp broadcast'],
   [/logging\s+buffered|log\s+buffer|buffer(?:ed)?\s+logging/i,'Buffered logging: not a tool setting. Extra lines: "logging buffered <size> <level>".','logging buffered'],
   [/logging\s+synchronous|synchronous\s+logging/i,'logging synchronous: not a tool setting. Extra lines: "line con 0" / " logging synchronous" / " exit".','logging synchronous'],
   [/(?:no|disable)\s+(?:console\s+logging|logging\s+console)/i,'No console logging: Extra lines: "no logging console".','logging console'],
   [/exec[- ]timeout|idle\s+(?:session\s+)?timeout|log(?:ged)?\s+out\s+after/i,'Session timeout: Extra lines: "line vty 0 15" (or "line con 0") / " exec-timeout <min> <sec>" / " exit".','exec-timeout'],
   [/\blogin\s+delay|delay\s+(?:of\s+)?\d+\s+seconds?\s+between\s+login/i,'Login delay: Extra lines: "login delay <seconds>".','login delay'],
   [/object[- ]group/i,'Object group: Extra lines: "object-group network <NAME>" / " host <ip>" / " exit", then use "object-group <NAME>" in the ACL line (Custom ACLs).','object-group'],
   [/\bresequence\b/i,'ACL resequence: Extra lines: "ip access-list resequence <NAME> 10 10".','resequence'],
   [/\b(?:layer\s*3|L3|routed)\s+(?:etherchannel|port[- ]channel)/i,'Layer 3 EtherChannel: not a tool setting. Extra lines: "interface range <ports>" / " no switchport" / " channel-group 1 mode active" / " exit" / "interface Port-channel1" / " no switchport" / " ip address <ip> <mask>" / " exit".','channel-group'],
   [/\bsuperview\b/i,'Superview: tick it under Role-based CLI view (Superview).',null],
   [/\b(?:two|second|another)\s+(?:parser\s+)?views?\b/i,'A second parser view: the tool writes one. Type the second "parser view <NAME>" block in Extra lines (after "enable view").','parser view']
  ].forEach(function(x){ if(x[0].test(t)) hints.push('Not in the tool (type by hand): '+x[1]); });
  /* the recovery sentence covers every switch this question puts a defence on */
  var rvAll=t.match(/recover\w*(?:\s+(?:automatically|by\s+itself|itself|on\s+its\s+own|again))?\s+(?:after|in|within)\s+\d+\s*(?:s\b|sec|seconds)/gi)||[];
  if(rv&&rvAll.length===1&&!/manual/i.test(t)) Object.keys(defSw).forEach(function(k){ var dz=defSw[k]; if(String(dz.cfg.errSec||'')!==String(rv[1])) tick(dz.cfg,'errSec',String(rv[1]),dz.name+': auto-recover after '+rv[1]+' s'); });
  var ips=[], ri=/\b(\d{1,3}(?:\.\d{1,3}){3})\s*\/\s*(\d{1,2})\b/g; while((m=ri.exec(t))){ var c=mk(m[1],+m[2]); if(c) ips.push(c); }
  return {acts:acts,hints:hints,ips:ips}; }

/* ================= PASTE THE PAPER'S TABLE ================= */
function applyTable(st,text){ var rep=[], prev=null, C=analyse(st), dhcpV={};
  /* Packet Tracer canvas, paper printed with rack port names: map them */
  function ptMap(d,p){ if(st.platform!=='pt'||!p||!d) return p; var list=portsFor(st,d.type)||[]; if(list.indexOf(p)>=0) return p; var m;
    if(isSwitch(d)&&(m=p.match(/^GigabitEthernet1\/0\/(\d+)$/))) return 'FastEthernet0/'+m[1];
    if(d.type==='fw'&&(m=p.match(/^Ethernet1\/(\d+)$/))) return 'GigabitEthernet1/'+m[1];
    if(d.type==='router'){ if(p==='GigabitEthernet0/0/0') return 'GigabitEthernet0/0'; if(p==='GigabitEthernet0/0/1'||p==='GigabitEthernet0/1/1') return 'GigabitEthernet0/1'; if(p==='GigabitEthernet0/0/2') return 'GigabitEthernet0/2'; }
    return p; }
  String(text||'').split(/\r?\n/).forEach(function(line){ var raw=line.trim(); if(!raw) return; if(/interface/i.test(raw)&&/(device|address|mask)/i.test(raw)&&!/\d+\.\d+\.\d+\.\d+/.test(raw)) return; if(/^[-|=+\s,;]+$/.test(raw)) return;
    var s=raw.replace(/[–—]/g,'-').replace(/[()]/g,' ').replace(/\b(first|last)\s+usable(?:\s+ip)?(?:\s+address(?:es)?)?\s+(?:of|in|from)\s+(?:the\s+)?(?:allocated\s+)?public\s+(?:ip\s+)?(?:address\s+)?block/ig,function(_,w){return ' '+w.toUpperCase()+'USABLE PUBBLOCK ';}).replace(/\b(first|last)\s+usable(?:\s+(?:ip\s+)?address(?:es)?)?/ig,function(_,w){return ' '+w.toUpperCase()+'USABLE ';}).replace(/\buse\s+(?:an?\s+)?appropriate\s+ip(?:\s+address(?:es)?)?/ig,' SUITABLE ').replace(/\bappropriate(?:\s+ip(?:\s+address(?:es)?)?)?/ig,' SUITABLE ').replace(/refer(?:\s+to)?\s+appendix\s+a/ig,' APPX ').replace(/appendix\s+a/ig,' APPX ').replace(/suitable\s+(?:subnet\s+)?mask/ig,' SUITMASK ').replace(/suitable\s+ip(?:\s+address)?(?:\s*\/\s*mask)?/ig,' SUITABLE ').replace(/\bsuitable\b/ig,' SUITABLE ').replace(/[|,;\t]+/g,' ').replace(/(\d)\s+\/\s*(\d)/g,'$1 /$2').replace(/([A-Za-z]+\d+(?:\/\d+)+)\s+-\s+((?:[A-Za-z]+\d+(?:\/\d+)+)|\d+)(?=\s|$)/g,'$1-$2');
    var tok=s.split(/\s+/).filter(Boolean); if(!tok.length) return; var dev=null, i=0, d=devByName(st,tok[0])||devByName(st,tok[0].replace(/\/$/,''));
    if(d){ dev=d; i=1; prev=d; } else if(tok.length>1&&devByName(st,tok[0]+' '+tok[1])){ dev=devByName(st,tok[0]+' '+tok[1]); i=2; prev=dev; }
    else { var nrm=function(t){ return String(t||'').toLowerCase().replace(/[^a-z0-9]/g,''); }, cont=(tok[0]==='-'||/^(nic|vlan|dhcp|SUITABLE|SUITMASK|APPX|FIRSTUSABLE|LASTUSABLE|PUBBLOCK)$/i.test(tok[0])||/^\d/.test(tok[0])||/^\//.test(tok[0])||(/\d/.test(tok[0])&&!!parseRange(tok[0].replace(/\.\d+$/,''))&&!parseRange(tok[0].replace(/\.\d+$/,'')).bad));
      if(cont) dev=prev;
      else { var by=function(n){ var hit=st.devices.filter(function(x){ return nrm(x.name)===n; }); return hit.length===1?hit[0]:null; }, a1=by(nrm(tok[0])), a2=tok.length>1?by(nrm(tok[0])+nrm(tok[1])):null, wb=/^(web|webserver|www)$/i.test(nrm(tok[0])+(/^server$/i.test(tok[1]||'')?'server':''))?st.devices.filter(function(x){ return isHost(x)&&x.cfg.roles&&x.cfg.roles.web; }):[];
        if(a2){ dev=a2; i=2; prev=dev; } else if(a1){ dev=a1; i=1; prev=dev; } else if(wb.length===1){ dev=wb[0]; i=/^server$/i.test(tok[1]||'')?2:1; prev=dev; }
        else { rep.push({line:raw,ok:false,msg:'no device named "'+tok[0]+'" on the canvas. Use the name shown on the canvas as the first word, or rename the device'}); return; } } }
    if(!dev){ rep.push({line:raw,ok:false,msg:'no device with that name on the canvas'}); return; }
    var nDh=0, port=null, rng=null, pfx=null, quads=[], mode=null, seenVal=false, pick=null, pubB=false, rowVlan=null, subV=null, suitM=false, loop=false, remap='';
    for(;i<tok.length;i++){ var x=tok[i], m;
      if(/^[A-Za-z]/.test(x)&&/\d/.test(x)) x=x.replace(/(^[A-Za-z]+|\/)0+(?=\d)/g,'$1'); /* G01/0/1 is G1/0/1 */
      if(/^(lo|loopback)$/i.test(x)&&/^\d+$/.test(tok[i+1]||'')&&(dev.type==='router'||dev.type==='l3sw')){ port='Loopback'+tok[i+1]; loop=true; i++; continue; }
      if((m=x.match(/^(?:lo|loopback)(\d+)$/i))&&(dev.type==='router'||dev.type==='l3sw')){ port='Loopback'+m[1]; loop=true; continue; }
      if(/^vlan$/i.test(x)){ if(/^\d{1,4}$/.test(tok[i+1]||'')){ rowVlan=tok[i+1]; i++; } continue; } /* "VLAN 10" names the VLAN; the 10 is never a prefix */
      if((m=x.match(/^([A-Za-z]+\d+(?:\/\d+)*)\.(\d{1,4})$/))&&dev.type==='router'){ var pb0=parseRange(m[1]); if(pb0&&!pb0.bad&&pb0.ports.length===1){ port=pb0.ports[0]; subV=m[2]; continue; } }
      if(x==='-'){ if(seenVal) quads.push(null); continue; }
      if(/^(FIRSTUSABLE|LASTUSABLE|first|last)$/.test(x)||/^(first|last)$/i.test(x)){ pick=/^f/i.test(x)?'first':'last'; seenVal=true; continue; }
      if(x==='SUITMASK'||/^mask$/i.test(x)){ suitM=true; continue; }
      if(x==='PUBBLOCK'){ pubB=true; seenVal=true; continue; }
      if(x==='APPX'){ mode='appx'; seenVal=true; continue; } if(x==='SUITABLE'){ if(quads.length) continue; /* a Suitable after the address is the mask or gateway column */ mode='suit'; seenVal=true; continue; } if(/^(?:dhcp|dynamic|dhcp-assigned|dhcp-client|automatic|obtained)$/i.test(x)){ if(mode==='dhcp'){ nDh++; if(!(nDh===2&&pfx===null)&&!quads.length) quads.push(null); continue; } mode='dhcp'; nDh=1; seenVal=true; continue; }
      if((m=x.match(/^\/(\d{1,2})$/))){ pfx=+m[1]; continue; }
      if(/^\d{1,2}$/.test(x)&&+x>=8&&+x<=32&&pfx===null&&seenVal){ pfx=+x; continue; }
      if((m=x.match(/^(\d+\.\d+\.\d+\.\d+)(?:\/(\d{1,2}))?$/))){ if(m[2]==null&&pfx===null&&/^255\./.test(x)&&parsePrefix(x)!==null&&seenVal){ pfx=parsePrefix(x); continue; } if(ip2n(m[1])===null) continue; quads.push(m[1]); if(m[2]!=null&&pfx===null) pfx=+m[2]; seenVal=true; continue; }
      if(/^nic$/i.test(x)) continue;
      if(/^[A-Za-z]/.test(x)&&/\d/.test(x)){ var pr=parseRange(x); if(pr&&!pr.bad){ if(pr.ports.length>1) rng=pr; else port=pr.ports[0]; continue; } } }
    if(port&&!loop) port=ptMap(dev,port); if(port&&subV) port=port+'.'+subV; if(rng){ rng={ports:rng.ports.map(function(p){return ptMap(dev,p);})}; }
    var pubNote=''; if(pubB) pubNote=' — from Appendix A ('+C.A.label+'); apply the table again if you change the rack or the ISP';
    if(pick&&pubB){ var pb=C.A&&C.A.pub; if(!pb){ rep.push({line:raw,ok:false,msg:'the public block is not known yet: set the rack (Appendix A) first'}); return; } quads.unshift(pick==='first'?pb.first:pb.last); if(pfx===null) pfx=pb.p; pick=null; }
    if(pick){ var un=(quads[0]&&pfx!==null&&pfx<=30)?mk(quads[0],pfx):null; if(!un){ rep.push({line:raw,ok:false,msg:'"'+pick+' usable" needs the network and prefix on the same line, for example 192.168.30.80/29 '+pick+' usable'}); return; } quads[0]=(pick==='first'?un.first:un.last); }
    var ip=null, gw=null, dns=null; if(mode){ gw=quads[0]||null; dns=quads[1]||null; } else { ip=quads[0]||null; gw=quads[1]||null; dns=quads[2]||null; }
    if(gw&&!dns&&/^(8\.8\.8\.8|8\.8\.4\.4|1\.1\.1\.1|1\.0\.0\.1|9\.9\.9\.9)$/.test(gw)){ dns=gw; gw=null; } /* a public DNS server in the gateway column is the DNS */
    var swRow=isSwitch(dev)&&(rng||(port&&((C.ranges[dev.id]||[]).some(function(r){return r.set[port];})||rowVlan)));
    if(isHost(dev)||swRow){
      if(rng||port){ var ports=rng?rng.ports:[port], hit=null, hsw=null; (function(){ var first=isSwitch(dev)?[dev]:[]; if(isHost(dev)) st.cables.forEach(function(c){ var o=c.a.dev===dev.id?c.b.dev:(c.b.dev===dev.id?c.a.dev:null); var od=o&&st.devices.filter(function(x){return x.id===o;})[0]; if(od&&isSwitch(od)&&first.indexOf(od)<0) first.push(od); }); return first.concat(st.devices.filter(function(x){return first.indexOf(x)<0;})); })().forEach(function(swd){ (C.ranges[swd.id]||[]).forEach(function(r){ if(!hit&&ports.some(function(p){return r.set[p];})){ hit=r; hsw=swd; } }); });
        if(!hit){ rep.push({line:raw,ok:false,msg:'no switch has a port range for '+shortPort(ports[0])+(ports.length>1?'-'+portNum(ports[ports.length-1]):'')+' yet. Right-click the switch, add the range, then press Apply again'}); return; }
        if(isSwitch(dev)&&!mode&&ip){ dns=gw; gw=ip; ip=null; } /* a switch port range has no address of its own: the address on its row is the VLAN gateway */
        var v=st.vlans[hit.vlan]=st.vlans[hit.vlan]||{}; if(gw) v.gw=gw; if(pfx!==null) v.prefix=String(pfx); if(dns) v.dns=dns;
        if(mode==='dhcp'){ v.mode='dhcp'; delete v.byPc; dhcpV[hit.vlan]=1; if(isHost(dev)){ dev.cfg.mode='dhcp'; delete st.addr[dev.id+'|NIC']; } }
        else if(isHost(dev)&&ip){ if(dev.cfg.mode==='dhcp') dev.cfg.mode='auto'; if(!serverish(dev)&&!dhcpV[hit.vlan]){ v.mode='static'; v.byPc=dev.id; } else if(!v.mode) v.mode='dhcp'; } /* a plain PC with a fixed address makes its VLAN static; a server with a fixed address does not */
        else if(!v.mode) v.mode='dhcp';
        delete v.assumed; if(isHost(dev)&&ip&&mode!=='dhcp') st.addr[dev.id+'|NIC']={ip:ip,p:pfx!==null?String(pfx):''};
        rep.push({line:raw,ok:true,msg:'VLAN '+hit.vlan+' on '+hsw.name+': '+(v.mode==='dhcp'?'DHCP':'static')+(v.gw?', gateway '+v.gw:'')+(v.prefix?' /'+v.prefix:'')+(v.dns?', DNS '+v.dns:'')}); return; }
      var key=dev.id+'|NIC', hm=C.mem[key], hvn=(hm&&hm.seg.kind==='vlan')?hm.seg.vlan:(rowVlan||null), hv=hvn?(st.vlans[hvn]=st.vlans[hvn]||{}):null; if(hv){ if(gw) hv.gw=gw; if(pfx!==null) hv.prefix=String(pfx); if(dns) hv.dns=dns; if(gw||pfx!==null) delete hv.assumed; }
      if(mode==='suit'||mode==='appx'){ delete st.addr[key]; rep.push({line:raw,ok:true,msg:dev.name+': filled in automatically (suitable IP)'}); return; }
      if(mode==='dhcp'){ dev.cfg.mode='dhcp'; delete st.addr[key]; if(hv){ hv.mode='dhcp'; delete hv.byPc; dhcpV[hvn]=1; } rep.push({line:raw,ok:true,msg:dev.name+': DHCP client'+(hvn?' (VLAN '+hvn+' on DHCP)':'')}); return; }
      if(ip){ st.addr[key]={ip:ip,p:pfx!==null?String(pfx):''}; if(gw&&!hv) st.addr[key].gw=gw; /* the gateway this host's row names: a "Suitable IP" router or firewall port in its subnet takes it */ if(dev.cfg.mode==='dhcp') dev.cfg.mode='auto'; var sv='';
        if(hv&&!serverish(dev)&&!dhcpV[hvn]){ hv.mode='static'; hv.byPc=dev.id; sv='. VLAN '+hvn+' set to static: no DHCP pool or relay for it. If other PCs in VLAN '+hvn+' use DHCP, set it back to DHCP in the grid'; }
        rep.push({line:raw,ok:true,msg:dev.name+' = '+ip+(pfx!==null?'/'+pfx:'')+sv+pubNote}); return; }
      rep.push({line:raw,ok:false,msg:'no IP address found in this line'}); return; }
    if(dev.type==='isp'){ rep.push({line:raw,ok:false,msg:'the ISP side comes from Appendix A'}); return; }
    if(!port&&!rng&&rowVlan&&ip&&mode!=='dhcp'&&(dev.type==='l3sw'||dev.type==='l2sw')){ /* "DSW1 | VLAN 10 | 192.168.10.254 | /24": the VLAN interface (SVI) of that switch */
      var vv=st.vlans[rowVlan]=st.vlans[rowVlan]||{}, vk2=dev.id+'|Vlan'+rowVlan;
      if(dev.type==='l2sw'){ dev.cfg.mgmtVlan=rowVlan; dev.cfg.mgmtIp=ip+(pfx!==null?'/'+pfx:''); if(gw&&!vv.gw) vv.gw=gw; if(pfx!==null&&!vv.prefix) vv.prefix=String(pfx); rep.push({line:raw,ok:true,msg:dev.name+': management address '+ip+(pfx!==null?'/'+pfx:'')+' on VLAN '+rowVlan+(gw?', gateway '+gw:'')}); return; }
      st.addr[vk2]={ip:ip,p:pfx!==null?String(pfx):''}; if(!String(vv.gw||'').trim()) vv.gw=ip; if(pfx!==null) vv.prefix=String(pfx); delete vv.assumed; if(!vv.mode) vv.mode='dhcp';
      rep.push({line:raw,ok:true,msg:dev.name+' VLAN '+rowVlan+' interface = '+ip+(pfx!==null?'/'+pfx:'')+(vv.gw===ip?' (the gateway of VLAN '+rowVlan+')':' (gateway of VLAN '+rowVlan+' stays '+vv.gw+': a shared/HSRP address)')}); return; }
    if(!port){ var mine=Object.keys(C.mem).filter(function(k){return C.mem[k].d===dev;}); if(mine.length===1) port=C.mem[mine[0]].port; else { rep.push({line:raw,ok:false,msg:'no interface name found in this line'}); return; } }
    if(loop){ if(!ip){ rep.push({line:raw,ok:false,msg:'no IP address found in this line'}); return; } st.addr[dev.id+'|'+port]={ip:ip,p:pfx!==null?String(pfx):'32'}; rep.push({line:raw,ok:true,msg:dev.name+' '+port+' = '+ip+'/'+(pfx!==null?pfx:32)+': written as a loopback interface. Other devices get no route to it by themselves'}); return; }
    var k2=dev.id+'|'+port, endOf=function(pp){ return (C.ends[dev.id]||[]).filter(function(e){return e.port===pp;})[0]||null; }, cend=endOf(port), cabled=!!C.mem[k2]||!!cend; /* a trunk port between two switches is cabled too, even before its address makes it a routed link */
    if(!cabled&&st.platform!=='pt'&&dev.type==='router'&&port==='GigabitEthernet0/1/1'){ var alt=dev.id+'|GigabitEthernet0/0/1'; if(C.mem[alt]&&!String((st.addr[alt]||{}).ip||'').trim()){ port='GigabitEthernet0/0/1'; k2=alt; cabled=true; remap=' (the paper prints G0/1/1; on the rack that is the lab management port, so this row is applied to G0/0/1, where your cable is)'; } }
    if(ip&&pfx===null&&suitM&&cabled){ var sg=C.mem[k2]?C.mem[k2].seg:null, ce=endOf(port), two=sg?(sg.kind!=='vlan'&&sg.kind!=='wan'&&sg.members.length===2&&!sg.hosts.length):(ce&&!isHost(ce.o.d)&&ce.o.d.type!=='isp'); if(two){ pfx=30; remap+=' (suitable mask: /30, a link between two devices)'; } }
    if(mode==='appx'||mode==='suit'){ delete st.addr[k2]; rep.push({line:raw,ok:cabled,msg:dev.name+' '+shortPort(port)+': filled in automatically ('+(mode==='appx'?'Appendix A':'suitable IP')+')'+remap+(cabled?'':' — NOT USED: '+shortPort(port)+' has no cable on the canvas. Check the port name against your drawing')}); return; }
    if(ip&&subV){ st.addr[k2]={ip:ip,p:pfx!==null?String(pfx):''}; var sv2=st.vlans[subV]=st.vlans[subV]||{}; sv2.gw=ip; if(pfx!==null) sv2.prefix=String(pfx); delete sv2.assumed; rep.push({line:raw,ok:true,msg:dev.name+' '+shortPort(port)+' = '+ip+(pfx!==null?'/'+pfx:'')+': subinterface for VLAN '+subV+' (router-on-a-stick), and the gateway of VLAN '+subV}); return; }
    if(ip){ st.addr[k2]={ip:ip,p:pfx!==null?String(pfx):''}; rep.push({line:raw,ok:cabled,msg:dev.name+' '+shortPort(port)+' = '+ip+(pfx!==null?'/'+pfx:'')+remap+(cabled?'':' — NOT USED: '+shortPort(port)+' has no cable on the canvas. Check the port name against your drawing')+pubNote}); return; }
    rep.push({line:raw,ok:false,msg:'no IP address found in this line'}); });
  return rep; }

/* ================= ASSUME SUBNETS FOR BLANK LINKS ================= */
function assume(st){ var C=analyse(st), n=0, used={}, fixed=0;
  /* an address typed with no mask ("Suitable Mask") keeps its address: the link gets /30, a shared segment /29 */
  C.segs.forEach(function(s){ if(s.net||s.kind==='wan'||s.kind==='vlan') return; s.members.forEach(function(m){ var g=st.addr[m.key]; if(g&&ip2n(g.ip)!==null&&!String(g.p||'').trim()){ g.p=(s.members.length===2&&!s.hosts.length)?'30':'29'; g.pAssumed=true; fixed++; } }); });
  if(fixed){ C=analyse(st); n+=fixed; }
  C.segs.forEach(function(s){ if(s.net) used[s.net.key]=1; });
  function pick(gen){ for(var i=0;i<250;i++){ var c=gen(i); if(c&&!used[c.key]&&!C.segs.some(function(s){return s.net&&(inNet(c.netn,s.net)||inNet(s.net.netn,c));})){ used[c.key]=1; return c; } } return null; }
  C.segs.forEach(function(s){ if(s.net||s.kind==='wan') return;
    if(s.kind==='vlan'){ var v=+s.vlan, c=pick(function(i){ return mk('192.168.'+(((v||1)+i)%255)+'.0',24); }); if(!c) return; var vi=st.vlans[s.vlan]=st.vlans[s.vlan]||{}; vi.gw=n2ip(c.netn+1); vi.prefix='24'; vi.assumed=true; n++; return; }
    if(!s.members.length) return;
    /* "without the use of NAT": the web server's subnet is the public block itself (PY8, Set 4) */
    var pb=C.A&&C.A.pub, wh=s.hosts.filter(function(m){ return m.d.cfg.roles&&m.d.cfg.roles.web&&m.d.cfg.webPublic!==false; })[0];
    if(pb&&wh&&!used[pb.key]&&C.edges.some(function(e){return e.cfg&&e.cfg.noNat;})&&s.rm.length){ used[pb.key]=1; var gwm=s.rm.slice().sort(function(a,b){return nameSort(a.d,b.d);})[0]; st.addr[gwm.key]={ip:pb.first,p:String(pb.p),assumed:true}; if(!String((st.addr[wh.key]||{}).ip||'').trim()) st.addr[wh.key]={ip:pb.last,p:String(pb.p),assumed:true}; n++; return; }
    var p2p=(s.rm.length===2&&!s.hosts.length), c2=p2p?pick(function(i){ return mk('10.255.'+Math.floor(i/64)+'.'+((i%64)*4),30); }):pick(function(i){ return mk('172.16.'+(i+1)+'.0',29); }); if(!c2) return;
    var ord={fw:0,router:1,l3sw:2}, first=s.rm.slice().sort(function(a,b){return (ord[a.d.type]-ord[b.d.type])||nameSort(a.d,b.d);})[0]||s.members[0];
    st.addr[first.key]={ip:n2ip(c2.netn+1),p:String(c2.p),assumed:true}; n++; });
  return n; }

/* ================= PRESETS ================= */
function preset(which,pt){ var st=newState(); if(pt) st.platform='pt';
  var RM={'G0/0/0':'G0/0','G0/0/1':'G0/1','G0/1/1':'G0/1'};
  function pm(d,port){ if(!pt||!port) return port; if(isSwitch(d)) return port.replace(/^G1\/0\//,'Fa0/'); if(d.type==='fw') return port.replace(/^E1\//,'G1/'); if(d.type==='router') return RM[port]||port; return port; }
  function dv(type,name,x,y){ return addDevice(st,type,x,y,name); }
  function cb(a,ap,b,bp){ var A=devByName(st,a), B=devByName(st,b); return addCable(st,A.id,ap?expandPort(pm(A,ap)):hostPort(st,A),B.id,bp?expandPort(pm(B,bp)):hostPort(st,B)); }
  function rng(sw,ports,vlan,flags){ var r=rangeDef(); r.ports=pm(devByName(st,sw),ports); r.vlan=String(vlan); (flags||[]).forEach(function(f){ r.d[f]=true; }); devByName(st,sw).cfg.ranges.push(r); }
  function ad(dev,port,ip,p){ var d=devByName(st,dev); st.addr[d.id+'|'+(port?expandPort(pm(d,port)):'NIC')]={ip:ip,p:String(p)}; }
  var q1=/A1|A3/.test(which), q2=/A2|A3/.test(which);
  if(q1){ dv('router','R1',110,70); dv('l2sw','SW2',330,70); dv('l3sw','DSW1',190,220); dv('l3sw','DSW2',470,220); dv('l2sw','SW1',330,370); dv('pc','PC-A',330,500);
    cb('R1','G0/0/1','SW2','G1/0/1'); cb('SW2','G1/0/12','DSW1','G1/0/13'); cb('SW2','G1/0/13','DSW2','G1/0/13'); cb('DSW1','G1/0/12','DSW2','G1/0/12'); cb('DSW1','G1/0/1','SW1','G1/0/1'); cb('DSW2','G1/0/24','SW1','G1/0/24'); cb('PC-A',null,'SW1','G1/0/2');
    rng('SW1','G1/0/2-11',10,['starv']); rng('SW1','G1/0/13-23',20,['dai']); devByName(st,'R1').cfg.dhcpServer=true;
    st.vlans['10']={gw:'192.168.10.1',prefix:'24',dns:'8.8.8.8',mode:'dhcp'}; st.vlans['20']={gw:'192.168.20.1',prefix:'24',dns:'8.8.8.8',mode:'dhcp'}; ad('R1','G0/0/1','192.168.30.81',29); }
  if(q2){ dv('fw','FW1',640,70); dv('router','R2',830,70); dv('isp','ISP',830,230); dv('pc','PC-B',640,230);
    cb('FW1','E1/1','R2','G0/0/1'); cb('R2','G0/0/0','ISP',null); cb('FW1','E1/3','PC-B',null);
    devByName(st,'PC-B').cfg.roles.web=true; ad('FW1','E1/1','192.168.40.101',30); ad('PC-B',null,'192.168.50.202',29); devByName(st,'FW1').cfg.slow=true; devByName(st,'R2').cfg.antiSpoof=true; }
  if(which==='A3') cb('SW2','G1/0/2','FW1','E1/2');
  if(which==='B'){ dv('pc','PC-A',110,470); dv('l2sw','SW1',150,340); dv('l2sw','SW2',390,340); dv('pc','PC-B',430,470); dv('l3sw','DSW1',270,180); dv('fw','FW1',520,180); dv('server','PC-C',520,50); dv('server','Web',520,330); dv('router','R1',730,180); dv('isp','ISP',880,180);
    cb('DSW1','G1/0/1','FW1','E1/3'); cb('DSW1','G1/0/2','SW1','G1/0/1'); cb('DSW1','G1/0/3','SW2','G1/0/1'); cb('SW1','G1/0/2','SW2','G1/0/2'); cb('SW1','G1/0/3','PC-A',null); cb('SW2','G1/0/5','PC-B',null);
    cb('FW1','E1/1','R1','G0/0/1'); cb('FW1','E1/2','Web',null); cb('FW1','E1/4','PC-C',null); cb('R1','G0/0/0','ISP',null);
    rng('SW1','G1/0/3',10,['dai']); rng('SW2','G1/0/5',20,['ipsgm']);
    var pc=devByName(st,'PC-C'); pc.cfg.roles.dhcp=true; pc.cfg.roles.tacacs=true; devByName(st,'Web').cfg.roles.web=true;
    st.vlans['10']={gw:'10.1.1.1',prefix:'24',dns:'',mode:'dhcp',assumed:true}; st.vlans['20']={gw:'10.1.2.1',prefix:'24',dns:'',mode:'dhcp',assumed:true};
    ad('FW1','E1/1','192.168.40.101',30); ad('FW1','E1/2','192.168.50.201',29); ad('Web',null,'192.168.50.202',29); ad('FW1','E1/3','172.16.5.1',30); ad('FW1','E1/4','172.16.5.17',29); ad('PC-C',null,'172.16.5.18',29);
    Object.keys(st.addr).forEach(function(k){ st.addr[k].assumed=true; });
    var a=devByName(st,'R1').cfg.t3.aaa; a.on=true; a.srv='tac'; a.scope='con'; }
  return st; }

E.ip2n=ip2n; E.n2ip=n2ip; E.mk=mk; E.parseCidr=parseCidr; E.parsePrefix=parsePrefix; E.expandPort=expandPort; E.shortPort=shortPort; E.parseRange=parseRange; E.partsText=partsText; E.appx=appx;
E.MODELS=MODELS; E.portsFor=portsFor; E.newState=newState; E.normalise=normalise; E.addDevice=addDevice; E.addCable=addCable; E.removeDevice=removeDevice; E.devByName=devByName; E.hostPort=hostPort; E.usedPorts=usedPorts; E.nextName=nextName;
E.rangeDef=rangeDef; E.cfgDef=cfgDef; E.SECRETS=SECRETS; E.isSwitch=isSwitch; E.isHost=isHost; E.isCfg=isCfg; E.serverish=serverish; E.getPath=getPath; E.setPath=setPath;
E.usableWord=usableWord; E.analyse=analyse; E.run=run; E.snapshot=snapshot; E.detect=detect; E.applyTable=applyTable; E.assume=assume; E.preset=preset; E.diffCfg=diffCfg; E.aclRule=aclRule;
if(typeof module!=='undefined'&&module.exports) module.exports=E; else root.ENG=E;
})(typeof window!=='undefined'?window:this);
