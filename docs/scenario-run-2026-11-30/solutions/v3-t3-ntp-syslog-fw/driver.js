// Solves scenarios/v3-t3-ntp-syslog-fw in the HTML builder, from parts 1 to 4 of its paper.md only.
const { session } = require('../../builder/builder-lib.js');
const s = session('v3-t3-ntp-syslog-fw', '1C', 1);

// Part 2 and part 4: devices and cables
s.device('router', 'R2'); s.device('fw', 'FW1'); s.device('pc', 'PC-S'); s.device('pc', 'PC-B'); s.device('isp', 'ISP');
s.cable('R2', 'G0/0/0', 'ISP', null);
s.cable('R2', 'G0/0/1', 'FW1', 'E1/1');
s.cable('FW1', 'E1/2', 'PC-S', null);
s.cable('FW1', 'E1/3', 'PC-B', null);

// Part 1: the question text, pasted as it is
s.question(`Set up the network topology as shown in Figure Q2. Configure firewall FW1 and edge router R2 according to the
given addressing table in Table Q2 so that PC-B is able to access the Internet and external attacker is able to
visit the Web server hosted at PC-B. PC-S is the log server of the network (Tftpd64, Syslog server tab). PC-S does
not need Internet access and must not be reachable from the Internet.

Refer to Appendix A at the end of the paper for the interface IP address of R2 G0/0/0 connecting to the ISP for
your network rack.

Similarly, refer to Appendix A for the public IP address block allocated for your network rack.

In addition:

1. R2 is synchronising its clock with the Internet time servers 216.239.35.0 (preferred) and 216.239.35.4.
2. FW1 is synchronising its clock with R2, with NTP authentication using key number 12, key Clock-K3y-1C. FW1
   sends its time requests from its outside interface.
3. R2 accepts time only from its two Internet time servers and gives time only to FW1.
4. R2 sends its log messages of severity 4 (warnings) and more serious to the Syslog server on PC-S. Every log
   line carries date and time with milliseconds. R2 also keeps its log messages of severity 6 (informational)
   and more serious in its own memory, and no longer prints log messages on its console.
5. Configure FW1 so that the log messages of R2 reach PC-S. Nothing else from outside may enter the inside
   network.

When ready, inform the examiner for demo.`);

// Part 3: Table Q2, pasted as printed
s.table(`| R2 | G0/0/0 | Refer to Appendix A | Refer to Appendix A | - | - |
| R2 | G0/0/1 | Suitable IP | 255.255.255.252 | - | - |
| FW1 | E1/1 | 10.1.40.1 | 255.255.255.252 | - | - |
| FW1 | E1/2 | Suitable IP | 255.255.255.0 | - | - |
| FW1 | E1/3 | Suitable IP | 255.255.255.248 | - | - |
| PC-S | NIC | 172.16.60.10 | 255.255.255.0 | Suitable IP | - |
| PC-B | NIC | 172.16.50.2 | 255.255.255.248 | Suitable IP | 8.8.8.8 |`);

// By hand: part 3 "Decided by the student" and part 1 requirements
s.hand('Appendix A typed by hand so the web server gets the FIRST usable public address (part 3: 203.149.210.25)', st => {
  st.rack.mode = 'raw'; st.rack.raw = { edge: '172.17.9.13/30', isp: '172.17.9.14', pub: '203.149.210.24/29', pool1: '', pool2: '', stat: '203.149.210.25' }; });
s.hand('PC-S: tick the role "Syslog server" (part 1: PC-S is the log server, Tftpd64)', st => { s.D('PC-S').cfg.roles.syslog = true; });
s.hand('Names and secrets: NTP key text Clock-K3y-1C (requirement 2)', st => { st.secrets.ntpKey = 'Clock-K3y-1C'; });
s.hand('R2 Topic 3 NTP: "an NTP client", NTP server IP 216.239.35.0 (the preferred one; one server box), keep "Authenticated (key 1)" so R2 holds the key (requirement 1; part 3: R2 holds the key and trusts it)', st => {
  const n = s.D('R2').cfg.t3.ntp; n.mode = 'client'; n.server = '216.239.35.0'; n.auth = true; });
s.hand('FW1 Topic 3 NTP: "an NTP client", server left on auto (R2), keep "Authenticated (key 1)" (requirement 2)', st => {
  const n = s.D('FW1').cfg.t3.ntp; n.mode = 'client'; n.server = ''; n.auth = true; });
s.hand('R2 Topic 3 Syslog: on, level "4 warnings", server auto (PC-S), source interface G0/0/1, tick "Timestamps on log messages" (requirement 4; part 3: log source 10.1.40.2)', st => {
  const y = s.D('R2').cfg.t3.syslog; y.on = true; y.level = 'warnings'; y.server = ''; y.src = 'G0/0/1'; y.ts = true; });

// By hand: fixes after reading the WARNINGS
s.hand('Appendix A boxes: NAT pool 203.149.210.26 to 203.149.210.30 (warning: the web server address .25 was inside the pool .25-.29)', st => {
  st.rack.raw.pool1 = '203.149.210.26'; st.rack.raw.pool2 = '203.149.210.30'; });
s.hand('FW1 Zones: E1/2 nameif "inside", level 100 (part 3; ticking the Syslog role had made it "pcs", level 50)', st => {
  s.D('FW1').cfg.zones['Ethernet1/2'] = { name: 'inside', level: '100' }; });

s.save(__dirname);
