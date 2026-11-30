// Solves scenarios/v3-t1-snoop-starve-relay-global in the HTML builder, from parts 1 to 4 of its paper.md only.
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-t1-snoop-starve-relay-global', null);   // no Appendix A / ISP in this paper

// Part 2 and part 4: devices and cables
s.device('router', 'R1'); s.device('l3sw', 'DSW1'); s.device('l2sw', 'SW1'); s.device('pc', 'PC-A'); s.device('pc', 'PC-B');
s.cable('R1', 'G0/0/1', 'DSW1', 'G1/0/24');
s.cable('DSW1', 'G1/0/1', 'SW1', 'G1/0/24');
s.cable('SW1', 'G1/0/1', 'PC-A', null);
s.cable('SW1', 'G1/0/11', 'PC-B', null);

// Part 1 / 2: access port ranges
s.range('SW1', 'G1/0/1-10', 10);
s.range('SW1', 'G1/0/11-20', 20);

// Part 1: the question text, pasted as it is
s.question(`Rack 1C

Question 1

Set up the network topology as shown in Figure Q1, where router R1 is to function as DHCP server, DSW1 as
distribution switch and SW1 as access switch. R1 and DSW1 exchange their routes with OSPF (area 0); no static
route is to be used. No OSPF message is to be sent towards the PCs.

Configure R1, DSW1 and SW1 with reference to Table Q1 so that any PC connected to any port G1/0/1 - 10 (VLAN 10)
or any port G1/0/11 - 20 (VLAN 20) on SW1 obtains a suitable IP address from R1, and PC-A and PC-B are able to
ping each other and R1. In each VLAN the addresses .250 to .254 must not be given out.

In addition, configure security on SW1 to defend against internal attackers from conducting DHCP starvation
attack in VLAN 10 only:

1. A PC port of VLAN 10 that sends more than 5 DHCP packets per second is shut down and recovers by itself
   after 30 seconds.
2. A DHCP request whose Ethernet source address is not the client address written inside the request is
   dropped.
3. SW1 must go on adding its own information (the port and VLAN a request came from) to the DHCP requests it
   passes on: do not turn this off on SW1. Make DSW1 accept such requests with one setting for the whole of
   DSW1, not interface by interface.

VLAN 20 is not to be protected: leave it untouched.

When ready, inform the examiner for demo.`);

// Part 3: Table Q1, pasted as printed
s.table(`| R1 | G0/0/1 | 10.10.10.1 | 255.255.255.252 | - | - |
| DSW1 | G1/0/24 | Suitable IP | Suitable Mask | - | - |
| DSW1 | VLAN 10 | 192.168.10.254 | 255.255.255.0 | - | - |
| DSW1 | VLAN 20 | 192.168.20.254 | 255.255.255.0 | - | - |
| PC-A | NIC | DHCP | DHCP | 192.168.10.254 | 8.8.8.8 |
| PC-B | NIC | DHCP | DHCP | 192.168.20.254 | 8.8.8.8 |`);

// By hand: what the paste boxes did not do (read from the QUESTION line, TABLE lines and WARNINGS)
s.vlan(10, { prefix: '24' });   // warning: no prefix typed (the DSW1 VLAN rows came back BAD)
s.vlan(20, { prefix: '24' });
s.hand('Tick "Routing by OSPF" (paper: R1 and DSW1 exchange routes with OSPF area 0, no static route)', st => { st.opts.ospf = true; });
s.hand('SW1: DHCP starvation rate limit = 5 (item 1; the paste left 10)', st => { s.D('SW1').cfg.starvRate = '5'; });
s.hand('SW1: Auto-recover after (s) = 30 (item 1; the paste did not catch "recovers by itself after 30 seconds")', st => { s.D('SW1').cfg.errSec = '30'; });
s.hand('SW1: tick "verify MAC address" for DHCP snooping (item 2)', st => { s.D('SW1').cfg.snoopMac = true; });

s.save(__dirname);
