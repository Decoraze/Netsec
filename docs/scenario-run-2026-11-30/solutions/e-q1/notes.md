# e-q1 notes (builder run)

Rack: none (session null; "Rack 7E" is printed but Question 1 uses no ISP).

## By-hand steps (0)
none: DSW1 G1/0/1 came out 10.1.3.1/29, VLAN 10 192.168.10.192/26 gw .254, VLAN 20 static from PC-B's row, as decided.

## BAD table rows
none

## Warnings
none

## Gaps
none found

## At a glance
- SW1 creates VLAN 20 as well as VLAN 10 (it is on SW1's trunk list); harmless.
- Pool excludes only 192.168.10.254 (the gateway), DNS 8.8.8.8; no VLAN 20 pool (PC-B fixed). Matches the decided plan.
