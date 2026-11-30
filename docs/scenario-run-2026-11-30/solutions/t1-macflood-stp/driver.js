// Solves scenarios/t1-macflood-stp in the HTML builder, from the student-visible part of its paper.md only (up to "## Asked").
// No ISP in the paper, so no rack is set.
const { session } = require('../../builder/builder-lib.js');
const s = session('t1-macflood-stp', null);

// Figure Q1: devices and cables
s.device('router', 'R1'); s.device('l3sw', 'DSW1'); s.device('l2sw', 'SW1'); s.device('l2sw', 'SW2');
s.device('pc', 'PC-A'); s.device('pc', 'PC-B'); s.device('pc', 'PC-C'); s.device('pc', 'PC-D');
s.cable('R1', 'G0/0/1', 'DSW1', 'G1/0/23');
s.cable('DSW1', 'G1/0/1', 'SW1', 'G1/0/1');
s.cable('SW1', 'G1/0/12', 'SW2', 'G1/0/24', 'access');   // figure: the meeting-room switch hangs off G1/0/12 in VLAN 10 (not a trunk)
s.cable('SW2', 'G1/0/1', 'PC-C', null);
s.cable('SW2', 'G1/0/2', 'PC-D', null);
s.cable('SW1', 'G1/0/3', 'PC-A', null);
s.cable('SW1', 'G1/0/20', 'PC-B', null);

// Access port ranges of the figure; G1/0/12 (VLAN 10, to SW2) is its own range because its defence differs from G1/0/2-11
s.range('SW1', 'G1/0/2-11', 10);
s.range('SW1', 'G1/0/13-24', 20);
s.range('SW1', 'G1/0/12', 10);

// The question text, pasted as it is
s.question(`Question 1
Set up the network topology as shown in Figure Q1 where R1 is to function as DHCP server, DSW1 as distribution switch and SW1 as access switch. SW2 is a switch left at its factory default settings: do not configure SW2.
Any PC connected to any port G1/0/2 - 11 (VLAN 10) or any port G1/0/13 - 24 (VLAN 20) on SW1, or to any port of SW2, is able to obtain a suitable IP address from R1 and ping PCs in the other VLAN.
Table Q1. Addresses .250 to .254 of each VLAN must not be given out by the DHCP server.
In addition, configure security on SW1 to defend against internal attackers from conducting:
1. MAC flooding attack on any port G1/0/2 - 12. Each port G1/0/2 - 11 should accept only one MAC address; if a violation is detected, the port should be shut down. Port G1/0/12 should accept up to 4 MAC addresses; frames from any further MAC address should be dropped and logged, but the port must not be shut down.
2. STP attack: if a rogue switch is connected to any port G1/0/2 - 11, that port should be shut down immediately.
Any port shut down by the above defences should recover automatically after 60 seconds.
When ready, inform the examiner for demo.`);

// Table Q1, pasted as printed
s.table(`| R1               | G0/0/1    | 172.16.10.1 | /30         | -               | -       |
| DSW1             | G1/0/23   | 172.16.10.2 | /30         | -               | -       |
| PC-A, PC-C, PC-D | NIC       | DHCP        | /24         | 192.168.10.254  | 8.8.8.8 |
| PC-B             | NIC       | DHCP        | /24         | 192.168.20.254  | 8.8.8.8 |`);

// After reading the QUESTION line: the paste put SW1's two ranges on SW2 and ticked both defences on every SW1 range
s.hand('SW2: delete the two port ranges the paste added (G1/0/2-11, G1/0/13-24 are SW1 ports; SW2 is not configured)', st => { s.D('SW2').cfg.ranges = []; });
const sw1 = n => s.D('SW1').cfg.ranges.find(r => r.ports === n);
s.hand('SW1 G1/0/13-24 (VLAN 20): untick MAC flooding and STP / BPDU guard (the paper asks them on G1/0/2-12 and G1/0/2-11 only)', st => { sw1('G1/0/13-24').d.mac = false; sw1('G1/0/13-24').d.bpdu = false; });
s.hand('SW1 G1/0/12: untick STP / BPDU guard (item 2 is G1/0/2-11 only; SW2 sits on G1/0/12)', st => { sw1('G1/0/12').d.bpdu = false; });
s.hand('SW1 G1/0/12: untick MAC flooding (its "up to 4 MACs, drop and log, never shut" cannot be set per range; the switch-wide maximum 1 / shutdown would shut the port SW2 is on)', st => { sw1('G1/0/12').d.mac = false; });
// Numbers the paper gives
s.hand('SW1 switch-wide: port-security maximum = 1, violation = shutdown (item 1, G1/0/2-11)', st => { s.D('SW1').cfg.psMax = '1'; s.D('SW1').cfg.psViol = 'shutdown'; });
s.hand('SW1: Auto-recover after (s) = 60 (the paste did not tick it)', st => { s.D('SW1').cfg.errSec = '60'; });

s.save(__dirname);
