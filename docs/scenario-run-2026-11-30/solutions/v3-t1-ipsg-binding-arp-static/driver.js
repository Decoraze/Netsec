// Solves scenarios/v3-t1-ipsg-binding-arp-static in the HTML builder, from parts 1 to 4 of its paper.md only.
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-t1-ipsg-binding-arp-static', null);   // no Appendix A / ISP in this paper

// Part 2 and part 4: devices and cables
s.device('router', 'R1'); s.device('l3sw', 'DSW1'); s.device('l2sw', 'SW1'); s.device('l2sw', 'SW2');
s.device('pc', 'PC-A'); s.device('pc', 'PC-B'); s.device('server', 'SRV1');
s.cable('R1', 'G0/0/0', 'DSW1', 'G1/0/23');
s.cable('DSW1', 'G1/0/1', 'SW1', 'G1/0/24');
s.cable('DSW1', 'G1/0/2', 'SW2', 'G1/0/24');
s.cable('SW1', 'G1/0/1', 'PC-A', null);
s.cable('SW1', 'G1/0/20', 'PC-B', null);
s.cable('SW2', 'G1/0/1', 'SRV1', null);

// Part 1 / 2: access port ranges
s.range('SW1', 'G1/0/1-10', 10);
s.range('SW1', 'G1/0/11-20', 20);
s.range('SW2', 'G1/0/1-8', 30);

// Part 1: the question text, pasted as it is
s.question(`Rack 1C

Question 1

Set up the network topology as shown in Figure Q1, where router R1 is to function as DHCP server, DSW1 as
distribution switch, SW1 and SW2 as access switches. Use static routes: configure a default route on DSW1
pointing to R1, and on R1 a route to each VLAN.

VLAN 10 (SW1 ports G1/0/1 - 10) and VLAN 20 (SW1 ports G1/0/11 - 20) obtain their addresses from R1; in each of
them the addresses .1 to .10 must not be given out. PC-B in VLAN 20 is the finance manager's PC: it has the
fixed address of Table Q1 and stays on port G1/0/20. VLAN 30 (SW2 ports G1/0/1 - 8) has no DHCP: server SRV1
there has a fixed address.

Configure R1, DSW1, SW1 and SW2 with reference to Table Q1 so that PC-A, PC-B and SRV1 are able to ping one
another and R1.

Part (a). Configure security on SW1 to defend against internal attackers from conducting:

1. IP address spoofing attack on ports G1/0/1 - 10. Only the IP address is checked on these ports. Packets with
   a wrong source address are dropped; the port is not shut down.
2. IP and MAC address spoofing attack on ports G1/0/11 - 20. A port that sees a spoofed MAC address is shut
   down and stays down until the administrator brings it back by hand. Be ready to do so at the demo. PC-B must
   keep working on G1/0/20.

SW1 must go on adding its own information (the port and VLAN a request came from) to the DHCP requests it passes
on. Make DSW1 accept such requests only on the two interfaces where the PCs' requests arrive, not with a setting
for the whole of DSW1.

Part (b). Configure security on SW2 to defend against internal attackers from conducting:

3. ARP poisoning attack in VLAN 30. In this VLAN only hosts listed by hand are accepted (SRV1); nothing learnt
   from DHCP is to be used for the check.

The MAC addresses of PC-B and SRV1 are under Table Q1. No other attack is asked.

When ready, inform the examiner for demo.`);

// Part 3: Table Q1, pasted as printed
s.table(`| R1 | G0/0/0 | 172.16.0.1 | 255.255.255.252 | - | - |
| DSW1 | G1/0/23 | 172.16.0.2 | 255.255.255.252 | - | - |
| DSW1 | VLAN 10 | 192.168.10.1 | 255.255.255.0 | - | - |
| DSW1 | VLAN 20 | 192.168.20.1 | 255.255.255.0 | - | - |
| DSW1 | VLAN 30 | 192.168.30.1 | 255.255.255.0 | - | - |
| PC-A | NIC | DHCP | DHCP | 192.168.10.1 | 8.8.8.8 |
| PC-B | NIC | 192.168.20.5 | 255.255.255.0 | 192.168.20.1 | 8.8.8.8 |
| SRV1 | NIC | 192.168.30.10 | 255.255.255.0 | 192.168.30.1 | 8.8.8.8 |`);

// By hand: what the paste boxes did not do (read from the QUESTION line, TABLE lines and WARNINGS)
s.hand('SW1: delete the range G1/0/1-10 = VLAN 20 the question paste added (it read "G1/0/1 - 10) and VLAN 20"); my G1/0/1-10 = VLAN 10 stays', st => {
  const sw = s.D('SW1'); sw.cfg.ranges = sw.cfg.ranges.filter(r => !(r.ports === 'G1/0/1-10' && r.vlan === '20')); });
s.hand('SW1 G1/0/1-10: untick IP + MAC spoofing, keep IP spoofing only (item 1: only the IP address is checked)', st => {
  s.D('SW1').cfg.ranges.filter(r => r.ports === 'G1/0/1-10').forEach(r => { r.d.ipsgm = false; r.d.ipsg = true; }); });
s.hand('SW1 G1/0/11-20: keep IP + MAC spoofing only, untick plain IP spoofing (item 2)', st => {
  s.D('SW1').cfg.ranges.filter(r => r.ports === 'G1/0/11-20').forEach(r => { r.d.ipsgm = true; r.d.ipsg = false; }); });
s.vlan(10, { prefix: '24' });                   // warning: no prefix typed (the DSW1 VLAN rows came back BAD)
s.vlan(20, { mode: 'dhcp' });                   // the PC-B row set VLAN 20 static; the paper: VLAN 20 obtains its addresses from R1
s.vlan(30, { mode: 'static' });                 // the paper: VLAN 30 has no DHCP
s.hand('SW1: "Hosts with a static IP": PC-B 192.168.20.5, 00e0.4c68.0b22, VLAN 20, G1/0/20 (item 2, PC-B keeps working; the SW1 warning)', st => {
  s.D('SW1').cfg.staticHosts.push({ ip: '192.168.20.5', mac: '00e0.4c68.0b22', vlan: '20', port: 'G1/0/20' }); });
s.hand('SW2: "Hosts with a static IP": SRV1 192.168.30.10, 00e0.4c68.0c33, VLAN 30, G1/0/1 (item 3; the SW2 warning)', st => {
  s.D('SW2').cfg.staticHosts.push({ ip: '192.168.30.10', mac: '00e0.4c68.0c33', vlan: '30', port: 'G1/0/1' }); });

s.save(__dirname);
