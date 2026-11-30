// Solves scenarios/v3-t3-netflow-ospf in the HTML builder, from parts 1 to 4 of its paper.md only.
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-t3-netflow-ospf', null);   // no ISP, no Appendix A

// Part 2 and part 4: devices and cables
s.device('router', 'R1'); s.device('l3sw', 'DSW1'); s.device('l3sw', 'DSW2');
s.device('pc', 'PC-A'); s.device('pc', 'PC-B'); s.device('pc', 'PC-C');
s.cable('R1', 'G0/0/0', 'DSW1', 'G1/0/1');
s.cable('R1', 'G0/0/1', 'DSW2', 'G1/0/1');
s.cable('DSW1', 'G1/0/2', 'PC-A', null);
s.cable('DSW2', 'G1/0/2', 'PC-B', null);
s.cable('DSW2', 'G1/0/3', 'PC-C', null);

// Part 1 / 4: access port ranges
s.range('DSW1', 'G1/0/2-12', 10);
s.range('DSW2', 'G1/0/2-12', 20);

// Part 1: the question text, pasted as it is
s.question(`Set up the network topology as shown in Figure Q1 where R1 is to function as DHCP server and joins two sites.
DSW1 is the gateway of VLAN 10 (SITE-A, ports G1/0/2 - 12 of DSW1) and DSW2 is the gateway of VLAN 20 (SITE-B,
ports G1/0/2 - 12 of DSW2). Any PC including PC-A and PC-B connected to these ports is able to obtain suitable IP
address from the DHCP server at R1. PC-C keeps the fixed address in Table Q1. Use OSPF (process 1, area 0) on R1,
DSW1 and DSW2 so that every network reaches every other network. The partial addressing table is shown in
Table Q1.

In addition, configure Flexible NetFlow on R1 to send traffic statistics to the collector on PC-C: an exporter
named EXP-PCC, destination 192.168.20.50, UDP port 2055, NetFlow version 9. The exports of R1 must carry the
address of R1 G0/0/0 as their source. Every monitor exports its cache every 30 seconds (active timeout).

1. Traffic entering R1 on G0/0/0: a monitor named MON-IN with a custom record named REC-IN that matches IPv4
   source address, IPv4 destination address, source port, destination port, IP protocol, ToS and input interface, and
   collects the byte counter and the packet counter.
2. Traffic leaving R1 on G0/0/0: a monitor named MON-OUT with a custom record named REC-OUT, description
   "Outbound traffic", that matches IPv4 destination address and destination port, and collects the byte counter and the
   packet counter.
3. Traffic entering R1 on G0/0/1: a monitor named MON-CLASSIC with the predefined record of classic NetFlow for
   input traffic.
4. On DSW2: only the NetFlow exports of R1 and the PCs of VLAN 20 are able to reach PC-C. Nothing else from
   outside VLAN 20 reaches PC-C. All other traffic must work as before.

When ready, inform the examiner for demo.`);

// Part 3: Table Q1, pasted as printed
s.table(`| R1 | G0/0/0 | 10.8.1.1 | 255.255.255.252 | - | - |
| R1 | G0/0/1 | 10.8.2.1 | 255.255.255.252 | - | - |
| DSW1 | G1/0/1 | Suitable IP | 255.255.255.252 | - | - |
| DSW2 | G1/0/1 | Suitable IP | 255.255.255.252 | - | - |
| DSW1 | VLAN 10 | 192.168.10.1 | 255.255.255.0 | - | - |
| DSW2 | VLAN 20 | 192.168.20.1 | 255.255.255.0 | - | - |
| PC-A | NIC | DHCP | 255.255.255.0 | 192.168.10.1 | 8.8.8.8 |
| PC-B | NIC | DHCP | 255.255.255.0 | 192.168.20.1 | 8.8.8.8 |
| PC-C | NIC | 192.168.20.50 | 255.255.255.0 | 192.168.20.1 | 8.8.8.8 |`);

// By hand: fixes after reading the QUESTION and TABLE lines
s.hand('DSW1: remove the range "G1/0/2-12 = VLAN 20" the question paste added (DSW1 G1/0/2-12 is VLAN 10; VLAN 20 is on DSW2)', st => {
  s.D('DSW1').cfg.ranges = s.D('DSW1').cfg.ranges.filter(r => String(r.vlan) === '10'); });
s.vlan(10, { gw: '192.168.10.1', prefix: '24' });   // TABLE BAD rows: typed into the VLAN grid
s.vlan(20, { gw: '192.168.20.1', prefix: '24' });

// By hand: part 1 requirements the paste boxes do not tick
s.hand('Tick "Routing by OSPF area 0" (part 1: OSPF process 1, area 0 on R1, DSW1 and DSW2)', st => { st.opts.ospf = true; });
s.hand('PC-C: tick the role "NetFlow collector" (part 1: the collector on PC-C, 192.168.20.50)', st => { s.D('PC-C').cfg.roles.netflow = true; });
s.hand('R1 Topic 3 NetFlow: on, monitored interface G0/0/0, collector UDP port 2055, export-protocol netflow-v9, "Also match ToS", "Also match input interface" (requirement 1), "Both directions" (requirement 2: traffic leaving G0/0/0)', st => {
  const n = s.D('R1').cfg.t3.netflow; n.on = true; n.port = 'GigabitEthernet0/0/0'; n.udp = '2055'; n.v9 = true; n.tos = true; n.ifin = true; n.both = true; });
s.hand('DSW2 Custom ACL: extended PCC-GUARD on G1/0/1 in: "permit udp 10.8.1.1 192.168.20.50 2055", "deny ip any 192.168.20.50", "permit ip any any" (requirement 4; part 3: exports carry 10.8.1.1, rule on DSW2 G1/0/1 for packets from R1)', st => {
  s.D('DSW2').cfg.acls.push({ name: 'PCC-GUARD', kind: 'extended', rules: 'permit udp 10.8.1.1 192.168.20.50 2055\ndeny ip any 192.168.20.50\npermit ip any any', port: 'GigabitEthernet1/0/1', dir: 'in' }); });

s.save(__dirname);
