# v3-t1-rogue-dhcp-legacy-router — builder notes

Rack label: none (no ISP / Appendix A). The question's "Rack 3D" set Appendix A by itself (harmless).
The R1-SW1 cables were drawn with mode `access`, as part 4 says.
The paste ticked "SW1 / VLAN 10 → Rogue DHCP" by itself, on VLAN 10 only, which is right.

## By-hand steps (4)
1. Cable VLAN boxes: R1 G0/0/0 - SW1 G1/0/23 = VLAN 10, and R1 G0/0/1 - SW1 G1/0/24 = VLAN 20 (part 4). An access cable to a router on a switch with two VLANs otherwise falls back to VLAN 1.
2. VLAN 10 prefix 24 (grid). There was a warning: the PC rows give only the gateway.
3. VLAN 20 prefix 24 (grid). Same reason.
4. R1: ticked "DHCP server". The paste missed "functions as DHCP server for both", and there was a warning.

## BAD table rows
none.

## Warnings (final run)
none. The first run had 3: two prefixes and no DHCP server.

## GAPs
- GAP: there is no setting for Option 82 trust on the server's interface (`ip dhcp relay information trusted` on R1 G0/0/0). The paper says SW1 must keep adding Option 82 and R1 must accept it on that interface. The tool instead prints `no ip dhcp snooping information option` on SW1, which is the fix the paper forbids, and R1 gets nothing.
- GAP: there is no DHCP excluded-address range. The paper asks for .241-.254 in each VLAN; the tool excludes only .254.

## At a glance in builder.txt
- SW1 has `no ip dhcp snooping information option`, against the paper. R1 has no Option 82 trust line on G0/0/0.
- `ip dhcp excluded-address 192.168.10.254` and `192.168.20.254` only.
- Only G1/0/23 (towards R1 G0/0/0, VLAN 10) is snooping-trusted. G1/0/24 (VLAN 20) is not, which is right since VLAN 20 is not snooped.
- The G1/0/23 and G1/0/24 router ports get no portfast. The PC ranges get portfast. That looks fine.
