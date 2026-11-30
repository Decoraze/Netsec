# c-q1 notes (builder run)

Rack: none (session null). Canvas uses the rack names from "Decided by the student": S3 = DSW1, S2 = SW1, R1 G0/1 = G0/0/1.
The question and the table are pasted with the paper's names (S2, S3, G0/1).

## By-hand steps (1)
1. Grid DSW1 G1/0/1 = 192.168.30.1/30. Why: the table's S3 row was not applied (S3 is DSW1 on the canvas).
   R1's "Suitable IP" was then filled in by the builder as 192.168.30.2/30 (the decided value).

## BAD table rows (2)
- `R1 | G0/1 | Suitable IP | Suitable Mask` -> R1 G0/1 not cabled (the rack port is G0/0/1). Harmless: the builder filled
  G0/0/1 after step 1.
- `S3 | G01/0/1 | 192.168.30.1 | /30` -> reported as "R1 G1/0/1 = 192.168.30.1/30, NOT USED".

## Warnings (final run: 0)
First run had 3 (no subnet on R1-DSW1, DSW1 cannot reach the DHCP server x2), all gone after step 1.

## Gaps
none found (DHCP server, starvation rate limit, IP+MAC source guard with port security, errdisable recovery 30 s all printed)

## At a glance
- The S3 row message is misleading: "S3" reads as a port name (Serial3), so the row is treated as a continuation of the R1
  row and reported as "R1 G1/0/1", not "no device named S3".
- Pools exclude only the gateway (.1); the guide's .1-.10 exclusion is the guide's choice, not the paper's.
