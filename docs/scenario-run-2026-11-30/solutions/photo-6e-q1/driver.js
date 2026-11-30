const { session } = require('../../builder/builder-lib.js');
const s = session('photo-6e-q1 (Rack 6E Question 1, photo 30 Nov)', null);
s.device('router','R1'); s.device('l3sw','DSW1'); s.device('l2sw','SW1'); s.device('l2sw','SW4'); s.device('pc','PC-A'); s.device('pc','PC-B');
s.cable('R1','G0/0/1','DSW1','G1/0/3');
s.cable('DSW1','G1/0/1','SW1','G1/0/1');
s.cable('DSW1','G1/0/2','SW4','G1/0/1');
s.cable('SW1','G1/0/2','PC-A',null);
s.cable('SW4','G1/0/3','PC-B',null);
s.range('SW1','G1/0/2-24',10); s.range('SW4','G1/0/3-24',20);
s.question(`Set up the network topology as shown in Figure Q1 where R1 is to function as a DHCP server. Any PC connected to any port G1/0/2-24 on SW1 is able to obtain suitable IP addresses from the DHCP server and ping PC-B successfully.
The partial addressing table is shown in Table Q1. Deduce other IP addresses where necessary.`);
s.table(`R1 G0/0/1 10.1.3.3 /29
PC-A NIC DHCP /26 192.168.10.254 8.8.8.8
PC-B NIC 192.168.20.20 /24 192.168.20.1 8.8.8.8`);
s.assume();
s.save(__dirname);
