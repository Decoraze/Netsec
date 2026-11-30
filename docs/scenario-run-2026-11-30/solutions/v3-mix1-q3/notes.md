# v3-mix1-q3: builder notes

Run: `node solutions/v3-mix1-q3/driver.js`. One canvas: the Q1 steps (as in v3-mix1-q1), then the Q2 steps (as in v3-mix1-q2), then `s.baseline()`, then Q3. 6 device blocks, 0 warnings after the hand steps. Rack: `session(..., '1C', 1)`. The Q1 and Q2 device blocks before Q3 match the standalone runs; checked by diff.

## By-hand steps (18 in total: Q1 6, Q2 9, Q3 3)
- Q1 and Q2 parts: the same steps, for the same reasons, as in v3-mix1-q1/notes.md and v3-mix1-q2/notes.md.
- Q3 part:
  1. DSW1: deleted the range G1/0/1-10 (VLAN 10) that the Q3 paste added. Same cause as in Q1: the last switch named before "any port G1/0/1 - 10" is DSW1, from "to DSW1 G1/0/5".
  2. VLAN 10 prefix back to 24. Because of that range, the table row `DSW1 | G1/0/5 | Suitable IP | 255.255.255.252` was read as a VLAN 10 row ("VLAN 10 on DSW1: DHCP, gateway 192.168.10.254 /30"), and VLAN 10 became 192.168.10.252/30. Before the fix there were 4 warnings, and the update rewrote the R1 pool, DSW1 Vlan10 and the routes.
  3. Typed Appendix A again (static .25, pool .29-.30). The Q3 paste's "Rack 1C" set Appendix A back to the formula, and the update then changed the pool to .25-.29 and the static to .30.

## BAD table rows
- Q2 part: the PC-C row (gateway column "FW1 E1/4" read as a port), as in v3-mix1-q2. Typed by hand.
- Q3 part: none. The DSW1 G1/0/5 row was "ok" but was applied to VLAN 10 (step 2).

## Warnings
None after the fixes.

## Gaps
- GAP: requirement 2 (VLAN 20 gets no translation and no Internet). There is no setting to leave one subnet out of NAT-INSIDE. R2's NAT-INSIDE permits 192.168.20.0/24, and the TEST STEPS expect VLAN 20 and PC-B to ping 8.8.8.8.
- Carried from Q1 and Q2: the 192.168.20.1-.49 exclusion, restrict on the VLAN 20 ports, NTP key number 5, and the name server for the NTP hostname.

## At a glance
- The update holds only new lines: DSW1 G1/0/5 + default route to 10.0.3.1; DSW2 default route via 192.168.10.252; R1 default route via 10.0.1.2; FW1 Vlan1 cleared, E1/5 inside/100 + four inside routes; R2 ANTI-SPOOF rebuilt + NAT-INSIDE additions + routes.
- R2's ANTI-SPOOF is removed and rebuilt (`no ip access-list extended ANTI-SPOOF`) while it is applied on G0/0/1. It is briefly absent during the paste.
- NAT-INSIDE also gets the link networks 10.0.1.0/30, 10.0.2.0/30 and 10.0.3.0/30. Part 3 lists only 192.168.50.0/28 and 192.168.10.0/24.
- The R2 NTP issue of Q2 is still there (`ntp authenticate` + hostname server `key 1`).
