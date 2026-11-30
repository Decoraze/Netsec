const E=require('./engine.js'); let bad=0; function ok(c,m){ if(!c){ bad++; console.log('FAIL',m); } }
function fw(pt,pass){ const st=E.preset('A2',pt); if(pass) st.secrets.pass=pass; const t=E.devByName(st,'FW1').cfg.t3; t.ssh.on=true; t.ssh.acl=true; t.ssh.aclNet='192.168.50.200/29'; t.aaa.on=true; t.aaa.tacIp='192.168.50.203'; const R=E.run(st); return {R,lines:R.configs.find(k=>k.name==='FW1').lines}; }
let a=fw(false);
ok(!a.lines.includes('ssh version 2'),'rack: no ssh version 2');
ok(a.lines.includes('crypto key generate rsa modulus 2048'),'rack: key line still in the config (typed by hand)');
ok(!a.R.warns.some(w=>/refuses the password/.test(w.m))&&a.R.configs.find(k=>k.name==='FW1').lines.join('\n').indexOf('password Cisco135 privilege 15')>=0,'rack: default Cisco123 is replaced by Cisco135 on the firewall');
ok(a.R.demo.hints.some(h=>/crypto key generate rsa/.test(h)&&/answer no/.test(h)),'rack: hint about the key question');
let b=fw(false,'Cisco135'); ok(!b.R.warns.some(w=>/refuses the password/.test(w.m)),'rack: Cisco135 passes'); 
for(const [pw,weak] of [['Cisco123',0],['user4321',1],['aaabc789',1],['aaaauser',1],['Cisco135',0],['Fw1Lab72x',0],['Help123',1],['viewpass',0]]){ const r=fw(false,pw).R.warns.some(w=>/refuses the password/.test(w.m)); ok(!!r===!!weak,'rule for '+pw); }
let c=fw(true); ok(c.lines.includes('ssh version 2')&&!c.R.warns.some(w=>/refuses the password/.test(w.m)),'PT: unchanged');
console.log(bad?('fwt3: '+bad+' FAILED'):'fwt3: all ok');
