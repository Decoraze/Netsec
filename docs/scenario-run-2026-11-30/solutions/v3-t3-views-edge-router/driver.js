// Solves scenarios/v3-t3-views-edge-router in the HTML builder, from parts 1 to 4 of its paper.md only.
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-t3-views-edge-router', '1C', 1);

// Part 2 and part 4: devices and cables
s.device('router', 'R2'); s.device('fw', 'FW1'); s.device('pc', 'PC-C'); s.device('pc', 'PC-B'); s.device('isp', 'ISP');
s.cable('R2', 'G0/0/0', 'ISP', null);
s.cable('R2', 'G0/0/1', 'FW1', 'E1/1');
s.cable('FW1', 'E1/2', 'PC-C', null);
s.cable('FW1', 'E1/3', 'PC-B', null);

// Part 1: the question text, pasted as it is
s.question(`Set up the network topology as shown in Figure Q2. Configure firewall FW1 and edge router R2 according to the
given addressing table in Table Q2 so that PC-B and PC-C are able to access the Internet and external attacker is
able to visit the Web server hosted at PC-B.

Refer to Appendix A at the end of the paper for the interface IP address of R2 G0/0/0 connecting to the ISP for
your network rack.

Similarly, refer to Appendix A for the public IP address block allocated for your network rack.

In addition, configure R2 as follows:

1. Enable SSH version 2 on R2 (domain name edge.lab, RSA key of 2048 bits). All remote login lines of R2 accept
   SSH only and ask for a user kept on R2. The console of R2 asks for no login at all (the rack is in a locked
   room).
2. PC-C is able to open an SSH session to R2. Nobody on the Internet is able to open an SSH session to R2.
   Everything else must work as before.
3. Role-based access on R2. The secret for privileged mode is Root-V1ew-1C.
   - View SHOWVIEW (secret Sh0w-Pa55): every command that starts with the word show, except the one that displays
     the running configuration.
   - View VERIFYVIEW (secret Ver1fy-Pa55): the ping command.
   - View CONFIGVIEW (secret C0nfig-Pa55): entering configuration mode from the terminal and, inside
     configuration mode, the command that selects an interface.
   - View REBOOTVIEW (secret Reb00t-Pa55): the reload command, which must not be addable to any other view.
   - Superview SUPPORT (secret Supp-Pa55): SHOWVIEW and VERIFYVIEW.
   - Superview NETADMIN (secret Net-Adm1n-1C): SHOWVIEW, VERIFYVIEW, CONFIGVIEW and REBOOTVIEW.
   - User helpdesk (secret H3lp-Pa55) is placed in SUPPORT directly at login. User engineer (secret Eng1n33r-1C)
     is placed in NETADMIN directly at login. R2's own user list decides; no server is used.
4. R2 is synchronising its clock with the Internet time source 0.sg.pool.ntp.org.

When ready, inform the examiner for demo.`);

// Part 3: Table Q2, pasted as printed
s.table(`| R2 | G0/0/0 | Refer to Appendix A | Refer to Appendix A | - | - |
| R2 | G0/0/1 | Suitable IP | 255.255.255.252 | - | - |
| FW1 | E1/1 | 192.168.70.1 | 255.255.255.252 | - | - |
| FW1 | E1/2 | Suitable IP | 255.255.255.0 | - | - |
| FW1 | E1/3 | Suitable IP | 255.255.255.248 | - | - |
| PC-C | NIC | 192.168.80.10 | 255.255.255.0 | Suitable IP | 8.8.8.8 |
| PC-B | NIC | 192.168.90.2 | 255.255.255.248 | Suitable IP | 8.8.8.8 |`);

// By hand: part 3 "Decided by the student" and part 1 requirements
s.hand('Appendix A typed by hand so the web server gets the FIRST usable public address (part 3: 203.149.210.25)', st => {
  st.rack.mode = 'raw'; st.rack.raw = { edge: '172.17.9.13/30', isp: '172.17.9.14', pub: '203.149.210.24/29', pool1: '', pool2: '', stat: '203.149.210.25' }; });
s.hand('Names and secrets: domain edge.lab, enable secret Root-V1ew-1C, local user engineer / Eng1n33r-1C (requirements 1 and 3)', st => {
  st.secrets.domain = 'edge.lab'; st.secrets.enable = 'Root-V1ew-1C'; st.secrets.user = 'engineer'; st.secrets.pass = 'Eng1n33r-1C'; });
s.hand('R2 Topic 3 Parser view: on, view SHOWVIEW secret Sh0w-Pa55, commands "all show"; user tied to the view helpdesk / H3lp-Pa55; Superview SUPPORT secret Supp-Pa55 (requirement 3; one view, one superview, one user only)', st => {
  const v = s.D('R2').cfg.t3.view; v.on = true; v.name = 'SHOWVIEW'; v.pass = 'Sh0w-Pa55'; v.cmds = 'all show';
  v.user = 'helpdesk'; v.userPass = 'H3lp-Pa55'; v.superOn = true; v.superName = 'SUPPORT'; v.superPass = 'Supp-Pa55'; });
s.hand('R2 Topic 3 NTP: "an NTP client", NTP server 0.sg.pool.ntp.org, untick "Authenticated (key 1)" (requirement 4: an Internet source has no key)', st => {
  const n = s.D('R2').cfg.t3.ntp; n.mode = 'client'; n.server = '0.sg.pool.ntp.org'; n.auth = false; });
s.hand('R2 Custom ACL: extended NO-SSH-IN on G0/0/0 in: "deny tcp any 172.17.9.13 22", "permit ip any any" (requirement 2; part 3: on G0/0/0, packets coming in from the ISP)', st => {
  s.D('R2').cfg.acls.push({ name: 'NO-SSH-IN', kind: 'extended', rules: 'deny tcp any 172.17.9.13 22\npermit ip any any', port: 'GigabitEthernet0/0/0', dir: 'in' }); });

// By hand: fixes after reading the WARNINGS
s.hand('Appendix A boxes: NAT pool 203.149.210.26 to 203.149.210.30 (warning: the web server address .25 was inside the pool .25-.29)', st => {
  st.rack.raw.pool1 = '203.149.210.26'; st.rack.raw.pool2 = '203.149.210.30'; });

const R = s.save(__dirname);
// The page shows the parser views in a separate "Part 2" box; builder.txt (builder-lib) does not print it. Shown here for notes.md only.
R.configs.forEach(c => { if (c.part2 && c.part2.length) console.log('PART 2 of ' + c.name + ':\n' + c.part2.join('\n')); });
