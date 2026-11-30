// Solves scenarios/v3-t1-rogue-dhcp-legacy-router in the HTML builder, from parts 1 to 4 of its paper.md only.
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-t1-rogue-dhcp-legacy-router', null);   // no Appendix A / ISP in this paper

// Part 2 and part 4: devices and cables
s.device('router', 'R1'); s.device('l2sw', 'SW1'); s.device('pc', 'PC-A'); s.device('pc', 'PC-B');
s.cable('R1', 'G0/0/0', 'SW1', 'G1/0/23', 'access');   // part 4: access VLAN 10 on SW1, plain routed port on R1
s.cable('R1', 'G0/0/1', 'SW1', 'G1/0/24', 'access');   // part 4: access VLAN 20 on SW1
s.cable('SW1', 'G1/0/1', 'PC-A', null);
s.cable('SW1', 'G1/0/11', 'PC-B', null);
s.hand('Cable VLAN boxes: R1 G0/0/0 - SW1 G1/0/23 = VLAN 10, R1 G0/0/1 - SW1 G1/0/24 = VLAN 20 (part 4)', st => {
  const R = s.D('R1').id;
  st.cables.forEach(c => { const rp = c.a.dev === R ? c.a.port : (c.b.dev === R ? c.b.port : null);
    if (rp === 'GigabitEthernet0/0/0') c.vlan = '10'; if (rp === 'GigabitEthernet0/0/1') c.vlan = '20'; }); });

// Part 1 / 2: access port ranges
s.range('SW1', 'G1/0/1-10', 10);
s.range('SW1', 'G1/0/11-20', 20);

// Part 1: the question text, pasted as it is
s.question(`Rack 3D

Question 1

Set up the network topology as shown in Figure Q1, where router R1 is the default gateway of VLAN 10 and VLAN 20
and functions as DHCP server for both. R1 has one port in each VLAN: G0/0/0 is connected to a VLAN 10 port of
access switch SW1 and G0/0/1 to a VLAN 20 port of SW1. There is no trunk in this network.

Configure R1 and SW1 with reference to Table Q1 so that any PC connected to any port G1/0/1 - 10 (VLAN 10) or any
port G1/0/11 - 20 (VLAN 20) on SW1 obtains a suitable IP address, and PC-A and PC-B are able to ping each other.
In each VLAN the addresses .241 to .254 must not be given out.

In addition, configure security on SW1 to defend against internal attackers from running a rogue DHCP server in
VLAN 10 only. R1's own answers must still reach the PCs.

SW1 must go on adding its own information (the port and VLAN a request came from) to the DHCP requests it passes
on. Make R1 accept such requests on the one interface where VLAN 10's requests arrive, not with a setting for
the whole router.

No limit on the number of DHCP packets is asked. VLAN 20 is not to be protected.

When ready, inform the examiner for demo.`);

// Part 3: Table Q1, pasted as printed
s.table(`| R1 | G0/0/0 | 192.168.10.254 | 255.255.255.0 | - | - |
| R1 | G0/0/1 | 192.168.20.254 | 255.255.255.0 | - | - |
| PC-A | NIC | DHCP | DHCP | 192.168.10.254 | 8.8.8.8 |
| PC-B | NIC | DHCP | DHCP | 192.168.20.254 | 8.8.8.8 |`);

// By hand: what the paste boxes did not do (read from the QUESTION line, TABLE lines and WARNINGS)
s.vlan(10, { prefix: '24' });   // warning: no prefix typed for VLAN 10
s.vlan(20, { prefix: '24' });   // warning: no prefix typed for VLAN 20
s.hand('R1: tick "DHCP server" (paper: R1 functions as DHCP server for both; warning "No DHCP server")', st => { s.D('R1').cfg.dhcpServer = true; });

s.save(__dirname);
