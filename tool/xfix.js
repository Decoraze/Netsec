// Regression checks for the fixes from the 10-sheet cross-check (29 Nov night)
const E=require('./engine.js'); let bad=0; function ok(c,m){ if(!c){ bad++; console.log('FAIL',m); } }
const V='../xcheck/verify/';
const fs=require('fs'), rd=f=>fs.existsSync(V+f)?fs.readFileSync(V+f,'utf8'):'';
// 1 errdisable psecure with IP+MAC spoofing only
{ const st=E.preset('A1'); const sw=E.devByName(st,'SW1'); sw.cfg.ranges[0].d={starv:false,ipsgm:true}; sw.cfg.errSec='40'; const L=E.run(st).configs.find(k=>k.name==='SW1').lines; ok(L.includes('errdisable recovery cause psecure-violation')&&L.includes('errdisable recovery interval 40'),'ipsgm auto-recover'); }
// 2 detector wording
{ const st=E.preset('A2'); E.devByName(st,'R2').cfg.antiSpoof=false; E.detect(st,'configure security on R2 to defend against: internal users from sending spoof IP addresses out to the Internet'); ok(E.devByName(st,'R2').cfg.antiSpoof,'detect "spoof IP addresses out"'); }
// 3 L3-L3 link with a typed address is routed
{ const st=E.newState(); ['DSW1','DSW2'].forEach((n,i)=>E.addDevice(st,'l3sw',100+i*200,100,n)); const a=E.devByName(st,'DSW1'), b=E.devByName(st,'DSW2'); E.addCable(st,a.id,'GigabitEthernet1/0/13',b.id,'GigabitEthernet1/0/13'); st.addr[b.id+'|GigabitEthernet1/0/13']={ip:'10.2.2.13',p:'30'}; const R=E.run(st); const L=R.configs.find(k=>k.name==='DSW1').lines.join('\n'); ok(/no switchport/.test(L)&&!/standby/.test(L)&&!/trunk/.test(L),'routed L3-L3 link'); }
// 4 firewall port that reaches only R1 (DHCP server) is level 50, not a second inside
{ const t=rd('S1-Q1.txt'); if(t){ ok(/nameif dmz\n security-level 50/.test(t)&&!/^same-security-traffic/m.test(t),'S1-Q1 R1 side dmz 50'); } }
// 5 edge router NTP to an Internet source: no key, ntp source inside
{ const t=rd('S3-Q2.txt'); if(t){ ok(/ntp source GigabitEthernet0\/0\/1\nntp server 172\.17\.9\.18\n/.test(t)&&/ntp server \S+ key 1 source/.test(t),'S3-Q2 NTP'); } }
console.log(bad?('xfix: '+bad+' FAILED'):'xfix: all ok');
// --- review fixes (29 Nov 22:50) ---
{ let bad2=0; const ok2=(c,m)=>{ if(!c){ bad2++; console.log('FAIL',m); } };
  function py8(opts){ const st=E.newState(); st.rack.isp='2';
    E.addDevice(st,'fw',100,100,'FW1'); E.addDevice(st,'router',300,100,'R2'); E.addDevice(st,'isp',300,250,'ISP'); E.addDevice(st,'server',100,250,'PC-C');
    const id=n=>E.devByName(st,n).id;
    E.addCable(st,id('FW1'),'Ethernet1/6',id('R2'),'GigabitEthernet0/0/1'); E.addCable(st,id('R2'),'GigabitEthernet0/0/0',id('ISP'),E.hostPort(st,E.devByName(st,'ISP'))); E.addCable(st,id('FW1'),'Ethernet1/4',id('PC-C'),E.hostPort(st,E.devByName(st,'PC-C')));
    E.devByName(st,'PC-C').cfg.roles.web=true; const r2=E.devByName(st,'R2'); r2.cfg.noNat=!!opts.noNat;
    st.addr[id('R2')+'|GigabitEthernet0/0/1']={ip:'10.1.1.101',p:'30'}; st.addr[id('PC-C')+'|NIC']={ip:opts.pc||'129.126.142.38',p:opts.pcp||'29'};
    if(opts.ntp){ r2.cfg.t3.ntp.mode='client'; r2.cfg.t3.ntp.auth=true; r2.cfg.t3.ntp.server='216.239.35.0'; }
    return {st,R:E.run(st)}; }
  let x=py8({noNat:true,ntp:true}); let L=x.R.configs.find(k=>k.name==='R2').lines;
  ok2(!L.some(l=>/^ntp source/.test(l))&&L.includes('ntp server 216.239.35.0'),'No NAT: no ntp source');
  x=py8({noNat:false,ntp:true}); L=x.R.configs.find(k=>k.name==='R2').lines; ok2(L.some(l=>/^ntp source GigabitEthernet0\/0\/1/.test(l)),'NAT: ntp source kept');
  x=py8({noNat:true}); ok2(x.R.paths.filter(p=>/web server/.test(p.to)).every(p=>p.ok&&/no NAT/.test(p.text)),'path: public web server ok, routed');
  x=py8({noNat:true,pc:'172.16.1.2'}); ok2(x.R.paths.some(p=>/web server/.test(p.to)&&!p.ok&&/private/.test(p.text)),'path: private web server flagged');
  // detector
  { const st=py8({}).st; E.detect(st,'without the use of NAT, configure the network devices. Note: Connect R2 G0/0/0 to ISP2.'); ok2(E.devByName(st,'R2').cfg.noNat===true&&st.rack.isp==='2','detect No NAT + ISP2'); }
  // VLAN tracking only without a DSW-DSW trunk
  { const st=E.preset('A1'); st.opts.track=true; const L1=E.run(st).configs.find(k=>k.name==='DSW1').lines; ok2(!L1.some(l=>/interface Vlan\d+ line-protocol/.test(l)),'A1 with DSW trunk: no VLAN tracks'); }
  // routed L3-L3 overlap warning
  { const st=E.preset('A1'); const d=E.devByName(st,'DSW1'); st.addr[d.id+'|GigabitEthernet1/0/12']={ip:'192.168.10.2',p:'24'}; const W=E.run(st).warns.map(w=>w.m).join('\n'); ok2(/routed link because an address is typed/.test(W)&&/overlaps/.test(W),'overlap warning'); }
  console.log(bad2?('xfix-review: '+bad2+' FAILED'):'xfix-review: all ok'); }
// upstream NTP server shares the key
{ const st=E.preset('A2'); const t=E.devByName(st,'R2').cfg.t3; Object.assign(t.ntp,{mode:'client',auth:true,server:'172.17.9.18'}); let L=E.run(st).configs.find(k=>k.name==='R2').lines;
  const a=!L.includes('ntp authenticate')&&L.includes('ntp server 172.17.9.18'); t.ntp.upKey=true; L=E.run(st).configs.find(k=>k.name==='R2').lines;
  const b=L.includes('ntp authenticate')&&L.includes('ntp server 172.17.9.18 key 1')&&!L.some(l=>/^ntp source/.test(l));
  console.log(a&&b?'xfix-upkey: all ok':'xfix-upkey: FAILED '+a+' '+b); }
