# t1-macflood-stp grade

**FAIL** (HIGH HAND items) | TOOL-BUG 0 | HAND 5 | PAPER 1 | FLUFF 2

The printed config is right for what it covers: G1/0/2-11 port security (max 1, shutdown, dynamic), per-port
`spanning-tree bpduguard enable` on G1/0/2-11 only, recovery for `psecure-violation` and `bpduguard` with interval 60
(cause name per lab-errata), nothing on the trunk, G1/0/12 an access port in VLAN 10, base network complete. But three
asked items are not printed at all and the question paste needed four corrections.

Builder's notes verified in engine.js: port-security maximum / violation are switch-wide (`cfg.psMax`, `cfg.psViol`,
line 88; `rangeDef` line 86 has only on/off ticks), so two different values on one switch are impossible; exclusions
cover only addresses in use (line 600), no range box; no "do not configure" switch type; the recovery regex (line 1090)
needs "recover after N" and misses "recover automatically after N".

## Findings

| # | Rule | Device | Line | Why | Class | Impact |
|---|---|---|---|---|---|---|
| 1 | 2 missing | SW1 | missing: on `interface GigabitEthernet1/0/12`: `switchport port-security`, `switchport port-security maximum 4`, `switchport port-security violation restrict` | Asked item 1, second half. The tool cannot give one range its own maximum and mode, so the port got no port security. | HAND | HIGH (defence missing) |
| 2 | 2 missing / 7 values | R1 | missing: `ip dhcp excluded-address 192.168.10.250 192.168.10.254` and `ip dhcp excluded-address 192.168.20.250 192.168.20.254` (printed: only `.254`) | "Addresses .250 to .254 ... must not be given out". No setting for an exclusion range. | HAND | MED |
| 3 | 6 scope | SW2 | the whole `===== SW2` block (hostname, access VLAN 1, portfast) | "Do not configure SW2." No factory-default switch type, so a block is printed. Do not paste it. | HAND | MED if pasted, trivial to skip |
| 4 | 6 scope | SW1 | ` spanning-tree portfast` on G1/0/2-11 (with the per-port BPDU guard form) and on G1/0/13-24 | Paper lists it as not asked; RACK-FACTS calls portfast on access ranges normal. | PAPER | LOW |
| 5 | 5 placement | SW1 | second `interface GigabitEthernet1/0/12` block with ` spanning-tree portfast` | The port faces a switch (the tool drew that cable itself) and still gets PortFast from its range; the port is also printed twice. No BPDU guard there and no loop on a single link, so it does no harm, but the paper names G1/0/12 as a port that must not get PortFast. Delete that line if in doubt. | FLUFF | LOW |
| 6 | 6 scope | SW1 | `spanning-tree mode rapid-pvst` | Builder's own line when BPDU guard is ticked; it is the IOS-XE default. | FLUFF | LOW |

## HAND STEPS the student must repeat

1. (HIGH, type by hand, 4 lines) After pasting SW1: `interface g1/0/12`, `switchport port-security`,
   `switchport port-security maximum 4`, `switchport port-security violation restrict`.
2. (HIGH if missed) Untick what the paste over-ticked: BPDU guard and MAC flooding on G1/0/12 (BPDU guard there shuts the
   meeting-room switch at SW2's first BPDU; max 1 / shutdown there shuts it when the second PC talks), and both defences
   on G1/0/13-24 (VLAN 20 is out of scope). The tick log names only "SW1 / VLAN 10", so G1/0/12 and G1/0/2-11 look the
   same: open each range and check.
3. (MED) Delete the two ranges the paste put on SW2 (G1/0/2-11, G1/0/13-24 belong to SW1) and do not paste the SW2 block.
4. (MED) SW1 switch-wide: maximum 1, violation shutdown; "Auto-recover after (s)" = 60 (the paste missed
   "recover automatically after 60 seconds"; without it no errdisable recovery line is printed).
5. (MED, type by hand) On R1 the two exclusion ranges .250-.254 (finding 2).
