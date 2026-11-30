# c-q1 grade

**PASS** | TOOL-BUG 0 | HAND 1 | PAPER 2 | FLUFF 0  (one unverified rack risk, see the end)

All asked items are printed: SW1 snooping on + `vlan 10,20`, rate limit 10 on G1/0/1-23, trust only on G1/0/24, one
Option 82 fix (`no ip dhcp snooping information option`, an accepted form per RACK-FACTS), `ip verify source mac-check`
with `switchport port-security` on the same ports (Lab 1.7 Notes syntax confirmed), recovery for both shut causes
(`psecure-violation`, `dhcp-rate-limit`) with interval 30. No ARP inspection, no sticky, nothing on the trunk, nothing on
DSW1. Base network: routed port + `ip routing`, both SVIs with helper 192.168.30.2, both routes back on R1, R1 .2/30.

## Findings

| # | Rule | Device | Line | Why | Class | Impact |
|---|---|---|---|---|---|---|
| 1 | 6 scope | SW1 | ` spanning-tree portfast` on both access ranges | Paper lists PortFast as not asked; RACK-FACTS calls it normal tool output. | PAPER | LOW |
| 2 | 7 values | R1 | `ip dhcp excluded-address 192.168.10.1` / `...20.1` | "Asked" says .1 to .10; the paper text itself gives no exclusion (the scenario says it is the guide's own choice). Gateway is excluded, so nothing breaks. The tool has no exclusion-range box. | PAPER | LOW |

Builder's notes verified: the S3 row is indeed reported as "R1 G1/0/1 ... NOT USED" (S3 is read as a port word, not as
an unknown device). The message is misleading but the row is flagged BAD and three Checks warnings appear until fixed.

## HAND STEPS the student must repeat

1. (HAND, MED if missed, easy) Grid: DSW1 G1/0/1 = 192.168.30.1/30, because the table's device name (S3) is not the canvas
   name (DSW1). R1's "Suitable IP" .2 then fills by itself. Easier: name the canvas devices as the paper does.

## Unverified rack risk (not counted, please test once on the rack)

`ip verify source mac-check` + port security together with `no ip dhcp snooping information option`: Cisco's IP Source
Guard guideline (from memory, not from a lab sheet, so not evidence under lab-errata rules) says that with the IP+MAC
filter the switch should keep Option 82 on, because the host MAC is not learnt by port security until the lease and
snooping uses Option 82 to find the client port for the reply. RACK-FACTS proves the `no ... information option` fix
only with snooping alone, not with mac-check. If a PC gets no lease in this combination, use the lab's other fix
instead: keep Option 82 on SW1 and put `ip dhcp relay information trusted` on DSW1 Vlan10 and Vlan20.
