// Solves scenarios/v3-mix2-q1 in the HTML builder, from parts 1 to 4 of its paper.md only.
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-mix2-q1', null);           // Question 1 has no ISP and no Appendix A

// Part 2 and part 4: devices and cables
s.device('router', 'R1'); s.device('l3sw', 'DSW1'); s.device('l2sw', 'SW1'); s.device('pc', 'PC-A'); s.device('pc', 'PC-B');
s.cable('R1', 'G0/0/1', 'DSW1', 'G1/0/24');
s.cable('DSW1', 'G1/0/1', 'SW1', 'G1/0/1');
s.cable('SW1', 'G1/0/3', 'PC-A', null);
s.cable('SW1', 'G1/0/20', 'PC-B', null);

// Part 1 / part 4: access port ranges on SW1
s.range('SW1', 'G1/0/2-12', 30);
s.range('SW1', 'G1/0/13-22', 40);

// Part 1: the question text, pasted as it is
s.question(`Rack 1C

Question 1

Set up the network topology as shown in Figure Q1 where switch DSW1 is the distribution switch and switch SW1
is the access switch. DSW1 is to function as the DHCP server for VLAN 30 (STAFF) and router R1 is to function
as the DHCP server for VLAN 40 (LAB).

Configure router R1 and switches DSW1 and SW1 with reference to the given addressing table in Table Q1 so that
any PC connected to any port G1/0/2 - 12 (VLAN 30) or any port G1/0/13 - 22 (VLAN 40) on SW1 is able to obtain
a suitable IP address and to ping the PCs in the other VLAN. The first 10 usable IP addresses of each VLAN
must not be handed out.

PC-B is a host with a fixed IP address in VLAN 40. It is always connected to SW1 G1/0/20 and must keep
working. Its address must not be handed out to another PC.

R1 and DSW1 are to exchange their routes using OSPF in area 0. Do not configure any static route. OSPF
messages must not be sent towards the PCs.

In addition, configure security on switch SW1 to defend against internal attacker from conducting:

1. MAC flooding attack from any port G1/0/2 - 12. One port may serve at most 2 devices. If an attack is
   detected, the interface should be shut down, but should automatically recover after 30 seconds.
2. ARP poisoning attack in VLAN 40.

When ready, inform the examiner for demo.`);

// Part 3: Table Q1, pasted as printed
s.table(`| R1 | G0/0/1 | 172.16.0.1 | 255.255.255.252 | - | - |
| DSW1 | G1/0/24 | Suitable IP | 255.255.255.252 | - | - |
| DSW1 | VLAN 30 | 192.168.30.1 | 255.255.255.0 | - | - |
| DSW1 | VLAN 40 | 192.168.40.129 | 255.255.255.128 | - | - |
| PC-A | NIC | DHCP | 255.255.255.0 | 192.168.30.1 | 8.8.8.8 |
| PC-B | NIC | 192.168.40.200 | 255.255.255.128 | 192.168.40.129 | 8.8.8.8 |`);

// By hand: what the two paste boxes did not set
s.vlan(40, { mode: 'dhcp' });   // the PC-B row made VLAN 40 static; part 1: any PC on G1/0/13-22 gets an address
s.hand('Tick "Routing by OSPF area 0" (part 1: OSPF area 0 between R1 and DSW1, no static route)', st => { st.opts.ospf = true; });
s.hand('SW1 range G1/0/13-22 (VLAN 40): untick "MAC flooding" that the question paste ticked there (part 1: MAC flooding from G1/0/2-12 only)', st => {
  s.D('SW1').cfg.ranges.filter(r => String(r.vlan) === '40').forEach(r => { r.d.mac = false; }); });
s.hand('SW1: "Port-security max" = 2 (part 1, attack 1: one port may serve at most 2 devices)', st => { s.D('SW1').cfg.psMax = '2'; });
s.hand('SW1: "Hosts with a static IP" add PC-B 192.168.40.200, MAC 3C52.82AA.40C8, VLAN 40, port G1/0/20 (part 3; PC-B must keep working under ARP inspection)', st => {
  s.D('SW1').cfg.staticHosts.push({ ip: '192.168.40.200', mac: '3C52.82AA.40C8', vlan: '40', port: 'G1/0/20' }); });

s.save(__dirname);
