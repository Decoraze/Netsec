# d-ntp: FAIL (TOOL-BUG HIGH: R2 never syncs as printed, so FW1 never syncs)

Graded: the "TO UPDATE" part. Full config read for interactions only.
Counts: TOOL-BUG 2 | HAND 4 | PAPER 1 | FLUFF 0

## TOOL-BUG
1. Rule 4 interaction + rule 2 missing + rule 3 prerequisite. HIGH. R2, UPDATE part:
   `ntp authenticate` and `ntp server 0.sg.pool.ntp.org key 1`; missing: `ntp source GigabitEthernet0/1/1`;
   missing: `ip name-server 8.8.8.8`. No warning.
   Why: with a host name in the "NTP server IP" box the engine cannot tell that the source is on the Internet
   and takes the keyed-server branch. (a) The Internet source has no key: with `ntp authenticate` and `key 1` on
   the server line R2 refuses it. The paper says exactly: no key on that line, authentication not turned on at R2.
   (b) Without `ntp source <inside port>` R2's packets leave from the ISP-link address, which does not reach the
   Internet on these racks (RACK-FACTS; the tool's own test step says a plain ping 8.8.8.8 from R2 fails).
   (c) Without a name server the name does not resolve at all (lab3.4 Notes: `ip name-server 8.8.8.8` then
   `ntp server 0.sg.pool.ntp.org`). R2 unsynchronised -> FW1 (key lines correct) has nothing to sync to.
   Verified: the same driver with an IP in the box (scratchpad/grader-a/ntpip) prints the rack-proven form
   `ntp authentication-key 1 md5 SUPERSECRET / ntp trusted-key 1 / ntp source GigabitEthernet0/1/1 /
   ntp server <ip>` with no `ntp authenticate`, plus a warning that explains it.
   Smallest fix: anything in the NTP server box that is not an inside address (a name, or an address outside
   the canvas) takes the "Internet source" branch; for a name also print `ip name-server 8.8.8.8` (and
   `ip domain lookup source-interface <inside port>`), or refuse a name with "type an IP address".
2. Rule 7 values. MED. Same root as a-q3 bug 1: the paste ("Rack 7E") resets a typed Appendix A box to the
   formula; without retyping, UPDATE R2 also holds `ip nat pool PUBLIC 203.149.211.73 203.149.211.77 ...` and
   `ip nat inside source static 192.168.50.202 203.149.211.78` (verified, scratchpad/grader-a/ntpraw).

## PAPER
- MED. The plan's time source by NAME with name server 8.8.8.8, and the Interactions line "R2's packets leave from
  its outside address ... nothing has to change", do not fit this rack: RACK-FACTS proved the edge router needs
  `ntp source <inside port>` and that the ISP-link address is not carried to the Internet, so R2's own DNS query
  would fail the same way. The paper lists "an address instead of a name" as Neutral: use an IP address.

## HAND
- WORKAROUND for bug 1 (must do, easy once known): type an IP address of an Internet time server in R2's NTP
  box, not a name. Then the tool prints the working form. Check the R2 update has `ntp source` and NO
  `ntp authenticate`.
- Retype the Appendix A box after the paste (bug 2).
- Secrets: NTP key = SUPERSECRET (default is NTPKEY). Easy; forgetting it costs the mark (paper gives the key).
- Topic 3 NTP ticks on R2 and FW1 (client, authenticated key 1; FW1 server 192.168.40.102). The paste only gives
  a hint, nothing is ticked. Easy.

## Checked and correct
UPDATE FW1: `ntp authentication-key 1 md5 SUPERSECRET`, `ntp trusted-key 1`, `ntp authenticate`,
`ntp server 192.168.40.102 key 1 source outside` (errata form; key number and string equal R2's). R2's Question 2
filter already has `20 permit ip 192.168.40.100 0.0.0.3 any`, so FW1's NTP packets pass and no filter line is
added: right. No `ntp master`, no ACL on FW1, nothing of Question 2 repeated (after the Appendix A retype).

## Hand steps the student must repeat
Question 2 steps (typed Appendix A .73, per-client 10, pool .74 - .78); tick "Show only the new lines"; paste;
retype Appendix A; NTP key SUPERSECRET; R2 NTP client + authenticated + server = an IP ADDRESS; FW1 NTP client +
authenticated + server 192.168.40.102.
