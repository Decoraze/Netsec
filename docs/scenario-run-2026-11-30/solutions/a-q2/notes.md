# a-q2: builder notes

Paper layout: old format. Driver built from "## Question" (The paper + Decided by the student + Cables) only.
Pasted into the question box: "Rack 7E" through "When ready, inform the examiner for demo." (the "Demo" line
under it is the scenario author's note, not the paper).

Rack: `session('a-q2', '7E', 1)` (Appendix A, ISP1). Builder's formula: R2 G0/0/0 172.17.9.165/30, ISP
172.17.9.166, block 203.149.211.72/29: same as "Decided".
Devices: 2 configured (FW1, R2) + PC-B + ISP.

## By-hand steps (3)
- Appendix A typed by hand (raw mode) with the static address 203.149.211.73: "Decided" picks the FIRST usable
  address for the web server; the formula mode always uses the last usable (.78). Same move as the worked example.
- FW1 Slowloris per-client maximum = 10 (`cfg.connPer`): "Decided" gives 10; the tool default is 5.
- Appendix A box: NAT pool 203.149.211.74 - .78. After the step above the Checks tab warned "The web server's
  public address 203.149.211.73 is inside the NAT pool 203.149.211.73 - .77 ... Keep it outside". The pool was
  moved to the rest of the block. ("Decided" says nothing about the pool range itself.)

## BAD table rows
none

## Question detect
Ticked: Rack 7E; PC-B = web server; FW1 -> Slowloris; R2 -> IP spoofing out to the Internet (ANTI-SPOOF).

## Warnings (1, final run)
- [R2] "R2 G0/1/1 is cabled. On the SSNL lab routers G0/1/1 is the lab management port: move this cable to
  G0/0/1 ... unless the examiner says otherwise." Kept on G0/1/1 because Figure Q2, Table Q2 and the cables
  line all print G0/1/1.

## Gaps
none found. (Ping through FW1 from PC-B, the guide's third rule, is covered by the tool's `inspect icmp`.)

## Glance
- R2 NAT-INSIDE also permits the FW1-R2 link 192.168.40.100/30; "Decided" names only 192.168.50.200/29 as the
  translated network. ANTI-SPOOF likewise permits 192.168.40.100/30 as well as 192.168.50.200/29.
- FW1 Slowloris: conn-max 100 (tool default) with per-client-max 10.
- Static NAT 192.168.50.202 <-> 203.149.211.73, pool .74-.78 overload, default route to 172.17.9.166, route to
  192.168.50.200/29 via 192.168.40.101: as decided.
