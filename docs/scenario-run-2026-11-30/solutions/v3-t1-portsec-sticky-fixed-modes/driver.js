// Solves scenarios/v3-t1-portsec-sticky-fixed-modes in the HTML builder, from parts 1 to 4 of its paper.md only.
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-t1-portsec-sticky-fixed-modes', null);   // no Appendix A / ISP in this paper

// Part 2 and part 4: devices and cables
s.device('router', 'R1'); s.device('l2sw', 'SW1'); s.device('pc', 'PC-A'); s.device('pc', 'PC-B'); s.device('server', 'SRV1');
s.cable('R1', 'G0/0/1', 'SW1', 'G1/0/24', 'trunk');      // part 4: trunk on SW1, sub-interfaces on R1
s.cable('SW1', 'G1/0/1', 'PC-A', null);
s.cable('SW1', 'G1/0/9', 'PC-B', null);
s.cable('SW1', 'G1/0/20', 'SRV1', null);

// Part 1 / 2: access port ranges
s.range('SW1', 'G1/0/1-8', 10);
s.range('SW1', 'G1/0/9-12', 10);
s.range('SW1', 'G1/0/13-19', 20);
s.range('SW1', 'G1/0/20', 20);

// Part 1: the question text, pasted as it is
s.question(`Rack 1C

Question 1

Set up the network topology as shown in Figure Q1, where access switch SW1 has one link to router R1. R1 is the
default gateway of VLAN 10 and of VLAN 20 over this one link, and functions as DHCP server for VLAN 10. VLAN 20
holds the file server SRV1, which has a fixed address.

Configure R1 and SW1 with reference to Table Q1 so that any PC connected to any port G1/0/1 - 12 on SW1 (VLAN 10)
obtains a suitable IP address and is able to ping SRV1 on port G1/0/20 (VLAN 20 is on ports G1/0/13 - 20).

In addition, configure security on SW1 to defend against internal attackers from conducting MAC flooding attack,
as follows:

1. Ports G1/0/1 - 8 (staff desks): a port accepts at most 2 MAC addresses. The addresses a port has learnt stay
   its allowed addresses and are still in place after the configuration is saved and SW1 is restarted. When a
   further address appears, the port is shut down and recovers by itself after 60 seconds.
2. Ports G1/0/9 - 12 (meeting room): any PC may be connected. A port accepts at most 3 MAC addresses at a time.
   Frames from a further address are dropped and the event is logged. The port is not shut down.
3. Port G1/0/20: only SRV1 is accepted (its MAC address is under Table Q1). Frames from any other address are
   dropped with no log message. The port is not shut down.

Ports G1/0/13 - 19 are spare server ports: leave them as plain VLAN 20 ports.

When ready, inform the examiner for demo.`);

// Part 3: Table Q1, pasted as printed
s.table(`| R1 | G0/0/1.10 | 192.168.10.1 | 255.255.255.0 | - | - |
| R1 | G0/0/1.20 | 192.168.20.1 | 255.255.255.0 | - | - |
| PC-A | NIC | DHCP | DHCP | DHCP | 8.8.8.8 |
| PC-B | NIC | DHCP | DHCP | DHCP | 8.8.8.8 |
| SRV1 | NIC | 192.168.20.10 | 255.255.255.0 | 192.168.20.1 | 8.8.8.8 |`);

// By hand: what the paste boxes did not do (read from the QUESTION line, TABLE lines and WARNINGS)
s.hand('SW1: delete the extra range G1/0/1-12 the question paste added (it overlaps my G1/0/1-8 and G1/0/9-12 groups, which need different settings)', st => {
  const sw = s.D('SW1'); sw.cfg.ranges = sw.cfg.ranges.filter(r => r.ports !== 'G1/0/1-12'); });
s.hand('SW1: untick MAC flooding on G1/0/13-19 (spare ports: "leave them as plain VLAN 20 ports")', st => {
  s.D('SW1').cfg.ranges.filter(r => r.ports === 'G1/0/13-19').forEach(r => { r.d.mac = false; }); });
s.hand('R1: tick "DHCP server" (paper: R1 functions as DHCP server for VLAN 10; the paste did not tick it)', st => { s.D('R1').cfg.dhcpServer = true; });
s.vlan(10, { gw: '192.168.10.1', prefix: '24', dns: '8.8.8.8', mode: 'dhcp' });   // the PC-A DHCP row put 8.8.8.8 in the gateway box (warning + test step "gateway 8.8.8.8")
s.vlan(20, { mode: 'static' });                                                    // part 3: no pool for VLAN 20 (SRV1 is fixed)
s.hand('SW1: port security maximum 2, violation shutdown, sticky (item 1, staff desks; the page has one setting per switch)', st => {
  const c = s.D('SW1').cfg; c.psMax = '2'; c.psViol = 'shutdown'; c.psSticky = true; });
s.hand('SW1: Auto-recover after (s) = 60 (item 1; the paste did not catch "recovers by itself after 60 seconds")', st => { s.D('SW1').cfg.errSec = '60'; });

s.save(__dirname);
