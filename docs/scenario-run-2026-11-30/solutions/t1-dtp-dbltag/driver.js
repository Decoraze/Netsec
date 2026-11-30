// Solves scenarios/t1-dtp-dbltag in the HTML builder, from the student-visible part of its paper.md only (up to "## Asked").
// No ISP in the paper, so no rack is set.
const { session } = require('../../builder/builder-lib.js');
const s = session('t1-dtp-dbltag', null);

// Figure Q1: devices and cables
s.device('router', 'R1'); s.device('l3sw', 'DSW1'); s.device('l2sw', 'SW1'); s.device('pc', 'PC-A'); s.device('pc', 'PC-B');
s.cable('R1', 'G0/0/0', 'DSW1', 'G1/0/13');
s.cable('DSW1', 'G1/0/24', 'SW1', 'G1/0/24');
s.cable('SW1', 'G1/0/2', 'PC-A', null);
s.cable('SW1', 'G1/0/10', 'PC-B', null);

// Access port ranges of the figure (G1/0/17-23 are not used: no range)
s.range('SW1', 'G1/0/1-8', 30);
s.range('SW1', 'G1/0/9-16', 40);

// The question text, pasted as it is
s.question(`Question 1
Set up the network topology as shown in Figure Q1 where R1 is to function as DHCP server, DSW1 as distribution switch and SW1 as access switch. Any PC connected to any port G1/0/1 - 8 (VLAN 30, STAFF) or any port G1/0/9 - 16 (VLAN 40, STUDENT) on SW1 is able to obtain a suitable IP address from R1 and ping PCs in the other VLAN. Use OSPF (area 0) on R1 and DSW1 so that R1 learns the networks of both VLANs. Ports G1/0/17 - 23 on SW1 are not used.
Table Q1. The first 20 addresses of each VLAN are reserved and must not be given out by the DHCP server.
In addition, configure security on switch SW1 to defend against internal attackers from conducting:
1. Switch spoofing attack on any port.
2. Double tagging attack. Use VLAN 999 as the native VLAN of the trunk.
Also shut down all unused ports on SW1 and place them in VLAN 99. Frames of VLAN 99 must not be carried over the trunk.
When ready, inform the examiner for demo.`);

// Table Q1, pasted as printed
s.table(`| R1     | G0/0/0    | 10.30.0.1    | /30           | -               | -       |
| DSW1   | G1/0/13   | Suitable IP  | Suitable Mask | -               | -       |
|        | VLAN 30   | 192.168.30.1 | /24           | -               | -       |
|        | VLAN 40   | 192.168.40.1 | /24           | -               | -       |
| PC-A   | NIC       | DHCP         | /24           | 192.168.30.1    | 8.8.8.8 |
| PC-B   | NIC       | DHCP         | /24           | 192.168.40.1    | 8.8.8.8 |`);

// Part 1 asks for these and the paste boxes do not set them
s.hand('Options: tick OSPF (area 0) (the paper: "Use OSPF (area 0) on R1 and DSW1")', st => { st.opts.ospf = true; });
s.hand('SW1: native VLAN box = 999 (double tagging: "Use VLAN 999 as the native VLAN of the trunk")', st => { s.D('SW1').cfg.nativeVlan = '999'; });
s.hand('SW1: tick "Shut unused ports", unused VLAN box = 99 (the paper: shut all unused ports and place them in VLAN 99)', st => { s.D('SW1').cfg.unusedShut = true; s.D('SW1').cfg.unusedVlan = '99'; });

s.save(__dirname);
