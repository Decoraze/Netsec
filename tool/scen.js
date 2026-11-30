// Drives the real UI in headless Chromium for the past-paper scenarios and checks the output.
const {chromium}=require('playwright');
const E=require('./engine.js');
const FILE='file://'+process.cwd()+'/ict2217-topology-config-builder.html';
const Q1=`Set up the network topology as shown in Figure 1 where router R1 is to function as DHCP server, DSW1 and DSW2 are distribution switches with redundancy so that if DSW1 or DSW2 is down, PCs in VLAN 10 and VLAN 20 are still able to communicate in the network. With reference to the addressing table in Table 1, configure R1, DSW1, DSW2, SW1, and SW2 where necessary so that PC-A when connected to SW1 on any port G1/0/2-11 will obtain suitable IP addresses for VLAN 10, and when connected on any port G1/0/13-23 will obtain suitable IP addresses for VLAN 20 from the DHCP server running at router R1. Any additional users including internal attackers connecting to any port G1/0/2-11 or G1/0/13-23 will also be able to obtain suitable IP addresses from the DHCP server R1 and ping PC-A. In addition, configure security on SW1 to defend against internal attackers from conducting: DHCP starvation attack on VLAN 10 only ARP poisoning attack on VLAN 20 only When done, inform the examiner for demo. (Only 1 try per question to be fair.)`;
const Q2head=`Set up the network topology as shown in Figure 2. Configure firewall FW1 and edge router R2 according to the given addressing table in Table 2 so that PC-B is able to access the Internet and external attacker is able to visit the Web server hosted at PC-B. Refer to Appendix A at the end of the paper for the interface IP address of R2 G0/0/0 connecting to the ISP for your network rack. Similarly, refer to Appendix A for the public IP address block allocated for your network rack. `;
const Q2=Q2head+`Configure security on FW1 to defend against external attackers from conducting: Slowloris attacks on the Web server In addition, configure security on R2 to defend against PC-B from conducting: IP addess spoofing out to the Internet When done, inform the examiner for demo.`;
const Q2alt=Q2head+`In addition, configure security to defend against external attackers from conducting: Ping sweeping and port scanning attacks When ready, inform the examiner for demo.`;
const T1=`R1 G0/0/1 192.168.30.81 /29 - -\nPC-A G1/0/2-11 DHCP /24 192.168.10.1 8.8.8.8\nG1/0/13-23 DHCP /24 192.168.20.1 8.8.8.8`;
const T2=`R2 G0/0/0 Refer Appendix A\nG0/0/1 Suitable IP\nFW1 E1/1 192.168.40.101/30\nE1/3 Suitable IP\nPC-B - 192.168.50.202/29`;

let page, clicks=0, keys=0, drags=0, fails=0, log=[];
function ok(c,msg){ if(!c){ fails++; log.push('   FAIL: '+msg); } }
async function state(){ return page.evaluate(()=>JSON.parse(JSON.stringify(window.TOOL.state))); }
async function cfgs(){ return page.evaluate(()=>window.TOOL.result.configs.map(k=>({name:k.name,lines:k.lines,inc:k.inc||null,gone:k.gone||null,ver:k.ver}))); }
async function result(){ return page.evaluate(()=>({warns:window.TOOL.result.warns.map(w=>w.m),paths:window.TOOL.result.paths.map(p=>({ok:p.ok,t:p.from+' -> '+p.to+': '+p.text})),auto:window.TOOL.result.auto.length})); }
async function top(){ await page.evaluate(()=>window.scrollTo(0,0)); }
async function cbox(){ return (await page.$('#canvas')).boundingBox(); }
async function devPos(name){ const b=await cbox(); const d=await page.evaluate(n=>{ const d=window.TOOL.state.devices.find(x=>x.name===n); return d?{x:d.x,y:d.y}:null; },name); if(!d) throw new Error('no device '+name); return {x:b.x+d.x,y:b.y+d.y}; }
async function drop(type,x,y,rename){ await top(); const pb=await (await page.$('#pal-'+type)).boundingBox(), b=await cbox();
  await page.mouse.move(pb.x+pb.width/2,pb.y+pb.height/2); await page.mouse.down(); await page.mouse.move(b.x+x-30,b.y+y-20,{steps:4}); await page.mouse.move(b.x+x,b.y+y,{steps:3}); await page.mouse.up(); drags++;
  if(rename){ await page.mouse.dblclick(b.x+x,b.y+y); clicks+=2; await page.waitForFunction(()=>document.activeElement&&document.activeElement.dataset&&document.activeElement.dataset.p==='D.name',null,{timeout:2000}); await page.keyboard.press('Control+A'); await page.keyboard.type(rename); await page.keyboard.press('Enter'); keys+=rename.length+1; await page.waitForTimeout(40); } }
async function pick(port){ const full=E.expandPort(port); await page.click('#picker button[data-port="'+full+'"]'); clicks++; }
async function cable(a,ap,b,bp){ await top(); const on=await page.evaluate(()=>document.getElementById('bCable').className==='on'); if(!on){ await page.keyboard.press('c'); keys++; }
  let p=await devPos(a); await page.mouse.click(p.x,p.y); clicks++; if(ap) await pick(ap);
  p=await devPos(b); await page.mouse.click(p.x,p.y); clicks++; if(bp) await pick(bp); await page.waitForTimeout(30); }
async function esc(){ await page.keyboard.press('Escape'); keys++; }
async function rclick(name){ await top(); const p=await devPos(name); await page.mouse.click(p.x,p.y,{button:'right'}); clicks++; await page.waitForTimeout(40); }
async function tick(path){ await page.check('#panel [data-p="'+path+'"]'); clicks++; await page.waitForTimeout(30); }
async function type(sel,text){ await page.click(sel); clicks++; await page.keyboard.press('Control+A'); await page.keyboard.type(text); keys+=text.length; }
async function fillBig(sel,text){ await page.fill(sel,text); keys+=text.length; }   // typing a paragraph: counted as keystrokes
async function addRange(ports,vlan,flags){ await page.click('#panel [data-act="addRange"]'); clicks++; await page.waitForTimeout(40);
  const n=await page.evaluate(()=>document.querySelectorAll('#panel .rng input[data-p$=".ports"]').length)-1;
  if(ports!==null) await type('#panel [data-p="D.cfg.ranges.'+n+'.ports"]',ports);
  await type('#panel [data-p="D.cfg.ranges.'+n+'.vlan"]',String(vlan)); for(const f of flags) await tick('D.cfg.ranges.'+n+'.d.'+f); }
async function detect(text){ const open=await page.evaluate(()=>document.getElementById('qBox').open); if(!open){ await page.click('#qBox summary'); clicks++; }
  await fillBig('#qText',text); await page.click('#bDetect'); clicks++; await page.waitForTimeout(80);
  return page.evaluate(()=>[].map.call(document.querySelectorAll('#qChips .chip'),c=>c.textContent.replace('✕','').trim())); }
async function table(text){ await fillBig('#tText',text); await page.click('#bTable'); clicks++; await page.waitForTimeout(80); return page.evaluate(()=>[].map.call(document.querySelectorAll('#tRep li'),l=>l.textContent)); }
function has(cs,dev,lines,label){ const k=cs.find(c=>c.name===dev); if(!k){ ok(false,label+': no config for '+dev); return; } for(const l of lines) ok(k.lines.includes(l),label+': '+dev+' is missing "'+l+'"'); }
function hasNot(cs,dev,res,label){ const k=cs.find(c=>c.name===dev); if(!k) return; for(const re of res) ok(!k.lines.some(l=>re.test(l)),label+': '+dev+' must not contain '+re); }
function same(cs,preset,label,only){ const want=E.run(E.preset(preset)).configs; for(const w of want){ if(only&&!only.includes(w.name)) continue; const g=cs.find(c=>c.name===w.name); if(!g){ ok(false,label+': missing device '+w.name); continue; }
    const a=g.lines.join('\n'), b=w.lines.join('\n'); if(a!==b){ const ga=g.lines, wa=w.lines; let d=[]; wa.forEach(l=>{ if(!ga.includes(l)) d.push('- '+l); }); ga.forEach(l=>{ if(!wa.includes(l)) d.push('+ '+l); }); ok(false,label+': '+w.name+' differs from the reference:\n      '+(d.join('\n      ')||'(same lines, different order)')); } } }
function reset(){ clicks=0; keys=0; drags=0; }
function report(name,t0){ log.push(`== ${name}: ${drags} drags, ${clicks} clicks, ${keys} keystrokes, built by the script in ${((Date.now()-t0)/1000).toFixed(1)} s`); }

async function buildQ1(){ // Figure 1
  await drop('router',110,70); await drop('l2sw',330,380); await drop('l2sw',330,70); await drop('l3sw',190,220); await drop('l3sw',470,220); await drop('pc',330,500);
  await cable('R1','G0/0/1','SW2','G1/0/1'); await cable('SW2','G1/0/12','DSW1','G1/0/13'); await cable('SW2','G1/0/13','DSW2','G1/0/13'); await cable('DSW1','G1/0/12','DSW2','G1/0/12'); await cable('DSW1','G1/0/1','SW1','G1/0/1'); await cable('DSW2','G1/0/24','SW1','G1/0/24'); await cable('PC-A',null,'SW1','G1/0/2'); await esc(); }
async function buildQ2(x0){ // Figure 2 (x0 = horizontal offset)
  await drop('fw',x0,70); await drop('router',x0+190,70,'R2'); await drop('isp',x0+190,230); await drop('pc',x0,230,'PC-B');
  await cable('FW1','E1/1','R2','G0/0/1'); await cable('R2','G0/0/0','ISP',null); await cable('FW1','E1/3','PC-B',null); await esc(); }

(async()=>{
  const br=await chromium.launch(); page=await br.newPage({viewport:{width:1500,height:950}});
  page.on('dialog',d=>d.accept()); const errs=[]; page.on('pageerror',e=>errs.push(e.message)); page.on('console',m=>{ if(m.type()==='error') errs.push(m.text()); });
  const ext=[]; page.on('request',r=>{ if(!/^(file|blob|data):/.test(r.url())) ext.push(r.url()); });
  await page.goto(FILE); await page.click('#bNew');

  /* ---------- S1 ---------- */
  let t0=Date.now(); reset(); await buildQ1();
  let chips=await detect(Q1); log.push('   S1 detector: '+chips.join(' | '));
  ok(chips.some(c=>/SW1: ports G1\/0\/2-11 = VLAN 10/.test(c)),'S1 detector: range VLAN 10'); ok(chips.some(c=>/SW1: ports G1\/0\/13-23 = VLAN 20/.test(c)),'S1 detector: range VLAN 20');
  ok(chips.some(c=>/R1 = DHCP server/.test(c)),'S1 detector: R1 DHCP server'); ok(chips.some(c=>/SW1 \/ VLAN 10 → DHCP starvation/.test(c)),'S1 detector: starvation on VLAN 10'); ok(chips.some(c=>/SW1 \/ VLAN 20 → ARP poisoning/.test(c)),'S1 detector: DAI on VLAN 20');
  let rep=await table(T1); log.push('   S1 table: '+rep.join(' | ')); ok(rep.length===3&&rep.every(r=>r.startsWith('✓')),'S1 table: all 3 rows read');
  let cs=await cfgs(), rs=await result();
  same(cs,'A1','S1');
  has(cs,'R1',[' ip address 192.168.30.81 255.255.255.248','ip dhcp excluded-address 192.168.10.1 192.168.10.3','ip dhcp pool VLAN10-POOL',' network 192.168.10.0 255.255.255.0',' default-router 192.168.10.1',' dns-server 8.8.8.8','ip dhcp excluded-address 192.168.20.1 192.168.20.3','ip dhcp pool VLAN20-POOL','ip route 192.168.10.0 255.255.255.0 192.168.30.86','ip route 192.168.20.0 255.255.255.0 192.168.30.86'],'S1');
  has(cs,'DSW1',['ip routing','spanning-tree mode rapid-pvst','spanning-tree vlan 10,20 root primary',' no switchport',' ip address 192.168.30.82 255.255.255.248',' switchport trunk allowed vlan 10,20',' ip address 192.168.10.2 255.255.255.0',' ip helper-address 192.168.30.81',' standby 10 ip 192.168.10.1',' standby 10 priority 110',' standby 10 preempt',' standby 20 ip 192.168.20.1',' standby 1 ip 192.168.30.86',' standby 1 priority 110',' standby 1 preempt'],'S1'); hasNot(cs,'DSW1',[/^ip route 0\.0\.0\.0/],'S1 (no default route needed in Question 1)'); hasNot(cs,'R1',[/192\.168\.30\.8[23]$/],'S1 (routes use the virtual address)');
  has(cs,'DSW2',['spanning-tree vlan 10,20 root secondary',' ip address 192.168.30.83 255.255.255.248',' ip address 192.168.10.3 255.255.255.0',' ip address 192.168.20.3 255.255.255.0',' standby 10 preempt',' standby 1 ip 192.168.30.86',' standby 1 preempt'],'S1'); hasNot(cs,'DSW2',[/priority 110/,/^ip route 0\.0\.0\.0/],'S1');
  has(cs,'SW1',['ip dhcp snooping','ip dhcp snooping vlan 10,20','no ip dhcp snooping information option','ip arp inspection vlan 20','interface range GigabitEthernet1/0/2 - 11','interface range GigabitEthernet1/0/13 - 23',' ip dhcp snooping limit rate 10',' ip dhcp snooping trust',' ip arp inspection trust'],'S1');
  hasNot(cs,'SW1',[/port-security/,/ip verify source/,/bpduguard/,/nonegotiate/,/vlan 999/],'S1 no dumping');
  { const k=cs.find(c=>c.name==='SW1'), i=k.lines.indexOf('interface range GigabitEthernet1/0/13 - 23'); ok(!k.lines.slice(i).some(l=>/limit rate/.test(l)),'S1: rate limit must be on the VLAN 10 range only'); }
  has(cs,'SW2',['interface range GigabitEthernet1/0/1 , GigabitEthernet1/0/12 - 13',' switchport mode access',' switchport access vlan 1'],'S1'); hasNot(cs,'SW2',[/^vlan /,/snooping/,/trunk/],'S1');
  ok(!cs.some(c=>/FW|R2/.test(c.name)),'S1: no firewall or edge config'); ok(rs.warns.length===0,'S1 warnings: '+rs.warns.join(' / ')); ok(rs.paths.every(p=>p.ok),'S1 path check: '+rs.paths.filter(p=>!p.ok).map(p=>p.t).join(' / '));
  report('S1 (Question 1, empty canvas, with the detector and the table box)',t0); await page.screenshot({path:'shots/s1.png'});

  /* ---------- S3 part 1: mark Q1, add Q2 on the same canvas ---------- */
  await page.click('#bBase'); await page.waitForTimeout(60);
  t0=Date.now(); reset(); await buildQ2(640);
  chips=await detect(Q2); log.push('   S2 detector: '+chips.join(' | '));
  ok(chips.some(c=>/PC-B = web server/.test(c)),'S2 detector: PC-B web'); ok(chips.some(c=>/FW1 → Slowloris/.test(c)),'S2 detector: Slowloris on FW1'); ok(chips.some(c=>/R2 → IP spoofing out/.test(c)),'S2 detector: ANTI-SPOOF on R2');
  rep=await table(T2); log.push('   S2 table: '+rep.join(' | ')); ok(rep.length===5&&rep.every(r=>r.startsWith('✓')),'S2 table: all 5 rows read');
  cs=await cfgs(); rs=await result();
  same(cs,'A2','S2 (drawn next to Q1)',['FW1','R2']); same(cs,'A1','Q1 devices unchanged after drawing Q2',['SW1','SW2','DSW1','DSW2','R1']);
  for(const n of ['SW1','SW2','DSW1','DSW2','R1']) ok(cs.find(c=>c.name===n).inc.length===0,'After Q2 is drawn, '+n+' must have no new lines, got: '+cs.find(c=>c.name===n).inc.join(' / '));
  has(cs,'FW1',['interface Ethernet1/1',' no switchport',' nameif outside',' security-level 0',' ip address 192.168.40.101 255.255.255.252','interface Ethernet1/3',' nameif dmz',' security-level 50',' ip address 192.168.50.201 255.255.255.248','route outside 0.0.0.0 0.0.0.0 192.168.40.102','access-list OUTSIDE-IN extended permit tcp any host 192.168.50.202 eq www','access-group OUTSIDE-IN in interface outside','access-list WEB-TRAFFIC extended permit tcp any host 192.168.50.202 eq www','class-map WEB-CLASS',' match access-list WEB-TRAFFIC','policy-map WEB-POLICY',' class WEB-CLASS','  set connection conn-max 100 per-client-max 5','service-policy WEB-POLICY interface outside'],'S2');
  hasNot(cs,'FW1',[/embryonic/,/icmp deny/,/Vlan1/],'S2 no dumping');
  has(cs,'R2',['ip access-list extended ANTI-SPOOF',' 10 permit ip 192.168.50.200 0.0.0.7 any',' 20 permit ip 192.168.40.100 0.0.0.3 any',' 100 deny ip any any log',' ip address 172.17.9.17 255.255.255.252',' ip nat outside',' ip address 192.168.40.102 255.255.255.252',' ip nat inside',' ip access-group ANTI-SPOOF in','ip access-list standard NAT-INSIDE',' permit 192.168.50.200 0.0.0.7','ip nat pool PUBLIC 203.149.210.33 203.149.210.37 netmask 255.255.255.248','ip nat inside source list NAT-INSIDE pool PUBLIC overload','ip nat inside source static 192.168.50.202 203.149.210.38','ip route 0.0.0.0 0.0.0.0 172.17.9.18','ip route 192.168.50.200 255.255.255.248 192.168.40.101'],'S2');
  hasNot(cs,'R2',[/EDGE-IN/,/no ip unreachables/],'S2 no dumping');
  ok(rs.warns.length===0,'S2 warnings: '+rs.warns.join(' / ')); ok(rs.paths.every(p=>p.ok),'S2 path check: '+rs.paths.filter(p=>!p.ok).map(p=>p.t).join(' / '));
  report('S2 (Question 2 drawn next to Question 1)',t0);

  /* ---------- S3: mark again, join ---------- */
  await page.click('#bBase'); await page.waitForTimeout(60);
  t0=Date.now(); reset(); await cable('SW2','G1/0/2','FW1','E1/2'); await esc();
  cs=await cfgs(); rs=await result(); same(cs,'A3','S3');
  const inc=n=>cs.find(c=>c.name===n).inc;
  log.push('   S3 new lines only:'); for(const c of cs) log.push('     '+c.name+': '+(c.inc.length?c.inc.filter(l=>!/^(enable|configure terminal|end|copy running-config startup-config|write memory)$/.test(l)).join(' ; '):'(nothing new)'));
  ok(inc('SW1').length===0,'S3: SW1 must have nothing new');
  for(const l of ['interface GigabitEthernet1/0/2',' switchport mode access',' switchport access vlan 1',' no shutdown']) ok(inc('SW2').includes(l),'S3 SW2 new line: '+l);
  for(const l of ['ip route 0.0.0.0 0.0.0.0 192.168.30.84']) { ok(inc('DSW1').includes(l),'S3 DSW1 new line: '+l); ok(inc('DSW2').includes(l),'S3 DSW2 new line: '+l); }
  for(const dv of ['SW1','SW2','DSW1','DSW2','R1','FW1','R2']) ok(!inc(dv).some(l=>/^\s*no /.test(l)&&!/^ no (switchport|nameif|security-level|ip address)$/.test(l)&&l.trim()!=='no shutdown'),'S3 '+dv+': nothing is removed (paper: do not remove existing configurations): '+inc(dv).filter(l=>/^\s*no /.test(l)).join(' ; '));
  ok(inc('R1').includes('ip route 0.0.0.0 0.0.0.0 192.168.30.84'),'S3 R1 default route to FW1');
  for(const l of ['interface Vlan1',' no nameif','interface Ethernet1/2',' no switchport',' nameif inside',' security-level 100',' ip address 192.168.30.84 255.255.255.248','route inside 192.168.10.0 255.255.255.0 192.168.30.86','route inside 192.168.20.0 255.255.255.0 192.168.30.86']) ok(inc('FW1').includes(l),'S3 FW1 new line: '+l);
  ok(!inc('FW1').includes('interface Ethernet1/1')&&!inc('FW1').includes('class-map WEB-CLASS'),'S3 FW1: old interface / MPF lines must not be repeated');
  for(const l of ['ip access-list extended ANTI-SPOOF',' 30 permit ip 192.168.10.0 0.0.0.255 any',' 40 permit ip 192.168.20.0 0.0.0.255 any',' 50 permit ip 192.168.30.80 0.0.0.7 any','ip access-list standard NAT-INSIDE',' permit 192.168.10.0 0.0.0.255',' permit 192.168.20.0 0.0.0.255',' permit 192.168.30.80 0.0.0.7','ip route 192.168.10.0 255.255.255.0 192.168.40.101','ip route 192.168.20.0 255.255.255.0 192.168.40.101','ip route 192.168.30.80 255.255.255.248 192.168.40.101']) ok(inc('R2').includes(l),'S3 R2 new line: '+l);
  ok(!inc('R2').includes(' 10 permit ip 192.168.50.200 0.0.0.7 any')&&!inc('R2').includes('interface GigabitEthernet0/0/0'),'S3 R2: old lines must not be repeated');
  ok(rs.warns.length===0,'S3 warnings: '+rs.warns.join(' / ')); ok(rs.paths.every(p=>p.ok),'S3 path check: '+rs.paths.filter(p=>!p.ok).map(p=>p.t).join(' / '));
  ok(rs.paths.some(p=>/VLAN 10.*Internet: DSW1 → FW1 \(inside → outside\) → R2 \(NAT\) → ISP/.test(p.t)),'S3: PC-A to Internet path');
  report('S3 (join: one extra cable)',t0); await page.screenshot({path:'shots/s3.png',fullPage:true});
  // new-lines view in the UI
  await page.check('#onlyNew'); await page.waitForTimeout(60); const shown=await page.evaluate(()=>document.querySelector('.cfg[data-cfg="SW2"] pre').innerText); ok(/interface GigabitEthernet1\/0\/2/.test(shown)&&!/GigabitEthernet1\/0\/12/.test(shown),'S3: "only new lines" view of SW2 shows just the new port'); await page.uncheck('#onlyNew');

  /* ---------- S2 alone and S2-alt ---------- */
  await page.click('#bNew'); t0=Date.now(); reset(); await buildQ2(300);
  chips=await detect(Q2); rep=await table(T2); cs=await cfgs(); rs=await result(); same(cs,'A2','S2 alone'); ok(rs.warns.length===0,'S2 alone warnings: '+rs.warns.join(' / '));
  { const g=await page.evaluate(()=>window.TOOL.result.grid.filter(r=>r.t==='if').map(r=>r.dev+' '+r.iface+' '+(r.ip||r.autoIp)+(r.p?'/'+r.p:r.autoP)+' ['+r.src+'] '+r.rule)); log.push('   S2 auto-filled addresses: '+g.join(' | '));
    ok(g.some(x=>/R2 G0\/0\/1 192.168.40.102\/30 \[auto\] \/30 link: the other usable address/.test(x)),'S2: R2 G0/0/1 suitable IP'); ok(g.some(x=>/FW1 E1\/3 192.168.50.201\/29 \[auto\] first usable/.test(x)),'S2: FW1 E1/3 suitable IP'); ok(g.some(x=>/R2 G0\/0\/0 172.17.9.17\/30 \[appx\]/.test(x)),'S2: R2 G0/0/0 from Appendix A'); }
  report('S2 alone (empty canvas)',t0); await page.screenshot({path:'shots/s2.png'});
  await page.click('#bNew'); t0=Date.now(); reset(); await buildQ2(300);
  chips=await detect(Q2alt); log.push('   S2-alt detector: '+chips.join(' | ')); rep=await table(T2); cs=await cfgs(); rs=await result();
  ok(chips.some(c=>/FW1 → Ping sweep \/ port scan defence/.test(c)),'S2-alt detector: scan defence on FW1');
  has(cs,'FW1',['access-list OUTSIDE-IN extended permit tcp any host 192.168.50.202 eq www','access-group OUTSIDE-IN in interface outside','icmp deny any outside'],'S2-alt'); hasNot(cs,'FW1',[/WEB-POLICY/,/set connection/,/threat-detection/],'S2-alt no dumping'); hasNot(cs,'R2',[/ANTI-SPOOF/,/EDGE-IN/],'S2-alt no dumping');
  ok(rs.warns.length===0,'S2-alt warnings: '+rs.warns.join(' / ')); report('S2-alt (ping sweep / port scan version)',t0);

  /* ---------- S4: this year, all by hand (no detector) ---------- */
  await page.click('#bNew'); t0=Date.now(); reset();
  await drop('pc',110,470); await drop('l2sw',150,340); await drop('l2sw',390,340); await drop('pc',430,470); await drop('l3sw',270,180); await drop('fw',520,180); await drop('server',520,50,'PC-C'); await drop('server',520,330,'Web'); await drop('router',730,180); await drop('isp',880,180);
  await cable('DSW1','G1/0/1','FW1','E1/3'); await cable('DSW1','G1/0/2','SW1','G1/0/1'); await cable('DSW1','G1/0/3','SW2','G1/0/1'); await cable('SW1','G1/0/2','SW2','G1/0/2'); await cable('SW1','G1/0/3','PC-A',null); await cable('SW2','G1/0/5','PC-B',null);
  await cable('FW1','E1/1','R1','G0/0/1'); await cable('FW1','E1/2','Web',null); await cable('FW1','E1/4','PC-C',null); await cable('R1','G0/0/0','ISP',null); await esc();
  await rclick('SW1'); await addRange(null,10,['dai']); ok((await state()).devices.find(d=>d.name==='SW1').cfg.ranges[0].ports==='G1/0/3','S4: new range is pre-filled with the cabled PC port');
  await rclick('SW2'); await addRange(null,20,['ipsgm']);
  await rclick('PC-C'); await tick('D.cfg.roles.dhcp'); await tick('D.cfg.roles.tacacs'); await rclick('Web'); await tick('D.cfg.roles.web');
  await rclick('R1'); await page.click('#panel details[data-k="t3"] summary'); clicks++; await page.click('#panel [data-act="aaa:tac:con"]'); clicks++; await page.waitForTimeout(40);
  // addresses: two typed straight into the grid, the rest through the table box
  const fwId=(await state()).devices.find(d=>d.name==='FW1').id, webId=(await state()).devices.find(d=>d.name==='Web').id;
  await type('#grid [data-a="'+fwId+'|Ethernet1/1"][data-f="ip"]','192.168.40.101/30'); await page.keyboard.press('Tab'); keys++;
  await type('#grid [data-a="'+webId+'|NIC"][data-f="ip"]','192.168.50.202/29'); await page.keyboard.press('Tab'); keys++;
  await type('#grid [data-v="10"][data-f="gw"]','10.1.1.1/24'); await page.keyboard.press('Tab'); keys++;
  rep=await table(`FW1 E1/2 192.168.50.201/29\nFW1 E1/3 172.16.5.1/30\nFW1 E1/4 172.16.5.17/29\nPC-C - 172.16.5.18/29\nPC-B G1/0/5 DHCP /24 10.1.2.1`); ok(rep.length===5&&rep.every(r=>r.startsWith('✓')),'S4 table: '+rep.join(' | '));
  await page.waitForTimeout(250); cs=await cfgs(); rs=await result(); same(cs,'B','S4');
  has(cs,'SW1',['ip dhcp snooping vlan 10','no ip dhcp snooping information option','ip arp inspection vlan 10','interface range GigabitEthernet1/0/1 - 2',' ip dhcp snooping trust',' ip arp inspection trust'],'S4'); hasNot(cs,'SW1',[/ip verify source/,/port-security/],'S4 no dumping');
  has(cs,'SW2',['ip dhcp snooping vlan 20',' switchport port-security',' ip verify source mac-check',' ip dhcp snooping trust'],'S4'); hasNot(cs,'SW2',[/arp inspection/,/port-security maximum/],'S4 no dumping');
  has(cs,'DSW1',['ip routing','spanning-tree vlan 10,20 root primary',' ip address 172.16.5.2 255.255.255.252',' ip address 10.1.1.1 255.255.255.0',' ip helper-address 172.16.5.18',' ip address 10.1.2.1 255.255.255.0','ip route 0.0.0.0 0.0.0.0 172.16.5.1'],'S4'); hasNot(cs,'DSW1',[/standby/],'S4: one DSW, no HSRP');
  has(cs,'FW1',[' nameif outside',' nameif dmz',' nameif pcc',' nameif inside',' ip address 172.16.5.17 255.255.255.248','route outside 0.0.0.0 0.0.0.0 192.168.40.102','route inside 10.1.1.0 255.255.255.0 172.16.5.2','route inside 10.1.2.0 255.255.255.0 172.16.5.2','access-list OUTSIDE-IN extended permit tcp any host 192.168.50.202 eq www','access-list OUTSIDE-IN extended permit tcp host 192.168.40.102 host 172.16.5.18 eq tacacs','access-group OUTSIDE-IN in interface outside','  inspect icmp'],'S4');
  has(cs,'R1',['aaa new-model','tacacs server TAC-SRV',' address ipv4 172.16.5.18','aaa authentication login CON-AUTH group tacacs+ local','line console 0',' login authentication CON-AUTH','ip nat inside source static 192.168.50.202 203.149.210.38','ip route 0.0.0.0 0.0.0.0 172.17.9.18','ip route 10.1.1.0 255.255.255.0 192.168.40.101','ip route 172.16.5.16 255.255.255.248 192.168.40.101'],'S4'); hasNot(cs,'R1',[/line vty/,/authorization/,/accounting/,/login default/],'S4: console only');
  ok(rs.paths.every(p=>p.ok),'S4 path check: '+rs.paths.filter(p=>!p.ok).map(p=>p.t).join(' / ')); log.push('   S4 warnings: '+(rs.warns.join(' / ')||'none'));
  report('S4 (this year, all by hand: right-click menus, grid typing, table box)',t0); await page.screenshot({path:'shots/s4.png',fullPage:true});

  /* ---------- extra checks ---------- */
  // no dumping: bare topology
  await page.click('#bNew'); await drop('l2sw',200,300); await drop('l3sw',200,150); await drop('pc',200,430); await cable('SW1','G1/0/1','DSW1','G1/0/1'); await cable('PC-A',null,'SW1','G1/0/5'); await esc(); await rclick('SW1'); await addRange(null,30,[]);
  cs=await cfgs(); hasNot(cs,'SW1',[/snooping/,/arp inspection/,/port-security/,/verify source/,/bpduguard/,/nonegotiate/,/rapid-pvst/],'bare topology: no defence lines'); hasNot(cs,'DSW1',[/standby/,/root primary/],'bare topology: no redundancy');
  // undo + export/import round trip + autosave
  const before=JSON.stringify((await cfgs()).map(c=>c.lines)); await page.keyboard.press('Escape'); await page.mouse.click((await cbox()).x+700,(await cbox()).y+500); await page.keyboard.press('Control+z'); await page.waitForTimeout(80); await page.reload(); await page.waitForTimeout(200);
  ok((await state()).devices.length===3,'autosave: devices survive a reload');
  log.push(errs.length?('PAGE ERRORS: '+errs.join(' | ')):'No page errors.'); log.push(ext.length?('EXTERNAL REQUESTS: '+ext.join(' | ')):'No network requests (works offline).');
  if(errs.length||ext.length) fails++;
  console.log(log.join('\n')); console.log(fails?('\n'+fails+' CHECK(S) FAILED'):'\nALL CHECKS PASSED'); await br.close(); process.exit(fails?1:0);
})().catch(e=>{ console.log(log.join('\n')); console.error('HARNESS ERROR',e); process.exit(2); });
