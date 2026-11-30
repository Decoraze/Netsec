// Solves scenarios/v3-t2-q2-fw-slowloris-bcp38-6f in the HTML builder, from parts 1 to 4 of its paper.md only.
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-t2-q2-fw-slowloris-bcp38-6f', '6F', 1);

// Part 2 and part 4: devices and cables (the outside PC is not part of the rack)
s.device('router', 'R2'); s.device('fw', 'FW1'); s.device('l2sw', 'SW3');
s.device('pc', 'PC-A'); s.device('pc', 'PC-C'); s.device('pc', 'PC-B'); s.device('isp', 'ISP1');
s.cable('R2', 'G0/0/0', 'ISP1', null);
s.cable('R2', 'G0/0/1', 'FW1', 'E1/1');
s.cable('FW1', 'E1/2', 'SW3', 'G1/0/1');
s.cable('SW3', 'G1/0/2', 'PC-A', null);
s.cable('SW3', 'G1/0/3', 'PC-C', null);
s.cable('FW1', 'E1/6', 'PC-B', null);
// No access port range: SW3 is left at its factory default settings (every port in VLAN 1).

// Part 1: the question text, pasted as it is
s.question(`Set up the network topology as shown in Figure Q2. Configure firewall FW1 and edge router R2 according to the
partial addressing table in Table Q2 so that PC-A is able to access the Internet and external users are able to
visit the Web server hosted at PC-B. Switch SW3 is left at its factory default settings.

Refer to Appendix A at the end of the paper for the interface IP address of R2 G0/0/0 connecting to ISP1 for your
network rack. Similarly, refer to Appendix A for the public IP address block allocated for your network rack.

Address translation is done on R2:

- The Web server at PC-B is reachable from the Internet at the first usable IP address of your public IP address
  block.
- Users of the inside network share the fourth, fifth and sixth usable IP addresses of your public IP address
  block when they access the Internet (many users per public address).

In addition, on FW1:

1. PC-A is able to visit the Web server at PC-B and to access the Internet.
2. PC-C is able to visit the Web server at PC-B, but PC-C is not able to access the Internet.
3. External users are able to open the Web page (HTTP) at PC-B only. Nothing else may enter from the Internet.

Configure security on FW1 to defend against:

- external attacker from conducting Slowloris attack on the Web server. One client may hold at most 10
  connections to the Web server at a time.

And configure security on R2 to defend against:

- internal users from sending spoof IP addresses out to the Internet. R2 writes a log message for every packet
  it drops for this reason.

When ready, inform the examiner for demo.`);

// Part 3: Table Q2, pasted as printed
s.table(`| R2 | G0/0/0 | Refer to Appendix A | Refer to Appendix A | - | - |
| R2 | G0/0/1 | 192.168.60.1 | 255.255.255.248 | - | - |
| FW1 | E1/1 | Suitable IP | 255.255.255.248 | - | - |
| FW1 | E1/2 | 192.168.61.129 | 255.255.255.128 | - | - |
| FW1 | E1/6 | Suitable IP | 255.255.255.224 | - | - |
| PC-A | NIC | 192.168.61.140 | 255.255.255.128 | 192.168.61.129 | 8.8.8.8 |
| PC-C | NIC | 192.168.61.150 | 255.255.255.128 | 192.168.61.129 | 8.8.8.8 |
| PC-B | NIC | 192.168.62.70 | 255.255.255.224 | 192.168.62.94 | 8.8.8.8 |`);

// Part 3, "Decided by the student": what the two paste boxes did not set
s.address('FW1', 'E1/6', '192.168.62.94', 27);                        // PC-B's gateway in Table Q2
s.hand('Appendix A typed by hand: web server at the FIRST usable public address (203.149.211.33), inside users share the 4th to 6th usable (203.149.211.36 - .38)', st => {
  st.rack.mode = 'raw'; st.rack.raw = { edge: '172.17.9.145/30', isp: '172.17.9.146', pub: '203.149.211.32/29', pool1: '203.149.211.36', pool2: '203.149.211.38', stat: '203.149.211.33' }; });
s.hand('FW1: Slowloris "Max per client" = 10 (the paper: one client may hold at most 10 connections)', st => { s.D('FW1').cfg.connPer = '10'; });
// Rule 2: PC-C may reach the web server but not the Internet. Inside to lower levels is allowed by default, so an
// ACL on zone inside is typed in FW1's Custom ACLs panel; its last line keeps everything else allowed.
s.hand('FW1: Custom ACL "INSIDE-IN" applied to zone inside, in (PC-C: web server only, no Internet)', st => {
  s.D('FW1').cfg.acls.push({ name: 'INSIDE-IN', port: 'inside', dir: 'in', rules:
`permit tcp host 192.168.61.150 host 192.168.62.70 www
deny ip host 192.168.61.150 any
permit ip any any` }); });

s.save(__dirname);
