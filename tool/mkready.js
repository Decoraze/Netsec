const E=require('./engine.js'), fs=require('fs');
const POS={R1:[270,180],SW1:[270,340],'PC-A':[150,470],'PC-B':[390,470],FW1:[520,180],R2:[730,180],ISP:[880,180],'PC-C':[520,330]};
const T1=`R1 G0/0/1.10 192.168.14.1 /25
R1 G0/0/1.20 192.168.14.129 /25
PC-A NIC DHCP /25 192.168.14.1
PC-B NIC DHCP /25 192.168.14.129
R2 G0/0/0 Refer Appendix A
R2 G0/0/1 Suitable IP
FW1 E1/6 172.16.8.2/30
FW1 E1/4 Suitable IP
PC-C NIC 192.168.60.100/26`;
function build(){ const st=E.newState();
  ['router:R1','l2sw:SW1','pc:PC-A','pc:PC-B','fw:FW1','router:R2','isp:ISP','server:PC-C'].forEach(x=>{const [t,n]=x.split(':');E.addDevice(st,t,POS[n][0],POS[n][1],n);}); const id=n=>E.devByName(st,n).id, g=n=>E.devByName(st,n);
  E.addCable(st,id('R1'),'GigabitEthernet0/0/1',id('SW1'),'GigabitEthernet1/0/24'); E.addCable(st,id('SW1'),'GigabitEthernet1/0/1',id('PC-A'),E.hostPort(st,g('PC-A'))); E.addCable(st,id('SW1'),'GigabitEthernet1/0/13',id('PC-B'),E.hostPort(st,g('PC-B')));
  E.addCable(st,id('FW1'),'Ethernet1/6',id('R2'),'GigabitEthernet0/0/1'); E.addCable(st,id('R2'),'GigabitEthernet0/0/0',id('ISP'),E.hostPort(st,g('ISP'))); E.addCable(st,id('FW1'),'Ethernet1/4',id('PC-C'),E.hostPort(st,g('PC-C')));
  const r1=Object.assign(E.rangeDef(),{ports:'G1/0/1-12',vlan:'10'}), r2=Object.assign(E.rangeDef(),{ports:'G1/0/13-23',vlan:'20'}); r1.d=Object.assign({},r1.d,{starv:true,dai:true}); r2.d=Object.assign({},r2.d,{starv:true,dai:true});
  g('SW1').cfg.ranges=[r1,r2]; g('SW1').cfg.errSec='30'; g('R1').cfg.dhcpServer=true; g('PC-C').cfg.roles.web=true; Object.assign(g('FW1').cfg,{scan:true,syn:true,slow:true});
  g('R2').cfg.t3.ntp.mode='client'; g('R2').cfg.t3.ntp.server='216.239.35.0'; g('FW1').cfg.t3.ntp.mode='client';
  st.rack.row=1; st.rack.col='D'; st.rack.isp='1'; st.table=T1; E.run(st); const rep=E.applyTable(st,T1); if(!rep.every(r=>r.ok)) throw new Error('table '+JSON.stringify(rep.filter(r=>!r.ok)));
  return st; }
function wrap(st,title){ const html=fs.readFileSync('ict2217-topology-config-builder.html','utf8'); const js='<script>window.addEventListener("load",function(){ setTimeout(function(){ try{ TOOL.set('+JSON.stringify(st).replace(/</g,'\\u003c')+'); document.title='+JSON.stringify(title)+'; }catch(e){ alertless(e); } },80); }); function alertless(e){ console.log("preload failed",e); }</script>';
  const i=html.lastIndexOf('</body>'); return i>=0?html.slice(0,i)+js+html.slice(i):html+js; }
// Block 1 a/b
let st=build(); let R=E.run(st); if(R.warns.length!==2) console.log('WARNS',R.warns.map(w=>w.m));
fs.writeFileSync('../ready/block1-ready.html',wrap(st,'Block 1 (Q1+Q2) ready'));
// Block 1c: baseline = Q1+Q2, then the join
const st2=build(); st2.baseline=E.snapshot(st2); const id=n=>E.devByName(st2,n).id;
E.addCable(st2,id('R1'),'GigabitEthernet0/0/0',id('FW1'),'Ethernet1/2'); E.run(st2); const T2='R1 G0/0/0 10.3.3.1/30\nFW1 E1/2 Suitable IP'; const rep2=E.applyTable(st2,T2); if(!rep2.every(r=>r.ok)) throw new Error('table2'); st2.table=T1+'\n'+T2;
fs.writeFileSync('../ready/block1c-join-ready.html',wrap(st2,'Block 1c (join, To update) ready'));
console.log('ok', Object.keys(st.addr).length, fs.statSync('../ready/block1-ready.html').size);
