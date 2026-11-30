// Solves scenarios/v3-t1-dtp-unused-native-lacp in the HTML builder, from parts 1 to 4 of its paper.md only.
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-t1-dtp-unused-native-lacp', null);   // no Appendix A / ISP in this paper

// Part 2 and part 4: devices and cables
s.device('l3sw', 'DSW1'); s.device('l2sw', 'SW1'); s.device('l2sw', 'SW2'); s.device('pc', 'PC-A'); s.device('pc', 'PC-B');
s.cable('DSW1', 'G1/0/1', 'SW1', 'G1/0/23');
s.cable('DSW1', 'G1/0/2', 'SW1', 'G1/0/24');
s.cable('DSW1', 'G1/0/3', 'SW2', 'G1/0/24');
s.cable('SW1', 'G1/0/1', 'PC-A', null);
s.cable('SW2', 'G1/0/1', 'PC-B', null);

// Part 1 / 2: access port ranges
s.range('SW1', 'G1/0/1-10', 30);
s.range('SW2', 'G1/0/1-12', 40);

// Part 1: the question text, pasted as it is
s.question(`Rack 1C

Question 1

Set up the network topology as shown in Figure Q1, where layer 3 switch DSW1 is the distribution switch, the
default gateway of VLAN 30 and VLAN 40, and the DHCP server for both VLANs. SW1 and SW2 are access switches. SW1
is joined to DSW1 by two cables that must work as one link (EtherChannel with LACP: SW1 starts the negotiation,
DSW1 only answers). SW2 is joined to DSW1 by one cable.

Configure DSW1, SW1 and SW2 with reference to Table Q1 so that any PC connected to any port G1/0/1 - 10 on SW1
(VLAN 30) or any port G1/0/1 - 12 on SW2 (VLAN 40) obtains a suitable IP address, and PC-A and PC-B are able to
ping each other, also when one of the two cables between SW1 and DSW1 is removed. In each VLAN the addresses .1
to .20 are kept for printers and must not be given out.

In addition, configure security on SW1 to defend against internal attackers connected to SW1 from conducting:

1. Switch spoofing attack, on every port of SW1 that is in use.
2. Double tagging attack. Where a new VLAN number is needed, use VLAN 500.

Ports G1/0/11 - 22 of SW1 are not in use. An attacker who plugs a PC into one of them must get no link. Keep
these ports in VLAN 99, which carries no users and must not pass over SW1's link to DSW1.

SW2 and its link to DSW1 are not part of the security task: leave them as they are.

When ready, inform the examiner for demo.`);

// Part 3: Table Q1, pasted as printed
s.table(`| DSW1 | VLAN 30 | 172.16.30.254 | 255.255.255.0 | - | - |
| DSW1 | VLAN 40 | 172.16.40.254 | 255.255.255.0 | - | - |
| PC-A | NIC | DHCP | DHCP | 172.16.30.254 | 8.8.8.8 |
| PC-B | NIC | DHCP | DHCP | 172.16.40.254 | 8.8.8.8 |`);

// By hand: what the paste boxes did not do (read from the QUESTION line, TABLE lines and WARNINGS)
s.hand('Delete the two ranges the question paste put on the wrong switches (SW2 G1/0/1-10 = VLAN 30, SW1 G1/0/1-12 = VLAN 40); mine stay', st => {
  const a = s.D('SW1'), b = s.D('SW2');
  a.cfg.ranges = a.cfg.ranges.filter(r => !(r.ports === 'G1/0/1-12' && r.vlan === '40'));
  b.cfg.ranges = b.cfg.ranges.filter(r => !(r.ports === 'G1/0/1-10' && r.vlan === '30')); });
s.vlan(30, { prefix: '24' });   // warning: no prefix typed (the DSW1 VLAN rows came back BAD; the gateway came from the PC row)
s.vlan(40, { prefix: '24' });
s.hand('DSW1: tick "DHCP server" (paper: DSW1 is the DHCP server for both VLANs; the paste did not tick it)', st => { s.D('DSW1').cfg.dhcpServer = true; });
s.hand('SW1: native VLAN for the double tagging defence = 500 (the paste used 999; the paper says use VLAN 500)', st => { s.D('SW1').cfg.nativeVlan = '500'; });
s.hand('SW1: tick "Shut unused ports", unused VLAN = 99 (paper: G1/0/11-22 not in use, no link, VLAN 99)', st => { const c = s.D('SW1').cfg; c.unusedShut = true; c.unusedVlan = '99'; });
s.hand('EtherChannel mode: SW1 = active (starts LACP), DSW1 = passive (only answers)', st => { s.D('SW1').cfg.ecMode = 'active'; s.D('DSW1').cfg.ecMode = 'passive'; });

s.save(__dirname);
