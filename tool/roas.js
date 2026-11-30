const E=require('./engine.js');
function mk(){ const st=E.newState(); ['router:R1','l2sw:SW1','pc:PC-A','pc:PC-B'].forEach(x=>{const [t,n]=x.split(':');E.addDevice(st,t,10,10,n);}); const id=n=>E.devByName(st,n).id;
  E.addCable(st,id('R1'),'GigabitEthernet0/0/1',id('SW1'),'GigabitEthernet1/0/24'); E.addCable(st,id('SW1'),'GigabitEthernet1/0/1',id('PC-A'),'NIC'); E.addCable(st,id('SW1'),'GigabitEthernet1/0/13',id('PC-B'),'NIC');
  const r1=Object.assign(E.rangeDef(),{ports:'G1/0/1-12',vlan:'10'}), r2=Object.assign(E.rangeDef(),{ports:'G1/0/13-23',vlan:'20'}); r1.d=Object.assign({},r1.d,{starv:true,ipsgm:true}); r2.d=Object.assign({},r2.d,{starv:true,ipsgm:true});
  E.devByName(st,'SW1').cfg.ranges=[r1,r2]; E.devByName(st,'SW1').cfg.errSec='40'; E.devByName(st,'R1').cfg.dhcpServer=true; return st; }
module.exports=mk;
if(require.main===module){ const st=mk(); st.vlans['10']={gw:'192.168.14.1',prefix:'25',mode:'dhcp'}; st.vlans['20']={gw:'192.168.14.129',prefix:'25',mode:'dhcp'};
  const R=E.run(st); R.warns.forEach(w=>console.log('WARN',w.m)); R.configs.forEach(k=>console.log('== '+k.name+'\n'+k.lines.join('\n'))); R.C.segs.forEach(s=>console.log('SEG',s.kind,s.vlan||'',s.members.map(m=>m.d.name+':'+m.kind+':'+(m.port||'')).join(', '))); }
