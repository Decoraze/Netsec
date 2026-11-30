const E=require('./engine.js'); let bad=0; function ok(c,m){ if(!c){ bad++; console.log('FAIL',m); } }
const mkst=(list)=>{ const st=E.newState(); list.forEach(x=>{const [t,n]=x.split(':');E.addDevice(st,t,10,10,n);}); return st; };
const cfg=(R,n)=>R.configs.find(k=>k.name===n).lines.join('\n');
// 1. PY10: "Suitable Mask" rows on links between devices
{ const st=mkst(['l3sw:DSW1','l3sw:DSW2','router:R2','isp:ISP']); const id=n=>E.devByName(st,n).id;
  E.addCable(st,id('DSW1'),'GigabitEthernet1/0/1',id('DSW2'),'GigabitEthernet1/0/1'); E.addCable(st,id('DSW2'),'GigabitEthernet1/0/14',id('R2'),'GigabitEthernet0/0/1'); E.addCable(st,id('R2'),'GigabitEthernet0/0/0',id('ISP'),E.hostPort(st,E.devByName(st,'ISP')));
  E.run(st); const rep=E.applyTable(st,'DSW2 G1/0/1 10.1.2.2 Suitable Mask\nG1/0/14 10.1.2.5 Suitable Mask'); ok(rep.every(r=>r.ok),'PY10 rows ok: '+JSON.stringify(rep.map(r=>r.msg)));
  E.assume(st); const R=E.run(st); ok(/ip address 10\.1\.2\.2 255\.255\.255\.252/.test(cfg(R,'DSW2'))&&/ip address 10\.1\.2\.5 255\.255\.255\.252/.test(cfg(R,'DSW2')),'DSW2 keeps both typed addresses as /30');
  ok(/ip address 10\.1\.2\.1 255\.255\.255\.252/.test(cfg(R,'DSW1')),'DSW1 takes 10.1.2.1'); ok(/ip address 10\.1\.2\.6 255\.255\.255\.252/.test(cfg(R,'R2')),'R2 takes 10.1.2.6'); }
{ // typed with no mask at all, then Assume
  const st=mkst(['fw:FW1','router:R2']); const id=n=>E.devByName(st,n).id; E.addCable(st,id('FW1'),'Ethernet1/1',id('R2'),'GigabitEthernet0/0/1'); st.addr[id('R2')+'|GigabitEthernet0/0/1']={ip:'10.1.1.101',p:''};
  E.assume(st); const R=E.run(st); ok(/ip address 10\.1\.1\.101 255\.255\.255\.252/.test(cfg(R,'R2'))&&/ip address 10\.1\.1\.102 255\.255\.255\.252/.test(cfg(R,'FW1')),'Assume keeps a typed address and gives the link /30'); }
// 2. PY8: paper prints G0/1/1, cable is on G0/0/1; PY4: G01/0/1
{ const st=mkst(['fw:FW1','router:R2','isp:ISP']); const id=n=>E.devByName(st,n).id; E.addCable(st,id('FW1'),'Ethernet1/6',id('R2'),'GigabitEthernet0/0/1'); E.addCable(st,id('R2'),'GigabitEthernet0/0/0',id('ISP'),E.hostPort(st,E.devByName(st,'ISP')));
  E.run(st); const rep=E.applyTable(st,'R2 G0/1/1 10.1.1.101 / 30'); ok(rep[0].ok&&/G0\/0\/1/.test(rep[0].msg),'G0/1/1 row lands on G0/0/1: '+rep[0].msg); const R=E.run(st); ok(/interface GigabitEthernet0\/0\/1\n ip address 10\.1\.1\.101 255\.255\.255\.252/.test(cfg(R,'R2'))&&/10\.1\.1\.102/.test(cfg(R,'FW1')),'R2 .101, FW1 .102');
  const rep2=E.applyTable(st,'R2 G0/0/3 10.9.9.1/30'); ok(!rep2[0].ok&&/NOT USED/.test(rep2[0].msg),'uncabled port row is flagged: '+rep2[0].msg); }
{ const st=mkst(['router:R1','l2sw:S3']); const id=n=>E.devByName(st,n).id; E.addCable(st,id('R1'),'GigabitEthernet0/0/1',id('S3'),'GigabitEthernet1/0/1'); const r=Object.assign(E.rangeDef(),{ports:'G1/0/2-10',vlan:'10'}); E.devByName(st,'S3').cfg.ranges=[r]; E.run(st);
  const rep=E.applyTable(st,'S3 G01/0/2-10 VLAN 10 192.168.1.1 /24'); ok(rep[0].ok&&/VLAN 10/.test(rep[0].msg),'leading zero in a port name: '+rep[0].msg); }
// 3. "To update" never strips Ethernet1/1 (PY7 then PY8, Set 1)
{ const st=mkst(['fw:FW1','router:R1','l3sw:DSW1']); const id=n=>E.devByName(st,n).id; E.addCable(st,id('FW1'),'Ethernet1/1',id('R1'),'GigabitEthernet0/0/1'); E.addCable(st,id('FW1'),'Ethernet1/2',id('DSW1'),'GigabitEthernet1/0/24'); E.devByName(st,'R1').cfg.dhcpServer=true;
  st.addr[id('R1')+'|GigabitEthernet0/0/1']={ip:'10.3.3.1',p:'30'}; st.addr[id('FW1')+'|Ethernet1/2']={ip:'10.3.2.1',p:'30'};
  const base=E.snapshot(st); E.addDevice(st,'router',10,10,'R2'); E.addDevice(st,'isp',10,10,'ISP'); E.addCable(st,id('FW1'),'Ethernet1/8',id('R2'),'GigabitEthernet0/0/1'); E.addCable(st,id('R2'),'GigabitEthernet0/0/0',id('ISP'),E.hostPort(st,E.devByName(st,'ISP'))); st.addr[id('FW1')+'|Ethernet1/8']={ip:'172.16.8.2',p:'30'};
  const R=E.run(st), fw=cfg(R,'FW1'), d=E.diffCfg(base.FW1,R.configs.find(k=>k.name==='FW1').lines).inc.join('\n');
  ok(!/interface Ethernet1\/1\n no nameif/.test(fw)&&!/no nameif/.test(d),'no stripping of E1/1 in full config or update:\n'+d);
  ok(fw.indexOf('interface Ethernet1/1')<fw.indexOf('interface Ethernet1/8')&&fw.indexOf('interface Ethernet1/1')>0,'E1/1 gets its own name before outside goes on E1/8'); ok(/interface Ethernet1\/8\n no switchport\n nameif outside/.test(d),'update names E1/8 outside'); }
// 4. no freeze with a half-typed prefix and a PC DHCP server
{ const st=E.preset('B'); Object.keys(st.vlans).forEach(v=>st.vlans[v].prefix='2'); const t0=Date.now(); let threw=false; try{ E.run(st); }catch(e){ threw=true; } ok(!threw&&Date.now()-t0<2000,'half-typed /2 prefix: '+(Date.now()-t0)+' ms'); }
// 5. ACL updates
{ const st=E.preset('A2')||E.preset('A3'); }
{ const st=mkst(['fw:FW1','router:R2','isp:ISP','server:Web']); const id=n=>E.devByName(st,n).id; E.addCable(st,id('FW1'),'Ethernet1/1',id('R2'),'GigabitEthernet0/0/1'); E.addCable(st,id('R2'),'GigabitEthernet0/0/0',id('ISP'),E.hostPort(st,E.devByName(st,'ISP'))); E.addCable(st,id('FW1'),'Ethernet1/3',id('Web'),'NIC');
  st.addr[id('Web')+'|NIC']={ip:'192.168.50.202',p:'29'}; st.addr[id('FW1')+'|Ethernet1/1']={ip:'192.168.40.101',p:'30'}; E.devByName(st,'R2').cfg.edgeIn=true;
  const base=E.snapshot(st); E.devByName(st,'Web').cfg.roles.web=true; const R=E.run(st), d=E.diffCfg(base.R2,R.configs.find(k=>k.name==='R2').lines).inc.join('\n');
  ok(/no ip access-list extended EDGE-IN\nip access-list extended EDGE-IN\n permit tcp any host 203\.149\.210\.38 eq www/.test(d),'EDGE-IN is rebuilt when a permit must go before the deny:\n'+d); }
// 6. "one L3 switch down" pings an address that is still reachable
{ const st=mkst(['router:R1','l3sw:DSW1','l3sw:DSW2','l2sw:SW1','pc:PC-A']); const id=n=>E.devByName(st,n).id;
  E.addCable(st,id('R1'),'GigabitEthernet0/0/0',id('DSW1'),'GigabitEthernet1/0/13'); E.addCable(st,id('R1'),'GigabitEthernet0/0/1',id('DSW2'),'GigabitEthernet1/0/13'); E.addCable(st,id('DSW1'),'GigabitEthernet1/0/1',id('SW1'),'GigabitEthernet1/0/1'); E.addCable(st,id('DSW2'),'GigabitEthernet1/0/1',id('SW1'),'GigabitEthernet1/0/24'); E.addCable(st,id('SW1'),'GigabitEthernet1/0/2',id('PC-A'),'NIC');
  E.devByName(st,'SW1').cfg.ranges=[Object.assign(E.rangeDef(),{ports:'G1/0/2-23',vlan:'10'})]; st.vlans['10']={gw:'192.168.10.1',prefix:'24',mode:'dhcp'}; st.addr[id('R1')+'|GigabitEthernet0/0/0']={ip:'10.1.1.1',p:'29'}; st.addr[id('R1')+'|GigabitEthernet0/0/1']={ip:'10.1.2.1',p:'29'}; E.devByName(st,'R1').cfg.dhcpServer=true;
  const R=E.run(st), t5=(R.demo.tests.find(t=>/^5\./.test(t.title))||{rows:[]}).rows; const r1=t5.find(r=>/^DSW1 down/.test(r.dev)), r2=t5.find(r=>/^DSW2 down/.test(r.dev));
  ok(r1&&!/ping 10\.1\.1\.1\b/.test(r1.cmd)&&r2&&!/ping 10\.1\.2\.1\b/.test(r2.cmd),'no ping to the address on the dead link: '+(r1&&r1.cmd)+' || '+(r2&&r2.cmd)); }
// 7. loopback rows (PY6)
{ const st=mkst(['router:R1','l2sw:SW1']); const id=n=>E.devByName(st,n).id; E.addCable(st,id('R1'),'GigabitEthernet0/0/0',id('SW1'),'GigabitEthernet1/0/1'); E.run(st);
  const rep=E.applyTable(st,'R1 Lo 0 8.8.8.8/32\nR1 G0/0/0 192.168.1.1/24'); const R=E.run(st), r1=cfg(R,'R1'); ok(rep[0].ok&&/interface Loopback0\n ip address 8\.8\.8\.8 255\.255\.255\.255/.test(r1)&&/interface GigabitEthernet0\/0\/0\n ip address 192\.168\.1\.1 255\.255\.255\.0/.test(r1),'loopback row writes a loopback, not the physical port'); }
// 8. Web role ticked after Apply (Set 4 Q1)
{ const st=mkst(['router:R1','l2sw:SW1','pc:PC-A']); const id=n=>E.devByName(st,n).id; E.addCable(st,id('R1'),'GigabitEthernet0/0/1',id('SW1'),'GigabitEthernet1/0/1'); E.addCable(st,id('SW1'),'GigabitEthernet1/0/2',id('PC-A'),'NIC'); E.devByName(st,'SW1').cfg.ranges=[Object.assign(E.rangeDef(),{ports:'G1/0/2-24',vlan:'10'})]; E.devByName(st,'R1').cfg.dhcpServer=true;
  E.run(st); E.applyTable(st,'R1 G0/0/1 192.168.44.129 /26\nPC-A - VLAN 10 192.168.44.190 /26 192.168.44.129 /26'); let r1=cfg(E.run(st),'R1'); ok(!/ip dhcp pool/.test(r1),'plain static PC: VLAN static, no pool');
  E.devByName(st,'PC-A').cfg.roles.web=true; r1=cfg(E.run(st),'R1'); ok(/ip dhcp pool VLAN10-POOL/.test(r1)&&/excluded-address 192\.168\.44\.190/.test(r1),'Web ticked afterwards: the pool comes back, the server is excluded'); }
// 9. odd lines
{ const st=E.preset('B'); let threw=false, rep=[]; try{ rep=E.applyTable(st,',\n;\nInterface IP Address/Mask\nDevice Interface IP Address Subnet Mask Default Gateway'); }catch(e){ threw=true; } ok(!threw&&rep.length===0,'punctuation-only and header lines are skipped: '+JSON.stringify(rep)); }
// 10. detector
{ const st=mkst(['l2sw:SW1','router:R3']); const r=E.detect(st,'In addition, configure security on SW1 to defend against DHCP starvation attack. If an attack is detected, the interface should be shutdown, but should auto recover after 40 seconds. Configure the DHCP pools on R3 as a DHCP server.'); ok(E.devByName(st,'SW1').cfg.errSec==='40','detector sets auto-recover 40'); ok(E.devByName(st,'R3').cfg.dhcpServer===true,'detector: DHCP pools on R3'); }
console.log(bad?('aud2: '+bad+' FAILED'):'aud2: all ok');
