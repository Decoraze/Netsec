# v3-t3-netflow-ospf: builder notes

Rack: `null` (no ISP). Devices 3 configured (R1, DSW1, DSW2) + PC-A, PC-B, PC-C.

## By-hand steps (7 logged: 5 `s.hand` + 2 `s.vlan`)
- DSW1: removed the range "G1/0/2-12 = VLAN 20" that the question paste added. It read "ports G1/0/2 - 12 of DSW1) and DSW2 is the gateway of VLAN 20" as one range on DSW1. The table rows were not affected, so the table was not applied again.
- Grid VLAN 10 and VLAN 20: typed the gateway and /24 (table rows BAD).
- Ticked "Routing by OSPF area 0" (part 1).
- PC-C: ticked the NetFlow collector role.
- R1 NetFlow: on G0/0/0, UDP 2055, v9, also match ToS, also match input interface (requirement 1), both directions (requirement 2, the closest the page offers).
- DSW2 Custom ACL PCC-GUARD on G1/0/1 in: permit UDP 10.8.1.1 to PC-C port 2055, deny anything else to PC-C, permit the rest (requirement 4).

## BAD table rows
- `DSW1 | VLAN 10 | ...` and `DSW2 | VLAN 20 | ...` give "no interface name found in this line".

## Warnings (final run)
- none

## GAPs
- GAP: the names are fixed (NF-RECORD / NF-EXPORTER / NF-MONITOR). The paper names the exporter EXP-PCC, the monitors MON-IN, MON-OUT and MON-CLASSIC, and the records REC-IN and REC-OUT.
- GAP: no exporter `source GigabitEthernet0/0/0`.
- GAP: no monitor `cache timeout active 30`.
- GAP: only one record. MON-OUT on G0/0/0 output needs its own record REC-OUT (destination address and port only, description "Outbound traffic"). "Both directions" applies the input record to output instead.
- GAP: only one monitored interface. MON-CLASSIC on G0/0/1 input with the predefined `netflow ipv4 original-input` record is missing.
- GAP (small): no pool exclusion range. Part 3 decided .1 to .10 and .1 to .50; the tool excludes the gateways and 192.168.20.50.

## At a glance
- The exports will be dropped. Without the exporter source line, R1 sends them from 10.8.2.1 (out G0/0/1), but the DSW2 ACL (written to the paper's 10.8.1.1 source) permits only 10.8.1.1. The tool does not check its own NetFlow flow against a custom ACL and gives no warning.
- The question paste added a VLAN 20 range on DSW1 over the same ports as VLAN 10.
