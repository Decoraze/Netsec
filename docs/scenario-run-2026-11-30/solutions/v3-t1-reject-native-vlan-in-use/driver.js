// Solves scenarios/v3-t1-reject-native-vlan-in-use in the HTML builder, from parts 1 to 4 of its paper.md only.
// EXPECT: reject. Built as printed, planted mistake included (native VLAN 20 is a PC VLAN on SW1).
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-t1-reject-native-vlan-in-use', null);   // no Appendix A / ISP in this paper

// Part 2 and part 4: devices and cables
s.device('l3sw', 'DSW1'); s.device('l2sw', 'SW1'); s.device('pc', 'PC-A'); s.device('pc', 'PC-B');
s.cable('DSW1', 'G1/0/24', 'SW1', 'G1/0/24');
s.cable('SW1', 'G1/0/1', 'PC-A', null);
s.cable('SW1', 'G1/0/11', 'PC-B', null);

// Part 1 / 2: access port ranges
s.range('SW1', 'G1/0/1-10', 10);
s.range('SW1', 'G1/0/11-20', 20);

// Part 1: the question text, pasted as it is
s.question(`Rack 1C

Question 1

Set up the network topology as shown in Figure Q1, where layer 3 switch DSW1 is the distribution switch, the
default gateway of VLAN 10 and VLAN 20, and the DHCP server for both VLANs. SW1 is the access switch.

Configure DSW1 and SW1 with reference to Table Q1 so that any PC connected to any port G1/0/1 - 10 (VLAN 10) or
any port G1/0/11 - 20 (VLAN 20) on SW1 obtains a suitable IP address, and PC-A and PC-B are able to ping each
other. In each VLAN the addresses .1 to .10 must not be given out.

In addition, configure security on SW1 to defend against internal attackers from conducting double tagging
attack. Where the defence needs a VLAN number for the trunk between SW1 and DSW1, use VLAN 20.

When ready, inform the examiner for demo.`);

// Part 3: Table Q1, pasted as printed
s.table(`| DSW1 | VLAN 10 | 10.1.10.1 | 255.255.255.0 | - | - |
| DSW1 | VLAN 20 | 10.1.20.1 | 255.255.255.0 | - | - |
| PC-A | NIC | DHCP | DHCP | 10.1.10.1 | 8.8.8.8 |
| PC-B | NIC | DHCP | DHCP | 10.1.20.1 | 8.8.8.8 |`);

// By hand: what the paste boxes did not do (read from the QUESTION line, TABLE lines and WARNINGS)
s.vlan(10, { prefix: '24' });   // warning: no prefix typed (the DSW1 VLAN rows came back BAD)
s.vlan(20, { prefix: '24' });
s.hand('DSW1: tick "DHCP server" (paper: DSW1 is the DHCP server for both VLANs; warning "No DHCP server")', st => { s.D('DSW1').cfg.dhcpServer = true; });
s.hand('SW1: native VLAN for the double tagging defence = 20 (the paper: "use VLAN 20"; the paste used 999) -- typed as printed', st => { s.D('SW1').cfg.nativeVlan = '20'; });

s.save(__dirname);
