# a-q1: FAIL (2 TOOL-BUGs in the paste boxes; the config printed AFTER the hand repairs is correct)

Counts: TOOL-BUG 2 | HAND 1 | PAPER 2 | FLUFF 3

## TOOL-BUG

1. Rule 5 placement / rule 9-like (question detect). HIGH. Verified by re-running the driver without the
   by-hand delete (scratchpad/grader-a/aq1raw).
   Pasting the question ticks `DSW2: ports G1/0/2-11 = VLAN 10 | DSW2: ports G1/0/13-23 = VLAN 20`: the sentence
   "...DSW1 or DSW2 is down, any PC ... any port G1/0/2 - 11 (VLAN 10) or any port G1/0/13 - 23 (VLAN 20) on
   access switch SW1" is tied to the switch named BEFORE the ranges, not to SW1 named after them.
   Left as it is, the tool prints on DSW2 `interface range GigabitEthernet1/0/13 - 23 / switchport mode access /
   switchport access vlan 20` (the transit port G1/0/13 is no longer a routed port, no 192.168.30.83, no
   `standby 1`), DSW2 Vlan20 loses its `ip helper-address`, R1 G0/0/1 becomes `192.168.30.81 255.255.255.0`, R1's
   routes point at 192.168.20.3/.4. The only warning is the unrelated-looking
   `R1 G0/0/1: 192.168.30.81 is outside 192.168.20.0/24`. Redundancy and DHCP are broken on the rack.
   The student only sees it as two items in the long "Builder ticked" line.
   Smallest fix: in detect, when a switch name follows the range ("on access switch SW1" / "on SW1") use that one;
   never add an access range to an L3 switch on a port that is already cabled as a routed link, and warn.
2. Rule 7 values (table paste). MED. Verified (scratchpad/grader-a/aq1novlan).
   Row `| PC-A | NIC | DHCP | /24 | 192.168.10.1 in VLAN 10, 192.168.20.1 in VLAN 20 | 8.8.8.8 |` is reported
   "TABLE ok" but the second address in the gateway cell is taken as VLAN 10's DNS: R1 prints
   `dns-server 192.168.20.1` in VLAN10-POOL. Nothing warns about the DNS. (VLAN 20 getting no subnet IS warned:
   "No subnet yet for VLAN 20".) PCs would get a dead DNS server; hurts "surf the Internet" in Question 3.
   Note: the two-gateway cell is the scenario writer's rendering of the photo; the real cell may differ.
   Smallest fix: a gateway cell with two addresses = one gateway per VLAN ("in VLAN n"), DNS only from the DNS
   column; otherwise mark the row BAD.

## HAND
- VLAN 10 and VLAN 20 grid (gw .1, /24, DNS 8.8.8.8, DHCP): needed because of bug 2. Easy. LOW once known.

## PAPER
- Transit shared address: decided 192.168.30.85, group 30; the tool prints `standby 1 ip 192.168.30.86` on both
  G1/0/13 and R1's routes to `192.168.30.86` (no field to change it). Consistent on all three devices, .84 stays
  free, DSW1 active. Another valid choice; the paper itself gives none of these numbers. LOW.
- Pool exclusion: decided .1 - .10, printed `ip dhcp excluded-address 192.168.10.1 192.168.10.3` (same VLAN 20).
  .1-.3 are the only used addresses; .1-.10 is the guide's own number. LOW. (Type the wider range if wanted.)

## FLUFF (LOW)
- SW2 gets a block (`hostname SW2`, G1/0/1, 12-13 `switchport mode access / access vlan 1 / no shutdown`); the
  plan says no command on SW2. Harmless; `no shutdown` even helps on a used rack.
- `spanning-tree mode rapid-pvst` on three switches and `spanning-tree vlan 10,20 root primary/secondary` on
  DSW1/DSW2: "choosing the STP root" is under Not asked. Sensible next to HSRP, unlikely to cost marks.
  (`spanning-tree portfast`, `switchport trunk allowed vlan 10,20`: RACK-FACTS, not findings.)
- Proof row `show ip dhcp snooping => snooping on VLAN 10`: the switch will show VLANs 10,20 (20 is there for
  ARP inspection). Wording only.

## Checked and correct (after the hand repairs)
SW1: snooping global + `vlan 10,20`, `no ip dhcp snooping information option` (one Option 82 fix, on SW1 only),
`ip arp inspection vlan 20` only, both kinds of trust on G1/0/1 and G1/0/24, `limit rate 10` on G1/0/2 - 11 only,
G1/0/12 untouched. DSW1/DSW2: `ip routing`, `no switchport` before the address, relay to 192.168.30.81 on all four
SVIs, HSRP .1 in both VLANs with DSW1 active, trunks on both ends incl. DSW1-DSW2, no default route, no snooping.
R1: pools use the shared .1, routes to the shared transit address. No collision in 192.168.30.80/29.

## Hand steps the student must repeat
1. After pasting the question: delete the two ranges the paste put on DSW2.
2. VLAN grid: VLAN 10 gw 192.168.10.1 /24 DNS 8.8.8.8 DHCP; VLAN 20 gw 192.168.20.1 /24 DNS 8.8.8.8 DHCP.
