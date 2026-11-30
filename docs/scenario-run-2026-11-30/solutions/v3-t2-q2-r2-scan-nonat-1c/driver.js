// Solves scenarios/v3-t2-q2-r2-scan-nonat-1c in the HTML builder, from parts 1 to 4 of its paper.md only.
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-t2-q2-r2-scan-nonat-1c', '1C', 1);

// Part 2 and part 4: devices and cables (the outside PC is not part of the rack)
s.device('router', 'R2'); s.device('l3sw', 'DSW2'); s.device('pc', 'PC-A'); s.device('pc', 'PC-B'); s.device('isp', 'ISP1');
s.cable('R2', 'G0/0/0', 'ISP1', null);
s.cable('R2', 'G0/0/1', 'DSW2', 'G1/0/1');
s.cable('DSW2', 'G1/0/5', 'PC-A', null);
s.cable('DSW2', 'G1/0/15', 'PC-B', null);

// Part 1 / part 4: access port ranges
s.range('DSW2', 'G1/0/2-11', 10);
s.range('DSW2', 'G1/0/13-23', 20);

// Part 1: the question text, pasted as it is
s.question(`Set up the network topology as shown in Figure Q2 where R2 is connected to ISP1. Configure R2 and DSW2 according
to the partial addressing table in Table Q2, without the use of NAT, so that PC-A and PC-B are able to access the
Internet and external users are able to visit the Web server hosted at PC-B.

Refer to Appendix A at the end of the paper for the interface IP address of R2 G0/0/0 connecting to ISP1 for your
network rack. Similarly, refer to Appendix A for the public IP address block allocated for your network rack.

The public IP address block of your rack is split into two equal subnets. The lower subnet is VLAN 20 (DMZ) for
PC-B on any port G1/0/13 - 23 of DSW2. The upper subnet is VLAN 10 (USERS) for PC-A on any port G1/0/2 - 11 of
DSW2. DSW2 is the default gateway of both VLANs, at the first usable IP address of each subnet. PC-A and PC-B use
the last usable IP address of their subnet.

In addition, configure security on R2 G0/0/0 to defend against:

1. external attackers from conducting ping sweeping and port scanning attacks on your public IP address block.
   The filter for this is named INTERNET-IN. With it in place:
   - external users are still able to open the Web page (HTTP) at PC-B;
   - PC-A and PC-B are still able to open web sites on the Internet by name (DNS server 8.8.8.8) and to ping
     hosts on the Internet;
   - R2 is still able to ping the ISP router;
   - returning TCP traffic for VLAN 10 is let in by one line; returning TCP traffic for PC-B is let in by its
     TCP flags, one line each for ACK, RST, SYN together with ACK, and FIN, so that the examiner can read the
     counts of these lines;
   - the examiner can read on R2 how many packets the filter dropped;
   - R2 does not tell a scanner that a packet was dropped.
2. internal users from sending spoof IP addresses out to the Internet. The filter for this has the number 121.
   Only packets from your own public IP address block may leave; R2 writes a log message for every packet it
   drops for this reason.

When ready, inform the examiner for demo.`);

// Part 3: Table Q2, pasted as printed
s.table(`| R2 | G0/0/0 | Refer to Appendix A | Refer to Appendix A | - | - |
| R2 | G0/0/1 | 192.168.99.1 | 255.255.255.252 | - | - |
| DSW2 | G1/0/1 | Suitable IP | 255.255.255.252 | - | - |
| DSW2 | VLAN 20 | First usable IP of the lower subnet | Suitable Mask | - | - |
| DSW2 | VLAN 10 | First usable IP of the upper subnet | Suitable Mask | - | - |
| PC-B | NIC | Last usable IP of the lower subnet | Suitable Mask | DSW2 VLAN 20 | 8.8.8.8 |
| PC-A | NIC | Last usable IP of the upper subnet | Suitable Mask | DSW2 VLAN 10 | 8.8.8.8 |`);

// By hand: the four rows the table box did not read (BAD), worked out from the public block 203.149.210.24/29
// (Appendix A, rack 1C) split into two /30: lower .24/30 = VLAN 20, upper .28/30 = VLAN 10
s.vlan(20, { gw: '203.149.210.25', prefix: '30', dns: '8.8.8.8' });
s.vlan(10, { gw: '203.149.210.29', prefix: '30', dns: '8.8.8.8' });
s.address('PC-B', null, '203.149.210.26', 30);
s.address('PC-A', null, '203.149.210.30', 30);
// After the run: "No DHCP server for VLAN 10, VLAN 20". The paper gives both PCs fixed addresses and asks no DHCP,
// so both VLANs are set to static in the grid.
s.vlan(10, { mode: 'static' });
s.vlan(20, { mode: 'static' });

s.save(__dirname);
