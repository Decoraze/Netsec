// Solves scenarios/b-q1 in the HTML builder, from the "Question" part of its paper.md only.
const { session } = require('../../builder/builder-lib.js');
const s = session('b-q1', null);   // no rack label, no ISP, no Appendix A in this paper

// Figure Q1 in words: devices and cables (PC-A's port is the student's pick, SW1 G1/0/2)
s.device('router', 'R1'); s.device('l3sw', 'DSW1'); s.device('l3sw', 'DSW2'); s.device('l2sw', 'SW1'); s.device('pc', 'PC-A');
s.cable('R1', 'G0/0/0', 'DSW1', 'G1/0/13');
s.cable('R1', 'G0/0/1', 'DSW2', 'G1/0/13');
s.cable('DSW1', 'G1/0/1', 'SW1', 'G1/0/1');
s.cable('DSW2', 'G1/0/24', 'SW1', 'G1/0/24');
s.cable('SW1', 'G1/0/2', 'PC-A', null);

// Access port range on SW1
s.range('SW1', 'G1/0/2-23', 10);

// The paper, pasted as it is
s.question(`Question 1

Set up the network topology as shown in Figure Q1 where R1 is to function as DHCP server, DSW1 and DSW2 are
distribution switches with redundancy so that even when one distribution switch DSW1 or DSW2 is down, any PC
including PC-A connected to any port G1/0/2 - 23 on access switch SW1 is able to obtain suitable IP address from
the DHCP server at R1.

The partial addressing table is shown in Table Q1.

Figure Q1 in words:

- R1 G0/0/0 connects to DSW1 G1/0/13.
- R1 G0/0/1 connects to DSW2 G1/0/13.
- DSW1 G1/0/1 connects to SW1 G1/0/1.
- DSW2 G1/0/24 connects to SW1 G1/0/24.
- SW1 any port G1/0/2-23: VLAN 10. PC-A is on SW1.
- There is no cable between DSW1 and DSW2.

| Device | Interface | IP Address | Subnet Mask | Default Gateway | DNS     |
|--------|-----------|------------|-------------|-----------------|---------|
| R1     | G0/0/0    | 10.1.1.1   | /29         | -               | -       |
|        | G0/0/1    | 10.1.2.1   | /29         | -               | -       |
| PC-A   | NIC       | DHCP       | /24         | 192.168.10.1    | 8.8.8.8 |

Table Q1

In addition, configure security to defend against internal attackers from conducting:

- DHCP starvation attack

When ready, inform the examiner for demo.

Note: Please DO NOT WAIT if all examiners are temporary busy assessing the demo of other students. Proceed to
attempt the other Question if not completed yet.`);

// Table Q1, pasted as printed (the second R1 row has an empty Device cell, as printed)
s.table(`| R1     | G0/0/0    | 10.1.1.1   | /29         | -               | -       |
|        | G0/0/1    | 10.1.2.1   | /29         | -               | -       |
| PC-A   | NIC       | DHCP       | /24         | 192.168.10.1    | 8.8.8.8 |`);

s.save(__dirname);
