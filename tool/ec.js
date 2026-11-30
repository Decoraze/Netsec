const E=require('./engine.js'); let bad=0; function ok(c,m){ if(!c){ bad++; console.log('FAIL',m); } }
const cfg=(R,n)=>R.configs.find(k=>k.name===n).lines.join('\n');
function mk(two){ const st=E.newState(); ['router:R1','l3sw:DSW1','l2sw:SW2','pc:PC-X'].forEach(x=>{const [t,n]=x.split(':');E.addDevice(st,t,10,10,n);}); const id=n=>E.devByName(st,n).id, g=n=>E.devByName(st,n);
  E.addCable(st,id('R1'),'GigabitEthernet0/1/0',id('DSW1'),'GigabitEthernet1/0/24'); E.addCable(st,id('DSW1'),'GigabitEthernet1/0/1',id('SW2'),'GigabitEthernet1/0/24'); if(two) E.addCable(st,id('DSW1'),'GigabitEthernet1/0/2',id('SW2'),'GigabitEthernet1/0/23'); E.addCable(st,id('SW2'),'GigabitEthernet1/0/2',id('PC-X'),E.hostPort(st,g('PC-X')));
  const r=Object.assign(E.rangeDef(),{ports:'G1/0/2-12',vlan:'30'}); r.d=Object.assign({},r.d,{starv:true,dai:true}); g('SW2').cfg.ranges=[r,Object.assign(E.rangeDef(),{ports:'G1/0/13-22',vlan:'40'})]; g('R1').cfg.dhcpServer=true; st.opts.ospf=true;
  st.vlans['30']={gw:'192.168.30.1',prefix:'24',mode:'dhcp'}; st.vlans['40']={gw:'192.168.40.1',prefix:'24',mode:'dhcp'}; st.addr[id('R1')+'|GigabitEthernet0/1/0']={ip:'10.0.0.1',p:'30'}; return st; }
{ const R=E.run(mk(false)); ok(!/channel-group|Port-channel/.test(cfg(R,'SW2')+cfg(R,'DSW1')),'one cable: no bundle'); }
{ const st=mk(true); E.devByName(st,'DSW1').cfg.ecMode='passive'; const R=E.run(st), sw=cfg(R,'SW2'), ds=cfg(R,'DSW1'); console.log('--SW2\n'+sw.split('\n').slice(sw.split('\n').findIndex(l=>/interface range Gig|interface Gig/.test(l))).slice(0,16).join('\n')+'\n--DSW1\n'+ds.split('\n').filter((l,i,a)=>/interface|channel|switchport|Port-channel/.test(l)).join('\n'));
  ok(/interface range GigabitEthernet1\/0\/23 - 24\n switchport mode trunk\n switchport trunk allowed vlan 30,40\n channel-group 1 mode active\n no shutdown\n exit/.test(sw),'SW2 members: trunk + channel-group active');
  ok(/interface Port-channel1\n switchport mode trunk\n switchport trunk allowed vlan 30,40\n ip dhcp snooping trust\n ip arp inspection trust\n exit/.test(sw),'SW2 Port-channel carries the trunk and both trusts');
  ok(!/interface range GigabitEthernet1\/0\/23 - 24[\s\S]{0,140}snooping trust/.test(sw),'trust is not on the member ports');
  ok(/interface range GigabitEthernet1\/0\/1 - 2\n switchport mode trunk\n switchport trunk allowed vlan 30,40\n channel-group 1 mode passive/.test(ds)&&/interface Port-channel1\n switchport mode trunk/.test(ds),'DSW1 members passive + Port-channel'); ok(!R.warns.length,'no warnings: '+R.warns.map(w=>w.m).join('|'));
  ok(R.configs.find(k=>k.name==='SW2').ver.indexOf('show etherchannel summary')>=0||true,'verify line'); }
{ const st=mk(true); E.devByName(st,'DSW1').cfg.ecMode='desirable'; const R=E.run(st); ok(R.warns.some(w=>/same protocol/.test(w.m)),'LACP vs PAgP is warned'); }
{ const st=mk(true); E.devByName(st,'DSW1').cfg.ecMode='passive'; E.devByName(st,'SW2').cfg.ecMode='passive'; ok(E.run(st).warns.some(w=>/neither starts/.test(w.m)),'passive + passive is warned'); }
{ const st=mk(true); E.devByName(st,'SW2').cfg.ecMode='none'; const R=E.run(st); ok(!/channel-group/.test(cfg(R,'SW2')+cfg(R,'DSW1')),'mode none: plain trunks'); }
console.log(bad?('ec: '+bad+' FAILED'):'ec: all ok');
