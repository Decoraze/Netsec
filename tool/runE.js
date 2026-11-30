const E=require('./engine.js');
const st=E.newState();
['router:R1','l2sw:SW1','pc:PC-A','pc:PC-B','fw:FW1','router:R2','isp:ISP','server:PC-C'].forEach(x=>{const [t,n]=x.split(':');E.addDevice(st,t,10,10,n);}); const id=n=>E.devByName(st,n).id, g=n=>E.devByName(st,n);
E.addCable(st,id('R1'),'GigabitEthernet0/0/1',id('SW1'),'GigabitEthernet1/0/24'); E.addCable(st,id('SW1'),'GigabitEthernet1/0/1',id('PC-A'),'NIC'); E.addCable(st,id('SW1'),'GigabitEthernet1/0/13',id('PC-B'),'NIC');
E.addCable(st,id('FW1'),'Ethernet1/6',id('R2'),'GigabitEthernet0/0/1'); E.addCable(st,id('R2'),'GigabitEthernet0/0/0',id('ISP'),E.hostPort(st,g('ISP'))); E.addCable(st,id('FW1'),'Ethernet1/4',id('PC-C'),'NIC');
const r1=Object.assign(E.rangeDef(),{ports:'G1/0/1-12',vlan:'10'}), r2=Object.assign(E.rangeDef(),{ports:'G1/0/13-23',vlan:'20'}); r1.d=Object.assign({},r1.d,{starv:true,dai:true}); r2.d=Object.assign({},r2.d,{starv:true,dai:true});
g('SW1').cfg.ranges=[r1,r2]; g('SW1').cfg.errSec='30'; g('R1').cfg.dhcpServer=true; g('PC-C').cfg.roles.web=true; Object.assign(g('FW1').cfg,{scan:true,syn:true,slow:true});
g('R2').cfg.t3.ntp.mode='client'; g('R2').cfg.t3.ntp.server='216.239.35.0'; g('FW1').cfg.t3.ntp.mode='client';
E.run(st);
const T=`R1 G0/0/1.10 192.168.14.1 /25
R1 G0/0/1.20 192.168.14.129 /25
PC-A NIC DHCP /25 192.168.14.1
PC-B NIC DHCP /25 192.168.14.129
R2 G0/0/0 Refer Appendix A
R2 G0/0/1 Suitable IP
FW1 E1/6 172.16.8.2/30
FW1 E1/4 Suitable IP
PC-C NIC 192.168.60.100/26`;
E.applyTable(st,T).forEach(r=>console.log(r.ok?'OK ':'BAD',r.line,'=>',r.msg));
let R=E.run(st); console.log('WARNS:',R.warns.map(w=>w.m).join('\n   ')||'none');
const show=(R,names)=>R.configs.filter(k=>names.includes(k.name)).forEach(k=>console.log('== '+k.name+'\n'+k.lines.filter(l=>!/^(enable|configure terminal)$/.test(l)).join('\n')));
show(R,['FW1','R2','R1']);
const before={}; R.configs.forEach(k=>before[k.name]=k.lines.slice());
// Q3 join
E.addCable(st,id('R1'),'GigabitEthernet0/0/0',id('FW1'),'Ethernet1/2'); E.run(st); E.applyTable(st,'R1 G0/0/0 10.3.3.1/30\nFW1 E1/2 Suitable IP').forEach(r=>console.log(r.ok?'OK ':'BAD',r.line,'=>',r.msg));
R=E.run(st); console.log('WARNS after join:',R.warns.map(w=>w.m).join('\n   ')||'none');
R.configs.forEach(k=>{ const d=E.diffCfg(before[k.name]||[],k.lines); const lines=(d&&d.lines)||d; console.log('== UPDATE '+k.name+'\n'+(Array.isArray(lines)?lines.join('\n'):JSON.stringify(lines).slice(0,600))); });
