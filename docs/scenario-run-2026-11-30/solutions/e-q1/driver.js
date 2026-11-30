// Solves scenarios/e-q1 in the HTML builder, from the student-visible part of its paper.md only (up to "## Asked").
// "Rack 7E" is printed, but Question 1 uses no ISP or public address, so no rack is set.
const { session } = require('../../builder/builder-lib.js');
const s = session('e-q1', null);

// Figure Q1: devices and cables
s.device('router', 'R1'); s.device('l3sw', 'DSW1'); s.device('l2sw', 'SW2'); s.device('l2sw', 'SW1');
s.device('pc', 'PC-A'); s.device('pc', 'PC-B');
s.cable('R1', 'G0/0/1', 'DSW1', 'G1/0/1');
s.cable('DSW1', 'G1/0/2', 'SW2', 'G1/0/2');
s.cable('SW2', 'G1/0/1', 'SW1', 'G1/0/1');
s.cable('SW1', 'G1/0/24', 'PC-A', null);
s.cable('SW2', 'G1/0/3', 'PC-B', null);

// Access port ranges of the figure
s.range('SW1', 'G1/0/2-24', 10);
s.range('SW2', 'G1/0/3-24', 20);

// The question text, pasted as it is
s.question(`Question 1
Note: If you have attempted Question 2 using DSW1 and SW2, simply continue using the same DSW1 and SW2 for Question 1 without the need to disconnect from Question 2 and erase existing config.
Set up the network topology as shown in Figure Q1 where R1 is to function as a DHCP server. Any PC connected to any port G1/0/2-24 on SW1 is able to obtain suitable IP addresses from the DHCP server and ping PC-B successfully.
The partial addressing table is shown in Table Q1. Deduce other IP addresses where necessary.
When ready, inform the examiner for demo and proceed to attempt Question 2. Do NOT waste your time waiting for demo if all examiners are temporary busy assessing the demo of other students.`);

// Table Q1, pasted as printed
s.table(`| R1     | G0/0/1    | 10.1.3.3      | /29         | -               | -       |
| PC-A   | NIC       | DHCP          | /26         | 192.168.10.254  | 8.8.8.8 |
| PC-B   | NIC       | 192.168.20.20 | /24         | 192.168.20.1    | 8.8.8.8 |`);

s.save(__dirname);
