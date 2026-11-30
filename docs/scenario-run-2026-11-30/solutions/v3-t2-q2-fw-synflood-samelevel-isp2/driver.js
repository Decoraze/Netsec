// Solves scenarios/v3-t2-q2-fw-synflood-samelevel-isp2 in the HTML builder, from parts 1 to 4 of its paper.md only.
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-t2-q2-fw-synflood-samelevel-isp2', '1C', 2);

// Part 2 and part 4: devices and cables (the outside PC is not part of the rack)
s.device('router', 'R2'); s.device('fw', 'FW1'); s.device('pc', 'PC-B'); s.device('pc', 'PC-C'); s.device('isp', 'ISP2');
s.cable('R2', 'G0/0/0', 'ISP2', null);
s.cable('R2', 'G0/0/1', 'FW1', 'E1/1');
s.cable('FW1', 'E1/2', 'PC-B', null);
s.cable('FW1', 'E1/4', 'PC-C', null);

// Part 1: the question text, pasted as it is
s.question(`Set up the network topology as shown in Figure Q2. Connect R2 G0/0/0 to ISP2. Configure firewall FW1 and edge
router R2 according to the partial addressing table in Table Q2 so that PC-B and PC-C are able to access the
Internet and external users are able to visit the Web server hosted at PC-B.

Refer to Appendix A at the end of the paper for the interface IP address of R2 G0/0/0 connecting to ISP2 for your
network rack. Similarly, refer to Appendix A for the public IP address block allocated by ISP2 for your network
rack.

The two server networks DMZ1 (FW1 E1/2) and DMZ2 (FW1 E1/4) are trusted equally: both use security level 50.

Address translation is done on R2:

- The Web server at PC-B is reachable from the Internet at the last usable IP address of your public IP address
  block.
- Hosts of DMZ2 (PC-C) access the Internet with the second, third and fourth usable IP addresses of your public
  IP address block, one host per public address (an address is not shared between hosts).

In addition:

1. PC-C is able to visit the Web server at PC-B, and PC-B is able to open connections to PC-C.
2. External users are able to open the Web page (HTTP) at PC-B only. Nothing else may enter from the Internet.

Configure security on FW1 to defend against:

- external attacker from conducting TCP SYN flooding attack on the Web server. FW1 allows at most 100 half-open
  connections to the Web server in total and at most 10 half-open connections from one client. The examiner must
  be able to read on FW1 the statistics of the attacks it has intercepted.

When ready, inform the examiner for demo.`);

// Part 3: Table Q2, pasted as printed
s.table(`| R2 | G0/0/0 | Refer to Appendix A (ISP2) | Refer to Appendix A | - | - |
| R2 | G0/0/1 | 10.20.0.1 | 255.255.255.252 | - | - |
| FW1 | E1/1 | Suitable IP | 255.255.255.252 | - | - |
| FW1 | E1/2 | 10.20.1.1 | 255.255.255.0 | - | - |
| FW1 | E1/4 | 10.20.2.1 | 255.255.255.0 | - | - |
| PC-B | NIC | 10.20.1.80 | 255.255.255.0 | 10.20.1.1 | 8.8.8.8 |
| PC-C | NIC | 10.20.2.90 | 255.255.255.0 | 10.20.2.1 | 8.8.8.8 |`);

// By hand: the zone table of FW1 guessed E1/2 = dmz 50 and E1/4 = inside 100; the paper: DMZ1 and DMZ2, both level 50
s.hand('FW1 zone table: E1/2 nameif dmz1, level 50; E1/4 nameif dmz2, level 50 (the paper: both server networks at level 50)', st => {
  s.D('FW1').cfg.zones['Ethernet1/2'] = { name: 'dmz1', level: '50' };
  s.D('FW1').cfg.zones['Ethernet1/4'] = { name: 'dmz2', level: '50' }; });
s.hand('FW1: tick "Allow traffic between zones of the same level" (rule 1: PC-C to PC-B and PC-B to PC-C, both level 50)', st => { s.D('FW1').cfg.sameSec = true; });
s.hand('FW1: SYN flood "Max half-open" = 100, "per client" = 10, and tick "TCP Intercept statistics" (the paper: examiner reads the intercepted attacks)', st => {
  const c = s.D('FW1').cfg; c.synMax = '100'; c.synPer = '10'; c.intercept = true; });
s.hand('Appendix A typed by hand (ISP2): web server on the LAST usable (129.126.142.30), DMZ2 on the 2nd to 4th usable (129.126.142.26 - .28)', st => {
  st.rack.mode = 'raw'; st.rack.raw = { edge: '172.17.10.13/30', isp: '172.17.10.14', pub: '129.126.142.24/29', pool1: '129.126.142.26', pool2: '129.126.142.28', stat: '129.126.142.30' }; });

s.save(__dirname);
