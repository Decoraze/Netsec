// Solves scenarios/v3-t2-q1-acl-change-insert in the HTML builder, from parts 1 to 4 of its paper.md only.
// The paper is Question 1 (continued): it modifies the finished network of v3-t2-q1-acl-four-lists-ospf.
// So: first the steps of that Question 1 (same as its own driver), then "Show only the new lines", then the changes.
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-t2-q1-acl-change-insert', null);   // no ISP, no Appendix A

// ======== Question 1 (v3-t2-q1-acl-four-lists-ospf), as it was built ========

// Part 2 and part 4: devices and cables
s.device('router', 'R1'); s.device('l3sw', 'DSW1'); s.device('l3sw', 'DSW2'); s.device('l2sw', 'SW1');
s.device('pc', 'PC-A'); s.device('pc', 'PC-B'); s.device('server', 'Server');
s.cable('R1', 'G0/0/1', 'DSW1', 'G1/0/1');
s.cable('R1', 'G0/0/0', 'DSW2', 'G1/0/24');
s.cable('DSW1', 'G1/0/24', 'SW1', 'G1/0/24');
s.cable('SW1', 'G1/0/1', 'PC-A', null);
s.cable('SW1', 'G1/0/11', 'PC-B', null);
s.cable('DSW2', 'G1/0/10', 'Server', null);

// Part 1 / part 4: access port ranges
s.range('SW1', 'G1/0/1-10', 10);
s.range('SW1', 'G1/0/11-20', 20);
s.range('DSW2', 'G1/0/10-12', 30);

// Part 1: the question text, pasted as it is
s.question(`Set up the network topology as shown in Figure Q1. Configure R1, DSW1, DSW2 and SW1 according to the partial
addressing table in Table Q1 so that:

- a PC connected to any port G1/0/1 - 10 (VLAN 10, STAFF) or G1/0/11 - 20 (VLAN 20, GUEST) of SW1 obtains its IP
  address and default gateway from R1 by DHCP. The first 30 IP addresses of each of these two VLANs are not
  handed out;
- the helpdesk PC-B in VLAN 20 and the Server in VLAN 30 (SERVERS, any port G1/0/10 - 12 of DSW2) use the fixed
  IP addresses of Table Q1;
- DSW1 is the default gateway of VLAN 10 and VLAN 20, DSW2 is the default gateway of VLAN 30;
- R1, DSW1 and DSW2 learn all networks by OSPF (process 1, area 0).

Verify that every PC reaches every other PC and the Server before you continue.

Then configure the following four traffic filters. Each filter tests what its rule says and is placed where its
rule says.

A. On DSW2, port G1/0/24, for traffic entering DSW2: a filter with the number 1 that tests the source address
   only. Only hosts of VLAN 10 and VLAN 20 may enter. Its first line is the comment "Allow user VLANs".

B. On DSW1: a filter named STAFF-IN that tests the source address only, placed as close to the destination as
   possible. Only hosts of VLAN 30 and the helpdesk PC-B may send into VLAN 10.

C. On DSW1, for traffic entering from VLAN 20: a filter with the number 100. PC-B may send anything to VLAN 10.
   No other host of VLAN 20 may send anything to VLAN 10, and DSW1 writes a log message for every such packet.
   Hosts of VLAN 20 may send to every other destination. Its first line is the comment "Guests stay out of
   STAFF".

D. On DSW2, for traffic entering from VLAN 30: a filter named SERVER-OUT. Hosts of VLAN 30 may only answer: Web
   replies (TCP, from port 80) and ping replies, to any destination. They may not start anything themselves.

The filters must not break DHCP in VLAN 10 or VLAN 20, and must not break OSPF.

When ready, inform the examiner for demo.`);

// Part 3: Table Q1, pasted as printed
s.table(`| R1 | G0/0/1 | 10.1.1.1 | 255.255.255.252 | - | - |
| R1 | G0/0/0 | 10.2.2.1 | 255.255.255.252 | - | - |
| DSW1 | G1/0/1 | Suitable IP | 255.255.255.252 | - | - |
| DSW1 | VLAN 10 | 192.168.10.1 | 255.255.255.0 | - | - |
| DSW1 | VLAN 20 | 192.168.20.1 | 255.255.255.0 | - | - |
| DSW2 | G1/0/24 | 10.2.2.2 | 255.255.255.252 | - | - |
| DSW2 | VLAN 30 | 192.168.30.1 | 255.255.255.0 | - | - |
| PC-A | NIC | DHCP | DHCP | DHCP | - |
| PC-B | NIC | 192.168.20.20 | 255.255.255.0 | 192.168.20.1 | - |
| Server | NIC | 192.168.30.10 | 255.255.255.0 | 192.168.30.1 | - |`);

// By hand: the three VLAN rows the table box did not read (BAD), typed in the addressing grid
s.vlan(10, { gw: '192.168.10.1', prefix: '24' });
s.vlan(20, { gw: '192.168.20.1', prefix: '24' });
s.vlan(30, { gw: '192.168.30.1', prefix: '24' });
// The paper: VLAN 20 PCs get DHCP (PC-B is the only fixed one), VLAN 30 has no pool (Server is fixed)
s.vlan(20, { mode: 'dhcp' });
s.vlan(30, { mode: 'static' });
s.hand('R1: tick "DHCP server for the PC VLANs" (the paper: PCs obtain their address from R1 by DHCP)', st => { s.D('R1').cfg.dhcpServer = true; });
s.hand('Tick "Routing by OSPF area 0" (the paper: R1, DSW1 and DSW2 learn all networks by OSPF, process 1, area 0)', st => { st.opts.ospf = true; });

// By hand: the four filters in the Custom ACLs panel of each switch
s.hand('DSW2: Custom ACL "1", standard, applied to G1/0/24 in (filter A; R1 10.2.2.1 permitted so OSPF keeps working)', st => {
  s.D('DSW2').cfg.acls.push({ name: '1', kind: 'standard', port: 'GigabitEthernet1/0/24', dir: 'in', rules:
`remark Allow user VLANs
permit 192.168.10.0/24
permit 192.168.20.0/24
permit host 10.2.2.1` }); });
s.hand('DSW1: Custom ACL "STAFF-IN", standard, applied to Vlan10 out (filter B, nearest the destination)', st => {
  s.D('DSW1').cfg.acls.push({ name: 'STAFF-IN', kind: 'standard', port: 'Vlan10', dir: 'out', rules:
`permit 192.168.30.0/24
permit host 192.168.20.20` }); });
s.hand('DSW1: Custom ACL "100", extended, applied to Vlan20 in (filter C; DHCP discover from 0.0.0.0 permitted so DHCP keeps working)', st => {
  s.D('DSW1').cfg.acls.push({ name: '100', kind: 'extended', port: 'Vlan20', dir: 'in', rules:
`remark Guests stay out of STAFF
permit ip host 192.168.20.20 192.168.10.0/24
deny ip 192.168.20.0/24 192.168.10.0/24 log
permit ip 192.168.20.0/24 any
permit udp any any eq bootps` }); });
s.hand('DSW2: Custom ACL "SERVER-OUT", extended, applied to Vlan30 in (filter D)', st => {
  s.D('DSW2').cfg.acls.push({ name: 'SERVER-OUT', kind: 'extended', port: 'Vlan30', dir: 'in', rules:
`permit tcp 192.168.30.0/24 eq 80 any established
permit icmp 192.168.30.0/24 any echo-reply` }); });

// ======== Question 1 (continued) ========
s.baseline();   // the student ticks "Show only the new lines"

// Part 2 and part 4: the one new device and cable (PC-C on SW1 G1/0/13, an existing VLAN 20 port)
s.device('pc', 'PC-C');
s.cable('SW1', 'G1/0/13', 'PC-C', null);

// Part 1: the question text, pasted as it is
s.question(`The network of Question 1 with its four traffic filters A, B, C and D is configured and working. Management has
changed the policy. Modify the filters on DSW1 in place: do not remove a filter to type it again, do not attach
a filter again, and leave every line that is not named below as it is.

1. The helpdesk PC is replaced. PC-B (192.168.20.20) loses its special rights in filter 100 and in filter
   STAFF-IN and becomes an ordinary host of VLAN 20. The new helpdesk PC-C (192.168.20.21, on any port
   G1/0/11 - 20 of SW1) gets the rights PC-B had in both filters.
2. Hosts of VLAN 20 may reach VLAN 30 only from Monday to Friday between 8:00 and 17:00. Outside these hours
   DSW1 drops their packets to VLAN 30. Everything else filter 100 allowed stays allowed at all times. (The
   clock of DSW1 has been set correctly by the examiner.)
3. Filter STAFF-IN gets a last line that drops everything else, so that the examiner can read on DSW1 how many
   packets it dropped.
4. When the changes are done, the lines of filter 100 are renumbered so that they count 10, 20, 30 and so on
   again.

DHCP and OSPF must still work. When ready, inform the examiner for demo.`);

// Part 3: Table Q1, pasted as printed (the rows of Question 1 and the new row for PC-C)
s.table(`| R1 | G0/0/1 | 10.1.1.1 | 255.255.255.252 | - | - |
| R1 | G0/0/0 | 10.2.2.1 | 255.255.255.252 | - | - |
| DSW1 | G1/0/1 | Suitable IP | 255.255.255.252 | - | - |
| DSW1 | VLAN 10 | 192.168.10.1 | 255.255.255.0 | - | - |
| DSW1 | VLAN 20 | 192.168.20.1 | 255.255.255.0 | - | - |
| DSW2 | G1/0/24 | 10.2.2.2 | 255.255.255.252 | - | - |
| DSW2 | VLAN 30 | 192.168.30.1 | 255.255.255.0 | - | - |
| PC-A | NIC | DHCP | DHCP | DHCP | - |
| PC-B | NIC | 192.168.20.20 | 255.255.255.0 | 192.168.20.1 | - |
| PC-C | NIC | 192.168.20.21 | 255.255.255.0 | 192.168.20.1 | - |
| Server | NIC | 192.168.30.10 | 255.255.255.0 | 192.168.30.1 | - |`);

// By hand: the table box set VLAN 20 to static again (PC-B / PC-C rows); the paper keeps VLAN 20 on DHCP
s.vlan(20, { mode: 'dhcp' });

// By hand: edit the two DSW1 filters in the Custom ACLs panel (items 1, 2 and 3 of the paper)
s.hand('DSW1: ACL "100" rules edited: PC-B 192.168.20.20 -> PC-C 192.168.20.21; VLAN 20 -> VLAN 30 allowed only in time range WEEKDAYS, then dropped (inserted before "permit ip 192.168.20.0/24 any")', st => {
  const a = s.D('DSW1').cfg.acls.find(x => x.name === '100');
  a.rules =
`remark Guests stay out of STAFF
permit ip host 192.168.20.21 192.168.10.0/24
deny ip 192.168.20.0/24 192.168.10.0/24 log
permit ip 192.168.20.0/24 192.168.30.0/24 time-range WEEKDAYS
deny ip 192.168.20.0/24 192.168.30.0/24
permit ip 192.168.20.0/24 any
permit udp any any eq bootps`; });
s.hand('DSW1: ACL "STAFF-IN" rules edited: PC-B 192.168.20.20 -> PC-C 192.168.20.21, and a last line "deny any"', st => {
  const a = s.D('DSW1').cfg.acls.find(x => x.name === 'STAFF-IN');
  a.rules =
`permit 192.168.30.0/24
permit host 192.168.20.21
deny any`; });
// After the first run: the update began with "no ip access-list extended 100" (the filter removed and typed again),
// which the paper forbids. The student gives the new lines of 100 sequence numbers (Lab 2.1 Notes p25-27: the
// device numbered the old lines 10, 20, 30, 40), so they are inserted in place: PC-C's permit before the deny at 20,
// the two VLAN 30 lines before the permit-any at 30.
s.hand('DSW1: ACL "100" rules typed again with sequence numbers on the new lines (15 = PC-C, 25/26 = VLAN 30 time rule) so they are inserted in place', st => {
  const a = s.D('DSW1').cfg.acls.find(x => x.name === '100');
  a.rules =
`remark Guests stay out of STAFF
15 permit ip host 192.168.20.21 192.168.10.0/24
deny ip 192.168.20.0/24 192.168.10.0/24 log
25 permit ip 192.168.20.0/24 192.168.30.0/24 time-range WEEKDAYS
26 deny ip 192.168.20.0/24 192.168.30.0/24
permit ip 192.168.20.0/24 any
permit udp any any eq bootps`; });

s.save(__dirname);
