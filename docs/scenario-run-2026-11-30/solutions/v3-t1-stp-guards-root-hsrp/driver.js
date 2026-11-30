// Solves scenarios/v3-t1-stp-guards-root-hsrp in the HTML builder, from parts 1 to 4 of its paper.md only.
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-t1-stp-guards-root-hsrp', null);   // no Appendix A / ISP in this paper

// Part 2 and part 4: devices and cables
s.device('l3sw', 'DSW1'); s.device('l3sw', 'DSW2'); s.device('l2sw', 'SW1'); s.device('l2sw', 'SW2'); s.device('pc', 'PC-A'); s.device('pc', 'PC-B');
s.cable('DSW1', 'G1/0/11', 'DSW2', 'G1/0/11');
s.cable('DSW1', 'G1/0/12', 'DSW2', 'G1/0/12');
s.cable('DSW1', 'G1/0/1', 'SW1', 'G1/0/23');
s.cable('DSW2', 'G1/0/1', 'SW1', 'G1/0/24');
s.cable('DSW1', 'G1/0/2', 'SW2', 'G1/0/23');
s.cable('DSW2', 'G1/0/2', 'SW2', 'G1/0/24');
s.cable('SW1', 'G1/0/1', 'PC-A', null);
s.cable('SW2', 'G1/0/13', 'PC-B', null);

// Part 1 / 2: access port ranges
s.range('SW1', 'G1/0/1-12', 10);
s.range('SW1', 'G1/0/13-20', 20);
s.range('SW2', 'G1/0/1-12', 10);
s.range('SW2', 'G1/0/13-20', 20);

// Part 1: the question text, pasted as it is
s.question(`Rack 4B

Question 1

Set up the network topology as shown in Figure Q1. DSW1 and DSW2 are distribution switches with redundancy: they
share the default gateway address of VLAN 10 and of VLAN 20. DSW1 is the gateway while it is up, DSW2 takes over
when DSW1 is down, and DSW1 takes the role back when it returns. DSW1 and DSW2 are joined by two cables that must
work as one link (EtherChannel with PAgP: DSW1 starts the negotiation, DSW2 only answers). SW1 and SW2 are access
switches, each with one uplink to DSW1 and one uplink to DSW2.

On SW1 and on SW2, ports G1/0/1 - 12 are in VLAN 10 and ports G1/0/13 - 20 are in VLAN 20. PC-A and PC-B use the
fixed addresses of Table Q1. Configure the four switches so that PC-A and PC-B are able to ping each other, also
when DSW1 is down.

DSW1 must be the root bridge of VLAN 1, VLAN 10 and VLAN 20 with bridge priority 4096. DSW2 must be the secondary
root bridge of the same VLANs.

In addition, configure security to defend against internal attackers from conducting STP attack:

1. On SW1, ports G1/0/1 - 12: a PC connected to one of these ports is able to send traffic at once, without the
   usual waiting time. An STP attack from such a port shuts the port down. Set this once for the whole switch,
   not port by port, so that it applies to every port that skips the waiting time. A port that was shut down
   recovers by itself after 30 seconds.
2. On SW2, ports G1/0/1 - 12: an STP attack from one of these ports shuts the port down. Set this on these
   ports themselves, with nothing for the whole switch, and leave the waiting time as it is. A port that was
   shut down stays down until the administrator brings it back by hand. Be ready to do so at the demo.
3. On DSW1 and DSW2: an access switch, or anything behind it, must never become the root bridge. A port towards
   an access switch that receives a better BPDU stops forwarding for as long as such BPDUs arrive and returns by
   itself when they stop. It is not shut down.

When ready, inform the examiner for demo.`);

// Part 3: Table Q1, pasted as printed
s.table(`| DSW1 | VLAN 10 | 192.168.10.2 | 255.255.255.0 | - | - |
| DSW1 | VLAN 20 | 192.168.20.2 | 255.255.255.0 | - | - |
| DSW2 | VLAN 10 | 192.168.10.3 | 255.255.255.0 | - | - |
| DSW2 | VLAN 20 | 192.168.20.3 | 255.255.255.0 | - | - |
| PC-A | NIC | 192.168.10.11 | 255.255.255.0 | 192.168.10.1 | - |
| PC-B | NIC | 192.168.20.22 | 255.255.255.0 | 192.168.20.1 | - |`);

// By hand: what the paste boxes did not do (read from the QUESTION line, TABLE lines and WARNINGS)
// The four DSW rows came back BAD ("no interface name found"): type them into the grid
s.address('DSW1', 'Vlan10', '192.168.10.2', 24);
s.address('DSW1', 'Vlan20', '192.168.20.2', 24);
s.address('DSW2', 'Vlan10', '192.168.10.3', 24);
s.address('DSW2', 'Vlan20', '192.168.20.3', 24);
// The paste said "STP / BPDU guard: tick it on the right switch range by hand"
s.hand('SW1 G1/0/1-12: tick STP / BPDU guard (item 1)', st => { s.D('SW1').cfg.ranges.filter(r => r.ports === 'G1/0/1-12').forEach(r => { r.d.bpdu = true; }); });
s.hand('SW1: Auto-recover after (s) = 30 (item 1)', st => { s.D('SW1').cfg.errSec = '30'; });
s.hand('SW2 G1/0/1-12: tick STP / BPDU guard (item 2; no auto-recover on SW2)', st => { s.D('SW2').cfg.ranges.filter(r => r.ports === 'G1/0/1-12').forEach(r => { r.d.bpdu = true; }); });
s.hand('DSW1 and DSW2: tick Root guard (item 3, ports towards the access switches)', st => { s.D('DSW1').cfg.rootGuard = true; s.D('DSW2').cfg.rootGuard = true; });
s.hand('EtherChannel mode: DSW1 = desirable (PAgP, starts), DSW2 = auto (PAgP, only answers)', st => { s.D('DSW1').cfg.ecMode = 'desirable'; s.D('DSW2').cfg.ecMode = 'auto'; });

s.save(__dirname);
