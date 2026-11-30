// Solves scenarios/a-q1 in the HTML builder, from the "Question" part of its paper.md only.
const { session } = require('../../builder/builder-lib.js');
const s = session('a-q1', null);   // no ISP / Appendix A in this question (the pasted "Rack 7E" sets the label)

// Figure Q1 and the cables table: devices and cables
s.device('router', 'R1'); s.device('l2sw', 'SW2'); s.device('l3sw', 'DSW1'); s.device('l3sw', 'DSW2'); s.device('l2sw', 'SW1'); s.device('pc', 'PC-A');
s.cable('R1', 'G0/0/1', 'SW2', 'G1/0/1');
s.cable('SW2', 'G1/0/12', 'DSW1', 'G1/0/13');
s.cable('SW2', 'G1/0/13', 'DSW2', 'G1/0/13');
s.cable('DSW1', 'G1/0/12', 'DSW2', 'G1/0/12');
s.cable('DSW1', 'G1/0/1', 'SW1', 'G1/0/1');
s.cable('DSW2', 'G1/0/24', 'SW1', 'G1/0/24');
s.cable('SW1', 'G1/0/5', 'PC-A', null);

// Access port ranges on SW1
s.range('SW1', 'G1/0/2-11', 10);
s.range('SW1', 'G1/0/13-23', 20);

// The paper, pasted as it is
s.question(`Rack 7E

Question 1

Set up the network topology as shown in Figure Q1 where R1 is to function as DHCP server, DSW1 and DSW2 are
distribution switches with redundancy so that even when one distribution switch DSW1 or DSW2 is down, any PC
including PC-A connected to any port G1/0/2 - 11 (VLAN 10) or any port G1/0/13 - 23 (VLAN 20) on access switch
SW1 is able to obtain suitable IP address from the DHCP server at R1.

Figure Q1 in words:

- R1 G0/0/1 connects to SW2.
- SW2 connects to DSW1 G1/0/13 and to DSW2 G1/0/13.
- DSW1 G1/0/1 connects to SW1 G1/0/1. DSW2 G1/0/24 connects to SW1 G1/0/24.
- DSW1 and DSW2 are connected to each other.
- SW1 any port G1/0/2 - 11: VLAN 10. SW1 any port G1/0/13 - 23: VLAN 20. PC-A is on SW1.

The partial addressing table is shown in Table Q1.

| Device | Interface | IP Address    | Subnet Mask | Default Gateway                                   | DNS     |
|--------|-----------|---------------|-------------|---------------------------------------------------|---------|
| R1     | G0/0/1    | 192.168.30.81 | /29         | -                                                 | -       |
| PC-A   | NIC       | DHCP          | /24         | 192.168.10.1 in VLAN 10, 192.168.20.1 in VLAN 20  | 8.8.8.8 |

In addition, configure security on SW1 to defend against internal attackers from conducting:

1. DHCP starvation attack, in VLAN 10 only
2. ARP poisoning attack, in VLAN 20 only

When ready, inform the examiner for demo.`);

// Table Q1, pasted as printed
s.table(`| R1     | G0/0/1    | 192.168.30.81 | /29         | -                                                 | -       |
| PC-A   | NIC       | DHCP          | /24         | 192.168.10.1 in VLAN 10, 192.168.20.1 in VLAN 20  | 8.8.8.8 |`);

// By hand, after reading the log:
// - the question paste also put SW1's two port ranges on DSW2 (the paper puts them on SW1 only): delete them on DSW2
s.hand('DSW2: delete the two port ranges the question paste added there (G1/0/2-11 and G1/0/13-23 belong to SW1 only)', st => { s.D('DSW2').cfg.ranges = []; });
// - the PC-A row has two gateways in one cell: VLAN 10 got DNS 192.168.20.1 and VLAN 20 got nothing. Type both VLANs in the grid.
s.vlan(10, { gw: '192.168.10.1', prefix: '24', dns: '8.8.8.8', mode: 'dhcp' });
s.vlan(20, { gw: '192.168.20.1', prefix: '24', dns: '8.8.8.8', mode: 'dhcp' });

s.save(__dirname);
