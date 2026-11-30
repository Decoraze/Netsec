# smoke-base-relay: PASS (with 3 MED hand items the tool gives no warning for)

Counts: TOOL-BUG 0 | HAND 3 | PAPER 0 | FLUFF 1

The printed config works on the rack: VLANs on both switches, trunk both ends, `ip routing`, routed port,
relay on both SVIs towards 10.1.3.1, R1 routes back to both VLANs, pools with the right gateway per VLAN.
No snooping, so no Option 82 issue. But three asked items are not in the output and the Checks tab says "none".

## Findings

1. Rule 2 missing / rule 7 values. R1. Printed: `ip dhcp excluded-address 192.168.10.254` and
   `ip dhcp excluded-address 192.168.20.1`. Requirement 2 asks 192.168.10.250 - 192.168.10.254 and
   192.168.20.1 - 192.168.20.10. .250-.253 and .2-.10 can still be leased.
   Class: HAND (the tool has no exclusion-range field; engine line 600 excludes only used addresses). Impact MED.
   Easy: replace the two lines by
   `ip dhcp excluded-address 192.168.10.250 192.168.10.254` and `ip dhcp excluded-address 192.168.20.1 192.168.20.10`.
2. Rule 2 missing. DSW1. missing: `ip route 0.0.0.0 0.0.0.0 10.1.3.1` (requirement 3 asks a default route
   towards R1). The demo pings still work (10.1.3.0/30 is connected), so the network is not broken.
   Class: HAND (the tool writes a default route only when an ISP is cabled). Impact MED. Easy: one line.
3. Rule 7 values. SW1 and DSW1. Printed: `name VLAN10`, `name VLAN20`. Paper: VLAN 10 "Student", VLAN 20
   "Faculty". Class: HAND (name is hard-coded, engine line 645). Impact MED (shows in `show vlan brief`).
   Easy: type `name Student` / `name Faculty` on both switches.
4. Not counted as a mark risk: table rows `DSW1 | VLAN 10 | ...` and `DSW1 | VLAN 20 | ...` came back
   "TABLE BAD: no interface name found". Here the SVI addresses were already taken from the PC rows' gateway
   column, so the output did not change. In a paper where the SVI address is not the PCs' gateway this row would
   be lost: read the TABLE lines.
5. FLUFF, LOW. SW1: `spanning-tree portfast` on the access ranges; SW1/DSW1: `switchport trunk allowed vlan 10,20`.
   The paper lists both under "Not asked"; RACK-FACTS says they are normal tool output, not scope creep.

Checked and fine: R1 pool gateways (.254 for VLAN 10, .1 for VLAN 20), DNS 8.8.8.8, masks, `no switchport`
before the address on DSW1 G1/0/1, G1/0/24 not in any access range, no relay anywhere else, nothing on R1 G0/0/0.

## Hand steps the student must repeat
- (builder) VLAN 10 grid gw 192.168.10.254 /24; VLAN 20 grid gw 192.168.20.1 /24 (no output change here).
- (on the devices, after the paste) findings 1, 2, 3 above.
