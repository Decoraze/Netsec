# a-q3: FAIL (1 TOOL-BUG in the paste box; the TO UPDATE part printed AFTER the hand repair is correct)

Graded: the "TO UPDATE" part. Full config read for interactions only.
Counts: TOOL-BUG 1 | HAND 2 | PAPER 1 | FLUFF 1
(The two a-q1 paste bugs are repeated while rebuilding Question 1 in the builder; same root, not counted again.)

## TOOL-BUG
1. Rule 7 values (question detect). MED. Verified by re-running without the retype (scratchpad/grader-a/aq3raw).
   Pasting Question 3 (it starts "Rack 7E") sets Appendix A back to "formula" (engine.js line 1074,
   `st.rack.mode='formula'`), throwing away the Appendix A box typed by hand in Question 2. The update then holds
   `ip nat pool PUBLIC 203.149.211.73 203.149.211.77 netmask 255.255.255.248` and
   `ip nat inside source static 192.168.50.202 203.149.211.78` plus the comment line
   `! no longer in the full config (not removed by the paste): ...74 ...78 | ...static 192.168.50.202 203.149.211.73`.
   Pasted on R2 this fights the working Question 2 NAT (second static for the same host is refused, the pool is
   refused or redefined so that it contains the web server's .73) and the test steps now say .78. "Without
   removing anything" is at risk. Only students who typed Appendix A by hand are hit; the "! no longer" line is
   the only clue.
   Smallest fix: when the pasted rack label equals the one already set and the box is in typed mode, leave it
   alone (or ask); never switch typed -> formula silently.

## HAND
- Retype the Appendix A box after pasting Question 3 (static 203.149.211.73, pool .74 - .78). Needed only because
  of the bug. Easy if known, MED if not.
- Grid: FW1 E1/2 = 192.168.30.84/29 (the decided free address). Easy, LOW.

## PAPER
- LOW. FW1 `route inside 192.168.10.0 255.255.255.0 192.168.30.86` / `...20.0... 192.168.30.86`: decided value is
  .85. The tool's Question 1 put the shared transit address on .86 (group 1), so .86 is the right next hop for
  THIS build; .85 would be wrong here. Carried from a-q1, consistent.

## FLUFF
- LOW. UPDATE SW2 `interface GigabitEthernet1/0/2 / switchport mode access / switchport access vlan 1 /
  no shutdown`: the paper says SW2 gets nothing. Harmless (port is in VLAN 1 anyway; `no shutdown` is the ruling).
  Neutral per paper, not findings: UPDATE R1 `ip route 0.0.0.0 0.0.0.0 192.168.30.84`; 192.168.30.80/29 in R2's
  filter, NAT list and route (all three consistent).

## Checked and correct (TO UPDATE)
DSW1 and DSW2: both get `ip route 0.0.0.0 0.0.0.0 192.168.30.84`. FW1: Vlan1 loses `nameif inside` first, then
E1/2 `no switchport`, inside/100, 192.168.30.84/29 (no address reused in the /29), routes back to both VLANs via
the shared address. No new permit (100 -> 0 by levels; `inspect icmp` already there). R2: ANTI-SPOOF lines 30/40
go in before `100 deny` (list extended, not rebuilt, binding untouched); NAT-INSIDE appended; routes to both VLANs
via 192.168.40.101. Filter, NAT list and routes cover the same networks. Relay target stays connected, so the new
default route does not change DHCP.

## Hand steps the student must repeat
From Question 1: delete the ranges pasted onto DSW2; VLAN 10 / VLAN 20 grid. From Question 2: typed Appendix A
(.73), per-client 10, pool .74 - .78. New: tick "Show only the new lines" before Question 3; FW1 E1/2 address;
retype Appendix A after the paste; check the update has NO `ip nat` line and NO "! no longer" line before pasting.
