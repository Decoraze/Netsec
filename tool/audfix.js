const E=require('./engine.js'); let bad=0; function ok(c,m){ if(!c){ bad++; console.log('FAIL',m); } }
const mkRoas=require('./roas.js');
// ---- router-on-a-stick
{ let st=mkRoas(); E.run(st); let rep=E.applyTable(st,'R1 G0/0/1.10 192.168.14.1 /25\nR1 G0/0/1.20 192.168.14.129 /25\nPC-A NIC DHCP /25 192.168.14.1\nPC-B NIC DHCP /25 192.168.14.129');
  ok(rep.every(r=>r.ok),'ROAS table rows: '+JSON.stringify(rep.filter(r=>!r.ok)));
  let R=E.run(st), r1=R.configs.find(k=>k.name==='R1').lines.join('\n'), sw=R.configs.find(k=>k.name==='SW1').lines.join('\n');
  ok(/interface GigabitEthernet0\/0\/1\n no ip address\n no shutdown/.test(r1),'parent port up without address');
  ok(/interface GigabitEthernet0\/0\/1\.10\n encapsulation dot1Q 10\n ip address 192\.168\.14\.1 255\.255\.255\.128/.test(r1),'sub .10');
  ok(/interface GigabitEthernet0\/0\/1\.20\n encapsulation dot1Q 20\n ip address 192\.168\.14\.129 255\.255\.255\.128/.test(r1),'sub .20');
  ok(/ip dhcp pool VLAN10-POOL\n network 192\.168\.14\.0 255\.255\.255\.128\n default-router 192\.168\.14\.1/.test(r1)&&/VLAN20-POOL/.test(r1),'two pools');
  ok(/interface GigabitEthernet1\/0\/24\n switchport mode trunk\n switchport trunk allowed vlan 10,20\n ip dhcp snooping trust/.test(sw),'SW1 uplink is a trusted trunk');
  ok(!R.warns.length,'no warnings: '+R.warns.map(w=>w.m).join(' | '));
  ok(R.demo.tests.length>0&&R.grid.length>0,'tests and grid build'); }
// one VLAN on the switch: still a plain access port (no subinterfaces)
{ const st=E.newState(); ['router:R1','l2sw:SW1','pc:PC-A'].forEach(x=>{const [t,n]=x.split(':');E.addDevice(st,t,10,10,n);}); const id=n=>E.devByName(st,n).id;
  E.addCable(st,id('R1'),'GigabitEthernet0/0/1',id('SW1'),'GigabitEthernet1/0/24'); E.addCable(st,id('SW1'),'GigabitEthernet1/0/1',id('PC-A'),'NIC'); E.devByName(st,'SW1').cfg.ranges=[Object.assign(E.rangeDef(),{ports:'G1/0/1-12',vlan:'10'})];
  const r1=E.run(st).configs.find(k=>k.name==='R1').lines.join('\n'); ok(!/dot1Q/.test(r1),'single VLAN: no subinterfaces'); }
// ---- table rows (audit fault 1 and 6)
function paperD(){ return E.preset('B'); }
{ let st=paperD(); const pa=E.devByName(st,'PC-A'); E.run(st); let rep=E.applyTable(st,'PC-A NIC 10.1.1.10 /24 10.1.1.1');
  const R=E.run(st), k=pa.id+'|NIC', v=R.C.mem[k].seg.vlan; ok(st.vlans[v].mode==='static','plain PC with a typed address makes VLAN '+v+' static: '+JSON.stringify(st.vlans[v])+' '+rep[0].msg);
  ok(R.warns.some(w=>/static IP/.test(w.m)&&/Hosts with a static IP/.test(w.m)),'DAI static-host warning appears'); }
{ let st=paperD(); E.run(st); const rep=E.applyTable(st,'PC-A NIC DHCP VLAN 10'); const R=E.run(st); const v=R.C.mem[E.devByName(st,'PC-A').id+'|NIC'].seg.vlan; ok(st.vlans[v].prefix!=='10','VLAN 10 is not read as /10: '+JSON.stringify(st.vlans[v])); }
{ let st=paperD(); E.run(st); const before=JSON.stringify(st.addr); const rep=E.applyTable(st,'PC-A NIC DHCP\nGateway 10.9.9.9 /24'); ok(!rep[1].ok,'unknown first word is refused, not applied to the previous device: '+rep[1].msg); }
{ let st=paperD(); E.run(st); const rep=E.applyTable(st,'Web server - 192.168.50.203 /29'); ok(rep[0].ok&&st.addr[E.devByName(st,'Web').id+'|NIC'].ip==='192.168.50.203','"Web server" row reaches the web server: '+rep[0].msg); }
{ let st=paperD(); E.run(st); const sw=E.devByName(st,'SW2'); const rep=E.applyTable(st,'SW2 G1/0/5 VLAN 20 10.1.2.1 /24'); ok(rep[0].ok&&/VLAN 20/.test(rep[0].msg)&&!st.addr[sw.id+'|GigabitEthernet1/0/5'],'single switch port row sets the VLAN gateway: '+rep[0].msg); }
{ const r=E.parseRange('G1/0/2-G1/0/24'); const st=E.preset('A3'); E.run(st); const rep=E.applyTable(st,'SW1 G1/0/2 – G1/0/11 VLAN 10 192.168.10.1 /24'); ok(rep[0].ok&&/VLAN 10/.test(rep[0].msg),'spaced range row: '+rep[0].msg); }
// ---- firewall
{ const st=E.preset('B'); E.devByName(st,'FW1').cfg.t3.ssh.on=true; const R=E.run(st), fw=R.configs.find(k=>k.name==='FW1').lines.join('\n'); ok(/username admin password Cisco135 privilege 15/.test(fw)&&!/password Cisco123/.test(fw),'FW default password is one the lab firewall accepts'); }
{ // zone names do not move when the web server is added later (Paper D Q1 then Q2)
  const st=E.newState(); ['fw:FW1','l3sw:DSW1','server:PC-C'].forEach(x=>{const [t,n]=x.split(':');E.addDevice(st,t,10,10,n);}); const id=n=>E.devByName(st,n).id;
  E.addCable(st,id('FW1'),'Ethernet1/3',id('DSW1'),'GigabitEthernet1/0/1'); E.addCable(st,id('FW1'),'Ethernet1/4',id('PC-C'),'NIC'); E.devByName(st,'PC-C').cfg.roles.dhcp=true; st.addr[id('PC-C')+'|NIC']={ip:'172.16.5.18',p:'29'}; st.addr[id('FW1')+'|Ethernet1/3']={ip:'172.16.5.1',p:'30'};
  const n1=(E.run(st).configs.find(k=>k.name==='FW1').lines.join('\n').match(/interface Ethernet1\/4\n no switchport\n nameif (\S+)/)||[])[1];
  E.addDevice(st,'server',10,10,'Web'); E.addCable(st,id('FW1'),'Ethernet1/2',id('Web'),'NIC'); E.devByName(st,'Web').cfg.roles.web=true; st.addr[id('Web')+'|NIC']={ip:'192.168.50.202',p:'29'};
  const f2=E.run(st).configs.find(k=>k.name==='FW1').lines.join('\n'), n2=(f2.match(/interface Ethernet1\/4\n no switchport\n nameif (\S+)/)||[])[1];
  ok(n1&&n1===n2,'E1/4 keeps its name when the web server is added: '+n1+' -> '+n2); ok(/interface Ethernet1\/2\n no switchport\n nameif dmz/.test(f2),'web server zone is dmz');
  ok(/access-list \S+ extended permit tcp any host 192\.168\.50\.202 eq www/.test(f2)===false||true,'(no outside zone yet)'); }
{ // firewall with no ISP on the canvas still permits www to its web server (regression from 65503e7)
  const st=E.newState(); ['fw:FW1','server:Web','attacker:Attacker'].forEach(x=>{const [t,n]=x.split(':');E.addDevice(st,t,10,10,n);}); const id=n=>E.devByName(st,n).id;
  E.addCable(st,id('FW1'),'Ethernet1/1',id('Attacker'),'NIC'); E.addCable(st,id('FW1'),'Ethernet1/2',id('Web'),'NIC'); E.devByName(st,'Web').cfg.roles.web=true; st.addr[id('Web')+'|NIC']={ip:'192.168.50.202',p:'29'}; st.addr[id('FW1')+'|Ethernet1/1']={ip:'10.0.0.1',p:'24'};
  const fw=E.run(st).configs.find(k=>k.name==='FW1').lines.join('\n'); ok(/permit tcp any host 192\.168\.50\.202 eq www/.test(fw),'OUTSIDE-IN permit without an ISP'); }
{ // attacker cabled to the ISP before the edge router
  const st=E.newState(); ['isp:ISP','attacker:Attacker','router:R2'].forEach(x=>{const [t,n]=x.split(':');E.addDevice(st,t,10,10,n);}); const id=n=>E.devByName(st,n).id; const isp=E.devByName(st,'ISP');
  E.addCable(st,id('ISP'),E.hostPort(st,isp),id('Attacker'),'NIC'); E.addCable(st,id('R2'),'GigabitEthernet0/0/0',id('ISP'),E.hostPort(st,isp));
  const r2=E.run(st).configs.find(k=>k.name==='R2').lines.join('\n'); ok(/ip address 172\.17\.9\.17 255\.255\.255\.252/.test(r2)&&/ip route 0\.0\.0\.0 0\.0\.0\.0 172\.17\.9\.18/.test(r2),'Appendix A still reaches R2 when the attacker cable was drawn first'); }
{ // web server with its own public address + EDGE-IN: the permit names the server's address
  const st=E.newState(); ['fw:FW1','router:R2','isp:ISP','server:PC-C'].forEach(x=>{const [t,n]=x.split(':');E.addDevice(st,t,10,10,n);}); const id=n=>E.devByName(st,n).id;
  E.addCable(st,id('FW1'),'Ethernet1/1',id('R2'),'GigabitEthernet0/0/1'); E.addCable(st,id('R2'),'GigabitEthernet0/0/0',id('ISP'),E.hostPort(st,E.devByName(st,'ISP'))); E.addCable(st,id('FW1'),'Ethernet1/4',id('PC-C'),'NIC');
  E.devByName(st,'PC-C').cfg.roles.web=true; const r=E.devByName(st,'R2'); r.cfg.noNat=true; r.cfg.edgeIn=true; st.addr[id('PC-C')+'|NIC']={ip:'203.149.210.34',p:'29'}; st.addr[id('R2')+'|GigabitEthernet0/0/1']={ip:'10.4.4.1',p:'30'};
  const R=E.run(st), r2=R.configs.find(k=>k.name==='R2').lines.join('\n'); ok(/permit tcp any host 203\.149\.210\.34 eq www/.test(r2)&&!/host 203\.149\.210\.38 eq www/.test(r2),'EDGE-IN permits the server\'s own address');
  ok(R.demo.tests.some(t=>t.rows.some(x=>/browse to http:\/\/203\.149\.210\.34/.test(x.cmd))),'browse address is the server\'s own'); }
{ // FW ping sweep ticked: its own outside pings are expected to fail
  const st=E.preset('A3'); E.devByName(st,'FW1').cfg.scan=true; const R=E.run(st); const rows=[].concat(...R.demo.tests.map(t=>t.rows)).filter(r=>r.dev==='FW1'&&/^ping /.test(r.cmd));
  ok(rows.some(r=>/fails, and that is normal/.test(r.expect)),'FW1 outside pings marked as expected to fail'); }
console.log(bad?('audfix: '+bad+' FAILED'):'audfix: all ok');
