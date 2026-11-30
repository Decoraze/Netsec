const E=require('./engine.js'); let bad=0; function ok(c,m){ if(!c){ bad++; console.log('FAIL',m); } }
// PY3-style: PC-C on a public /30 inside the block, with NAT for others (rack 1D: 203.149.210.32/29)
function mixed(){ const st=E.newState();
  E.addDevice(st,'fw',100,100,'FW1'); E.addDevice(st,'router',300,100,'R2'); E.addDevice(st,'isp',300,250,'ISP'); E.addDevice(st,'server',100,250,'PC-C'); E.addDevice(st,'pc',200,250,'PC-A');
  const id=n=>E.devByName(st,n).id;
  E.addCable(st,id('FW1'),'Ethernet1/1',id('R2'),'GigabitEthernet0/0/1'); E.addCable(st,id('R2'),'GigabitEthernet0/0/0',id('ISP'),E.hostPort(st,E.devByName(st,'ISP')));
  E.addCable(st,id('R2'),'GigabitEthernet0/0/2',id('PC-C'),E.hostPort(st,E.devByName(st,'PC-C'))); E.addCable(st,id('FW1'),'Ethernet1/2',id('PC-A'),E.hostPort(st,E.devByName(st,'PC-A')));
  E.devByName(st,'PC-C').cfg.roles.web=true;
  st.addr[id('PC-C')+'|NIC']={ip:'203.149.210.37',p:'30'}; st.addr[id('PC-A')+'|NIC']={ip:'192.168.1.10',p:'24'};
  return E.run(st); }
let R=mixed(), r2=R.configs.find(k=>k.name==='R2').lines.join('\n');
ok(/ip nat pool PUBLIC 203\.149\.210\.33 203\.149\.210\.35 /.test(r2),'pool stops before the inside public /30: '+(r2.match(/ip nat pool .*/)||[''])[0]);
ok(!/permit 203\.149\.210\.36 /.test(r2),'NAT-INSIDE leaves out the public /30');
ok(!/ip nat inside source static 203\.149\.210\.37/.test(r2),'no static NAT for a web server that is already public');
// test steps for no NAT and ISP2
function py8(){ const st=E.newState(); st.rack.isp='2';
  E.addDevice(st,'fw',100,100,'FW1'); E.addDevice(st,'router',300,100,'R2'); E.addDevice(st,'isp',300,250,'ISP'); E.addDevice(st,'server',100,250,'PC-C');
  const id=n=>E.devByName(st,n).id;
  E.addCable(st,id('FW1'),'Ethernet1/6',id('R2'),'GigabitEthernet0/0/1'); E.addCable(st,id('R2'),'GigabitEthernet0/0/0',id('ISP'),E.hostPort(st,E.devByName(st,'ISP'))); E.addCable(st,id('FW1'),'Ethernet1/4',id('PC-C'),E.hostPort(st,E.devByName(st,'PC-C')));
  E.devByName(st,'PC-C').cfg.roles.web=true; E.devByName(st,'R2').cfg.noNat=true;
  st.addr[id('R2')+'|GigabitEthernet0/0/1']={ip:'10.1.1.101',p:'30'}; st.addr[id('PC-C')+'|NIC']={ip:'129.126.142.38',p:'29'}; return E.run(st); }
R=py8(); let t3=R.demo.tests.find(t=>/^3\./.test(t.title));
ok(t3&&/no NAT/.test(t3.title),'step 3 title says no NAT');
ok(t3&&!t3.rows.some(r=>/nat translations/.test(r.cmd)),'no NAT translations row');
ok(t3&&t3.rows.some(r=>/second ID port/.test(r.expect)),'ISP2 port wording');
// table parser
function tbl(text){ const st=E.preset('A3'); return E.applyTable(st,text); }
let st=E.preset('A3'), rep=E.applyTable(st,'FW1 E1/1 192.168.40.101 Suitable Mask'); ok(rep[0].ok&&/192\.168\.40\.101/.test(rep[0].msg),'Suitable Mask keeps the given IP: '+rep[0].msg);
console.log(bad?('fix1130: '+bad+' FAILED'):'fix1130: all ok');
{ let st=E.preset('B'); let rep=E.applyTable(st,'Web - Suitable IP / Mask'); ok(rep[0].ok,'Suitable IP / Mask accepted: '+rep[0].msg);
  st=E.preset('B'); const pcA=E.devByName(st,'PC-A'); const R0=E.run(st); const k=pcA.id+'|NIC'; const seg=R0.C.mem[k]&&R0.C.mem[k].seg;
  rep=E.applyTable(st,'PC-A NIC DHCP /24 10.1.1.254'); ok(rep[0].ok,'PC row ok'); if(seg&&seg.kind==='vlan') ok(st.vlans[seg.vlan].gw==='10.1.1.254','PC row gateway reaches VLAN '+seg.vlan+': '+st.vlans[seg.vlan].gw); else console.log('note: PC-A not on a VLAN in preset B'); }
console.log(bad?('fix1130b: '+bad+' FAILED'):'fix1130b: all ok');
{ // Set 4: Q1 web server (PC-A on R1/SW1) must not leak into Q2's R2 NAT or FW1 lists
  const st=E.newState(); ['router:R1','l2sw:SW1','pc:PC-A','fw:FW1','router:R2','isp:ISP','server:PC-C'].forEach(x=>{const [t,n]=x.split(':');E.addDevice(st,t,10,10,n);});
  const id=n=>E.devByName(st,n).id;
  E.addCable(st,id('R1'),'GigabitEthernet0/0/1',id('SW1'),'GigabitEthernet1/0/1'); E.addCable(st,id('SW1'),'GigabitEthernet1/0/2',id('PC-A'),'NIC');
  E.addCable(st,id('FW1'),'Ethernet1/1',id('R2'),'GigabitEthernet0/0/1'); E.addCable(st,id('R2'),'GigabitEthernet0/0/0',id('ISP'),E.hostPort(st,E.devByName(st,'ISP'))); E.addCable(st,id('FW1'),'Ethernet1/4',id('PC-C'),'NIC');
  E.devByName(st,'PC-A').cfg.roles.web=true; E.devByName(st,'PC-C').cfg.roles.web=true; E.devByName(st,'FW1').cfg.syn=true;
  st.addr[id('PC-A')+'|NIC']={ip:'192.168.44.190',p:'26'}; st.addr[id('PC-C')+'|NIC']={ip:'172.16.1.2',p:'29'};
  const R=E.run(st), r2=R.configs.find(k=>k.name==='R2').lines.join('\n'), fw=R.configs.find(k=>k.name==='FW1').lines.join('\n');
  ok(!/192\.168\.44\.190/.test(r2),'Q1 web server not in R2 NAT'); ok(!/192\.168\.44\.190/.test(fw),'Q1 web server not in FW1 lists'); ok(/static 172\.16\.1\.2 /.test(r2),'Q2 web server still gets static NAT'); }
console.log(bad?('fix1130c: '+bad+' FAILED'):'fix1130c: all ok');
