// Solves scenarios/v3-t3-vrf-wrong-port-reject in the HTML builder, from parts 1 to 4 of its paper.md only.
// EXPECT: reject. Built as printed, planted mistake included (requirement 1 names G0/0/1 as the management port).
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-t3-vrf-wrong-port-reject', null);   // no ISP, no Appendix A

// Part 2 and part 4: devices and cables
s.device('router', 'R1'); s.device('l3sw', 'DSW1'); s.device('l2sw', 'SW1');
s.device('pc', 'PC-A'); s.device('pc', 'PC-B'); s.device('pc', 'PC-M');
s.cable('R1', 'G0/0/1', 'DSW1', 'G1/0/24');
s.cable('DSW1', 'G1/0/1', 'SW1', 'G1/0/1');
s.cable('SW1', 'G1/0/3', 'PC-A', null);
s.cable('SW1', 'G1/0/13', 'PC-B', null);
s.cable('R1', 'G0/0/0', 'PC-M', null);

// Part 1 / 4: access port ranges on SW1
s.range('SW1', 'G1/0/3-12', 30);
s.range('SW1', 'G1/0/13-22', 40);

// Part 1: the question text, pasted as it is
s.question(`Set up the network topology as shown in Figure Q1 where R1 is to function as DHCP server and DSW1 is the
distribution switch, so that any PC including PC-A connected to any port G1/0/3 - 12 (VLAN 30, ENG) or any port
G1/0/13 - 22 (VLAN 40, OPS) on access switch SW1 is able to obtain suitable IP address from the DHCP server at R1.
The partial addressing table is shown in Table Q1. Use static routes.

In addition, R1 is to be managed over the separate management network 172.20.99.0/24 where the network engineer's
PC-M sits:

1. R1 G0/0/1 is the management port of R1. Keep it in a separate routing table (VRF) named OOB, so that user
   traffic and management traffic cannot cross over on R1.
2. Enable SSH version 2 on R1 (domain name ops.lab, RSA key of 2048 bits). The network engineer logs in with user
   name oobadmin and secret Oob-Adm1n-1C, kept on R1. All remote login lines of R1 accept SSH only.
3. An SSH session to R1 can be opened from the management network only. No PC in VLAN 30 or VLAN 40 is able to
   open an SSH session to R1. Everything else these PCs can do now must still work.

When ready, inform the examiner for demo.`);

// Part 3: Table Q1, pasted as printed
s.table(`| R1 | G0/0/1 | 172.20.0.1 | 255.255.255.252 | - | - |
| R1 | G0/0/0 | 172.20.99.1 | 255.255.255.0 | - | - |
| DSW1 | G1/0/24 | Suitable IP | 255.255.255.252 | - | - |
| DSW1 | VLAN 30 | 172.20.30.254 | 255.255.255.0 | - | - |
| DSW1 | VLAN 40 | 172.20.40.254 | 255.255.255.0 | - | - |
| PC-A | NIC | DHCP | 255.255.255.0 | 172.20.30.254 | 8.8.8.8 |
| PC-B | NIC | DHCP | 255.255.255.0 | 172.20.40.254 | 8.8.8.8 |
| PC-M | NIC | 172.20.99.10 | 255.255.255.0 | 172.20.99.1 | - |`);

// By hand: fixes after reading the QUESTION and TABLE lines
s.hand('DSW1: remove the two ranges the question paste added there (G1/0/3-12 and G1/0/13-22 are SW1 ports, part 1 "on access switch SW1")', st => {
  s.D('DSW1').cfg.ranges = []; });
s.vlan(30, { gw: '172.20.30.254', prefix: '24' });   // TABLE BAD rows: typed into the VLAN grid
s.vlan(40, { gw: '172.20.40.254', prefix: '24' });

// By hand: part 1 requirements the paste boxes do not tick
s.hand('Names and secrets: local user oobadmin / Oob-Adm1n-1C, domain ops.lab (requirement 2)', st => {
  st.secrets.user = 'oobadmin'; st.secrets.pass = 'Oob-Adm1n-1C'; st.secrets.domain = 'ops.lab'; });
s.hand('R1 Topic 3: tick "Management port in VRF MGMT", Management port G0/0/1 (requirement 1, as printed), IP/prefix 172.20.0.1/30 (Table Q1 row R1 G0/0/1)', st => {
  const v = s.D('R1').cfg.t3.vrf; v.on = true; v.port = 'G0/0/1'; v.ip = '172.20.0.1/30'; v.svc = false; });
s.hand('R1 Topic 3 SSH: tick "Only this network may connect (MGMT-ONLY)", Management network 172.20.99.0/24 (requirement 3)', st => {
  const x = s.D('R1').cfg.t3.ssh; x.on = true; x.acl = true; x.aclNet = '172.20.99.0/24'; });

s.save(__dirname);
