# b-q2 notes (builder run)

Rack: session 7E / ISP1 (the paper says "Refer to Appendix A"; 7E is the scenario's assumed label), then Appendix A typed by hand
because the decided values come from the older rack table, not the builder's formula (formula 7E gives 172.17.9.165).

## By-hand steps (2)
1. Appendix A typed (raw): edge 172.17.9.245/30, ISP 172.17.9.246, public 203.149.211.232/29, static 203.149.211.233.
   Why: Decided by the student (older table, web server on the first usable address).
2. NAT pool start typed as 203.149.211.234. Why: the Checks tab warned the static .233 sat inside the default pool .233-.237.

Not needed by hand: R2 G0/1/1 (.102) and FW1 E1/3 (.201) came out as decided; PC-B web role and the FW1 scan defence
were ticked by the question paste.

## BAD table rows
none

## Warnings (final run: 1)
- R2 G0/1/1 is the lab management port, move the cable to G0/0/1. Kept on G0/1/1 because the figure names it (the
  builder's own hint says to ask the examiner when the paper names it).

## Gaps
none found

## At a glance
- NAT-INSIDE also permits the R2-FW1 link 192.168.40.100/30 (extra line, harmless).
- R2 inside port is G0/1/1 as printed; on the real rack that is the lab management port (see warning).
