const E=require('./engine.js'); let bad=0; function ok(c,m){ if(!c){ bad++; console.log('FAIL',m); } }
function py8(){ const st=E.newState(); st.rack.row=1; st.rack.col='C'; st.rack.isp='2';
  ['fw:FW1','router:R2','isp:ISP','server:PC-C'].forEach(x=>{const [t,n]=x.split(':');E.addDevice(st,t,10,10,n);}); const id=n=>E.devByName(st,n).id;
  E.addCable(st,id('FW1'),'Ethernet1/6',id('R2'),'GigabitEthernet0/0/1'); E.addCable(st,id('R2'),'GigabitEthernet0/0/0',id('ISP'),E.hostPort(st,E.devByName(st,'ISP'))); E.addCable(st,id('FW1'),'Ethernet1/4',id('PC-C'),'NIC');
  E.devByName(st,'PC-C').cfg.roles.web=true; E.devByName(st,'R2').cfg.noNat=true; E.devByName(st,'R2').cfg.antiSpoof=true; return st; }
let st=py8(); E.run(st); let rep=E.applyTable(st,'R2 G0/0/0 Refer Appendix A\nR2 G0/0/1 10.1.1.101/30\nPC-C NIC Suitable IP / Mask');
ok(rep.every(r=>r.ok),'table rows ok '+JSON.stringify(rep.filter(r=>!r.ok)));
let R=E.run(st); console.log(R.warns.map(w=>w.m).join('\n'));
const n=E.assume(st); R=E.run(st); const fw=R.configs.find(k=>k.name==='FW1').lines.join('\n'), r2=R.configs.find(k=>k.name==='R2').lines.join('\n');
console.log('assumed',n); console.log(fw.split('\n').filter(l=>/interface|nameif|ip address|route|access-list/.test(l)).join('\n')); console.log(r2.split('\n').filter(l=>/ip address|ip route|permit/.test(l)).join('\n'));
ok(/interface Ethernet1\/1\n no nameif/.test(fw),'E1/1 default name cleared before outside goes on E1/6');
ok(fw.indexOf('interface Ethernet1/1')<fw.indexOf('interface Ethernet1/6'),'cleared first');
ok(/ip address 129\.126\.142\.25 255\.255\.255\.248/.test(fw),'FW1 dmz = first usable of the 1C ISP2 block');
ok(/permit tcp any host 129\.126\.142\.30 eq www/.test(fw),'PC-C = last usable, permitted');
ok(/ip route 129\.126\.142\.24 255\.255\.255\.248 10\.1\.1\.102/.test(r2),'R2 routes the block to FW1');
const t=R.demo.tests.map(x=>x.rows.map(r=>r.cmd).join(' | ')).join('\n'); ok(/browse to http:\/\/129\.126\.142\.30/.test(t)&&!/nat translations/.test(t),'browse address and no NAT row');
ok(!R.demo.s2.some(l=>/nat translations/.test(l)),'no NAT line in the demo list');
// outside on E1/1: no extra clearing block
const q=E.run(E.preset('A3')).configs.find(k=>k.name==='FW1').lines.join('\n'); ok(!/interface Ethernet1\/1\n no nameif/.test(q),'A3 (outside on E1/1) unchanged');
console.log(bad?('py8: '+bad+' FAILED'):'py8: all ok');
