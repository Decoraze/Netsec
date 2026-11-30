// Solves scenarios/a-q3 in the HTML builder, from the "Question" part of its paper.md only.
// Question 3 joins Questions 1 and 2: their steps are repeated first (same as solutions/a-q1 and solutions/a-q2),
// then the baseline is taken ("Show only the new lines"), then Question 3's own steps.
const { session } = require('../../builder/builder-lib.js');
const s = session('a-q3', '7E', 1);   // Appendix A, rack 7E, ISP1 (used by Question 2)

// ===================== Question 1 (as in solutions/a-q1) =====================
s.device('router', 'R1'); s.device('l2sw', 'SW2'); s.device('l3sw', 'DSW1'); s.device('l3sw', 'DSW2'); s.device('l2sw', 'SW1'); s.device('pc', 'PC-A');
s.cable('R1', 'G0/0/1', 'SW2', 'G1/0/1');
s.cable('SW2', 'G1/0/12', 'DSW1', 'G1/0/13');
s.cable('SW2', 'G1/0/13', 'DSW2', 'G1/0/13');
s.cable('DSW1', 'G1/0/12', 'DSW2', 'G1/0/12');
s.cable('DSW1', 'G1/0/1', 'SW1', 'G1/0/1');
s.cable('DSW2', 'G1/0/24', 'SW1', 'G1/0/24');
s.cable('SW1', 'G1/0/5', 'PC-A', null);
s.range('SW1', 'G1/0/2-11', 10);
s.range('SW1', 'G1/0/13-23', 20);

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

s.table(`| R1     | G0/0/1    | 192.168.30.81 | /29         | -                                                 | -       |
| PC-A   | NIC       | DHCP          | /24         | 192.168.10.1 in VLAN 10, 192.168.20.1 in VLAN 20  | 8.8.8.8 |`);

s.hand('DSW2: delete the two port ranges the question paste added there (G1/0/2-11 and G1/0/13-23 belong to SW1 only)', st => { s.D('DSW2').cfg.ranges = []; });
s.vlan(10, { gw: '192.168.10.1', prefix: '24', dns: '8.8.8.8', mode: 'dhcp' });
s.vlan(20, { gw: '192.168.20.1', prefix: '24', dns: '8.8.8.8', mode: 'dhcp' });

// ===================== Question 2 (as in solutions/a-q2) =====================
s.device('fw', 'FW1'); s.device('router', 'R2'); s.device('pc', 'PC-B'); s.device('isp', 'ISP');
s.cable('FW1', 'E1/1', 'R2', 'G0/1/1');
s.cable('R2', 'G0/0/0', 'ISP', null);
s.cable('FW1', 'E1/3', 'PC-B', null);

s.question(`Rack 7E

Question 2

Set up the network topology as shown in Figure Q2. Configure firewall FW1 and edge router R2 according to the
given addressing table in Table Q2 so that PC-B is able to access the Internet and external attacker is able to
visit the Web server hosted at PC-B.

Refer to Appendix A at the end of the paper for the interface IP address of R2 G0/0/0 connecting to the ISP for
your network rack.

Similarly, refer to Appendix A for the public IP address block allocated for your network rack.

Figure Q2 in words:

- FW1 E1/1 connects to R2 G0/1/1.
- R2 G0/0/0 connects to the Internet (ISP).
- FW1 E1/3 connects to PC-B / Web server.

| Device | Interface | IP Address/Mask   |
|--------|-----------|-------------------|
| R2     | G0/0/0    | Refer Appendix A  |
| R2     | G0/1/1    | Suitable IP       |
| FW1    | E1/1      | 192.168.40.101/30 |
| FW1    | E1/3      | Suitable IP       |
| PC-B   | -         | 192.168.50.202/29 |

In addition, configure security on FW1 to defend against:

1. external attacker from conducting Slowloris attack on the Web server

And configure security on R2 to defend against:

2. internal users (PC-B) from sending spoof IP addresses out to the Internet

When ready, inform the examiner for demo.`);

s.table(`| R2     | G0/0/0    | Refer Appendix A  |
| R2     | G0/1/1    | Suitable IP       |
| FW1    | E1/1      | 192.168.40.101/30 |
| FW1    | E1/3      | Suitable IP       |
| PC-B   | -         | 192.168.50.202/29 |`);

s.hand('Appendix A typed by hand so the web server gets the FIRST usable public address (203.149.211.73), rack 7E values', st => {
  st.rack.mode = 'raw'; st.rack.raw = { edge: '172.17.9.165/30', isp: '172.17.9.166', pub: '203.149.211.72/29', pool1: '', pool2: '', stat: '203.149.211.73' }; });
s.hand('FW1: Slowloris "per client" maximum = 10 (decided)', st => { s.D('FW1').cfg.connPer = '10'; });
s.hand('Appendix A box: NAT pool 203.149.211.74 - 203.149.211.78 (keeps the web server address .73 out of the pool, as the warning asks)', st => {
  st.rack.raw.pool1 = '203.149.211.74'; st.rack.raw.pool2 = '203.149.211.78'; });

// ===================== Question 3 =====================
s.baseline();   // the student ticks "Show only the new lines"

// The one new cable (decided by the student)
s.cable('SW2', 'G1/0/2', 'FW1', 'E1/2');

s.question(`Rack 7E

Question 3

Join the networks of Question 1 and Question 2, without removing anything, so that PC-A connected to any port
G1/0/2 - 11 or G1/0/13 - 23 on SW1 is able to surf the Internet.

When ready, inform the examiner for demo.`);

// Decided by the student: FW1 E1/2 takes the address kept free on the transit segment in Question 1
s.address('FW1', 'E1/2', '192.168.30.84', 29);
// After the first run: pasting Question 3 ("Rack 7E") put Appendix A back on the formula, so the update changed R2's
// static NAT to .78 and the pool to .73-.77. The student types the Appendix A box again, as in Question 2.
s.hand('Appendix A box typed again after the Question 3 paste reset it (static 203.149.211.73, pool 203.149.211.74 - .78)', st => {
  st.rack.mode = 'raw'; st.rack.raw = { edge: '172.17.9.165/30', isp: '172.17.9.166', pub: '203.149.211.72/29', pool1: '203.149.211.74', pool2: '203.149.211.78', stat: '203.149.211.73' }; });

s.save(__dirname);
