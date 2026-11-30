// For every scenario: paste part 1 into detect on a canvas with the paper's devices; compare the ranges detect adds with answers.json
const fs=require('fs'), path=require('path'); const E=require(process.argv[2]||'../tool/engine.js');
const S='../friendtests/tests/scenarios'; const TY={router:'router',l3switch:'l3sw',switch:'l2sw',plainswitch:'l2sw',asa:'fw'};
let ok=0,bad=0,none=0;
fs.readdirSync(S).filter(n=>fs.existsSync(path.join(S,n,'answers.json'))).forEach(n=>{
  const a=JSON.parse(fs.readFileSync(path.join(S,n,'answers.json'),'utf8')), p=fs.readFileSync(path.join(S,n,'paper.md'),'utf8');
  const m=p.match(/## (?:1\. What the question asks|Question)\s*\n([\s\S]*?)\n## /); if(!m) return; const q=m[1];
  const st=E.newState(); Object.entries(a.devices).forEach(([k,t])=>E.addDevice(st,TY[t]||'l2sw',0,0,k)); Object.keys(a.hosts||{}).forEach(h=>E.addDevice(st,'pc',0,0,h));
  E.detect(st,q);
  const got={}; st.devices.forEach(d=>(d.cfg.ranges||[]).forEach(r=>{ const pr=E.parseRange(r.ports); got[d.name+' '+(pr?pr.ports.join(','):r.ports)]=r.vlan; }));
  const exp={}; (a.vlans||[]).forEach(v=>Object.entries(v.ports||{}).forEach(([sw,rs])=>rs.forEach(rr=>{ const pr=E.parseRange(rr.replace(/^g/i,'G')); exp[sw+' '+(pr?pr.ports.join(','):rr)]=String(v.id); })));
  const gk=Object.keys(got), ek=Object.keys(exp);
  const wrong=gk.filter(k=>exp[k]!==got[k]); const missing=ek.filter(k=>got[k]===undefined);
  if(!gk.length&&!ek.length) return; if(!wrong.length&&!missing.length){ ok++; return; }
  if(!gk.length){ none++; console.log('NONE  '+n+'  expected: '+ek.map(k=>k.replace(/GigabitEthernet1\/0\//g,'')+'='+exp[k]).join(' ; ').slice(0,200)); return; }
  bad++; console.log('BAD   '+n+'\n   got: '+gk.map(k=>k.replace(/GigabitEthernet1\/0\//g,'')+'='+got[k]).join(' ; ').slice(0,300)+'\n   exp: '+ek.map(k=>k.replace(/GigabitEthernet1\/0\//g,'')+'='+exp[k]).join(' ; ').slice(0,300));
});
console.log('ok',ok,'bad',bad,'none',none);
