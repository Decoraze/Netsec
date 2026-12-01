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
