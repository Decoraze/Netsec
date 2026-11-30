# v3-t2-q1-acl-change-insert: builder run notes

Question 1 (continued) on top of v3-t2-q1-acl-four-lists-ospf. One driver: the Question 1 steps exactly as in that
scenario's driver, then `s.baseline()` ("Show only the new lines"), then the new steps. Rack `null`.
4 device blocks, 0 warnings. builder.txt has a TO UPDATE part (DSW1 and R1).

## By-hand steps (15 = 11 from Question 1 + 4 new)
- Question 1 part: see ../v3-t2-q1-acl-four-lists-ospf/notes.md (VLAN grid x5, R1 DHCP server, OSPF, filters A-D).
- VLAN 20 set back to DHCP again: re-pasting the table (PC-B and PC-C rows) made VLAN 20 static again.
- ACL `100` rules edited in the Custom ACLs panel: PC-B's host line replaced by PC-C (192.168.20.21); two lines
  added before `permit ip 192.168.20.0/24 any`: `permit ... 192.168.30.0/24 time-range WEEKDAYS` and
  `deny ... 192.168.30.0/24`.
- ACL `STAFF-IN` rules edited: PC-B -> PC-C, plus a last line `deny any`.
- ACL `100` typed again with sequence numbers on the new lines (15, 25, 26). Reason: the first run's update began
  with `no ip access-list extended 100` and re-sent the whole list (the builder does that when an un-numbered line
  would land after a deny), which the paper forbids ("do not remove a filter to type it again"). With numbers the
  update only inserts the three lines.

## BAD table rows (6)
- The three SVI rows (`DSW1 | VLAN 10`, `DSW1 | VLAN 20`, `DSW2 | VLAN 30`), once in each table paste.

## Warnings
- none.

## Gaps
- GAP: time range: nothing defines `time-range WEEKDAYS` (periodic weekdays 8:00 to 17:00). The rule only names it.
- GAP: deleting a line in place: the update never removes PC-B's lines (`no 10` in 100, the
  `permit host 192.168.20.20` in STAFF-IN). Lines removed from the rules box are silently dropped from the diff, so
  PC-B keeps its rights on the device.
- GAP: renumbering (`ip access-list resequence 100 10 10`): no setting.
- GAP (from Question 1): no "first 30 not handed out" setting.

## At a glance
- TO UPDATE R1 adds `ip dhcp excluded-address 192.168.20.20 192.168.20.21` although the paper says nothing changes
  on R1 (side effect of the missing first-30 exclusion).
- TO UPDATE DSW1 has no removal of PC-B's lines (see the gap above). STAFF-IN's new lines are appended, so
  `deny any` is last: fine.
- The full (not-update) DSW1 block mixes numbered and un-numbered lines in 100 (remark, 15, deny, 25, ...); pasted on a
  clean switch the un-numbered deny would take 25 and the typed `25 permit` would then clash.
- Question paste ticked nothing.
