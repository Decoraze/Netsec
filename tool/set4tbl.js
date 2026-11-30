const E=require('./engine.js');
const st=E.newState(); st.rack.isp='2';
['router:R1','l2sw:SW1','l2sw:SW2','pc:PC-A','pc:PC-B','fw:FW1','router:R2','isp:ISP','server:PC-C'].forEach(x=>{const [t,n]=x.split(':');E.addDevice(st,t,10,10,n);});
const id=n=>E.devByName(st,n).id;
E.addCable(st,id('R1'),'GigabitEthernet0/0/1',id('SW1'),'GigabitEthernet1/0/1'); E.addCable(st,id('R1'),'GigabitEthernet0/0/0',id('SW2'),'GigabitEthernet1/0/24');
E.addCable(st,id('SW1'),'GigabitEthernet1/0/2',id('PC-A'),'NIC'); E.addCable(st,id('SW2'),'GigabitEthernet1/0/1',id('PC-B'),'NIC');
E.addCable(st,id('FW1'),'Ethernet1/1',id('R2'),'GigabitEthernet0/0/1'); E.addCable(st,id('R2'),'GigabitEthernet0/0/0',id('ISP'),E.hostPort(st,E.devByName(st,'ISP'))); E.addCable(st,id('FW1'),'Ethernet1/4',id('PC-C'),'NIC');
Object.assign(E.devByName(st,'SW1').cfg,{ranges:[Object.assign(E.rangeDef(),{ports:'G1/0/2-24',vlan:'10'})]}); Object.assign(E.devByName(st,'SW2').cfg,{ranges:[Object.assign(E.rangeDef(),{ports:'G1/0/1-23',vlan:'20',d:Object.assign(E.rangeDef().d||{},{starv:true,ps:true})})],errSec:'60'});
E.devByName(st,'PC-A').cfg.roles.web=true; E.devByName(st,'PC-C').cfg.roles.web=true; E.devByName(st,'R2').cfg.noNat=true; E.devByName(st,'R1').cfg.dhcpServer=true;
const T=`R1 G0/0/1 192.168.44.129 /26
R1 G0/0/0 192.168.44.193 /27
PC-A - VLAN 10 192.168.44.190 /26 192.168.44.129 /26
PC-B - VLAN 20 DHCP 192.168.44.193 /27
SW1 G1/0/2-24 VLAN 10 - 192.168.44.129 /26
SW2 G1/0/1-23 VLAN 20 - 192.168.44.193 /27
R2 G0/0/0 Refer Appendix A
R2 G0/0/1 10.4.4.1 /30
PC-C NIC Last usable IP of the public block / Suitable Mask`;
E.run(st); E.applyTable(st,T).forEach(r=>console.log(r.ok?'OK ':'BAD',r.line,'=>',r.msg));
console.log(JSON.stringify(st.vlans));
const R=E.run(st); R.warns.forEach(w=>console.log('WARN',w.m));
R.configs.forEach(k=>{ if(/R1|R2|FW1/.test(k.name)) console.log('==',k.name,'\n'+k.lines.filter(l=>/ip address|pool|network|default-router|excluded|route|permit/.test(l)).join('\n')); });
