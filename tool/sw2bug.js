const E=require('./engine.js'); let bad=0; function ok(c,m){ if(!c){ bad++; console.log('FAIL',m); } }
const st=E.preset('A3'); st.rack='1D'; st.baseline=E.snapshot(st);
const sw=E.devByName(st,'SW2'); sw.cfg.ranges.push({ports:'G1/0/20-23',vlan:'30',d:{mac:true,dtp:true,bpdu:true,starv:false,rogue:false,dai:false,ipsg:false,ipsgm:false}});
const R=E.run(st); const ch=R.configs.filter(k=>k.inc.length).map(k=>k.name);
ok(ch.length===1&&ch[0]==='SW2','only SW2 changes, got '+ch.join(','));
const s2=R.configs.find(k=>k.name==='SW2').inc.join('\n');
ok(/interface range GigabitEthernet1\/0\/20 - 23/.test(s2)&&/spanning-tree bpduguard enable/.test(s2)&&!/trunk/.test(s2),'SW2 gets only the new range, no trunks');
// Q1 baseline output unchanged by the fix
const a=E.run(E.preset('A1')).configs.map(k=>k.lines.join('\n')).join('\n'); ok(/interface GigabitEthernet1\/0\/13\n no switchport/.test(a),'Q1 DSW routed uplink kept');
console.log(bad?('sw2bug: '+bad+' FAILED'):'sw2bug: all ok');
