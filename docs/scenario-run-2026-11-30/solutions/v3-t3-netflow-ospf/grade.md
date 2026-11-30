# v3-t3-netflow-ospf: grade

**FAIL** (1 HIGH hand item). TOOL-BUG 0 | HAND 9 | PAPER 0 | FLUFF 0

The base network (OSPF on three devices, relays towards R1's own-link addresses, pools, ACL `PCC-GUARD` in on DSW2 G1/0/1 with `permit ip any any` last so OSPF and DHCP answers pass) is correct. The NetFlow block is the lab's single record / exporter / monitor with fixed names; the paper wants three monitors, two records, a source and a timeout. In practice the student rewrites the NetFlow part by hand: about 30 lines, 4 to 5 minutes.

## Findings

| # | Rule | Device | Line | Why | Class | Impact |
|---|---|---|---|---|---|---|
| 1 | 2 missing + 4 interaction | R1 (with DSW2) | missing under the exporter: `source GigabitEthernet0/0/0` | Verified. Without it the exports leave by G0/0/1 with source 10.8.2.1. The DSW2 list (written to the paper) permits only `udp host 10.8.1.1 host 192.168.20.50 eq 2055`, so every export hits `deny ip any host 192.168.20.50`. Check 6 fails and nothing else shows it. The tool has no source setting and does not compare its own NetFlow flow with the custom ACL: zero warnings. One line to type, but easy to forget. | HAND, 1 line, 10 s | HIGH |
| 2 | 7 values | R1 | `flow record NF-RECORD`, `flow exporter NF-EXPORTER`, `flow monitor NF-MONITOR` | Paper: REC-IN, EXP-PCC, MON-IN. Names are fixed in the tool. | HAND, rename in a text editor, 30 s | MED |
| 3 | 2 missing | R1 | missing: `cache timeout active 30` under each monitor | No setting. Without it the first export comes after the default 30 minutes, so check 6 ("after about 60 seconds") fails. | HAND, 1 line per monitor, 15 s | MED (HIGH for the demo) |
| 4 | 5 placement | R1 | `ip flow monitor NF-MONITOR output` on G0/0/0 | "Both directions" reuses the input record. Paper: own record REC-OUT (description "Outbound traffic", destination address and destination port, two counters) in monitor MON-OUT. | HAND, 11 lines, 90 s | MED |
| 5 | 2 missing | R1 | missing: monitor MON-CLASSIC with `record netflow ipv4 original-input` on G0/0/1 input | One monitored interface only; no predefined record. | HAND, 6 lines, 45 s | MED |
| 6 | 5 placement (caught by hand) | DSW1 | question paste ticked "DSW1: ports G1/0/2-12 = VLAN 20" | Two ranges on the same DSW1 ports; remove the VLAN 20 one. | HAND, 1 click | MED |
| 7 | - | DSW1, DSW2 | TABLE BAD on the two `VLAN n` rows | Gateways typed in the grid. | HAND, 20 s | LOW |
| 8 | 7 values | DSW1, DSW2 | `name VLAN10`, `name VLAN20` | Paper: SITE-A, SITE-B. | HAND, 10 s | LOW |
| 9 | 7 values | R1 | `ip dhcp excluded-address 192.168.20.1` + `192.168.20.50` | Part 3 decided .1 to .10 and .1 to .50 (so check 1 expects PC-B at .51 or higher; with the tool's lines PC-B gets .2). Type `ip dhcp excluded-address 192.168.20.1 192.168.20.50` if the demo is read literally. | HAND, 15 s | LOW |

Syntax checked against `netflow-lab.txt` / `Lab3.5Ex`: record, exporter (`export-protocol netflow-v9`, `transport udp 2055`) and monitor lines are the lab's forms. `passive-interface Vlan10/20` and no passive on R1 are fine (Neutral).

## HAND STEPS the student must repeat
1. Remove the VLAN 20 range from DSW1; type both gateways in the grid.
2. Tick "Routing by OSPF area 0"; PC-C role NetFlow collector.
3. R1 NetFlow: on, G0/0/0, UDP 2055, v9, match ToS, match input interface.
4. DSW2 Custom ACL PCC-GUARD on G1/0/1 in.
5. Replace the printed NetFlow block on R1 with this (the part the tool cannot do):
```
flow record REC-IN            (the seven match lines and two collect lines as printed)
flow record REC-OUT
 description Outbound traffic
 match ipv4 destination address
 match transport destination-port
 collect counter bytes
 collect counter packets
flow exporter EXP-PCC
 destination 192.168.20.50
 source GigabitEthernet0/0/0
 transport udp 2055
 export-protocol netflow-v9
flow monitor MON-IN
 record REC-IN
 exporter EXP-PCC
 cache timeout active 30
flow monitor MON-OUT
 record REC-OUT
 exporter EXP-PCC
 cache timeout active 30
flow monitor MON-CLASSIC
 record netflow ipv4 original-input
 exporter EXP-PCC
 cache timeout active 30
interface GigabitEthernet0/0/0
 ip flow monitor MON-IN input
 ip flow monitor MON-OUT output
interface GigabitEthernet0/0/1
 ip flow monitor MON-CLASSIC input
```
6. VLAN names; exclusion ranges.
