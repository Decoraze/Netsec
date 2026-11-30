// Solves scenarios/smoke-base-relay in the HTML builder, from the "Question" part of its paper.md only.
const { session } = require('../../builder/builder-lib.js');
const s = session('smoke-base-relay', null);   // no Appendix A, no ISP in this paper

// Topology: devices and cables (port names from the paper's topology list)
s.device('router', 'R1'); s.device('l3sw', 'DSW1'); s.device('l2sw', 'SW1'); s.device('pc', 'PC-A'); s.device('pc', 'PC-B');
s.cable('R1', 'G0/0/1', 'DSW1', 'G1/0/1');
s.cable('DSW1', 'G1/0/24', 'SW1', 'G1/0/24');
s.cable('PC-A', null, 'SW1', 'G1/0/5');
s.cable('PC-B', null, 'SW1', 'G1/0/18');

// Access port ranges on SW1
s.range('SW1', 'G1/0/1-10', 10);
s.range('SW1', 'G1/0/11-23', 20);

// The question text, pasted as it is
s.question(`Question 1 (base network only, no security part).

Set up the network topology as described, where router R1 is to function as a DHCP server, switch DSW1 as a
distribution switch and switch SW1 as an access switch.

Topology:

- R1 G0/0/1 connects to DSW1 G1/0/1. DSW1 G1/0/1 is a routed port.
- DSW1 G1/0/24 connects to SW1 G1/0/24. This link is a trunk.
- SW1 any port G1/0/1 - 10: VLAN 10 (name: Student). PC-A is on SW1 G1/0/5.
- SW1 any port G1/0/11 - 23: VLAN 20 (name: Faculty). PC-B is on SW1 G1/0/18.

Addressing table:

| Device | Interface | IP Address     | Subnet Mask | Default Gateway | DNS     |
|--------|-----------|----------------|-------------|-----------------|---------|
| R1     | G0/0/1    | 10.1.3.1       | /30         | -               | -       |
| DSW1   | G1/0/1    | 10.1.3.2       | /30         | -               | -       |
| DSW1   | VLAN 10   | 192.168.10.254 | /24         | -               | -       |
| DSW1   | VLAN 20   | 192.168.20.1   | /24         | -               | -       |
| PC-A   | NIC       | DHCP           | /24         | 192.168.10.254  | 8.8.8.8 |
| PC-B   | NIC       | DHCP           | /24         | 192.168.20.1    | 8.8.8.8 |

Requirements:

1. Configure router R1 and switches DSW1 and SW1 with reference to the addressing table. DSW1 is the default
   gateway for VLAN 10 and VLAN 20.
2. R1 is the only DHCP server. It serves both VLANs. It must not lease out 192.168.10.250 to 192.168.10.254 in
   VLAN 10, and must not lease out 192.168.20.1 to 192.168.20.10 in VLAN 20.
3. Use static routing only: on DSW1 a default route towards R1, on R1 one route to each VLAN network.
4. Any PC connected to any port G1/0/1 - 23 on SW1 is able to obtain a suitable IP address from the DHCP server.
   PC-A and PC-B are able to ping each other and to ping R1 G0/0/1.

When ready, inform the examiner for demo.`);

// The addressing table, pasted as printed
s.table(`| R1     | G0/0/1    | 10.1.3.1       | /30         | -               | -       |
| DSW1   | G1/0/1    | 10.1.3.2       | /30         | -               | -       |
| DSW1   | VLAN 10   | 192.168.10.254 | /24         | -               | -       |
| DSW1   | VLAN 20   | 192.168.20.1   | /24         | -               | -       |
| PC-A   | NIC       | DHCP           | /24         | 192.168.10.254  | 8.8.8.8 |
| PC-B   | NIC       | DHCP           | /24         | 192.168.20.1    | 8.8.8.8 |`);

// By hand: the two "DSW1 | VLAN n" rows came back BAD, so the student types them into the VLAN grid
s.vlan(10, { gw: '192.168.10.254', prefix: '24' });
s.vlan(20, { gw: '192.168.20.1', prefix: '24' });

s.save(__dirname);
