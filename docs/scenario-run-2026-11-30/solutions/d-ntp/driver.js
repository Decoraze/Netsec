// Solves scenarios/d-ntp in the HTML builder, from the "Question" part of its paper.md only.
// NTP on top of Question 2 (a-q2): a-q2's steps are repeated first (same as solutions/a-q2), then the baseline is
// taken ("Show only the new lines"), then the NTP question.
const { session } = require('../../builder/builder-lib.js');
const s = session('d-ntp', '7E', 1);   // Appendix A, rack 7E, ISP1

// ===================== Question 2 (as in solutions/a-q2) =====================
s.device('fw', 'FW1'); s.device('router', 'R2'); s.device('pc', 'PC-B'); s.device('isp', 'ISP');
s.cable('FW1', 'E1/1', 'R2', 'G0/1/1');
s.cable('R2', 'G0/0/0', 'ISP', null);
s.cable('FW1', 'E1/3', 'PC-B', null);

s.question(`Rack 7E

Question 2

Set up the network topology as shown in Figure Q2. Configure firewall FW1 and edge router R2 according to the
given addressing table in Table Q2 so that PC-B is able to access the Internet and external attacker is able to
visit the Web server hosted at PC-B.

Refer to Appendix A at the end of the paper for the interface IP address of R2 G0/0/0 connecting to the ISP for
your network rack.

Similarly, refer to Appendix A for the public IP address block allocated for your network rack.

Figure Q2 in words:

- FW1 E1/1 connects to R2 G0/1/1.
- R2 G0/0/0 connects to the Internet (ISP).
- FW1 E1/3 connects to PC-B / Web server.

| Device | Interface | IP Address/Mask   |
|--------|-----------|-------------------|
| R2     | G0/0/0    | Refer Appendix A  |
| R2     | G0/1/1    | Suitable IP       |
| FW1    | E1/1      | 192.168.40.101/30 |
| FW1    | E1/3      | Suitable IP       |
| PC-B   | -         | 192.168.50.202/29 |

In addition, configure security on FW1 to defend against:

1. external attacker from conducting Slowloris attack on the Web server

And configure security on R2 to defend against:

2. internal users (PC-B) from sending spoof IP addresses out to the Internet

When ready, inform the examiner for demo.`);

s.table(`| R2     | G0/0/0    | Refer Appendix A  |
| R2     | G0/1/1    | Suitable IP       |
| FW1    | E1/1      | 192.168.40.101/30 |
| FW1    | E1/3      | Suitable IP       |
| PC-B   | -         | 192.168.50.202/29 |`);

s.hand('Appendix A typed by hand so the web server gets the FIRST usable public address (203.149.211.73), rack 7E values', st => {
  st.rack.mode = 'raw'; st.rack.raw = { edge: '172.17.9.165/30', isp: '172.17.9.166', pub: '203.149.211.72/29', pool1: '', pool2: '', stat: '203.149.211.73' }; });
s.hand('FW1: Slowloris "per client" maximum = 10 (decided)', st => { s.D('FW1').cfg.connPer = '10'; });
s.hand('Appendix A box: NAT pool 203.149.211.74 - 203.149.211.78 (keeps the web server address .73 out of the pool, as the warning asks)', st => {
  st.rack.raw.pool1 = '203.149.211.74'; st.rack.raw.pool2 = '203.149.211.78'; });

// ===================== Question 2 (continued): NTP =====================
s.baseline();   // the student ticks "Show only the new lines"

s.question(`Rack 7E

Question 2 (continued)

Your Question 2 network (Figure Q2, Table Q2) is already working. Without removing anything, configure NTP with
authentication using key SUPERSECRET so that R2 is synchronising its clock with a suitable Internet time source and
FW1 is synchronising its clock with R2.

When ready, inform the examiner for demo.`);

// After the first run: this paste ("Rack 7E") put Appendix A back on the formula and the update changed R2's NAT
// (static .78, pool .73-.77). The student types the Appendix A box again, as in Question 2.
s.hand('Appendix A box typed again after the paste reset it (static 203.149.211.73, pool 203.149.211.74 - .78)', st => {
  st.rack.mode = 'raw'; st.rack.raw = { edge: '172.17.9.165/30', isp: '172.17.9.166', pub: '203.149.211.72/29', pool1: '203.149.211.74', pool2: '203.149.211.78', stat: '203.149.211.73' }; });

// The paste only gives a hint for NTP: the Topic 3 NTP boxes are filled by hand, with the decided values
s.hand('Secrets: NTP key = SUPERSECRET (given by the paper)', st => { st.secrets.ntpKey = 'SUPERSECRET'; });
s.hand('R2 Topic 3 NTP: "an NTP client", Authenticated (key 1) ticked, NTP server = 0.sg.pool.ntp.org (decided)', st => {
  const n = s.D('R2').cfg.t3.ntp; n.mode = 'client'; n.auth = true; n.server = '0.sg.pool.ntp.org'; });
s.hand('FW1 Topic 3 NTP: "an NTP client", Authenticated (key 1) ticked, NTP server = 192.168.40.102 (decided: R2 towards FW1)', st => {
  const n = s.D('FW1').cfg.t3.ntp; n.mode = 'client'; n.auth = true; n.server = '192.168.40.102'; });

s.save(__dirname);
