# b-q1: PASS

Counts: TOOL-BUG 0 | HAND 0 | PAPER 1 | FLUFF 2

No by-hand step was needed; the question paste put the range on SW1 only (the a-q1 mis-attribution does not
happen with this wording) and the continuation table row (empty Device cell) was read as R1 G0/0/1.

## PAPER
- LOW. R1 `ip dhcp excluded-address 192.168.10.1 192.168.10.3`; the plan says .1 - .10. .1-.3 are the used
  addresses; .10 is the guide's own number, not the paper's. Type the wider range by hand if wanted.

## FLUFF (LOW)
- DSW1 `ip route 10.1.2.0 255.255.255.248 192.168.10.3` + `... 10.1.1.1`; DSW2 `ip route 10.1.1.0
  255.255.255.248 192.168.10.2` + `... 10.1.2.1`: routes to R1's other link, not asked, not needed (each relay
  target is connected). Harmless; they are what makes the tool's own failover ping to R1 work.
- `spanning-tree mode rapid-pvst` and `spanning-tree vlan 10 root primary/secondary` (STP root is under Not
  asked; no loop exists here). (`spanning-tree portfast`, `switchport trunk allowed vlan 10`: RACK-FACTS.)

## Checked and correct
SW1: snooping global + VLAN 10, `no ip dhcp snooping information option` (one fix, on SW1), trust on G1/0/1 and
G1/0/24, `limit rate 10` on G1/0/2 - 23 only, no ARP inspection / port security. DSW1/DSW2: `ip routing`,
`no switchport` then 10.1.1.2/29 and 10.1.2.2/29, VLAN 10 on every trunk end (HSRP hellos pass through SW1),
HSRP .1 group 10 with DSW1 active, relay on BOTH SVIs each to R1's address on its own link (10.1.1.1 / 10.1.2.1),
no default route, no snooping. R1: both ports, pool gateway = shared .1, DNS 8.8.8.8, one route per link
(10.1.1.2 and 10.1.2.2). Either distribution switch can be cut off.

## Hand steps the student must repeat
None in the builder. PC-A: set to DHCP, on SW1 G1/0/2.
