// checks for the coverage fixes of 29 Nov (Topics 1-3)
const E=require('./engine.js'); let fails=0; const ok=(c,m)=>{ if(!c){fails++; console.log('FAIL',m);} };
const D=(st,n)=>E.devByName(st,n), cfg=(r,n)=>r.configs.find(c=>c.name===n).lines;
function cb(st,a,ap,b,bp){ const A=D(st,a),B=D(st,b); E.addCable(st,A.id,ap?E.expandPort(ap):E.hostPort(st,A),B.id,bp?E.expandPort(bp):E.hostPort(st,B)); }
const ad=(st,dev,port,ip,p)=>{ const d=D(st,dev); st.addr[d.id+'|'+(port?E.expandPort(port):'NIC')]={ip,p:String(p)}; };
// no save by default
let r=E.run(E.preset('A3')); ok(!r.configs.some(c=>c.lines.some(l=>/copy running-config|write memory/.test(l))),'no save lines by default');
let st=E.preset('A3'); st.opts.save=true; r=E.run(st); ok(cfg(r,'R1').slice(-1)[0]==='copy running-config startup-config'&&cfg(r,'FW1').slice(-1)[0]==='write memory','save option');
// ACL rule translator
ok(E.aclRule('permit tcp 192.168.10.0/24 192.168.2.100 80',false,false)==='permit tcp 192.168.10.0 0.0.0.255 host 192.168.2.100 eq 80','acl 1: '+E.aclRule('permit tcp 192.168.10.0/24 192.168.2.100 80',false,false));
ok(E.aclRule('deny ip any any log',false,false)==='deny ip any any log','acl 2');
ok(E.aclRule('permit tcp host 10.0.0.5 172.16.3.0 0.0.0.255 eq 22',false,false)==='permit tcp host 10.0.0.5 172.16.3.0 0.0.0.255 eq 22','acl raw passes: '+E.aclRule('permit tcp host 10.0.0.5 172.16.3.0 0.0.0.255 eq 22',false,false));
ok(E.aclRule('permit 192.168.10.0/24',false,true)==='permit 192.168.10.0 0.0.0.255','acl std: '+E.aclRule('permit 192.168.10.0/24',false,true));
ok(E.aclRule('permit host 192.168.1.3',false,true)==='permit host 192.168.1.3','acl std host');
ok(E.aclRule('permit tcp 10.1.1.0/26 any www',true,false)==='permit tcp 10.1.1.0 255.255.255.192 any eq www','acl asa mask: '+E.aclRule('permit tcp 10.1.1.0/26 any www',true,false));
ok(E.aclRule('permit tcp any any established',false,false)==='permit tcp any any established','acl established');
ok(E.aclRule('permit udp any eq 68 any eq 67',false,false)==='permit udp any eq 68 any eq 67','acl ports both: '+E.aclRule('permit udp any eq 68 any eq 67',false,false));
ok(E.aclRule('permit tcp any 10.0.0.0/8 range 20 21',false,false)==='permit tcp any 10.0.0.0 0.255.255.255 range 20 21','acl range: '+E.aclRule('permit tcp any 10.0.0.0/8 range 20 21',false,false));
ok(E.aclRule('hello',false,false)===null,'acl garbage');
// custom ACL on a router and on the firewall
st=E.preset('A3'); D(st,'R1').cfg.acls=[{name:'100',kind:'extended',rules:'permit tcp 192.168.10.0/24 192.168.50.202 80\ndeny ip any any log',port:'GigabitEthernet0/0/1',dir:'in'}];
D(st,'FW1').cfg.acls=[{name:'DMZ-IN',kind:'extended',rules:'permit tcp 192.168.50.202 any 80',port:'dmz',dir:'in'}]; r=E.run(st);
ok(cfg(r,'R1').join('|').includes('ip access-list extended 100| permit tcp 192.168.10.0 0.0.0.255 host 192.168.50.202 eq 80| deny ip any any log| exit|interface GigabitEthernet0/0/1| ip access-group 100 in| exit'),'router custom ACL');
ok(cfg(r,'FW1').includes('access-list DMZ-IN extended permit tcp host 192.168.50.202 any eq 80')&&cfg(r,'FW1').includes('access-group DMZ-IN in interface dmz'),'ASA custom ACL');
// ANTI-SPOOF: past paper unchanged (one inside interface)
r=E.run(E.preset('A3')); ok(cfg(r,'R2').includes('ip access-list extended ANTI-SPOOF')&&cfg(r,'R2').includes(' ip access-group ANTI-SPOOF in')&&!cfg(r,'R2').some(l=>/ANTI-SPOOF-1/.test(l)),'A3 ANTI-SPOOF unchanged');
// ANTI-SPOOF with two inside interfaces (Lab 2.4 shape): each port only its own subnet; DHCP clients keep working
st=E.newState(); E.addDevice(st,'router',0,0,'R1'); E.addDevice(st,'pc',0,0,'PC-A'); E.addDevice(st,'attacker',0,0,'Kali'); E.addDevice(st,'server',0,0,'Srv');
cb(st,'R1','G0/0/0','PC-A',null); cb(st,'R1','G0/0/1','Kali',null); cb(st,'R1','G0/0/2','Srv',null); ad(st,'R1','G0/0/0','192.168.1.1',24); ad(st,'R1','G0/0/1','10.9.9.1',24); ad(st,'R1','G0/0/2','192.168.2.1',24); ad(st,'Srv',null,'192.168.2.100',24);
D(st,'R1').cfg.antiSpoof=true; D(st,'R1').cfg.smurf=true; D(st,'R1').cfg.edgeIn=true; D(st,'Srv').cfg.roles.web=true; r=E.run(st); let L=cfg(r,'R1'); 
ok(L.includes('ip access-list extended ANTI-SPOOF-2')&&L.join('|').includes('ip access-list extended ANTI-SPOOF-2| 10 permit ip 10.9.9.0 0.0.0.255 any| 100 deny ip any any log'),'per-interface anti-spoof: '+L.filter(l=>/ANTI|permit ip|deny ip/.test(l)).join(' ; '));
ok(!r.warns.some(w=>/no ISP link\. It is written/.test(w.m)),'no bogus warning');
// EDGE-IN on a router with no ISP: applied on the attacker port with real addresses
ok(L.join('|').includes('ip access-list extended EDGE-IN| permit tcp any host 192.168.2.100 eq www| permit tcp any 192.168.1.0 0.0.0.255 established| permit tcp any 192.168.2.0 0.0.0.255 established| deny ip any any'),'lone-router EDGE-IN: '+L.filter(l=>/EDGE|established|eq www|deny ip any any$/.test(l)).join(' ; '));
const gi=L.indexOf('interface GigabitEthernet0/0/1'); ok(L.slice(gi,gi+8).includes(' ip access-group EDGE-IN in')&&L.slice(gi,gi+8).includes(' no ip unreachables'),'EDGE-IN applied on the attacker port');
// EDGE-IN with PAT on the interface
st=E.preset('A2'); D(st,'R2').cfg.antiSpoof=false; D(st,'R2').cfg.edgeIn=true; D(st,'R2').cfg.patIf=true; r=E.run(st); ok(cfg(r,'R2').includes(' permit tcp any host 172.17.9.17 established'),'EDGE-IN + PAT on interface: '+cfg(r,'R2').filter(l=>/established/.test(l)));
// firewall: zone typed as outside gets the web permit; limits; same-security; shun
st=E.newState(); E.addDevice(st,'fw',0,0,'FW1'); E.addDevice(st,'pc',0,0,'Out'); E.addDevice(st,'server',0,0,'Web'); E.addDevice(st,'pc',0,0,'In');
cb(st,'FW1','E1/1','Out',null); cb(st,'FW1','E1/2','In',null); cb(st,'FW1','E1/3','Web',null); ad(st,'FW1','E1/1','200.1.1.1',24); ad(st,'FW1','E1/2','192.168.1.1',24); ad(st,'FW1','E1/3','192.168.2.1',24); ad(st,'Web',null,'192.168.2.100',24);
D(st,'Web').cfg.roles.web=true; const F=D(st,'FW1'); F.cfg.zones={'Ethernet1/1':{name:'outside',level:'0'}}; F.cfg.syn=true; F.cfg.synMax='20'; F.cfg.synPer='2'; F.cfg.sameSec=true; F.cfg.scan=true; F.cfg.shun=true; r=E.run(st); L=cfg(r,'FW1');
ok(L.includes('access-list OUTSIDE-IN extended permit tcp any host 192.168.2.100 eq www')&&L.includes('access-group OUTSIDE-IN in interface outside'),'typed outside zone gets OUTSIDE-IN: '+L.filter(l=>/access-/.test(l)).join(' ; '));
ok(L.includes('  set connection embryonic-conn-max 20 per-client-embryonic-max 2'),'SYN limits from the fields'); ok(L.includes('same-security-traffic permit inter-interface'),'same-security tick'); ok(L.includes('threat-detection scanning-threat shun'),'shun line');
// switches: SPAN; management port uses the built-in Mgmt-vrf
st=E.preset('B'); const s1=D(st,'SW1'); s1.cfg.spanSrc='G1/0/5'; s1.cfg.spanDst='G1/0/6'; s1.cfg.t3.vrf={on:true,port:'',ip:'10.99.90.11/24',svc:true}; s1.cfg.t3.syslog.on=true; s1.cfg.t3.syslog.server='10.99.90.50'; r=E.run(st); L=cfg(r,'SW1');
ok(L.includes('monitor session 1 source interface GigabitEthernet1/0/5')&&L.includes('monitor session 1 destination interface GigabitEthernet1/0/6'),'SPAN');
ok(!L.some(l=>/vrf definition|vrf forwarding/.test(l))&&L.includes('logging host 10.99.90.50 vrf Mgmt-vrf')&&L.join('|').includes('interface GigabitEthernet0/0| ip address 10.99.90.11 255.255.255.0'),'switch Mgmt-vrf: '+L.filter(l=>/vrf|GigabitEthernet0\/0$|10\.99/.test(l)).join(' ; '));
// accounting: lab form by default, TACACS+ only when chosen; command accounting = stop-only
st=E.preset('B'); const a=D(st,'R1').cfg.t3.aaa; a.srv='both'; a.acctExec=true; a.acctCmd=true; D(st,'PC-C').cfg.roles.radius=true; r=E.run(st); L=cfg(r,'R1');
ok(L.includes('aaa accounting exec default start-stop group tacacs+ group radius')&&L.includes('aaa accounting commands 15 default stop-only group tacacs+'),'accounting lab form: '+L.filter(l=>/accounting/.test(l)));
a.acctTac=true; r=E.run(st); ok(cfg(r,'R1').includes('aaa accounting exec default start-stop group tacacs+')&&!cfg(r,'FW1').some(l=>/1813/.test(l)),'accounting TACACS+ only');
// console login local, password encryption, SSH retries
st=E.preset('B'); const t=D(st,'DSW1').cfg.t3; t.login.conLocal=true; t.login.pwEnc=true; t.ssh.on=true; t.ssh.retries='3'; t.ssh.sshTimeout='60'; r=E.run(st); L=cfg(r,'DSW1');
ok(L.join('|').includes('line console 0| login local')&&L.includes('service password-encryption')&&L.includes('ip ssh authentication-retries 3')&&L.includes('ip ssh time-out 60'),'login local / pw enc / ssh: '+L.filter(l=>/login|service|ip ssh/.test(l)).join(' ; '));
console.log(fails?fails+' FAILED':'t2: all ok');
