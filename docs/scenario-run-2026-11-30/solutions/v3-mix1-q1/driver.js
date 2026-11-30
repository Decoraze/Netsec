// Solves scenarios/v3-mix1-q1 in the HTML builder, from parts 1 to 4 of its paper.md only.
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-mix1-q1', null);           // Question 1 has no ISP and no Appendix A

// Part 2 and part 4: devices and cables
s.device('router', 'R1'); s.device('l3sw', 'DSW1'); s.device('l3sw', 'DSW2'); s.device('l2sw', 'SW1');
s.device('pc', 'PC-A'); s.device('pc', 'PC-B');
s.cable('R1', 'G0/0/0', 'DSW1', 'G1/0/1');
s.cable('R1', 'G0/0/1', 'DSW2', 'G1/0/1');
s.cable('DSW1', 'G1/0/23', 'DSW2', 'G1/0/23');
s.cable('DSW1', 'G1/0/24', 'SW1', 'G1/0/23');
s.cable('DSW2', 'G1/0/24', 'SW1', 'G1/0/24');
s.cable('SW1', 'G1/0/2', 'PC-A', null);
s.cable('SW1', 'G1/0/15', 'PC-B', null);

// Part 1 / part 4: access port ranges on SW1
s.range('SW1', 'G1/0/1-10', 10);
s.range('SW1', 'G1/0/11-20', 20);

// Part 1: the question text, pasted as it is
s.question(`Rack 1C

Question 1

Set up the network topology as shown in Figure Q1 where R1 is to function as DHCP server, DSW1 and DSW2 are
distribution switches with redundancy so that even when one distribution switch DSW1 or DSW2 is down, any PC
connected to any port G1/0/1 - 10 (VLAN 10) or any port G1/0/11 - 20 (VLAN 20) on access switch SW1 is able to
obtain a suitable IP address from the DHCP server at R1 and to ping the PCs in the other VLAN. DSW1 is the
active gateway of both VLANs whenever it is working. Use static routes only.

PC-B is a host with a fixed IP address. It is always connected to SW1 G1/0/15 and must keep working. In VLAN 20
the addresses 192.168.20.1 to 192.168.20.50 are kept for hosts with fixed addresses: R1 must not hand them out.

The partial addressing table is shown in Table Q1.

In addition, configure security on SW1 to defend against internal attackers from conducting:

1. DHCP starvation attack, in VLAN 10 only. A port on which the attack is detected should be shut down, but
   should recover automatically after 60 seconds.
2. IP and MAC address spoofing attack, in VLAN 20 only. The packets of the attacker are to be dropped and
   reported with a log message, but the port must stay up.

When ready, inform the examiner for demo.`);

// Part 3: Table Q1, pasted as printed
s.table(`| R1 | G0/0/0 | 10.0.1.1 | 255.255.255.252 | - | - |
| R1 | G0/0/1 | 10.0.2.1 | 255.255.255.252 | - | - |
| DSW1 | G1/0/1 | Suitable IP | 255.255.255.252 | - | - |
| DSW2 | G1/0/1 | Suitable IP | 255.255.255.252 | - | - |
| PC-A | NIC | DHCP | 255.255.255.0 | 192.168.10.254 | 8.8.8.8 |
| PC-B | NIC | 192.168.20.50 | 255.255.255.0 | 192.168.20.254 | 8.8.8.8 |`);

// By hand: what the two paste boxes did not set (or set wrongly)
s.hand('DSW2: delete the port ranges G1/0/1-10 (VLAN 10) and G1/0/11-20 (VLAN 20) that the question paste added there (the paper puts them on SW1)', st => {
  s.D('DSW2').cfg.ranges = []; });
s.vlan(20, { mode: 'dhcp' });  // the PC-B row made VLAN 20 static; part 1: any PC on G1/0/11-20 gets an address from R1
s.hand('SW1: "Auto-recover after (s)" = 60 (part 1, attack 1: "recover automatically after 60 seconds")', st => { s.D('SW1').cfg.errSec = '60'; });
s.hand('SW1: "DHCP rate limit" = 3 (part 3: more than 3 DHCP packets per second)', st => { s.D('SW1').cfg.starvRate = '3'; });
s.hand('SW1: port-security "Violation" = restrict (part 1, attack 2: drop and log, the port stays up)', st => { s.D('SW1').cfg.psViol = 'restrict'; });
s.hand('SW1: "Hosts with a static IP" add PC-B 192.168.20.50, MAC 3C52.82AA.2050, VLAN 20, port G1/0/15 (part 3; PC-B must keep working)', st => {
  s.D('SW1').cfg.staticHosts.push({ ip: '192.168.20.50', mac: '3C52.82AA.2050', vlan: '20', port: 'G1/0/15' }); });

s.save(__dirname);
