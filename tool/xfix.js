// Regression checks for the fixes from the 10-sheet cross-check (29 Nov night)
const E=require('./engine.js'); let bad=0; function ok(c,m){ if(!c){ bad++; console.log('FAIL',m); } }
const V='./xcheck/';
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
