// Solves scenarios/v3-t3-ntp-peers-hsrp in the HTML builder, from parts 1 to 4 of its paper.md only.
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-t3-ntp-peers-hsrp', null);   // no ISP, no Appendix A

// Part 2 and part 4: devices and cables
s.device('router', 'R1'); s.device('l3sw', 'DSW1'); s.device('l3sw', 'DSW2'); s.device('l2sw', 'SW1');
s.device('pc', 'PC-A'); s.device('pc', 'PC-B');
s.cable('R1', 'G0/0/0', 'DSW1', 'G1/0/1');
s.cable('R1', 'G0/0/1', 'DSW2', 'G1/0/1');
s.cable('DSW1', 'G1/0/23', 'DSW2', 'G1/0/23');
s.cable('DSW1', 'G1/0/24', 'SW1', 'G1/0/23');
s.cable('DSW2', 'G1/0/24', 'SW1', 'G1/0/24');
s.cable('SW1', 'G1/0/4', 'PC-A', null);
s.cable('SW1', 'G1/0/14', 'PC-B', null);

// Part 1 / 4: access port ranges on SW1
s.range('SW1', 'G1/0/1-10', 10);
s.range('SW1', 'G1/0/11-20', 20);

// Part 1: the question text, pasted as it is
s.question(`Set up the network topology as shown in Figure Q1 where R1 is to function as DHCP server, DSW1 and DSW2 are
distribution switches with redundancy so that even when one distribution switch DSW1 or DSW2 is down, any PC
including PC-A connected to any port G1/0/1 - 10 (VLAN 10, DATA) or any port G1/0/11 - 20 (VLAN 20, GUEST) on
access switch SW1 is able to obtain suitable IP address from the DHCP server at R1. VLAN 99 (MGMT) carries the
management address of SW1 and has the same redundancy. The partial addressing table is shown in Table Q1. Use
static routes.

In addition, configure time synchronisation:

1. R1 is the time source of the network (NTP master, stratum 4). The time zone of R1 is SGT (UTC + 8 hours).
2. DSW1 and DSW2 are each synchronising their clocks with R1, and they are NTP peers of each other (use their own
   VLAN 99 addresses for the peering). Both log NTP events.
3. SW1 is synchronising its clock with DSW1 and with DSW2, and accepts time only when it is authenticated with
   key number 7, key NTP-pa55w0rd.

When ready, inform the examiner for demo.`);

// Part 3: Table Q1, pasted as printed
s.table(`| R1 | G0/0/0 | 10.0.1.1 | 255.255.255.252 | - | - |
| R1 | G0/0/1 | 10.0.2.1 | 255.255.255.252 | - | - |
| DSW1 | G1/0/1 | Suitable IP | 255.255.255.252 | - | - |
| DSW2 | G1/0/1 | Suitable IP | 255.255.255.252 | - | - |
| DSW1 | VLAN 10 | Suitable IP | 255.255.255.0 | - | - |
| DSW1 | VLAN 20 | Suitable IP | 255.255.255.0 | - | - |
| DSW1 | VLAN 99 | Suitable IP | 255.255.255.0 | - | - |
| DSW2 | VLAN 10 | Suitable IP | 255.255.255.0 | - | - |
| DSW2 | VLAN 20 | Suitable IP | 255.255.255.0 | - | - |
| DSW2 | VLAN 99 | Suitable IP | 255.255.255.0 | - | - |
| SW1 | VLAN 99 | 192.168.99.11 | 255.255.255.0 | 192.168.99.1 | - |
| PC-A | NIC | DHCP | 255.255.255.0 | 192.168.10.1 | 8.8.8.8 |
| PC-B | NIC | DHCP | 255.255.255.0 | 192.168.20.1 | 8.8.8.8 |`);

// By hand: fixes after reading the QUESTION and TABLE lines
s.hand('DSW2: remove the two ranges the question paste added there (G1/0/1-10 and G1/0/11-20 are SW1 ports; DSW2 G1/0/1 is the routed link to R1). Then press Apply on the table again', st => {
  s.D('DSW2').cfg.ranges = []; });
s.table(`| R1 | G0/0/0 | 10.0.1.1 | 255.255.255.252 | - | - |
| R1 | G0/0/1 | 10.0.2.1 | 255.255.255.252 | - | - |
| DSW1 | G1/0/1 | Suitable IP | 255.255.255.252 | - | - |
| DSW2 | G1/0/1 | Suitable IP | 255.255.255.252 | - | - |
| DSW1 | VLAN 10 | Suitable IP | 255.255.255.0 | - | - |
| DSW1 | VLAN 20 | Suitable IP | 255.255.255.0 | - | - |
| DSW1 | VLAN 99 | Suitable IP | 255.255.255.0 | - | - |
| DSW2 | VLAN 10 | Suitable IP | 255.255.255.0 | - | - |
| DSW2 | VLAN 20 | Suitable IP | 255.255.255.0 | - | - |
| DSW2 | VLAN 99 | Suitable IP | 255.255.255.0 | - | - |
| SW1 | VLAN 99 | 192.168.99.11 | 255.255.255.0 | 192.168.99.1 | - |
| PC-A | NIC | DHCP | 255.255.255.0 | 192.168.10.1 | 8.8.8.8 |
| PC-B | NIC | DHCP | 255.255.255.0 | 192.168.20.1 | 8.8.8.8 |`);
// TABLE BAD rows: the shared gateways decided in part 3, typed into the VLAN grid
s.vlan(10, { gw: '192.168.10.1', prefix: '24' });
s.vlan(20, { gw: '192.168.20.1', prefix: '24' });
s.vlan(99, { gw: '192.168.99.1', prefix: '24' });
s.hand('SW1 Switch-wide options: Management VLAN 99, IP/prefix 192.168.99.11/24 (Table Q1 row SW1 VLAN 99). Grid VLAN 99: select "Static" (part 3: fixed addresses only)', st => {
  s.D('SW1').cfg.mgmtVlan = '99'; s.D('SW1').cfg.mgmtIp = '192.168.99.11/24'; st.vlans['99'].mode = 'static'; delete st.vlans['99'].byPc; });
s.address('SW1', 'Vlan99', '192.168.99.11', 24);   // warning "SW1 Vlan99 has no IP address yet": typed in the addressing grid as well

// By hand: part 1 requirements (Topic 3 NTP)
s.hand('Names and secrets: NTP key text NTP-pa55w0rd (requirement 3)', st => { st.secrets.ntpKey = 'NTP-pa55w0rd'; });
s.hand('R1 Topic 3 NTP: "the NTP server (master)", stratum 4, untick "Authenticated (key 1)" (requirement 1; part 3: authentication on SW1 only, R1 holds no key)', st => {
  const n = s.D('R1').cfg.t3.ntp; n.mode = 'master'; n.stratum = '4'; n.auth = false; });
s.hand('DSW1 and DSW2 Topic 3 NTP: "an NTP client", server left on auto (R1), keep "Authenticated (key 1)" so they hold the key (requirement 2; part 3: DSW1 and DSW2 hold the key and trust it)', st => {
  ['DSW1', 'DSW2'].forEach(n => { const x = s.D(n).cfg.t3.ntp; x.mode = 'client'; x.server = ''; x.auth = true; }); });
s.hand('SW1 Topic 3 NTP: "an NTP client", NTP server IP 192.168.99.2 (DSW1; only one server box), keep "Authenticated (key 1)" (requirement 3)', st => {
  const n = s.D('SW1').cfg.t3.ntp; n.mode = 'client'; n.server = '192.168.99.2'; n.auth = true; });

s.save(__dirname);
