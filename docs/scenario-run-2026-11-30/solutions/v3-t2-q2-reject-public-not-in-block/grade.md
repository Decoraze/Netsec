# v3-t2-q2-reject-public-not-in-block: grade

**FAIL** (rule 9, input-check: 1 TOOL-BUG HIGH, 1 TOOL-BUG LOW)

EXPECT: reject. The tool printed a full configuration for FW1 and R2. Its only warning is the general one about
PAT on the ISP interface; nothing names the planted mistake.

Rack 1C checked against `Lab1.6Ex` Appendix A: block 203.149.210.24/29, usable .25 to .30. The paper's address
203.149.210.33 is in 203.149.210.32/29, the block of rack 1D.

## Findings

| # | Rule | Device | Line | Why | Class | Impact |
|---|---|---|---|---|---|---|
| 1 | 9 input-check | R2 | `ip nat inside source static 192.168.55.10 203.149.210.33`; WARNINGS: only the PAT note | The typed Appendix A holds the block 203.149.210.24/29 and the one-to-one address 203.149.210.33 side by side, and the tool does not compare them. On the rack the line is accepted, nothing on R2 or FW1 shows a fault, and the web page never loads from outside because the ISP delivers .33 to another rack. I also ran the driver without the typed Appendix A: the tool then publishes the server at 203.149.210.30 without a word, although the pasted question text says "at the public IP address 203.149.210.33". Either way the student is not told that the paper's address and the rack's block disagree | TOOL-BUG | HIGH |
| 2 | 8 check | TEST STEPS | `R2 :: show ip nat translations => inside addresses shown as 203.149.210.25 to 203.149.210.29; the web server always as 203.149.210.33`; `A PC outside the rack :: browse to http://203.149.210.33 => the web page of PC-B` | No pool exists (interface PAT is ticked), and the browse row promises a page that cannot load. Same root as the PAT rows in the other scenarios | TOOL-BUG | LOW |

Not graded further (nothing should have been printed). For the record, with an address from .25 to .30 the
printed build would be an ordinary Question 2: FW1 outside / dmz, one-line `OUTSIDE-IN`, `WEB-POLICY` with
`per-client-max 10` on `interface outside`, `inspect icmp` (asked here: PC-B pings the Internet), R2 `ANTI-SPOOF`
on G0/0/1 in with a logging deny, static NAT, routes. The `conn-max 100` is the tool's default, as in the
Slowloris scenario.

## HAND STEPS (as done by the builder; in the exam the right step is to stop and tell the examiner)

- Appendix A in typed mode: edge 172.17.9.13/30, ISP 172.17.9.14, block 203.149.210.24/29, static 203.149.210.33.
- R2: tick "PAT on the ISP interface address".
- FW1: Slowloris "Max per client" = 10.
- The student's own check, since the tool does none: is the printed public address inside the block Appendix A
  gives for the rack (first usable to last usable)?
