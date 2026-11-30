# v3-mix1-q1: builder notes

Run: `node solutions/v3-mix1-q1/driver.js`. 4 device blocks (SW1, DSW1, DSW2, R1), 0 warnings after the hand steps. Rack: `null` (no ISP in this question).

## By-hand steps (6)
1. DSW2: deleted the port ranges G1/0/1-10 (VLAN 10) and G1/0/11-20 (VLAN 20). The question paste ticked "DSW2: ports ..." because it takes the last switch named before the range text ("DSW1 or DSW2 is down, any PC connected to any port G1/0/1 - 10"); "on access switch SW1" comes after. Without this fix, DSW2 G1/0/1 became a VLAN 10 access port and R1 G0/0/1 got /24 (warning "10.0.2.1 is outside 192.168.10.0/24").
2. VLAN 20 mode back to DHCP. The PC-B row said "VLAN 20 set to static ... set it back to DHCP in the grid", but part 1 says every PC on G1/0/11-20 gets its address from R1.
3. SW1 "Auto-recover after (s)" = 60. The paste did not tick it: the wording "recover automatically after 60 seconds" has a word between "recover" and "after".
4. SW1 "DHCP rate limit" = 3 (part 3).
5. SW1 port-security "Violation" = restrict (part 1: drop and log, the port stays up).
6. SW1 "Hosts with a static IP": PC-B 192.168.20.50, 3C52.82AA.2050, VLAN 20, G1/0/15 (part 3). This prints `ip source binding`.

## BAD table rows
None.

## Warnings
None after the fixes. Before fix 1, there was one warning, about R1 G0/0/1 being outside 192.168.10.0/24.

## Gaps
- GAP: no setting to keep 192.168.20.1-192.168.20.49 out of the VLAN 20 pool, although part 1 asks for it. R1 excludes only .50 (PC-B) and .252-.254. The spare VLAN 10 addresses .250-.251 (a student decision) are not excluded either.
- GAP: "dropped and reported with a log message, but the port must stay up" (IP and MAC spoofing, VLAN 20). Violation = restrict was typed, but the tool prints the violation line only on MAC-flooding ranges. G1/0/11-20 therefore gets `switchport port-security` with the default violation shutdown.

## At a glance
- `errdisable recovery cause psecure-violation` is also written, because VLAN 20 uses port security. The paper asks for recovery only for the VLAN 10 starvation shutdown.
- Each DSW has two static routes to R1's other /30: one through the other DSW's VLAN 10 address, one through R1. The paper says static routes only, so this looks acceptable.
