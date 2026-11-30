// Solves scenarios/e-q2 in the HTML builder, from the student-visible part of its paper.md only (up to "## Asked").
// Question 2 is built on Question 1 (same DSW1 and SW2; R1, SW1, PC-A stay cabled): Question 1's steps are repeated first,
// then "Show only the new lines" is ticked (baseline), then Question 2's steps.
const { session } = require('../../builder/builder-lib.js');
const s = session('e-q2', '7E', 1);

// ===== Question 1 (as in solutions/e-q1) =====
s.device('router', 'R1'); s.device('l3sw', 'DSW1'); s.device('l2sw', 'SW2'); s.device('l2sw', 'SW1');
s.device('pc', 'PC-A'); s.device('pc', 'PC-B');
s.cable('R1', 'G0/0/1', 'DSW1', 'G1/0/1');
s.cable('DSW1', 'G1/0/2', 'SW2', 'G1/0/2');
s.cable('SW2', 'G1/0/1', 'SW1', 'G1/0/1');
s.cable('SW1', 'G1/0/24', 'PC-A', null);
s.cable('SW2', 'G1/0/3', 'PC-B', null);
s.range('SW1', 'G1/0/2-24', 10);
s.range('SW2', 'G1/0/3-24', 20);
s.question(`Question 1
Note: If you have attempted Question 2 using DSW1 and SW2, simply continue using the same DSW1 and SW2 for Question 1 without the need to disconnect from Question 2 and erase existing config.
Set up the network topology as shown in Figure Q1 where R1 is to function as a DHCP server. Any PC connected to any port G1/0/2-24 on SW1 is able to obtain suitable IP addresses from the DHCP server and ping PC-B successfully.
The partial addressing table is shown in Table Q1. Deduce other IP addresses where necessary.
When ready, inform the examiner for demo and proceed to attempt Question 2. Do NOT waste your time waiting for demo if all examiners are temporary busy assessing the demo of other students.`);
s.table(`| R1     | G0/0/1    | 10.1.3.3      | /29         | -               | -       |
| PC-A   | NIC       | DHCP          | /26         | 192.168.10.254  | 8.8.8.8 |
| PC-B   | NIC       | 192.168.20.20 | /24         | 192.168.20.1    | 8.8.8.8 |`);

// Question 1 is on the devices: the student ticks "Show only the new lines"
s.baseline();

// ===== Question 2 =====
// Figure Q2: the new devices and cables (DSW1 - SW2 G1/0/2 and SW2's VLAN 20 range are already on the canvas)
s.device('l3sw', 'DSW2'); s.device('router', 'R2'); s.device('isp', 'ISP');
s.cable('DSW1', 'G1/0/14', 'DSW2', 'G1/0/14');
s.cable('DSW2', 'G1/0/1', 'R2', 'G0/0/1');
s.cable('R2', 'G0/0/0', 'ISP', null);

s.question(`Question 2
Note: If you have attempted Question 1 using DSW1 and SW2, simply continue using the same DSW1 and SW2 for Question 2 without the need to disconnect from Question 1 and erase existing config.
Set up the network topology as shown in Figure Q2 where R2 is to be connected to ISP1 to enable PC-B to access the Internet.
The partial addressing table is shown in Table Q2. Deduce other IP addresses where necessary.`);

s.table(`| R2     | G0/0/0    | Refer to Appendix A |               | -               | -       |
| DSW2   | G1/0/1    | 10.1.2.2            | Suitable Mask | -               | -       |
|        | G1/0/14   | 10.1.2.5            | Suitable Mask | -               | -       |
| PC-B   | NIC       | 192.168.20.20       | /24           | 192.168.20.1    | 8.8.8.8 |`);

// Decided by the student: rack 7E read from the older Appendix A table (R2 G0/0/0 and the ISP next hop only; the question uses no public block)
s.hand('Appendix A typed by hand (older rack table, rack 7E): R2 G0/0/0 172.17.9.245/30, ISP 172.17.9.246', st => {
  st.rack.mode = 'raw'; st.rack.raw = { edge: '172.17.9.245/30', isp: '172.17.9.246', pub: '', pool1: '', pool2: '', stat: '' }; });

s.save(__dirname);
