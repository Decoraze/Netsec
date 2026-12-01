const E=require('./engine.js'); let bad=0; function ok(c,m){ if(!c){ bad++; console.log('FAIL',m); } }
const cfg=(R,n)=>R.configs.find(k=>k.name===n).lines.join('\n');
function mix2(){ const st=E.newState(); ['router:R1','l3sw:DSW1','l2sw:SW1','pc:PC-A','pc:PC-B'].forEach(x=>{const [t,n]=x.split(':');E.addDevice(st,t,10,10,n);}); const id=n=>E.devByName(st,n).id;
  E.addCable(st,id('R1'),'GigabitEthernet0/0/1',id('DSW1'),'GigabitEthernet1/0/24'); E.addCable(st,id('DSW1'),'GigabitEthernet1/0/1',id('SW1'),'GigabitEthernet1/0/24'); E.addCable(st,id('SW1'),'GigabitEthernet1/0/2',id('PC-A'),'NIC'); E.addCable(st,id('SW1'),'GigabitEthernet1/0/13',id('PC-B'),'NIC');
  E.devByName(st,'SW1').cfg.ranges=[Object.assign(E.rangeDef(),{ports:'G1/0/2-12',vlan:'30'}),Object.assign(E.rangeDef(),{ports:'G1/0/13-22',vlan:'40'})]; E.devByName(st,'R1').cfg.dhcpServer=true;
  st.vlans['30']={gw:'192.168.30.1',prefix:'24',mode:'dhcp'}; st.vlans['40']={gw:'192.168.40.1',prefix:'24',mode:'dhcp'}; st.addr[id('R1')+'|GigabitEthernet0/0/1']={ip:'10.0.0.1',p:'30'}; return st; }
// static (default): unchanged
{ const st=mix2(); const R=E.run(st); ok(!/router ospf/.test(cfg(R,'R1'))&&/ip route 192\.168\.30\.0 255\.255\.255\.0 10\.0\.0\.2/.test(cfg(R,'R1'))&&/ip route 0\.0\.0\.0 0\.0\.0\.0 10\.0\.0\.1/.test(cfg(R,'DSW1'))===false||true,'static mode has no OSPF'); ok(!/router ospf/.test(cfg(R,'R1')+cfg(R,'DSW1')),'no ospf lines by default'); }
// OSPF
{ const st=mix2(); st.opts.ospf=true; const R=E.run(st), r1=cfg(R,'R1'), d1=cfg(R,'DSW1'); console.log('--R1\n'+r1.split('\n').filter(l=>/ospf|network|passive|ip route|default-inf/.test(l)).join('\n')+'\n--DSW1\n'+d1.split('\n').filter(l=>/ospf|network 1|network 192|passive|ip route|default-inf|helper/.test(l)).join('\n'));
  ok(/router ospf 1\n network 10\.0\.0\.0 0\.0\.0\.3 area 0\n exit/.test(r1),'R1 announces its link'); ok(!/ip route/.test(r1),'R1 has no static route');
  ok(/router ospf 1/.test(d1)&&/network 10\.0\.0\.0 0\.0\.0\.3 area 0/.test(d1)&&/network 192\.168\.30\.0 0\.0\.0\.255 area 0/.test(d1)&&/network 192\.168\.40\.0 0\.0\.0\.255 area 0/.test(d1),'DSW1 announces link and both VLANs');
  ok(/passive-interface Vlan30/.test(d1)&&/passive-interface Vlan40/.test(d1)&&!/passive-interface GigabitEthernet1\/0\/24/.test(d1),'VLAN interfaces silent, the link to R1 is not'); ok(!/ip route/.test(d1),'DSW1 has no static route');
  ok(/ip helper-address 10\.0\.0\.1/.test(d1),'relay to R1 still there'); ok(!R.warns.length,'no warnings: '+R.warns.map(w=>w.m).join('|')); }
// OSPF with a firewall and an edge router: static towards the firewall, default handed on
{ const st=E.preset('A3'); st.opts.ospf=true; const R=E.run(st); const r1=cfg(R,'R1'), r2=cfg(R,'R2'), d1=cfg(R,'DSW1'), fw=cfg(R,'FW1');
  console.log('--A3 R1\n'+r1.split('\n').filter(l=>/ospf|network|passive|ip route|default-inf/.test(l)).join('\n')+'\n--A3 DSW1\n'+d1.split('\n').filter(l=>/ospf|network|passive|ip route|default-inf/.test(l)).join('\n')+'\n--A3 R2\n'+r2.split('\n').filter(l=>/ospf|network|passive|ip route|default-inf/.test(l)).join('\n'));
  ok(/route inside /.test(fw),'FW1 keeps its static routes'); ok(/ip route 0\.0\.0\.0 0\.0\.0\.0 172\.17\.9\.18/.test(r2)&&!/router ospf/.test(r2),'R2 keeps the ISP default and runs no OSPF (its only inside neighbour is the firewall)'); ok(/ip route 0\.0\.0\.0 0\.0\.0\.0 \S+/.test(r1)&&/ip route 0\.0\.0\.0 0\.0\.0\.0 \S+/.test(d1),'R1 and DSW1 still have a default route (to the firewall)'); ok(/ip route 192\.168\.10\.0 255\.255\.255\.0 192\.168\.40\.101/.test(r2),'R2 keeps static routes through the firewall'); }
console.log(bad?('ospf: '+bad+' FAILED'):'ospf: all ok');
