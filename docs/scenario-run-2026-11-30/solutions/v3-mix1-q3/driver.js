// Solves scenarios/v3-mix1-q3 in the HTML builder, from parts 1 to 4 of its paper.md only.
// Question 3 joins Questions 1 and 2: their steps are repeated on the same canvas, then the baseline is taken
// ("Show only the new lines"), then Question 3's own steps.
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-mix1-q3', '1C', 1);

/* ================= Question 1 (v3-mix1-q1), as solved there ================= */
s.device('router', 'R1'); s.device('l3sw', 'DSW1'); s.device('l3sw', 'DSW2'); s.device('l2sw', 'SW1');
s.device('pc', 'PC-A'); s.device('pc', 'PC-B');
s.cable('R1', 'G0/0/0', 'DSW1', 'G1/0/1');
s.cable('R1', 'G0/0/1', 'DSW2', 'G1/0/1');
s.cable('DSW1', 'G1/0/23', 'DSW2', 'G1/0/23');
s.cable('DSW1', 'G1/0/24', 'SW1', 'G1/0/23');
s.cable('DSW2', 'G1/0/24', 'SW1', 'G1/0/24');
s.cable('SW1', 'G1/0/2', 'PC-A', null);
s.cable('SW1', 'G1/0/15', 'PC-B', null);
s.range('SW1', 'G1/0/1-10', 10);
s.range('SW1', 'G1/0/11-20', 20);
s.question(`Rack 1C

Question 1

Set up the network topology as shown in Figure Q1 where R1 is to function as DHCP server, DSW1 and DSW2 are
distribution switches with redundancy so that even when one distribution switch DSW1 or DSW2 is down, any PC
connected to any port G1/0/1 - 10 (VLAN 10) or any port G1/0/11 - 20 (VLAN 20) on access switch SW1 is able to
obtain a suitable IP address from the DHCP server at R1 and to ping the PCs in the other VLAN. DSW1 is the
active gateway of both VLANs whenever it is working. Use static routes only.

PC-B is a host with a fixed IP address. It is always connected to SW1 G1/0/15 and must keep working. In VLAN 20
the addresses 192.168.20.1 to 192.168.20.50 are kept for hosts with fixed addresses: R1 must not hand them out.

The partial addressing table is shown in Table Q1.

In addition, configure security on SW1 to defend against internal attackers from conducting:

1. DHCP starvation attack, in VLAN 10 only. A port on which the attack is detected should be shut down, but
   should recover automatically after 60 seconds.
2. IP and MAC address spoofing attack, in VLAN 20 only. The packets of the attacker are to be dropped and
   reported with a log message, but the port must stay up.

When ready, inform the examiner for demo.`);
s.table(`| R1 | G0/0/0 | 10.0.1.1 | 255.255.255.252 | - | - |
| R1 | G0/0/1 | 10.0.2.1 | 255.255.255.252 | - | - |
| DSW1 | G1/0/1 | Suitable IP | 255.255.255.252 | - | - |
| DSW2 | G1/0/1 | Suitable IP | 255.255.255.252 | - | - |
| PC-A | NIC | DHCP | 255.255.255.0 | 192.168.10.254 | 8.8.8.8 |
| PC-B | NIC | 192.168.20.50 | 255.255.255.0 | 192.168.20.254 | 8.8.8.8 |`);
s.hand('DSW2: delete the port ranges G1/0/1-10 (VLAN 10) and G1/0/11-20 (VLAN 20) that the question paste added there (the paper puts them on SW1)', st => {
  s.D('DSW2').cfg.ranges = []; });
s.vlan(20, { mode: 'dhcp' });
s.hand('SW1: "Auto-recover after (s)" = 60 (Q1 attack 1)', st => { s.D('SW1').cfg.errSec = '60'; });
s.hand('SW1: "DHCP rate limit" = 3 (Q1 part 3)', st => { s.D('SW1').cfg.starvRate = '3'; });
s.hand('SW1: port-security "Violation" = restrict (Q1 attack 2: drop and log, the port stays up)', st => { s.D('SW1').cfg.psViol = 'restrict'; });
s.hand('SW1: "Hosts with a static IP" add PC-B 192.168.20.50, MAC 3C52.82AA.2050, VLAN 20, port G1/0/15 (Q1 part 3)', st => {
  s.D('SW1').cfg.staticHosts.push({ ip: '192.168.20.50', mac: '3C52.82AA.2050', vlan: '20', port: 'G1/0/15' }); });

/* ================= Question 2 (v3-mix1-q2), as solved there ================= */
s.device('router', 'R2'); s.device('fw', 'FW1'); s.device('pc', 'PC-C'); s.device('isp', 'ISP');
s.cable('R2', 'G0/0/0', 'ISP', null);
s.cable('R2', 'G0/0/1', 'FW1', 'E1/1');
s.cable('FW1', 'E1/4', 'PC-C', null);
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
s.table(`| R2 | G0/0/0 | Refer to Appendix A | Refer to Appendix A | - | - |
| R2 | G0/0/1 | Suitable IP | 255.255.255.252 | - | - |
| FW1 | E1/1 | 192.168.100.1 | 255.255.255.252 | - | - |
| FW1 | E1/4 | Suitable IP | 255.255.255.240 | - | - |
| PC-C | NIC | 192.168.50.10 | 255.255.255.240 | FW1 E1/4 | 8.8.8.8 |`);
s.address('PC-C', null, '192.168.50.10', 28);
s.hand('R2: tick "Inside users spoofing IPs out to the Internet (ANTI-SPOOF)" (Q2 attack 2)', st => { s.D('R2').cfg.antiSpoof = true; });
s.hand('Appendix A typed by hand: web server static at the FIRST usable public address (.25), shared pool = the LAST TWO usable (.29 - .30)', st => {
  st.rack.mode = 'raw'; st.rack.raw = { edge: '172.17.9.13/30', isp: '172.17.9.14', pub: '203.149.210.24/29', pool1: '203.149.210.29', pool2: '203.149.210.30', stat: '203.149.210.25' }; });
s.hand('FW1: Slowloris "Max per client" = 15 (Q2 part 3)', st => { s.D('FW1').cfg.connPer = '15'; });
s.hand('PC-C: tick the Syslog server role', st => { s.D('PC-C').cfg.roles.syslog = true; });
s.hand('R2 Topic 3: Syslog on, level 4 warnings and above, timestamps on', st => {
  const y = s.D('R2').cfg.t3.syslog; y.on = true; y.level = 'warnings'; y.ts = true; });
s.hand('R2 Topic 3: NTP client of 0.sg.pool.ntp.org, "Authenticated (key 1)" left ticked', st => {
  const n = s.D('R2').cfg.t3.ntp; n.mode = 'client'; n.server = '0.sg.pool.ntp.org'; });
s.hand('FW1 Topic 3: NTP client, server box on auto (R2), "Authenticated (key 1)" ticked', st => {
  const n = s.D('FW1').cfg.t3.ntp; n.mode = 'client'; n.auth = true; });
s.hand('Names and secrets: NTP key = Rack1C-Time', st => { st.secrets.ntpKey = 'Rack1C-Time'; });

/* ================= Question 3 ================= */
s.baseline();

// Part 4: the one new cable
s.cable('FW1', 'E1/5', 'DSW1', 'G1/0/5');

// Part 1: the question text, pasted as it is
s.question(`Rack 1C

Question 3

Join the networks of Question 1 and Question 2 with one new cable from FW1 E1/5 to DSW1 G1/0/5, without
removing anything configured in Question 1 and Question 2, according to the addressing table in Table Q3, so
that:

1. PC-A connected to any port G1/0/1 - 10 (VLAN 10) on SW1 is able to ping and browse the Internet. R2
   translates VLAN 10 with the same shared public addresses as in Question 2.
2. Hosts in VLAN 20, including PC-B, are given no translation and no access to the Internet.
3. PC-A and PC-B are both able to open the Web server at PC-C using its private IP address. PC-C is not able to
   start any connection to VLAN 10 or VLAN 20.

Internet access is required only while DSW1 is working. Everything demonstrated in Question 1 and Question 2
must still work.

When ready, inform the examiner for demo.`);

// Part 3: Table Q3, pasted as printed
s.table(`| FW1 | E1/5 | 10.0.3.1 | 255.255.255.252 | - | - |
| DSW1 | G1/0/5 | Suitable IP | 255.255.255.252 | - | - |`);

// By hand: undo what the Q3 paste set wrongly
s.hand('DSW1: delete the port range G1/0/1-10 (VLAN 10) that the question paste added there (the range is on SW1)', st => { s.D('DSW1').cfg.ranges = []; });
s.vlan(10, { prefix: '24' });   // the DSW1 G1/0/5 row was read as a VLAN 10 row and set VLAN 10 to /30; VLAN 10 is 192.168.10.0/24 (Q1)
s.hand('Appendix A typed by hand again (the Q3 paste "Rack 1C" put it back to the formula): static .25, pool .29 - .30 as in Q2', st => {
  st.rack.mode = 'raw'; st.rack.raw = { edge: '172.17.9.13/30', isp: '172.17.9.14', pub: '203.149.210.24/29', pool1: '203.149.210.29', pool2: '203.149.210.30', stat: '203.149.210.25' }; });

s.save(__dirname);
