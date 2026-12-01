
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
