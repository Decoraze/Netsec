const E=require('./engine.js'); let bad=0; function ok(c,m){ if(!c){ bad++; console.log('FAIL',m); } }
// helper
let u=E.usableWord('192.168.30.80/29 last'); ok(u&&u.ip==='192.168.30.86'&&u.p===29,'/29 last');
u=E.usableWord('192.168.30.80/29 first'); ok(u.ip==='192.168.30.81','/29 first');
u=E.usableWord('192.168.30.83/29 (last usable)'); ok(u.ip==='192.168.30.86','host address inside the subnet + brackets');
u=E.usableWord('10.0.5.36 255.255.255.252 first usable'); ok(u.ip==='10.0.5.37'&&u.p===30,'mask form');
u=E.usableWord('172.16.40.0/25 Last Usable IP address'); ok(u.ip==='172.16.40.126','/25 last, long wording');
u=E.usableWord('last','192.168.10.7','/24'); ok(u.ip==='192.168.10.254','word alone with row fallback');
u=E.usableWord('first','192.168.10.7','24'); ok(u.ip==='192.168.10.1','first alone');
ok(E.usableWord('last')&&E.usableWord('last').err,'word alone without a subnet = error');
ok(E.usableWord('192.168.1.1/32 last').err,'/32 refused');
ok(E.usableWord('192.168.30.81')===null&&E.usableWord('192.168.30.81/29')===null&&E.usableWord('hello')===null,'plain values untouched');
// table paste on the past paper
let st=E.preset('A3');
let rep=E.applyTable(st,[
 'R1 G0/0/1 192.168.30.80/29 (first usable)',
 'SW1 G1/0/2-11 DHCP 192.168.10.0/24 last usable 8.8.8.8',
 'SW1 G1/0/13-23 DHCP 192.168.20.0 /24 first usable 8.8.8.8',
 'FW1 E1/1 192.168.40.100/30 (Last usable IP address)',
 'FW1 E1/3 (use appropriate IP addresses)',
 'R2 G0/0/0 Refer Appendix A',
 'PC-B 192.168.50.200/29 last usable',
 'R2 G0/1/1 first usable'
].join('\n'));
if(process.argv[2]==='-v') console.log(rep.map(r=>(r.ok?'ok  ':'BAD ')+r.line+'  ->  '+r.msg).join('\n'));
const id=n=>E.devByName(st,n).id, A=(n,p)=>st.addr[id(n)+'|'+(p==='NIC'?p:E.expandPort(p))];
ok(A('R1','G0/0/1').ip==='192.168.30.81'&&A('R1','G0/0/1').p==='29','R1 first usable');
ok(st.vlans['10'].gw==='192.168.10.254'&&st.vlans['10'].prefix==='24'&&st.vlans['10'].dns==='8.8.8.8'&&st.vlans['10'].mode==='dhcp','VLAN 10 gateway last usable');
ok(st.vlans['20'].gw==='192.168.20.1'&&st.vlans['20'].dns==='8.8.8.8','VLAN 20 gateway first usable');
ok(A('FW1','E1/1').ip==='192.168.40.102','FW1 E1/1 last usable of the /30');
ok(!A('FW1','E1/3')&&rep[4].ok&&/suitable/.test(rep[4].msg),'appropriate = automatic');
ok(rep[5].ok&&/Appendix A/.test(rep[5].msg),'Appendix A still works');
ok(A('PC-B','NIC').ip==='192.168.50.206','PC-B last usable');
ok(!rep[7].ok&&/needs the network/.test(rep[7].msg),'word without network is refused with a reason');
// the whole thing still generates, and VLAN 10 HSRP counts down from .254
let R=E.run(st), d1=R.configs.filter(k=>k.name==='DSW1')[0].lines.join('\n');
ok(/standby 10 ip 192\.168\.10\.254/.test(d1),'DSW1 HSRP virtual = .254');
ok(!/192\.168\.10\.255/.test(d1),'no broadcast address used');
// old table forms unchanged
st=E.preset('A3'); rep=E.applyTable(st,'R1 G0/0/1 192.168.30.81 /29\nFW1 E1/3 Suitable IP\nR2 G0/0/0 Refer to Appendix A'); ok(rep.every(r=>r.ok),'old forms still accepted');
console.log(bad?('usable: '+bad+' FAILED'):'usable: all ok');
