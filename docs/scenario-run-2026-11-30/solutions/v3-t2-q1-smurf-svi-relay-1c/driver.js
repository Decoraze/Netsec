// Solves scenarios/v3-t2-q1-smurf-svi-relay-1c in the HTML builder, from parts 1 to 4 of its paper.md only.
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-t2-q1-smurf-svi-relay-1c', '1C', 1);

// Part 2 and part 4: devices and cables
s.device('router', 'R2'); s.device('l3sw', 'DSW1'); s.device('l2sw', 'SW1');
s.device('pc', 'PC-A'); s.device('pc', 'PC-B'); s.device('isp', 'ISP1');
s.cable('R2', 'G0/0/0', 'ISP1', null);
s.cable('R2', 'G0/0/1', 'DSW1', 'G1/0/1');
s.cable('DSW1', 'G1/0/24', 'SW1', 'G1/0/24');
s.cable('SW1', 'G1/0/2', 'PC-A', null);
s.cable('SW1', 'G1/0/13', 'PC-B', null);

// Part 1 / part 4: access port ranges
s.range('SW1', 'G1/0/2-12', 10);
s.range('SW1', 'G1/0/13-23', 20);

// Part 1: the question text, pasted as it is
s.question(`Set up the network topology as shown in Figure Q1 where R2 is connected to ISP1. Configure R2, DSW1 and SW1
according to the partial addressing table in Table Q1 so that a PC connected to any port G1/0/2 - 12 (VLAN 10) or
G1/0/13 - 23 (VLAN 20) of SW1 obtains its IP address, default gateway and DNS server 8.8.8.8 by DHCP and is able
to access the Internet.

R2 is the DHCP server for both VLANs. DSW1 is the default gateway of both VLANs. The first ten IP addresses of
each VLAN are reserved and are not handed out. Users of both VLANs share the IP address of R2 G0/0/0 when they
access the Internet.

Refer to Appendix A at the end of the paper for the interface IP address of R2 G0/0/0 connecting to ISP1 for your
network rack and for the public IP address block allocated for your network rack.

In addition, configure security to defend against:

1. On DSW1: users on VLAN 10 from conducting Smurf (amplification and reflection) attack by sending packets with
   a spoofed source IP address. The filter for this has the number 102. Only VLAN 10 is protected in this way;
   VLAN 20 stays as it is. DSW1 writes a log message for every packet it drops for this reason.
2. Your network being used as the amplifier of a Smurf attack: a ping sent from another network to the broadcast
   address of VLAN 10 or VLAN 20 is not delivered to the hosts of that VLAN.
3. On R2: external attackers from sending packets into your network with a source IP address that is clearly
   spoofed: a special-use address (0.0.0.0, 127.0.0.0/8, 192.0.2.0/24, 224.0.0.0 and above), a private address
   (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16) or an address of your own public IP address block. The filter for
   this has the number 110. All other traffic from the Internet still passes, and R2 is still able to ping the
   ISP router.

When ready, inform the examiner for demo.`);

// Part 3: Table Q1, pasted as printed
s.table(`| R2 | G0/0/0 | Refer to Appendix A | Refer to Appendix A | - | - |
| R2 | G0/0/1 | 192.168.0.1 | 255.255.255.252 | - | - |
| DSW1 | G1/0/1 | Suitable IP | 255.255.255.252 | - | - |
| DSW1 | VLAN 10 | 192.168.10.126 | 255.255.255.128 | - | - |
| DSW1 | VLAN 20 | 192.168.20.1 | 255.255.255.0 | - | - |
| PC-A | NIC | DHCP | DHCP | DHCP | DHCP |
| PC-B | NIC | DHCP | DHCP | DHCP | DHCP |`);

// By hand: the two VLAN rows the table box did not read (BAD), typed in the addressing grid, with the DNS server
// the paper hands out by DHCP (8.8.8.8)
s.vlan(10, { gw: '192.168.10.126', prefix: '25', dns: '8.8.8.8' });
s.vlan(20, { gw: '192.168.20.1', prefix: '24', dns: '8.8.8.8' });
s.hand('R2: tick "DHCP server for the PC VLANs" (the paper: R2 is the DHCP server for both VLANs)', st => { s.D('R2').cfg.dhcpServer = true; });
s.hand('R2: tick "PAT on the ISP interface address" (the paper: users share the address of R2 G0/0/0)', st => { s.D('R2').cfg.patIf = true; });
s.hand('R2: tick "Spoofed source addresses arriving from the Internet" (defence 3)', st => { s.D('R2').cfg.bogonIn = true; });
// Defence 1: DSW1 has no anti-spoofing tick (ANTI-SPOOF is a router tick), so filter 102 is typed in DSW1's
// Custom ACLs panel: only VLAN 10's own subnet may enter Vlan10, the rest is dropped and logged. DHCP requests
// (source 0.0.0.0) are permitted first so VLAN 10 still gets addresses.
s.hand('DSW1: Custom ACL "102", extended, applied to Vlan10 in (defence 1)', st => {
  s.D('DSW1').cfg.acls.push({ name: '102', kind: 'extended', port: 'Vlan10', dir: 'in', rules:
`permit udp any eq bootpc any eq bootps
permit ip 192.168.10.0/25 any
deny ip any any log` }); });

s.save(__dirname);
