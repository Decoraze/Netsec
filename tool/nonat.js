const E=require('./engine.js'); let bad=0; function ok(c,m){ if(!c){ bad++; console.log('FAIL',m); } }
// Appendix A ISP2 values, Lab 1.6 / networking lab 8a A.6-A.7: rack 7A ISP1 172.17.9.149 / 203.149.211.40/29; ISP2 172.17.10.149 / 129.126.143.40/29
let a=E.appx({mode:'formula',row:7,col:'A',isp:'1'}); ok(a.edge==='172.17.9.149'&&a.pub.key==='203.149.211.40/29','7A ISP1');
a=E.appx({mode:'formula',row:7,col:'A',isp:'2'}); ok(a.edge==='172.17.10.149'&&a.isp==='172.17.10.150'&&a.pub.key==='129.126.143.40/29','7A ISP2 '+a.edge+' '+a.pub.key);
a=E.appx({mode:'formula',row:1,col:'D',isp:'2'}); ok(a.edge==='172.17.10.17'&&a.pub.key==='129.126.142.32/29'&&a.stat==='129.126.142.38','1D ISP2');
a=E.appx({mode:'formula',row:1,col:'D'}); ok(a.edge==='172.17.9.17','old state without isp field = ISP1');
// PY8 no NAT
function py8(noNat){ const st=E.newState(); st.rack.isp='2';
  E.addDevice(st,'fw',100,100,'FW1'); E.addDevice(st,'router',300,100,'R2'); E.addDevice(st,'isp',300,250,'ISP'); E.addDevice(st,'server',100,250,'PC-C');
  const id=n=>E.devByName(st,n).id;
  E.addCable(st,id('FW1'),'Ethernet1/6',id('R2'),'GigabitEthernet0/0/1'); E.addCable(st,id('R2'),'GigabitEthernet0/0/0',id('ISP'),E.hostPort(st,E.devByName(st,'ISP'))); E.addCable(st,id('FW1'),'Ethernet1/4',id('PC-C'),E.hostPort(st,E.devByName(st,'PC-C')));
  E.devByName(st,'PC-C').cfg.roles.web=true; const r2=E.devByName(st,'R2'); r2.cfg.antiSpoof=true; r2.cfg.noNat=noNat;
  st.addr[id('R2')+'|GigabitEthernet0/0/1']={ip:'10.1.1.101',p:'30'}; st.addr[id('PC-C')+'|NIC']={ip:'129.126.142.38',p:'29'};
  const R=E.run(st); return {R,r2:R.configs.find(k=>k.name==='R2').lines.join('\n'),fw:R.configs.find(k=>k.name==='FW1').lines.join('\n')}; }
let x=py8(false); ok(x.R.warns.some(w=>/No NAT/.test(w.m)),'warning suggests No NAT');
x=py8(true); ok(!/ip nat/.test(x.r2),'no ip nat lines'); ok(/ip address 172\.17\.10\.17 255\.255\.255\.252/.test(x.r2)&&/ip route 0\.0\.0\.0 0\.0\.0\.0 172\.17\.10\.18/.test(x.r2),'ISP2 link and default route');
ok(/ip route 129\.126\.142\.32 255\.255\.255\.248 10\.1\.1\.102/.test(x.r2),'route to the public block via FW1'); ok(/permit ip 129\.126\.142\.32 0\.0\.0\.7 any/.test(x.r2),'ANTI-SPOOF permits the public block');
ok(/permit tcp any host 129\.126\.142\.38 eq www/.test(x.fw)&&/ip address 129\.126\.142\.33 255\.255\.255\.248/.test(x.fw),'FW1 permit and dmz address'); ok(!x.R.warns.some(w=>/No NAT/.test(w.m)),'no warning once ticked');
// normal papers unchanged
const q=E.run(E.preset('A3')).configs.find(k=>k.name==='R2').lines.join('\n'); ok(/ip nat inside source list NAT-INSIDE pool PUBLIC overload/.test(q)&&/203\.149\.210\.3/.test(q),'Q1-3 NAT unchanged');
console.log(bad?('nonat: '+bad+' FAILED'):'nonat: all ok');
