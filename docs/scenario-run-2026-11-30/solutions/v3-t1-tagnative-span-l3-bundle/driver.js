// Solves scenarios/v3-t1-tagnative-span-l3-bundle in the HTML builder, from parts 1 to 4 of its paper.md only.
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-t1-tagnative-span-l3-bundle', null);   // no Appendix A / ISP in this paper

// Part 2 and part 4: devices and cables
s.device('l3sw', 'DSW2'); s.device('l3sw', 'DSW1'); s.device('l2sw', 'SW1'); s.device('l2sw', 'SW2');
s.device('pc', 'PC-A'); s.device('pc', 'PC-B'); s.device('pc', 'PC-C');
s.cable('DSW2', 'G1/0/11', 'DSW1', 'G1/0/11', 'routed');   // part 4: routed two-cable link
s.cable('DSW2', 'G1/0/12', 'DSW1', 'G1/0/12', 'routed');
s.cable('DSW1', 'G1/0/1', 'SW1', 'G1/0/24');
s.cable('SW1', 'G1/0/22', 'SW2', 'G1/0/24');
s.cable('SW1', 'G1/0/1', 'PC-A', null);
s.cable('SW2', 'G1/0/1', 'PC-B', null);
s.cable('SW1', 'G1/0/23', 'PC-C', null);                   // mirror destination

// Part 1 / 2: access port ranges
s.range('SW1', 'G1/0/1-10', 10);
s.range('SW2', 'G1/0/1-10', 20);

// Part 1: the question text, pasted as it is
s.question(`Rack 1C

Question 1

Set up the network topology as shown in Figure Q1. DSW2 is the core switch and functions as DHCP server. DSW1 is
the distribution switch and the default gateway of VLAN 10 and VLAN 20. SW1 and SW2 are access switches connected
in a chain: SW2 is reached through SW1.

DSW1 and DSW2 are joined by two cables that must work as one routed link (layer 3 EtherChannel, group 5, a fixed
bundle with no negotiation protocol). DSW1 and DSW2 exchange their routes with OSPF (area 0); no static route is
to be used.

Configure the four switches with reference to Table Q1 so that any PC connected to any port G1/0/1 - 10 on SW1
(VLAN 10) or any port G1/0/1 - 10 on SW2 (VLAN 20) obtains a suitable IP address from DSW2, and PC-A and PC-B
are able to ping each other. In each VLAN the addresses .1 to .9 and the gateway's own address must not be given
out. DSW1 must be the primary root bridge of VLAN 1, VLAN 10 and VLAN 20.

In addition:

1. Defend against internal attackers from conducting double tagging attack. Do not change which VLAN crosses
   a trunk without a tag. Instead, every switch that has a trunk must send every frame on its trunks with a
   VLAN tag, the frames of that VLAN included.
2. A copy of every frame that enters or leaves SW1 through its uplink to DSW1 (G1/0/24) must be sent out of SW1
   port G1/0/23, where PC-C runs Wireshark as an intrusion detection sensor.

When ready, inform the examiner for demo.`);

// Part 3: Table Q1, pasted as printed
s.table(`| DSW2 | Port-channel 5 | 10.255.0.1 | 255.255.255.252 | - | - |
| DSW1 | Port-channel 5 | 10.255.0.2 | 255.255.255.252 | - | - |
| DSW1 | VLAN 10 | 192.168.10.254 | 255.255.255.0 | - | - |
| DSW1 | VLAN 20 | 192.168.20.254 | 255.255.255.0 | - | - |
| PC-A | NIC | DHCP | DHCP | 192.168.10.254 | 8.8.8.8 |
| PC-B | NIC | DHCP | DHCP | 192.168.20.254 | 8.8.8.8 |
| PC-C | NIC | none | - | - | - |`);

// By hand: what the paste boxes did not do (read from the QUESTION line, TABLE lines and WARNINGS)
s.hand('Delete the two ranges the question paste put on the wrong switches (DSW2 G1/0/1-10 = VLAN 10, SW1 G1/0/1-10 = VLAN 20); mine stay', st => {
  const a = s.D('DSW2'), b = s.D('SW1');
  a.cfg.ranges = a.cfg.ranges.filter(r => !(r.ports === 'G1/0/1-10' && r.vlan === '10'));
  b.cfg.ranges = b.cfg.ranges.filter(r => !(r.ports === 'G1/0/1-10' && r.vlan === '20')); });
s.hand('Remove the PC-C cable from the canvas: PC-C has no address and only listens on the mirror port, but the cable made G1/0/23 a VLAN 1 PC port ("No subnet yet for VLAN 1", VLAN 1 on the trunks, interface Vlan1 on DSW1)', st => {
  const c = s.D('PC-C').id; st.cables = st.cables.filter(x => x.a.dev !== c && x.b.dev !== c); });
// The two Port-channel 5 rows came back BAD and the page has no routed bundle: type the bundle addresses on the first cable of the pair
s.address('DSW2', 'G1/0/11', '10.255.0.1', 30);
s.address('DSW1', 'G1/0/11', '10.255.0.2', 30);
s.vlan(10, { prefix: '24' });   // warning: no prefix typed (the DSW1 VLAN rows came back BAD)
s.vlan(20, { prefix: '24' });
s.hand('DSW2: tick "DHCP server" (paper: DSW2 functions as DHCP server; warning "No DHCP server")', st => { s.D('DSW2').cfg.dhcpServer = true; });
s.hand('Tick "Routing by OSPF" (paper: DSW1 and DSW2 use OSPF area 0, no static route)', st => { st.opts.ospf = true; });
s.hand('SW1: tick Double tagging (hint: "tick it on a switch by hand"; it applies to every switch on the trunks)', st => { s.D('SW1').cfg.dtag = true; });
s.hand('DSW1: tick "Root bridge (primary)" (paper: DSW1 primary root of VLAN 1, 10 and 20)', st => { s.D('DSW1').cfg.stpRoot = true; });
s.hand('SW1: SPAN source G1/0/24, destination G1/0/23 (item 2)', st => { const c = s.D('SW1').cfg; c.spanSrc = 'G1/0/24'; c.spanDst = 'G1/0/23'; });

s.save(__dirname);
