// checks for the fixes made after the two review agents (28 Nov)
const {chromium}=require('playwright'); const E=require('./engine.js');
let fails=0; const ok=(c,m)=>{ if(!c){ fails++; console.log('   FAIL: '+m); } };
const cfg=(r,n)=>r.configs.find(c=>c.name===n).lines;
(async()=>{
  // 1. gateway is the last usable address: HSRP addresses count down
  let st=E.preset('A1'); st.vlans['10'].gw='192.168.10.254'; let r=E.run(st);
  ok(cfg(r,'DSW1').includes(' ip address 192.168.10.252 255.255.255.0'),'gw .254: DSW1 = .252, got '+cfg(r,'DSW1').filter(l=>/ip address 192.168.10/.test(l)));
  ok(cfg(r,'DSW2').includes(' ip address 192.168.10.253 255.255.255.0'),'gw .254: DSW2 = .253, got '+cfg(r,'DSW2').filter(l=>/ip address 192.168.10/.test(l)));
  ok(cfg(r,'DSW1').includes(' standby 10 ip 192.168.10.254'),'gw .254: virtual stays .254');
  ok(cfg(r,'R1').includes('ip dhcp excluded-address 192.168.10.252 192.168.10.254'),'gw .254: excluded range, got '+cfg(r,'R1').filter(l=>/excluded/.test(l)));
  ok(!r.configs.some(c=>c.lines.some(l=>/192\.168\.10\.255 255|192\.168\.11\./.test(l))),'gw .254: no broadcast or next-subnet address');
  // 2. gateway typed, prefix left blank: /24 assumed with a warning
  st=E.preset('A1'); st.vlans['10'].prefix=''; r=E.run(st);
  ok(cfg(r,'R1').includes(' network 192.168.10.0 255.255.255.0'),'blank prefix: pool still written');
  ok(r.warns.some(w=>/VLAN 10: no prefix typed/.test(w.m)),'blank prefix: warning shown');
  // 3. VLAN box with a port range in it
  st=E.preset('A1'); const sw1=st.devices.find(d=>d.name==='SW1'); sw1.cfg.ranges[0].vlan='G1/0/2-11'; r=E.run(st);
  ok(r.warns.some(w=>/is not a VLAN number/.test(w.m)),'non-numeric VLAN: warning shown');
  ok(!r.configs.some(c=>c.lines.some(l=>/vlan G1/i.test(l))),'non-numeric VLAN: never written into a config');
  // 4. Uplink HSRP off = the old cheat-sheet routes (one through each switch)
  st=E.preset('A1'); st.opts.seg=false; r=E.run(st);
  ok(cfg(r,'R1').includes('ip route 192.168.10.0 255.255.255.0 192.168.30.82')&&cfg(r,'R1').includes('ip route 192.168.10.0 255.255.255.0 192.168.30.83'),'seg off: one route through each switch');
  ok(!cfg(r,'DSW1').some(l=>/standby 1 /.test(l)),'seg off: no standby 1');
  ok(r.demo.hints.some(h=>/Uplink HSRP/.test(h)),'seg off: hint shown');
  // 5. this year's layout has one L3 switch: no segment HSRP, nothing changed
  r=E.run(E.preset('B')); ok(!r.configs.some(c=>c.lines.some(l=>/standby/.test(l))),'preset B: no HSRP lines');
  ok(cfg(r,'FW1').includes('clear configure nat'),'preset B: firewall clears the factory NAT');
  ok(!E.run(E.preset('B',true)).configs.find(c=>c.name==='FW1').lines.includes('clear configure nat'),'Packet Tracer: no clear configure nat');

  const br=await chromium.launch(); const page=await br.newPage({viewport:{width:1366,height:768}}); const errs=[]; page.on('dialog',d=>d.accept()); page.on('pageerror',e=>errs.push(e.message));
  await page.goto('file://'+process.cwd()+'/ict2217-topology-config-builder.html');
  // 6. Past Q1+Q2+Q3 preset: Q1 and Q2 already marked, only new lines shown, nothing removed
  await page.click('[data-preset="A3"]'); await page.waitForTimeout(250);
  ok(await page.isChecked('#onlyNew'),'A3 preset: "Show only the new lines" is ticked');
  const inc=await page.evaluate(()=>{ const o={}; window.TOOL.result.configs.forEach(c=>o[c.name]=c.inc); return o; });
  ok(inc.SW1.length===0,'A3 preset: SW1 has nothing new, got '+inc.SW1.length);
  ok(inc.DSW1.includes('ip route 0.0.0.0 0.0.0.0 192.168.30.84')&&!inc.DSW1.some(l=>/^no ip route/.test(l)),'A3 preset: DSW1 only adds a default route: '+inc.DSW1.join(' ; '));
  ok(inc.FW1.includes('route inside 192.168.10.0 255.255.255.0 192.168.30.86'),'A3 preset: FW1 new route uses the virtual address');
  ok(inc.R2.some(l=>/NAT-INSIDE/.test(l))&&inc.R2.includes(' permit 192.168.10.0 0.0.0.255'),'A3 preset: R2 gets the NAT lines for the PC VLANs');
  // 7. Copy text: starts at hostname, IOS ends with a blank line, firewall does not
  await page.uncheck('#onlyNew'); await page.waitForTimeout(100);
  const tR=await page.evaluate(()=>window.TOOL.pasteText('R1')), tF=await page.evaluate(()=>window.TOOL.pasteText('FW1'));
  ok(tR.startsWith('hostname R1\n'),'copy: R1 starts at hostname, got '+JSON.stringify(tR.slice(0,40)));
  ok(tR.endsWith('\nend\n')&&!/copy running-config/.test(tR),'copy: R1 ends at end, no save (lab rule)');
  ok(tF.startsWith('hostname FW1\n')&&tF.endsWith('\nend\n')&&!/write memory/.test(tF),'copy: FW1 starts at hostname, no save');
  await page.check('#optSave'); await page.waitForTimeout(150); ok((await page.evaluate(()=>window.TOOL.pasteText('R1'))).endsWith('copy running-config startup-config\n\n')&&(await page.evaluate(()=>window.TOOL.pasteText('FW1'))).endsWith('write memory\n'),'save option on: save lines are back'); await page.uncheck('#optSave'); await page.waitForTimeout(150);
  await page.uncheck('#copySkip'); ok((await page.evaluate(()=>window.TOOL.pasteText('R1'))).startsWith('enable\nconfigure terminal\nhostname R1\n'),'copy: unticked = full text');
  // 8. right-click while in cable mode goes back to select mode
  await page.evaluate(()=>window.scrollTo(0,0));
  const pos=async n=>{ const b=await (await page.$('#canvas')).boundingBox(); const d=await page.evaluate(n=>{ const d=window.TOOL.state.devices.find(x=>x.name===n); return {x:d.x,y:d.y}; },n); return {x:b.x+d.x,y:b.y+d.y}; };
  await page.keyboard.press('c'); let p=await pos('SW1'); await page.mouse.click(p.x,p.y,{button:'right'}); await page.waitForTimeout(100);
  ok(await page.evaluate(()=>document.getElementById('bSelect').className==='on'&&document.getElementById('picker').hidden),'right-click in cable mode: back to select, no picker');
  p=await pos('DSW1'); await page.mouse.click(p.x,p.y); await page.waitForTimeout(100); ok(await page.evaluate(()=>document.getElementById('picker').hidden),'left click after that opens no port picker');
  // 9. Add port range: cursor lands in Ports with the text selected; a range typed into VLAN is flagged
  p=await pos('SW1'); await page.mouse.click(p.x,p.y,{button:'right'}); await page.waitForTimeout(100); await page.click('#panel [data-act="addRange"]'); await page.waitForTimeout(100);
  ok(await page.evaluate(()=>/\.ports$/.test(document.activeElement.dataset.p||'')),'add range: focus is in the Ports box');
  await page.keyboard.type('G1/0/12'); await page.keyboard.press('Tab'); await page.keyboard.type('G1/0/12');
  ok(await page.evaluate(()=>document.activeElement.classList.contains('bad')),'add range: a port typed in the VLAN box turns it red');
  // 10. Help button brings the how-to back; host roles are visible without a click
  await page.click('#bHelp'); ok((await page.textContent('#panel')).includes('How to use it'),'Help shows the how-to');
  p=await pos('PC-A'); await page.mouse.click(p.x,p.y,{button:'right'}); await page.waitForTimeout(100); ok(await page.isVisible('#panel [data-p="D.cfg.roles.web"]'),'PC: roles visible straight away');
  // 11. L3 panel has the Uplink HSRP choice, set to Auto
  p=await pos('DSW1'); await page.mouse.click(p.x,p.y,{button:'right'}); await page.waitForTimeout(100); ok(await page.evaluate(()=>{ const s=document.querySelector('#panel [data-p="S.opts.seg"]'); return s&&s.value==='auto'; }),'DSW panel: Uplink HSRP = Auto');
  await page.selectOption('#panel [data-p="S.opts.seg"]','off'); await page.waitForTimeout(150);
  ok(await page.evaluate(()=>window.TOOL.result.configs.find(c=>c.name==='R1').lines.includes('ip route 192.168.10.0 255.255.255.0 192.168.30.83')),'DSW panel: Off gives one route through each switch');
  ok(errs.length===0,'page errors: '+errs.join(' | '));
  await br.close(); console.log(fails?('\n'+fails+' CHECK(S) FAILED'):'new: all ok');
})();
