# Paper P: tool dry run vs hand answer (1 Dec, before the student's run)
Tool run: anew/w/paperP-tool.js (question paste + table + Detect, as the student would). Hand answer: agents1201/paperP/MANUAL-ANSWER.txt.

Same in substance: SW1 snooping on VLAN 30 and 40 (DAI needs it on 40), rate limit 10 only on VLAN 30 ports, DAI on 40 with both uplinks trusted, recovery 60 s; DSW SVIs .252/.253 and .124/.125 with HSRP v2 .254 / .126, DSW1 priority 110 + preempt, root primary/secondary; uplink HSRP group 1 on the shared /28 and R1's routes to that virtual address; R1 pools with .252-.254 / .124-.126 excluded; FW1 zones, OUTSIDE-IN www only, icmp deny any outside, inspect icmp, Slowloris MPF; R2 NAT pool .33-.36 (first four) + static .38, ANTI-SPOOF in on G0/0/1, NTP (R2 Internet, no authenticate; FW1 key 1 NTP2217); Q3: FW1 E1/3 inside on the /28 with Vlan1 cleared, routes to the VLANs via the virtual address, DSW/R1 defaults to FW1, R2 NAT/ANTI-SPOOF/routes extended, R1 TACACS+ console list with local fallback.

Differences:
1. Addresses on the /28: tool FW1 .4 + virtual .14; hand virtual .4 + FW1 .14. Both valid.
2. errdisable recovery cause arp-inspection: in the hand answer, not in the tool (DAI drops forged ARP without shutting the port; only an ARP flood over 15 pps shuts it). Add by Extra lines if wanted.
3. Slowloris per-client-max 5 (tool) vs 10 (hand). Both stop it.
4. Not read from the question by the tool: Web role on PC-C, TACACS+ role on PC-C, TACACS+ key TAC2217. The Checks warnings ask for them ("Slowloris defence needs the web server", "TACACS+: no server IP", "Assumed values ... TACACS+ key").
5. SW2: tool prints access VLAN 1 on its used ports; hand leaves SW2 unconfigured. Harmless.
