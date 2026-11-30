// Solves scenarios/v3-t2-q1-acl-four-lists-ospf in the HTML builder, from parts 1 to 4 of its paper.md only.
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-t2-q1-acl-four-lists-ospf', null);   // no ISP, no Appendix A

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

s.save(__dirname);
