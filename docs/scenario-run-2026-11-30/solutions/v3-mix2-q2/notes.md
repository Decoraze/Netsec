# v3-mix2-q2: builder notes

Run: `node solutions/v3-mix2-q2/driver.js`. 2 device blocks (FW1, R2), 0 warnings after the hand steps. Rack: `session(..., '1C', 2)`. The paste also ticked ISP2. The external attacker (a PC of another rack) was not placed.

## By-hand steps (7)
1. Grid: FW1 E1/2 = 129.126.142.25/29 (first usable of the ISP2 block). Its row was BAD.
2. Grid: PC-C = 129.126.142.30/29 (last usable). Its row was BAD.
3. R2: ticked "No NAT". The paste did not catch "No address translation is to be configured in this question".
4. Names and secrets: user netadmin, password Rack1C@ssh, domain ict2217.lab. Before this there was a warning: "Assumed values still in the configs".
5. R2 SSH: ticked "Only this network may connect (MGMT-ONLY)" = 129.126.142.30/32. The paste ticked SSH on R2 itself.
6. R2: ticked "Block after repeated failures", with 3 attempts, 60 s and 120 s (the same as the defaults).
7. FW1 SYN flood: "Max half-open" = 100, per client = 10 (part 3). The paste ticked SYN flood and ping sweep / port scan on FW1.

## BAD table rows
- `| R2 | G0/0/0 | Refer to Appendix A (ISP2) | ...`: "R2 ISP2: ... NOT USED: ISP2 has no cable". The "(ISP2)" is read as a port name. Harmless: R2 G0/0/0 still comes from Appendix A ISP2 (172.17.10.13/30, next hop .14).
- `| FW1 | E1/2 | First usable IP of the public block (Appendix A, ISP2) | 255.255.255.248 | ...`: same cause ("Appendix A, ISP2" read as APPX plus a port ISP2). Typed by hand (step 1).
- `| PC-C | NIC | Last usable IP of the public block (Appendix A, ISP2) | ... | FW1 E1/2 | 8.8.8.8 |`: "no switch has a port range for E1/2 yet". Typed by hand (step 2).

## Warnings
None after the fixes. Before them: no subnet for FW1 E1/2 - PC-C, SYN flood needs the web server IP, and the assumed secrets.

## Gaps
None found. The paper gives no enable secret, and none is printed.

## At a glance
- R2's role label says "edge router (ISP link, NAT)" although No NAT is ticked and no NAT line is printed (cosmetic).
- FW1 permits only www to 129.126.142.30 from outside, has `icmp deny any outside`, and has the embryonic limits 100/10 on the outside policy.
- R2: `transport input ssh`, `access-class MGMT-ONLY in` permitting only 129.126.142.30, `login block-for 120 attempts 3 within 60`, RSA 2048, SSH version 2.
