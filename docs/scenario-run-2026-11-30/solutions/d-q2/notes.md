# d-q2 notes (builder run)

Rack: none (session null; the paper has its own formula, x = 20 decided). Appendix A boxes typed by hand.
Canvas uses FW1 with E1/1 and E1/2 (Decided: FW = FW1, G0/1 = e1/1, G0/2 = e1/2).

## By-hand steps (10)
1. Appendix A typed: edge 172.27.47.153/29, ISP 172.27.47.154, public 129.126.164.152/29 (formula, x = 20).
2. Grid R2 G0/0/0 = 172.27.47.153/29: the table paste had read the formula cell as 172.27.47.8 with no prefix.
3. Grid FW1 E1/1 = 192.168.2.101/30: the FW row was BAD (no device "FW").
4. Grid PC-C = 129.126.164.157/30: the table paste had read the formula cell as 129.126.164.8 with no prefix.
5. R2 tick "No NAT": PC-C carries the public address (Decided: translation none). The question has no "without NAT" wording.
6. Names and secrets: NTP key = SUPERSECRET (given).
7. R2 Topic 3 NTP client, server 0.sg.pool.ntp.org (Decided), authentication on.
8. FW1 Topic 3 NTP client, server left empty (builder picks R2 192.168.2.102), authentication on.
9. FW1 Slowloris per-client max = 10 (Decided).
10. PC-C tick Web role: the Checks tab said the Slowloris defence needs the web server; the paste did not pick up
    "Web server running XAMPP at PC-C".

## BAD table rows (2)
- `FW | G0/1 | 192.168.2.101/30` -> no device named "FW".
- `| G0/2 | Suitable IP` -> applied to R2 G0/2 (continuation of the last good row, R2), NOT USED.
Also two rows marked ok but read wrongly (formula cells): R2 G0/0/0 = 172.27.47.8, PC-C = 129.126.164.8 (fixed in steps 2, 4).

## Warnings (final run: 0)
First run: "Slowloris defence needs the web server" (fixed in step 10).

## Gaps
- GAP: no setting for a name server on R2 (`ip name-server 8.8.8.8`), needed for the decided time source 0.sg.pool.ntp.org.

## At a glance
- R2 NTP: `ntp authenticate` + `ntp server 0.sg.pool.ntp.org key 1` towards an Internet source that has no key. The builder
  only recognises an Internet NTP source when an IP is typed; with a hostname it takes the authenticated branch, so R2
  would not sync (RACK-FACTS: the edge router syncs with no `ntp authenticate`).
- FW1 conn-max 100 is the builder default (paper gives no total).
