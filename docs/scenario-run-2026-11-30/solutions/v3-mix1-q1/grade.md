# v3-mix1-q1: grade

**FAIL** (1 TOOL-BUG). TOOL-BUG 1 | HAND 2 | PAPER 2 | FLUFF 3

Base network (VLANs, trunks, routed ports, HSRP with DSW1 active, relay per switch to its own R1 link, four
routes on R1, two pools with the shared gateway) is correct. Values match part 3. Checked by me in the engine
(`engine.js` line 703) as well as in the output.

## Findings

1. **TOOL-BUG, MED. Rule 2 missing / rule 4 interaction (MAC check + port security + "port must stay up").**
   SW1, `interface range GigabitEthernet1/0/11 - 20`: missing ` switchport port-security violation restrict`.
   The hand step set Violation = restrict, but the engine prints the violation line only for a range with the
   MAC flooding tick (`if(q.mac){ ... violation ... }`), never for the IP + MAC spoofing tick. The range gets
   `switchport port-security` alone, so the default mode shutdown applies: a spoofed MAC shuts the port
   (err-disabled) where the paper wants drop + log + port up. The student set the box and has no sign that it
   was ignored. Proven: with the MAC flooding tick also set on that range, the same engine prints
   `switchport port-security violation restrict`.
2. **HAND, MED, easy (one line). Rule 2 missing.** R1: the paper's fixed-host range 192.168.20.1 - .50 is not
   excluded; only `ip dhcp excluded-address 192.168.20.50` is printed (the tool excludes used addresses only,
   it has no range setting). R1 will lease .1 - .49. Type `ip dhcp excluded-address 192.168.20.1 192.168.20.50`.
3. **HAND, MED. Question paste misread three things** (fixed by hand in this run; each is silent or nearly so):
   the port ranges were put on DSW2 instead of SW1 (one warning before the fix); the PC-B row switched VLAN 20
   to "static", which removes its pool and relay; "recover automatically after 60 seconds" did not set the
   recovery box.
4. **PAPER, MED risk to check on the rack. Option 82 fix on the other side.** SW1 prints
   `no ip dhcp snooping information option`; part 7 decides the relay-side form (DSW1 and DSW2) because the MAC
   check runs on SW1. The switch-side form is the lab sheet's other form and is rack-proven with snooping + a
   relay (RACK-FACTS), so by the paper's own marking note it is "the lab-sheet alternative", not a fault. It is
   NOT rack-proven together with `ip verify source mac-check` (Lab 1.7 Notes says nothing about Option 82; the
   paper's reason comes from Cisco documentation). Rack check: a DHCP PC on G1/0/12 must get a lease and show
   in `show ip verify source`. If it does not: `ip dhcp snooping information option` back on SW1 and
   `ip dhcp relay information trust-all` on DSW1 and DSW2 (Lab1.5Notes).
5. **PAPER, LOW.** DSW1/DSW2: no `standby version 2` (part 5 expects version 2). Groups 10 and 20 work in
   version 1 and the question text does not ask for a version. Lab 6d text not available here. Priority 110
   instead of 150 and `preempt` on DSW2 are listed as neutral.
6. **FLUFF, LOW. Rule 6 scope.** SW1 `errdisable recovery cause psecure-violation`: the paper asks recovery for
   the DHCP rate limit only. Harmless once finding 1 is fixed (restrict never shuts a port).
7. **FLUFF, LOW.** `spanning-tree mode rapid-pvst` on the three switches and `spanning-tree vlan 10,20 root
   primary|secondary` on DSW1/DSW2: STP root placing is "not asked"; it matches the HSRP active switch and
   breaks nothing.
8. **FLUFF, LOW.** DSW1 `ip route 10.0.2.0 255.255.255.252 192.168.10.253` and DSW2
   `ip route 10.0.1.0 255.255.255.252 192.168.10.252`: only the routes via R1 are on the neutral list. Harmless.

Not findings (RACK-FACTS): `spanning-tree portfast`, `switchport trunk allowed vlan 10,20`, `no shutdown`.
VLAN 10 exclusion is .252 - .254, not the student's spare .250 - .254: no asked address is leased.

## Hand steps the student must repeat

- Delete the ranges the paste put on DSW2; set VLAN 20 back to DHCP.
- SW1: Auto-recover = 60, DHCP rate limit = 3, Violation = restrict, static host PC-B (192.168.20.50,
  3C52.82AA.2050, VLAN 20, G1/0/15).
- Type by hand on SW1 under `interface range g1/0/11 - 20`: `switchport port-security violation restrict`
  (or also tick MAC flooding on that range, which makes the tool print it).
- Type by hand on R1: `ip dhcp excluded-address 192.168.20.1 192.168.20.50`.
