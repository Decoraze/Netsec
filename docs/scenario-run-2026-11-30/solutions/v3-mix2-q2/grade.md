# v3-mix2-q2: grade

**PASS**. TOOL-BUG 0 | HAND 1 | PAPER 2 | FLUFF 1

Correct and checked: Appendix A ISP2 for rack 1C (172.17.10.13/30, next hop .14, block 129.126.142.24/29;
Lab1.6Ex A.6 - A.7), FW1 E1/2 = .25, PC-C = .30, E1/1 = 10.2.0.1, no translation anywhere and the factory
translation cleared, R2 default route + route to the block via 10.2.0.1, OUTSIDE-IN with the single www permit,
ICMP inspection, SYN-flood class/policy on outside with `embryonic-conn-max 100 per-client-embryonic-max 10`
(rack-proven form), SSH (hostname, `ip domain name`, RSA 2048, version 2, `username ... secret`, `login local`,
`transport input ssh` on vty 0 15), `login block-for 120 attempts 3 within 60`.

## Findings

1. **PAPER, LOW. Two valid ways.** "SSH from PC-C only": the paper expects access lists on R2's two ports that
   close TCP 22; the tool prints `ip access-list standard MGMT-ONLY` / `permit 129.126.142.30 0.0.0.0` and
   `access-class MGMT-ONLY in` on vty 0 15. That refuses every other source on both ports and both addresses
   and leaves all transit traffic alone, which is what the question asks. It does not force PC-C to use
   10.2.0.2 rather than 172.17.10.13; the question does not demand that. Lab 3.1 Ex text is not available
   here; the syntax is standard IOS-XE.
2. **PAPER, LOW.** FW1 `icmp deny any outside`: part 7 says "no further command" for the scan defence. The
   line is rack-proven (RACK-FACTS) and only affects pings to FW1's own outside address; PC-C's ping through
   the firewall still works by ICMP inspection. Side effect, correctly stated in the test steps: FW1 and R2
   cannot ping each other on that link.
3. **HAND, LOW.** Table rows that the tool cannot read and marks BAD: "First usable IP of the public block
   (Appendix A, ISP2)" for FW1 E1/2 and "Last usable IP ..." for PC-C (gateway cell "FW1 E1/2" read as a port).
   The student types .25 and .30 in the grid. Also by hand: the No NAT tick (the sentence is not recognised).
4. **FLUFF, LOW.** `username netadmin privilege 15 secret ...`: privilege 15 not asked (useful: no enable secret
   is asked). The block title says "(ISP link, NAT)" though no NAT is printed.

Caution, not a finding: `crypto key generate rsa modulus 2048` in a paste asks a yes/no question if R2 already
holds a key pair from an earlier user; paste that line on its own if so.

Note for Question 3: if this question is built on the same canvas as Question 1 with the OSPF tick on, the R2
block also gets `router ospf 1` (see v3-mix2-q3/grade.md, finding 1). This standalone output does not have it.

## Hand steps the student must repeat

- Grid: FW1 E1/2 = 129.126.142.25/29, PC-C = 129.126.142.30/29. R2: tick No NAT.
- Names and secrets: netadmin / Rack1C@ssh / ict2217.lab.
- R2 SSH: "Only this network may connect" = 129.126.142.30/32; "Block after repeated failures" 3 / 60 / 120.
- FW1 SYN flood: max half-open 100, per client 10.
