// Solves scenarios/v3-t2-q1-objgroup-r1-out in the HTML builder, from parts 1 to 4 of its paper.md only.
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-t2-q1-objgroup-r1-out', null);   // no ISP, no Appendix A

// Part 2 and part 4: devices and cables
s.device('router', 'R1'); s.device('l3sw', 'DSW1'); s.device('l2sw', 'SW1');
s.device('pc', 'PC-A'); s.device('pc', 'PC-B'); s.device('pc', 'PC-C'); s.device('server', 'Server');
s.cable('R1', 'G0/0/0', 'Server', null);
s.cable('R1', 'G0/0/1', 'DSW1', 'G1/0/24');
s.cable('DSW1', 'G1/0/1', 'SW1', 'G1/0/24');
s.cable('SW1', 'G1/0/1', 'PC-A', null);
s.cable('SW1', 'G1/0/9', 'PC-B', null);
s.cable('SW1', 'G1/0/10', 'PC-C', null);

// Part 1 / part 4: access port ranges
s.range('SW1', 'G1/0/1-8', 10);
s.range('SW1', 'G1/0/9-16', 20);

// Part 1: the question text, pasted as it is
s.question(`Set up the network topology as shown in Figure Q1. Configure R1, DSW1 and SW1 according to the partial addressing
table in Table Q1 so that a PC connected to any port G1/0/1 - 8 (VLAN 10, ENG) or G1/0/9 - 16 (VLAN 20, MKTG) of
SW1 obtains its IP address and default gateway from R1 by DHCP. In each VLAN the IP addresses .1 to .20 and the
default gateway are not handed out. PC-B, PC-C and the Server use the fixed IP addresses of Table Q1. DSW1 is the
default gateway of both VLANs. Use static routes; DSW1 uses a default route to R1.

Verify that every PC is able to ping the Server and to open its Web page before you continue.

Then configure one traffic filter on R1 for traffic leaving through G0/0/0 towards the server network. The
filter has the number 100 and is written with groups, so that it has one single rule line:

- group ENG: the whole network of VLAN 10;
- group MKTG: the two hosts PC-B and PC-C, and no other host of VLAN 20;
- group USERS: the groups ENG and MKTG (as members; their addresses are not typed again);
- group SERVICES: HTTP, HTTPS and FTP (all TCP).

USERS may use SERVICES towards any destination. Nothing else may leave through G0/0/0.

When ready, inform the examiner for demo.`);

// Part 3: Table Q1, pasted as printed
s.table(`| R1 | G0/0/0 | 10.0.100.1 | 255.255.255.0 | - | - |
| R1 | G0/0/1 | 10.0.255.1 | 255.255.255.252 | - | - |
| DSW1 | G1/0/24 | Suitable IP | 255.255.255.252 | - | - |
| DSW1 | VLAN 10 | 10.0.0.254 | 255.255.255.0 | - | - |
| DSW1 | VLAN 20 | 10.0.1.254 | 255.255.255.0 | - | - |
| PC-A | NIC | DHCP | DHCP | DHCP | - |
| PC-B | NIC | 10.0.1.1 | 255.255.255.0 | 10.0.1.254 | - |
| PC-C | NIC | 10.0.1.2 | 255.255.255.0 | 10.0.1.254 | - |
| Server | NIC | 10.0.100.10 | 255.255.255.0 | 10.0.100.1 | - |`);

// By hand: the two VLAN rows the table box did not read (BAD), typed in the addressing grid
s.vlan(10, { gw: '10.0.0.254', prefix: '24' });
s.vlan(20, { gw: '10.0.1.254', prefix: '24' });
// The paper: any PC on G1/0/9-16 gets DHCP; PC-B and PC-C are the only fixed ones (the table box made VLAN 20 static)
s.vlan(20, { mode: 'dhcp' });
s.hand('R1: tick "DHCP server for the PC VLANs" (the paper: PCs obtain their address from R1 by DHCP)', st => { s.D('R1').cfg.dhcpServer = true; });

// By hand: filter 100 in R1's Custom ACLs panel. The builder has no object groups, so the one grouped rule is
// typed as the flat rules it stands for (ENG = 10.0.0.0/24, MKTG = PC-B and PC-C, SERVICES = www, 443, ftp).
s.hand('R1: Custom ACL "100", extended, applied to G0/0/0 out (the groups written out as flat rules: the builder has no object groups)', st => {
  s.D('R1').cfg.acls.push({ name: '100', kind: 'extended', port: 'GigabitEthernet0/0/0', dir: 'out', rules:
`permit tcp 10.0.0.0/24 any www
permit tcp 10.0.0.0/24 any https
permit tcp 10.0.0.0/24 any ftp
permit tcp host 10.0.1.1 any www
permit tcp host 10.0.1.1 any https
permit tcp host 10.0.1.1 any ftp
permit tcp host 10.0.1.2 any www
permit tcp host 10.0.1.2 any https
permit tcp host 10.0.1.2 any ftp` }); });

s.save(__dirname);
