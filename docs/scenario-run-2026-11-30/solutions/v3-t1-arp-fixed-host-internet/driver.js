// Solves scenarios/v3-t1-arp-fixed-host-internet in the HTML builder, from parts 1 to 4 of its paper.md only.
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-t1-arp-fixed-host-internet', '1C', 1);

// Part 2 and part 4: devices and cables
s.device('router', 'R1'); s.device('l3sw', 'DSW1'); s.device('l2sw', 'SW1');
s.device('pc', 'PC-A'); s.device('pc', 'PC-B'); s.device('server', 'SRV1'); s.device('isp', 'ISP1');
s.cable('R1', 'G0/0/0', 'ISP1', null);
s.cable('R1', 'G0/0/1', 'DSW1', 'G1/0/1');
s.cable('DSW1', 'G1/0/24', 'SW1', 'G1/0/24');
s.cable('SW1', 'G1/0/1', 'PC-A', null);
s.cable('SW1', 'G1/0/12', 'SRV1', null);
s.cable('SW1', 'G1/0/13', 'PC-B', null);

// Part 1 / 2: access port ranges
s.range('SW1', 'G1/0/1-11', 10);
s.range('SW1', 'G1/0/12', 10);
s.range('SW1', 'G1/0/13-22', 20);

// Part 1: the question text, pasted as it is
s.question(`Rack 1C

Question 1

Set up the network topology as shown in Figure Q1, where router R1 is the edge router connected to ISP1 and
functions as DHCP server, DSW1 is the distribution switch and SW1 is the access switch. Refer to Appendix A for
the address of R1's link to the ISP.

Configure R1, DSW1 and SW1 with reference to Table Q1, using static routes, so that any PC connected to any port
G1/0/1 - 11 (VLAN 10) or any port G1/0/13 - 22 (VLAN 20) on SW1 obtains a suitable IP address from R1 and is able
to browse the Internet. Server SRV1 on port G1/0/12 (VLAN 10) has a fixed address and must also reach the
Internet. R1 translates the addresses of VLAN 10 and VLAN 20 to its own address on the ISP link. In each VLAN
the addresses .1 to .10 must not be given out.

In addition, configure security on SW1 to defend against internal attackers from conducting ARP poisoning attack
in VLAN 10 only:

1. SRV1 must keep working (its MAC address is under Table Q1).
2. A VLAN 10 port (G1/0/1 - 12) that sends more than 10 ARP packets per second is shut down and recovers by
   itself after 120 seconds.
3. Make every change for this defence on SW1: nothing is to be added to DSW1 or R1 for it.

VLAN 20 is not to be protected. No other attack is asked.

When ready, inform the examiner for demo.`);

// Part 3: Table Q1, pasted as printed
s.table(`| R1 | G0/0/0 | Refer to Appendix A | Refer to Appendix A | Refer to Appendix A | - |
| R1 | G0/0/1 | 192.168.100.1 | 255.255.255.252 | - | - |
| DSW1 | G1/0/1 | 192.168.100.2 | 255.255.255.252 | - | - |
| DSW1 | VLAN 10 | 192.168.10.1 | 255.255.255.0 | - | - |
| DSW1 | VLAN 20 | 192.168.20.1 | 255.255.255.0 | - | - |
| PC-A | NIC | DHCP | DHCP | 192.168.10.1 | 8.8.8.8 |
| PC-B | NIC | DHCP | DHCP | 192.168.20.1 | 8.8.8.8 |
| SRV1 | NIC | 192.168.10.5 | 255.255.255.0 | 192.168.10.1 | 8.8.8.8 |`);

// By hand: what the paste boxes did not do (read from the QUESTION line, TABLE lines and WARNINGS)
s.vlan(20, { prefix: '24' });   // warning: no prefix typed for VLAN 20 (the DSW1 VLAN rows came back BAD)
s.hand('R1: tick "DHCP server" (paper: R1 functions as DHCP server; warning "No DHCP server for VLAN 10, VLAN 20")', st => { s.D('R1').cfg.dhcpServer = true; });
s.hand('R1: tick "PAT on the ISP interface" (paper: R1 translates VLAN 10 and 20 to its own address on the ISP link)', st => { s.D('R1').cfg.patIf = true; });
s.hand('SW1: Switch-wide options, "Hosts with a static IP": SRV1 192.168.10.5, 00e0.4c36.0a1d, VLAN 10, G1/0/12 (item 1; the SW1 warning)', st => {
  s.D('SW1').cfg.staticHosts.push({ ip: '192.168.10.5', mac: '00e0.4c36.0a1d', vlan: '10', port: 'G1/0/12' }); });
s.hand('SW1: ARP inspection rate limit = 10 (item 2)', st => { s.D('SW1').cfg.daiRate = '10'; });
s.hand('SW1: Auto-recover after (s) = 120 (item 2; the paste did not catch "recovers by itself after 120 seconds")', st => { s.D('SW1').cfg.errSec = '120'; });

s.save(__dirname);
