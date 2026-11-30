// Solves scenarios/v3-mix1-q2 in the HTML builder, from parts 1 to 4 of its paper.md only.
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-mix1-q2', '1C', 1);

// Part 2 and part 4: devices and cables (the external attacker is a PC of another rack: not placed)
s.device('router', 'R2'); s.device('fw', 'FW1'); s.device('pc', 'PC-C'); s.device('isp', 'ISP');
s.cable('R2', 'G0/0/0', 'ISP', null);
s.cable('R2', 'G0/0/1', 'FW1', 'E1/1');
s.cable('FW1', 'E1/4', 'PC-C', null);

// Part 1: the question text, pasted as it is
s.question(`Rack 1C

Question 2

Set up the network topology as shown in Figure Q2. Configure firewall FW1 and edge router R2 according to the
given addressing table in Table Q2 so that PC-C is able to ping and browse the Internet and external attacker
is able to visit the Web server hosted at PC-C. Nothing else may enter from the Internet.

Connect R2 G0/0/0 to ISP1. Refer to Appendix A at the end of the paper for the interface IP address of R2
G0/0/0 connecting to the ISP for your network rack. Similarly, refer to Appendix A for the public IP address
block allocated for your network rack.

Configure address translation on R2. The Web server at PC-C is to be reached from the Internet at the first
usable IP address of the public block. Every other host of PC-C's network shares the last two usable IP
addresses of the public block when it accesses the Internet.

Configure NTP so that R2 is synchronising its clock with a suitable Internet time source and FW1 is
synchronising its clock with R2. FW1 must accept the time of R2 only when it is authenticated with key
number 5, Rack1C-Time.

Configure R2 to send its log messages of severity level 4 (warnings) and more serious, stamped with date and
time, to the Syslog server (Tftpd64) running at PC-C.

In addition, configure security on FW1 to defend against:

1. external attacker from conducting Slowloris attack on the Web server

And configure security on R2 to defend against:

2. internal users from sending spoofed source IP addresses out to the Internet

When ready, inform the examiner for demo.`);

// Part 3: Table Q2, pasted as printed
s.table(`| R2 | G0/0/0 | Refer to Appendix A | Refer to Appendix A | - | - |
| R2 | G0/0/1 | Suitable IP | 255.255.255.252 | - | - |
| FW1 | E1/1 | 192.168.100.1 | 255.255.255.252 | - | - |
| FW1 | E1/4 | Suitable IP | 255.255.255.240 | - | - |
| PC-C | NIC | 192.168.50.10 | 255.255.255.240 | FW1 E1/4 | 8.8.8.8 |`);

// By hand: what the two paste boxes did not set
s.address('PC-C', null, '192.168.50.10', 28);                        // the PC-C row was BAD (its gateway column "FW1 E1/4" was read as a port)
s.hand('R2: tick "Inside users spoofing IPs out to the Internet (ANTI-SPOOF)" (part 1, attack 2; the question paste did not tick it)', st => { s.D('R2').cfg.antiSpoof = true; });
s.hand('Appendix A typed by hand: web server static at the FIRST usable public address (.25), shared pool = the LAST TWO usable (.29 - .30)', st => {
  st.rack.mode = 'raw'; st.rack.raw = { edge: '172.17.9.13/30', isp: '172.17.9.14', pub: '203.149.210.24/29', pool1: '203.149.210.29', pool2: '203.149.210.30', stat: '203.149.210.25' }; });
s.hand('FW1: Slowloris "Max per client" = 15 (part 3: one external client may hold at most 15 connections)', st => { s.D('FW1').cfg.connPer = '15'; });
s.hand('PC-C: tick the Syslog server role (Tftpd64 runs at PC-C)', st => { s.D('PC-C').cfg.roles.syslog = true; });
s.hand('R2 Topic 3: Syslog on, level 4 warnings and above, timestamps on (server = PC-C by its role)', st => {
  const y = s.D('R2').cfg.t3.syslog; y.on = true; y.level = 'warnings'; y.ts = true; });
s.hand('R2 Topic 3: NTP client of the Internet time source 0.sg.pool.ntp.org (part 3), "Authenticated (key 1)" left ticked so R2 can serve authenticated time to FW1', st => {
  const n = s.D('R2').cfg.t3.ntp; n.mode = 'client'; n.server = '0.sg.pool.ntp.org'; });
s.hand('FW1 Topic 3: NTP client, server box left on auto (R2), "Authenticated (key 1)" ticked', st => {
  const n = s.D('FW1').cfg.t3.ntp; n.mode = 'client'; n.auth = true; });
s.hand('Names and secrets: NTP key = Rack1C-Time (the paper)', st => { st.secrets.ntpKey = 'Rack1C-Time'; });

s.save(__dirname);
