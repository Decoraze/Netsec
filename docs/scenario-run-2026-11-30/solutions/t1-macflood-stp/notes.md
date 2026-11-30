# t1-macflood-stp notes (builder run)

Rack: none (session null). SW2 is drawn as an L2 switch (no factory-default type). The SW1 G1/0/12 - SW2 G1/0/24 cable is set
to access (the figure gives VLAN 10; the builder would guess trunk). G1/0/12 is its own range (VLAN 10) because its defence
differs from G1/0/2-11.

## By-hand steps (6)
1. SW2: deleted the two ranges the question paste added (it put "G1/0/2-11 VLAN 10" and "G1/0/13-24 VLAN 20" on SW2, the last
   switch named before them).
2. SW1 G1/0/13-24: untick MAC flooding and BPDU guard (the paste ticked both on every SW1 range).
3. SW1 G1/0/12: untick BPDU guard (item 2 is G1/0/2-11 only).
4. SW1 G1/0/12: untick MAC flooding (see GAP: max 4 / restrict cannot be set per range; the switch-wide max 1 / shutdown
   would shut the port SW2 is on).
5. SW1 switch-wide port security: maximum 1, violation shutdown (item 1).
6. SW1 auto-recover = 60 s: "recover automatically after 60 seconds" was not picked up by the paste.

## BAD table rows
none

## Warnings (final run: 0)
First run: "PC-C is plugged into SW2 G1/0/1, which is in no port range" (a side effect of the misplaced ranges; gone after step 1).

## Gaps
- GAP: port-security maximum and violation mode are switch-wide; G1/0/12 "up to 4 MACs, restrict (drop and log, never
  shut)" cannot be set next to G1/0/2-11 "1 MAC, shutdown". G1/0/12 gets no port security.
- GAP: DHCP exclusions: only the gateway .254 is excluded; ".250 to .254 must not be given out" has no setting.
- GAP: no device type for a factory-default switch that must not be configured; the builder prints a SW2 block.

## At a glance
- SW2 block printed (hostname, access ports in VLAN 1, portfast) though the paper says "do not configure SW2".
- SW1 G1/0/12 appears in two interface blocks (one from the access cable, one from its range); same VLAN, the second adds portfast.
- `spanning-tree mode rapid-pvst` added on SW1 with BPDU guard (builder's own line).
