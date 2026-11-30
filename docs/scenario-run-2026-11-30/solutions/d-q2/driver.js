// Solves scenarios/d-q2 in the HTML builder, from the student-visible part of its paper.md only (up to "## Asked").
// The paper has no rack label and no Appendix A (its own formula, x = 20 decided), so no rack is set and the values are typed.
// The paper's FW is the rack's FW1; FW G0/1 = e1/1, FW G0/2 = e1/2 (Decided by the student).
const { session } = require('../../builder/builder-lib.js');
const s = session('d-q2', null);

// Figure: devices and cables (rack names and ports)
s.device('router', 'R2'); s.device('fw', 'FW1'); s.device('pc', 'PC-C'); s.device('isp', 'ISP');
s.cable('R2', 'G0/0/0', 'ISP', null);
s.cable('FW1', 'E1/1', 'R2', 'G0/0/1');
s.cable('FW1', 'E1/2', 'PC-C', null);

// The question text, pasted as it is
s.question(`Question 2:
Set up the network topology as shown. Configure firewall FW and edge router R2 according to the given addressing table so that PC-C is able to access the Internet and external attacker is able to visit the Web server running XAMPP at PC-C.
The interface IP address of R2 G0/0/0 connecting to the ISP is 172.27.47.8(x - 1)+1/29, where x ranges from 1 to 20 corresponding to your rack number; e.g. rack 1 will be 8(1 - 1)+1 = 1, i.e. 172.27.47.1, and so on. The corresponding IP address of ISP is 172.27.47.8(x - 1)+2/29.
The public IP address block allocated is 129.126.164.8(x - 1)/29, where x ranges from 1 to 20 corresponding to your rack number. Web server PC-C should be reachable via public IP address 129.126.164.8(x - 1)+5/30; e.g. rack 20 will be 8(20 - 1)+5 = 157, i.e. 129.126.164.157, and so on.
Configure NTP with authentication using key SUPERSECRET so that R2 is synchronising its clock with a suitable Internet time source and FW is synchronising its clock with R2.
In addition, configure security on FW to defend against:
- external attacker from conducting Slowloris attack on the Web server
And configure security on R2 to defend against:
- internal users from sending spoof IP addresses out to the Internet
When done, inform the examiner immediately and continue working on other question.`);

// Table, pasted as printed
s.table(`| R2   | G0/0/0    | 172.27.47.8(x - 1)+1/29 |
|      | G0/0/1    | Suitable IP |
| FW   | G0/1      | 192.168.2.101/30 |
|      | G0/2      | Suitable IP |
| PC-C | -         | Actual IP address configured on PC-C 129.126.164.8(x - 1)+5/30 |`);

// Decided by the student: rack x = 20, values worked out from the paper's formula, typed in the Appendix A boxes
s.hand('Appendix A typed by hand (paper formula, x = 20): R2 G0/0/0 172.27.47.153/29, ISP 172.27.47.154, public block 129.126.164.152/29', st => {
  st.rack.mode = 'raw'; st.rack.raw = { edge: '172.27.47.153/29', isp: '172.27.47.154', pub: '129.126.164.152/29', pool1: '', pool2: '', stat: '' }; });
// Table rows the paste box could not read (formula cells, FW vs FW1): typed in the grid
s.address('R2', 'G0/0/0', '172.27.47.153', 29);
s.address('FW1', 'E1/1', '192.168.2.101', 30);
s.address('PC-C', null, '129.126.164.157', 30);
// Paper: PC-C carries the public address itself ("no error"), so no translation anywhere
s.hand('R2: tick "No NAT" (PC-C carries a public address; Decided: translation none)', st => { s.D('R2').cfg.noNat = true; });
// NTP with authentication, key SUPERSECRET: R2 client of an Internet time source, FW1 client of R2
s.hand('Names and secrets: NTP key = SUPERSECRET (given by the paper)', st => { st.secrets.ntpKey = 'SUPERSECRET'; });
s.hand('R2 Topic 3: NTP client, server 0.sg.pool.ntp.org (Decided: the Internet time source), authentication on', st => {
  const n = s.D('R2').cfg.t3.ntp; n.mode = 'client'; n.server = '0.sg.pool.ntp.org'; n.auth = true; });
s.hand('FW1 Topic 3: NTP client, server box left empty (the builder takes R2), authentication on', st => {
  const n = s.D('FW1').cfg.t3.ntp; n.mode = 'client'; n.auth = true; });
// Slowloris limit: 10 connections per client (Decided)
s.hand('FW1: Slowloris per-client connection limit = 10 (Decided by the student)', st => { s.D('FW1').cfg.connPer = '10'; });
// After reading WARNINGS ("Slowloris defence needs the web server: tick the Web role"): the paper's web server is PC-C
s.hand('PC-C: tick the Web server role (paper: "Web server running XAMPP at PC-C"; asked by the Checks tab)', st => { s.D('PC-C').cfg.roles.web = true; });

s.save(__dirname);
