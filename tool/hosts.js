// PC and server setup lines: past Q1+Q2+Q3 preset and "This year" preset
const E=require('./engine.js'); let bad=0;
function ok(c,m){ if(!c){ bad++; console.log('FAIL',m); } }
function hosts(name){ return E.run(E.preset(name)).demo.hosts; }
const by=(H,n)=>H.filter(h=>h.name===n)[0];
let H=hosts('A3');
if(process.argv[2]==='-v') console.log(JSON.stringify(H,null,1), JSON.stringify(hosts('B'),null,1));
let a=by(H,'PC-A'), b=by(H,'PC-B');
ok(a&&b&&H.length===2,'A3 has PC-A and PC-B');
ok(a.dhcp&&a.kali[0]==='sudo nmcli device set eth0 managed yes'&&a.win.indexOf('ipconfig /renew')>=0,'PC-A is DHCP');
ok(/192\.168\.10\.0\/24/.test(a.note)&&/192\.168\.10\.1/.test(a.note),'PC-A note names subnet and gateway');
ok(!a.kali.some(l=>/apache2/.test(l)),'PC-A has no web server line');
ok(b.web&&!b.dhcp,'PC-B is static web server');
ok(b.kali.indexOf('sudo ip address add 192.168.50.202/29 dev eth0')>=0,'PC-B Kali address');
ok(b.kali.some(l=>/^sudo ip route replace default via 192\.168\.50\.20[1-6]$/.test(l)),'PC-B Kali gateway in its /29');
ok(b.kali.indexOf('sudo systemctl start apache2')>=0,'PC-B starts apache2');
ok(b.kali.indexOf('sudo nmcli device set eth0 managed no')===0,'PC-B stops NetworkManager first');
ok(b.win.some(l=>/^netsh interface ipv4 set address name="Ethernet" static 192\.168\.50\.202 255\.255\.255\.248 192\.168\.50\.20[1-6]$/.test(l)),'PC-B Windows line');
let gwK=b.kali.filter(l=>/default via/.test(l))[0].split(' ').pop(), fw=E.run(E.preset('A3')).configs.filter(k=>k.name==='FW1')[0].lines.join('\n');
ok(fw.indexOf('ip address '+gwK+' 255.255.255.248')>=0,'PC-B gateway '+gwK+' is the address FW1 really gets');
H=hosts('B'); let w=by(H,'Web'), c=by(H,'PC-C');
ok(H.length===4,'B has 4 hosts');
ok(w.web&&w.kali.indexOf('sudo ip route replace default via 192.168.50.201')>=0,'Web gateway = FW1 E1/2');
ok(c&&c.kali.indexOf('sudo ip address add 172.16.5.18/29 dev eth0')>=0&&c.kali.indexOf('sudo ip route replace default via 172.16.5.17')>=0,'PC-C static');
ok(!c.kali.some(l=>/apache2/.test(l)),'PC-C no web line');
ok(by(H,'PC-A').dhcp&&by(H,'PC-B').dhcp,'B: PC-A and PC-B DHCP');
// a host with no address yet must not crash and must say so
let st=E.newState(); E.addDevice(st,'pc',10,10,'PC-X'); let h0=E.run(st).demo.hosts;
ok(h0.length===0||/No address yet/.test(h0[0].note),'lone PC handled');
console.log(bad?('hosts: '+bad+' FAILED'):'hosts: all ok');
