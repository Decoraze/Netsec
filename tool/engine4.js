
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
  (C.webs||[]).forEach(function(w){ if(!w.pub||!C.hasIsp) return; if(!w.ip){ P.push({from:'Internet',to:'web server '+w.d.name,ok:false,text:'the web server has no IP address yet'}); return; }
    C.edges.forEach(function(e){ var tr=C.trace(e.id,ip2n(w.ip),null), ok=tr.ok, txt; if(ok){ var miss=null; tr.hops.forEach(function(h){ if(h.d.type!=='fw'||!h.inM||!h.outM) return; var zi=zk(h.d,h.inM.key), zo=zk(h.d,h.outM.key); if(zi&&zo&&zi.level<zo.level){ var x=C.FX[h.d.id], has=Object.keys(x.acl).some(function(n){return x.acl[n].lines.some(function(l){return l.s.indexOf('host '+w.ip+' eq www')>=0;});}); if(!has) miss=h.d.name+' has no permit for www to '+w.ip; } });
        var wn=ip2n(w.ip); if(!miss&&e.cfg&&e.cfg.noNat&&C.A.pub&&!(wn>=C.A.pub.netn&&wn<=C.A.pub.bcn)) miss=e.name+' has No NAT ticked, but the web server '+w.ip+' is private, so the Internet cannot reach it. Give it an address in '+C.A.pub.key+' (type '+C.A.pub.key+' last in its box).'; ok=!miss; txt=miss||('http://'+((e.cfg&&e.cfg.noNat)?w.ip:(C.A.stat||'<public IP>'))+' → '+e.name+((e.cfg&&e.cfg.noNat)?' (routed, no NAT)':' (static NAT to '+w.ip+')')+' → '+tr.hops.slice(1).map(function(h){return h.d.name;}).concat([w.d.name]).join(' → ')); } else txt=tr.why;
      P.push({from:'Internet',to:'web server '+w.d.name,ok:ok,text:txt}); }); });
  (C.flows||[]).forEach(function(f){ if(/^DHCP relay/.test(f.what)) return; P.push({from:f.from,to:f.what+' server '+f.to,ok:!!f.ok,text:f.ok?(f.tr?hopText(f.tr)+(f.notes&&f.notes.length?'. '+f.notes.join('; '):''):f.text):f.why}); });
  return P; }

/* ================= GRID + ADDRESSING TABLE ================= */
function gridRows(C){ var st=C.st, rows=[];
  C.segs.forEach(function(s){ var title;
    if(s.kind==='vlan') title='VLAN '+s.vlan+(s.net?' · '+s.net.key:''); else if(s.kind==='wan') title='ISP link (Appendix A)'+(s.net?' · '+s.net.key:''); else title=(s.members.length>2?'Shared segment ':'Link ')+uniq(s.members.map(function(m){return m.d.name;})).join(' – ')+(s.net?' · '+s.net.key:'');
    var outsideOnly=s.members.every(function(m){return m.d.type==='isp'||m.d.type==='attacker';}); if(outsideOnly) title='Outside the rack (Internet / campus Wi-Fi): no address needed';
    rows.push({t:'head',title:title,seg:s.id,unres:!s.net&&!outsideOnly});
    if(s.kind==='vlan'){ var vi=st.vlans[s.vlan]||{}; rows.push({t:'vlan',vlan:s.vlan,dev:'PC ports',iface:s.ranges.length?s.ranges.map(function(x){return C.D[x.dev].name+' '+rlabel(x.x.pr.parts);}).join(', '):'(hosts)',ip:'DHCP',mode:vi.mode||'dhcp',prefix:vi.prefix||'',gw:vi.gw||'',dns:vi.dns||'',assumed:!!vi.assumed}); }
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
function demo(C,configs){ var st=C.st, s1=[], s2=[], proofs=[], hints=[];
  var vsegs=C.segs.filter(function(s){return s.kind==='vlan'&&s.net&&s.ranges.length;});
  vsegs.forEach(function(s){ var r=s.ranges[0], sw=C.D[r.dev].name, port=shortPort(r.x.pr.ports[0]); s1.push('Plug a PC into '+sw+' '+port+' (VLAN '+s.vlan+'). Run ipconfig /renew. Expect an address in '+s.net.key+' with gateway '+s.gw+'. Then ping '+s.gw+'.'); });
  if(vsegs.length>1) s1.push('Ping between a VLAN '+vsegs[0].vlan+' PC and a VLAN '+vsegs[1].vlan+' PC (inter-VLAN routing).');
  if(C.red){ var pull=[]; C.CE.forEach(function(p){ if(p[0].role==='trunk'&&p[1].role==='trunk'){ var a=p[0], b=p[1]; if((a.d.type==='l2sw'&&b.d.type==='l3sw')||(a.d.type==='l3sw'&&b.d.type==='l2sw')) pull.push(a.d.name+' '+shortPort(a.port)+' – '+b.d.name+' '+shortPort(b.port)); } });
    if(pull.length) s1.push('Cable pull: unplug '+pull[0]+'. Wait about 10 seconds. The PC runs ipconfig /renew again and pings its gateway: both must still work.');
    if(C.hsrpPossible) s1.push('If the examiner powers off one L3 switch: check show standby brief on the other one (it must say Active), then renew and ping again.'); }
  var edge=C.edges[0];
  if(C.hasIsp&&edge){ var isp=C.A.isp; C.segs.forEach(function(s){ if(s.kind==='wan'){ var im=s.members.filter(function(m){return m.kind==='isp';})[0]; if(im&&C.ip[im.key]) isp=C.ip[im.key].ip; } });
    s2.push('From a PC: ping '+isp+' (the ISP). If the rack has Internet, also ping 8.8.8.8.');
    if(edge.type==='router') s2.push('On '+edge.name+': show ip nat translations. Expect a PC address mapped to '+(C.A.pool1?C.A.pool1+' – '+C.A.pool2:'the public address')+'.'+((C.A.stat&&C.roleIp('web').length)?' The web server always shows as '+C.A.stat+' (its static address).':''));
    (C.webs||[]).forEach(function(w){ if(w.pub&&w.ip) s2.push('From an outside host: browse to http://'+(C.A.stat||'<public IP>')+' and get the web page of '+w.d.name+' ('+w.ip+').'); }); }
  configs.forEach(function(K){ var d=K.d, rs=C.ranges[d.id]||[];
    rs.forEach(function(x){ var q=x.r.d, p0=x.pr.ports[0], where=rlabel(x.pr.parts);
      if(q.starv) proofs.push({dev:K.name,what:'DHCP starvation (VLAN '+x.vlan+')',cmd:'show ip dhcp snooping',expect:'snooping on VLAN '+x.vlan+'; rate limit '+(d.cfg.starvRate||'10')+' on '+where+'; uplinks trusted'});
      if(q.rogue) proofs.push({dev:K.name,what:'Rogue DHCP (VLAN '+x.vlan+')',cmd:'show ip dhcp snooping',expect:'snooping on VLAN '+x.vlan+'; only the uplinks are trusted'});
      if(q.dai) proofs.push({dev:K.name,what:'ARP poisoning (VLAN '+x.vlan+')',cmd:'show ip arp inspection vlan '+x.vlan,expect:'Configuration Enabled, Operation Active. During an attack: show ip arp inspection statistics shows drops'});
      if(q.ipsg||q.ipsgm) proofs.push({dev:K.name,what:(q.ipsgm?'IP + MAC':'IP')+' spoofing (VLAN '+x.vlan+')',cmd:'show ip verify source',expect:'filter type '+(q.ipsgm?'ip-mac':'ip')+' on '+where+', with the PC\'s leased address'});
      if(q.mac||q.ipsgm) proofs.push({dev:K.name,what:q.mac?'MAC flooding':'port security for mac-check',cmd:'show port-security interface '+p0,expect:'Port Security Enabled'+(q.mac?', maximum '+(d.cfg.psMax||'3')+', violation '+(d.cfg.psViol||'shutdown'):'')});
      if(q.bpdu) proofs.push({dev:K.name,what:'STP attack',cmd:'show spanning-tree interface '+p0+' detail',expect:'Bpdu guard is enabled'});
      if(q.dtp) proofs.push({dev:K.name,what:'Switch spoofing (DTP)',cmd:'show interfaces '+p0+' switchport',expect:'Administrative Mode: static access, Negotiation of Trunking: Off'}); });
    if(d.type==='fw'){ if(d.cfg.slow||d.cfg.syn) proofs.push({dev:K.name,what:(d.cfg.slow?'Slowloris':'')+(d.cfg.slow&&d.cfg.syn?' + ':'')+(d.cfg.syn?'SYN flood':''),cmd:'show service-policy interface outside',expect:'WEB-POLICY with the set connection limits and counters'});
      if(d.cfg.scan) proofs.push({dev:K.name,what:'Ping sweep / port scan',cmd:'show access-list',expect:'only www to the web server is permitted from outside; everything else hits the implicit deny'}); }
    if(d.type==='router'){ if(d.cfg.antiSpoof) proofs.push({dev:K.name,what:'IP spoofing out to the Internet',cmd:'show access-lists ANTI-SPOOF',expect:'permits for the real inside subnets; the deny line counts spoofed packets'});
      if(d.cfg.edgeIn) proofs.push({dev:K.name,what:'Ping sweep / port scan',cmd:'show access-lists EDGE-IN',expect:'www, established, DNS replies, echo-reply permitted; deny counts the scans'}); }
    var t=d.cfg.t3; if(t&&t.aaa&&t.aaa.on) proofs.push({dev:K.name,what:'AAA ('+(t.aaa.srv==='rad'?'RADIUS':t.aaa.srv==='both'?'TACACS+ then RADIUS':'TACACS+')+', '+(t.aaa.scope==='con'?'console':t.aaa.scope==='vty'?'vty':'console + vty')+')',cmd:d.type==='fw'?'show aaa-server':'test aaa group '+(t.aaa.srv==='rad'?'radius':'tacacs+')+' <server user> <password> new-code',expect:'User successfully authenticated. Then log out and log in on the '+(t.aaa.scope==='vty'?'SSH session':'console')+' with the server user'}); });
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
    if(!C.pt){ kali.unshift('nmcli radio wifi off'); win.unshift('netsh interface set interface name="Wi-Fi" admin=disabled'); }
    if(gw){ check.push('ping '+gw); if(!dh) kali.push('ping -c 3 '+gw); }
    if(r.dhcp&&C.dhcp&&C.dhcp.server===d.name&&C.dhcp.hostSegs.length){ var rg=[], op=[], tg=0; C.dhcp.hostSegs.forEach(function(s2){ if(!s2.net) return; var a=s2.net.netn+1, b=s2.net.bcn-1, g2=ip2n(s2.gw||''); if(g2===b) b--; else if(g2===a) a++; var t='s'+(++tg); rg.push('--dhcp-range=set:'+t+','+n2ip(a)+','+n2ip(b)+','+s2.net.mask); if(s2.gw) op.push('--dhcp-option=tag:'+t+',3,'+s2.gw); });
      if(rg.length){ var dv=''; C.dhcp.hostSegs.some(function(s2){ var v2=st.vlans[s2.vlan]||{}; if(v2.dns){ dv=v2.dns; return true; } return false; }); kali.push('sudo dnsmasq --no-daemon --port=0 --interface=eth0 --bind-interfaces '+rg.join(' ')+' '+op.join(' ')+(dv?' --dhcp-option=6,'+dv:'')+' --log-dhcp'); check.push('DHCP server: leave the dnsmasq window open; each lease shows DHCPDISCOVER, DHCPOFFER, DHCPREQUEST, DHCPACK'); } }
    if(r.web){ kali.push('sudo systemctl start apache2'); kali.push('curl -sI http://localhost | head -1'); check.push('web server: the last line must say HTTP/1.1 200 OK'); }
    hosts.push({name:d.name,web:!!r.web,dhcp:dh,note:note,kali:kali,win:win,check:check}); });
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
        var bip=C.ip[b.key].ip, what=b.d.name+(b.kind==='host'?' (works once that PC is set up)':b.kind==='isp'?' (the ISP)':' '+shortPort(b.port)); t2.push({dev:a.d.name,cmd:'ping '+bip,expect:'!!!!!  '+what}); } }
    if(s.shsrp&&s.shsrp.virt){ var from=ms.filter(function(m){ return m.d.type==='router'||m.d.type==='fw'; })[0]; if(from) t2.push({dev:from.d.name,cmd:'ping '+s.shsrp.virt,expect:'!!!!!  the HSRP virtual address of the two L3 switches'}); } });
  st.devices.forEach(function(d){ if(d.type==='l3sw'&&C.segs.some(function(s){ return (s.hsrp||s.shsrp)&&s.members.some(function(m){return m.d===d;}); })) t2.push({dev:d.name,cmd:'show standby brief',expect:'every group says Active on one L3 switch and Standby on the other. None says Init.'}); });
  if(t2.length) tests.push({title:'2. Every link, device to device',rows:t2});
  // 3. Internet
  var t3=[], ispIp=C.A.isp; C.segs.forEach(function(s){ if(s.kind==='wan'){ var im=s.members.filter(function(m){return m.kind==='isp';})[0]; if(im&&C.ip[im.key]) ispIp=C.ip[im.key].ip; } });
  if(C.hasIsp&&edge){ if(edge.cfg&&edge.cfg.edgeIn) t3.push({dev:edge.name,cmd:'ping '+ispIp,expect:'.....  fails, and that is normal: EDGE-IN on the ISP port drops the ISP\'s reply (it only lets replies to the public block in). Test the Internet with the next line instead. To check the cable itself: show ip interface brief, the ISP port must be up / up.'}); else t3.push({dev:edge.name,cmd:'ping '+ispIp,expect:'!!!!!  If it fails: the ISP cable goes in the '+(C.A.isp2?'second ID port on the rack panel (ISP2, Lab 1.6 Appendix A)':'first left-most ID port on the rack panel (ISP1, Lab 1.6 Appendix A)')+'.'});
    var noNat=!!(edge.cfg&&edge.cfg.noNat);
    var inM=null; Object.keys(C.mem).forEach(function(k){ var m=C.mem[k]; if(!inM&&m.d===edge&&m.seg.kind!=='wan'&&m.kind!=='mgmt'&&C.ip[k]&&C.ip[k].ip) inM=m; });
    if(noNat){ t3.push({dev:'A PC or server with a public address',cmd:'ping 8.8.8.8',expect:'replies. With no NAT, only public addresses reach the Internet. Do not test with ping 8.8.8.8 from '+edge.name+' source '+(inM?shortPort(inM.port):'its inside port')+' or from the firewall: their link addresses are private, so those pings fail and that is normal.'}); }
    else if(edge.type==='router'){ if(inM) t3.push({dev:edge.name,cmd:'ping 8.8.8.8 source '+inM.port,expect:noNat?'!!!!!  (no NAT: this works only if the ISP routes the public block back to '+edge.name+')':'!!!!!  A plain "ping 8.8.8.8" typed on '+edge.name+' fails and that is normal: it leaves with the ISP-link address, which NAT does not translate.'}); }
    var hasDef={}; configs.forEach(function(K){ hasDef[K.d.id]=K.L.some(function(l){ return /^(ip route|route \S+) 0\.0\.0\.0 0\.0\.0\.0 /.test(l.s); }); });
    if(!noNat) st.devices.forEach(function(d){ if(d===edge||!isL3(d)||!reach(d,edge)||!hasDef[d.id]) return; t3.push({dev:d.name,cmd:'ping 8.8.8.8',expect:'!!!!!'}); });
    if(edge.type==='router'&&!noNat) t3.push({dev:edge.name,cmd:'show ip nat translations',expect:'inside addresses shown as '+(C.A.pool1?C.A.pool1+' to '+C.A.pool2:'a public address')+((C.A.stat&&C.roleIp('web').length)?'; the web server always as '+C.A.stat:'')}); }
  if(t3.length) tests.push({title:(edge&&edge.cfg&&edge.cfg.noNat)?'3. Internet (routed, no NAT)':'3. Internet through NAT',rows:t3});
  // 4. PCs
  var t4=[]; vsegs.forEach(function(s){ var r=s.ranges[0], sw=C.D[r.dev], far=(C.hasIsp&&edge&&reach(sw,edge)); t4.push({dev:'PC on '+sw.name+' '+shortPort(r.x.pr.ports[0])+' (VLAN '+s.vlan+')',cmd:(s.dhcp?'ipconfig /release · ipconfig /renew · ':'')+'ping '+s.gw+(far?' · ping 8.8.8.8':''),expect:(s.dhcp?'an address in '+s.net.key+', gateway '+s.gw+'. ':'')+'Replies.'}); });
  hosts.forEach(function(h){ if(h.dhcp||!h.check.length) return; var hd=st.devices.filter(function(d){return d.name===h.name;})[0], far=(C.hasIsp&&edge&&hd&&reach(hd,edge)); t4.push({dev:h.name,cmd:h.check[0]+(far?' · ping 8.8.8.8':''),expect:'Replies.'}); });
  (C.webs||[]).forEach(function(w){ if(w.pub&&w.ip&&C.hasIsp) t4.push({dev:'A PC outside the rack (campus Wi-Fi)',cmd:'browse to http://'+(C.A.stat||'<public IP>'),expect:'the web page of '+w.d.name}); });
  if(t4.length) tests.push({title:'4. PCs (Wi-Fi OFF on every PC that is cabled to the rack)',rows:t4});
  // 5. failover
  var t5=[]; if(C.hsrpPossible){ var l3s=st.devices.filter(function(d){ return d.type==='l3sw'&&C.segs.some(function(s){ return (s.hsrp||s.shsrp)&&s.members.some(function(m){return m.d===d;}); }); });
    var beyond=null; C.segs.forEach(function(s){ if(beyond||s.kind!=='link') return; if(!s.members.some(function(m){return m.d.type==='l3sw';})) return; var rms=s.members.filter(function(m){ return (m.d.type==='router'||m.d.type==='fw')&&C.ip[m.key]&&C.ip[m.key].ip; }), rm=rms.filter(function(m){return m.d.type==='router';})[0]||rms[0]; if(rm) beyond=C.ip[rm.key].ip; });
    if(l3s.length===2) l3s.forEach(function(d,i){ var other=l3s[1-i], ps=(ports[d.id]||[]).slice().sort(portSort).map(shortPort).join(', '); t5.push({dev:d.name+' down',cmd:'Unplug at '+d.name+': '+ps+'. Wait 15 seconds. PC: ipconfig /release · ipconfig /renew'+(beyond?' · ping '+beyond:'')+'. On '+other.name+': show standby brief',expect:'The PC still gets an address and pings. '+other.name+' says Active for every group. Plug the cables back and wait 30 seconds before the next test.'}); }); }
  if(t5.length) tests.push({title:'5. One L3 switch down (pull its cables, do not power it off)',rows:t5});
  if(!C.pt){ hints.unshift('Turn Wi-Fi off on every PC that is cabled to the rack. With Wi-Fi on, pings can leave through Wi-Fi: a rack address then fails, and 8.8.8.8 can succeed while the rack is broken.');
    hints.push('A link shows up/up but nothing answers (no ARP entry on the firewall or router): unplug and replug that cable at both ends, then ping again. Seen on FW1 E1/2, 30 Nov.');
    hints.push('Kali live USB says "Input/output error" when you start dnsmasq or apache2: the USB stick could not be read. Move it to another USB port or use another PC; it is not a config fault.');
    hints.push('Static host lines for DAI / IP Source Guard: type the PC\'s own IP and MAC (ipconfig /all), not its gateway.');
    hints.push('SSNL rack: the devices reload the lab\'s basic config about 60 seconds after every boot. After a reboot wait for "Config Replace is Done" before pasting, and never power a device off to test (your config is not saved).');
    st.devices.forEach(function(d){ if(d.type==='router'&&(ports[d.id]||[]).indexOf('GigabitEthernet0/1/1')>=0) hints.push(d.name+' G0/1/1: on the SSNL lab routers this port carries the lab\'s own management link (seen on rack 1D, 29 Nov). If the paper names it, ask before unplugging the lab\'s cable; otherwise use G0/0/1.'); }); }
  return {s1:s1,s2:s2,proofs:proofs,hints:hints,hosts:hosts,tests:tests}; }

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
    if(o.b){ var old=B.blk[o.b]; var fresh=o.body.filter(function(l){return !old||!old.set[l];}); if(!fresh.length) return; var nested=o.body.some(function(l){return /^\s{2,}/.test(l);});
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
function run(st){ var C=analyse(st), G=generate(C), paths=checks(C), base=st.baseline;
  var configs=G.configs.map(function(K){ var lines=K.L.map(function(l){return l.s;}), o={name:K.name,type:K.type,role:K.role,L:K.L,lines:lines,ver:K.ver,part2:K.part2};
    if(base){ var b=base[K.name]; o.hasBase=!!b; var d=diffCfg(b||[],lines); o.inc=d.inc.length?['enable','configure terminal'].concat(d.inc,['end'],st.opts.save?[K.type==='fw'?'write memory':'copy running-config startup-config']:[]):[]; o.gone=d.gone; var f=markNew(b||[],lines); K.L.forEach(function(l,i){ l.isNew=f[i]; }); }
    return o; });
  return {C:C,configs:configs,warns:C.W,auto:C.auto,paths:paths,grid:gridRows(C),table:addrTable(C),demo:demo(C,G.configs),A:C.A}; }
function snapshot(st){ var r=run(st), b={}; r.configs.forEach(function(k){ b[k.name]=k.lines.slice(); }); return b; }
