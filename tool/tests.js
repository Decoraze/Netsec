const E=require('./engine.js'); let bad=0; function ok(c,m){ if(!c){ bad++; console.log('FAIL',m); } }
function T(st){ const R=E.run(st); const o={}; R.demo.tests.forEach(t=>o[t.title[0]]=t.rows); o.R=R; return o; }
const has=(rows,dev,re)=>(rows||[]).some(r=>r.dev===dev&&re.test(r.cmd));
// Q1 only: no Internet stage, failover present, R1 used as the ping target
let st=E.preset('A1'); st.rack='1D'; let t=T(st);
ok(t['1']&&t['2']&&t['4']&&t['5']&&!t['3'],'Q1 stages 1,2,4,5 and no Internet stage');
ok(has(t['1'],'SW1',/show interfaces status/)&&/G1\/0\/1, G1\/0\/2, G1\/0\/24/.test(t['1'].find(r=>r.dev==='SW1').expect),'SW1 cabled ports listed');
ok(has(t['2'],'R1',/^ping 192\.168\.30\.86$/),'R1 pings the uplink HSRP address');
ok(t['5'].length===2&&/Unplug at DSW1: G1\/0\/1, G1\/0\/12, G1\/0\/13/.test(t['5'][0].cmd)&&/ping 192\.168\.30\.81/.test(t['5'][0].cmd)&&/On DSW2: show standby brief/.test(t['5'][0].cmd),'DSW1 down row');
ok(/Unplug at DSW2: G1\/0\/12, G1\/0\/13, G1\/0\/24/.test(t['5'][1].cmd),'DSW2 down row');
ok(!/8\.8\.8\.8/.test(JSON.stringify(t['4'])),'Q1 PCs are not told to ping 8.8.8.8');
// Q2 only
st=E.preset('A2'); st.rack='1D'; t=T(st);
ok(t['3']&&has(t['3'],'R2',/^ping 172\.17\.9\.18$/)&&has(t['3'],'R2',/^ping 8\.8\.8\.8 source GigabitEthernet0\/1\/1$/)&&has(t['3'],'FW1',/^ping 8\.8\.8\.8$/)&&has(t['3'],'R2',/show ip nat translations/),'Q2 Internet stage');
ok(!t['5'],'Q2 has no failover stage');
ok(t['4'].some(r=>/browse to http:\/\/203\.149\.210\.38/.test(r.cmd)),'outside browse to .38');
ok(!JSON.stringify(t['2']).includes('172.17.9.18'),'ISP ping only once (stage 3)');
ok(t.R.demo.hints.some(h=>/G0\/1\/1/.test(h)&&/management/.test(h))&&!t.R.warns.some(w=>/management link/.test(w.m)),'hint (not a warning) about router G0/1/1');
// Q1 + Q2 on one canvas, NOT joined (his state this morning): Q1 devices must not be told to ping 8.8.8.8
st=E.preset('A3'); st.rack='1D'; st.cables=st.cables.filter(c=>{const n=id=>st.devices.find(d=>d.id===id).name; return !([n(c.a.dev),n(c.b.dev)].sort().join()==='FW1,SW2');}); t=T(st);
ok(!has(t['3'],'DSW1',/8\.8\.8\.8/)&&!has(t['3'],'R1',/8\.8\.8\.8/)&&has(t['3'],'FW1',/8\.8\.8\.8/),'unjoined: only the Q2 side pings 8.8.8.8');
ok(!/8\.8\.8\.8/.test(t['4'].find(r=>/VLAN 10/.test(r.dev)).cmd),'unjoined: VLAN 10 PC not told to ping 8.8.8.8');
// joined
st=E.preset('A3'); st.rack='1D'; t=T(st);
ok(has(t['3'],'DSW1',/^ping 8\.8\.8\.8$/)&&has(t['3'],'DSW2',/^ping 8\.8\.8\.8$/),'joined: L3 switches ping 8.8.8.8');
const r1def=t.R.configs.find(k=>k.name==='R1').lines.some(l=>/^ip route 0\.0\.0\.0 0\.0\.0\.0/.test(l)); ok(has(t['3'],'R1',/8\.8\.8\.8/)===r1def,'R1 pings 8.8.8.8 only if it has a default route ('+r1def+')');
ok(/8\.8\.8\.8/.test(t['4'].find(r=>/VLAN 10/.test(r.dev)).cmd),'joined: VLAN 10 PC pings 8.8.8.8');
// this year + Packet Tracer mode + empty canvas do not crash
t=T(E.preset('B')); ok(t['1']&&t['4'],'this-year preset has tests'); t=T(E.preset('A3',true)); ok(!t.R.demo.hints.some(h=>/SSNL/.test(h))&&!t.R.demo.hints.some(h=>/management link/.test(h)),'PT mode: no lab hints'); t=T(E.newState()); ok(t.R.demo.tests.length===0,'empty canvas');
console.log(bad?('tests: '+bad+' FAILED'):'tests: all ok');
