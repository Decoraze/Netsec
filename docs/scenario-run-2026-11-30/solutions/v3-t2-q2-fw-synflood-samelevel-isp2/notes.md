# v3-t2-q2-fw-synflood-samelevel-isp2: builder run notes

Rack 1C, ISP2. 2 device blocks (FW1, R2), 0 warnings. The question paste ticked: PC-B = web server, ISP2
("already set", three times), FW1 TCP SYN flood defence.

## By-hand steps (4)
- FW1 zone table: E1/2 -> dmz1 / 50, E1/4 -> dmz2 / 50. The builder guessed E1/2 = dmz 50 and E1/4 = inside 100
  (PC-C is a plain PC), and the paste does not read "both use security level 50".
- FW1 "Allow traffic between zones of the same level" ticked (rule 1 needs dmz1 <-> dmz2 at level 50).
- FW1 SYN flood: max half-open 100, per client 10 (defaults 50 / 5), and "TCP Intercept statistics" ticked
  ("the examiner must be able to read the statistics of the attacks it has intercepted").
- Appendix A typed by hand (ISP2 values): pool 129.126.142.26 - .28 (the formula gives .25 - .29), web server
  static .30 (same as the formula).

## BAD table rows (1)
- `| R2 | G0/0/0 | Refer to Appendix A (ISP2) | Refer to Appendix A | - | - |` -> "R2 ISP2: filled in automatically
  (Appendix A) — NOT USED: ISP2 has no cable on the canvas". The "(ISP2)" inside the IP cell is read as the
  interface name and overwrites G0/0/0. Harmless here (R2 G0/0/0 still gets 172.17.10.13 from Appendix A), so
  nothing was fixed by hand.

## Warnings
- none.

## Gaps
- GAP: "one host per public address (an address is not shared)": no setting for dynamic NAT without overload; R2
  always writes `pool PUBLIC overload`.
- GAP: "Hosts of DMZ2 (PC-C)" only: no setting to choose which inside subnets are translated; NAT-INSIDE permits
  10.20.1.0/24 (PC-B), 10.20.2.0/24 and the 10.20.0.0/30 link.

## At a glance
- R2 `ip nat inside source list NAT-INSIDE pool PUBLIC overload` (paper: no overload, DMZ2 only; see gaps).
- After Appendix A is typed by hand, the TEST STEPS cable hint says "first left-most ID port (ISP1)"; before it said
  ISP2. The typed Appendix A loses the ISP2 flag for that hint.
- FW1 has no `interface Vlan1 / no nameif` block now that no zone is named inside: fine (no clash).
