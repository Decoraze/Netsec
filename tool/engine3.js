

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
