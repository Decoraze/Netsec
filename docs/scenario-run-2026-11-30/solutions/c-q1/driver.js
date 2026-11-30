// Solves scenarios/c-q1 in the HTML builder, from the student-visible part of its paper.md only (up to "## Asked").
// The paper's S3 / S2 are the rack's DSW1 / SW1 and R1 G0/1 is g0/0/1 (Decided by the student): the canvas uses the rack names.
const { session } = require('../../builder/builder-lib.js');
const s = session('c-q1', null);

// Figure: devices and cables (rack names and ports)
s.device('router', 'R1'); s.device('l3sw', 'DSW1'); s.device('l2sw', 'SW1'); s.device('pc', 'PC-A'); s.device('pc', 'PC-B');
s.cable('R1', 'G0/0/1', 'DSW1', 'G1/0/1');
s.cable('DSW1', 'G1/0/24', 'SW1', 'G1/0/24');
s.cable('SW1', 'G1/0/1', 'PC-A', null);
s.cable('SW1', 'G1/0/23', 'PC-B', null);

// Access port ranges of the figure
s.range('SW1', 'G1/0/1-12', 10);
s.range('SW1', 'G1/0/13-23', 20);

// The question text, pasted as it is
s.question(`Question 1:
Set up the network topology as shown where router R1 is to function as a DHCP server, switch S2 as an access switch and switch S3 as a distribution switch.
Configure router R1 and switches S2, S3 with reference to the given addressing table so that PC-A and PC-B are able to obtain suitable IP addresses and ping each other.
Similarly, an internal attacker's PC connected into any port G1/0/1-23 on switch S2 is also able to obtain suitable IP address and ping PC-A and PC-B.
In addition, configure security on switch S2 to defend against internal attacker from conducting:
- DHCP starvation attack
- IP and MAC address spoofing attack
If an attack is detected, the interface should be shutdown, but should auto[matically] recover after 30 seconds.
When done, inform the examiner immediately and [cut off]`);

// Table, pasted as printed
s.table(`| R1     | G0/1      | Suitable IP  | Suitable Mask | -               |
| S3     | G01/0/1   | 192.168.30.1 | /30           | -               |
| PC-A   | -         | DHCP         | /24           | 192.168.10.1    |
| PC-B   | -         | DHCP         | /24           | 192.168.20.1    |`);

// After reading the TABLE lines: the S3 row (S3 = DSW1 on the rack) was not applied, so its given address is typed in the grid.
// R1's "Suitable IP" is left to the builder (it is the other host of that /30).
s.address('DSW1', 'G1/0/1', '192.168.30.1', 30);

s.save(__dirname);
