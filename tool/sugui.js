// Suggestions pop-up: shows, Apply changes only what it says, Keep hides it, Hide/open works, clean papers get none
const { chromium } = require('playwright'); const path=require('path'), fs=require('fs'); let bad=0; function ok(c,m){ if(!c){ bad++; console.log('FAIL',m); } else console.log('ok  ',m); }
const S3=fs.readFileSync(path.join(__dirname,'sugfix-s3.json'),'utf8'), S5=fs.readFileSync(path.join(__dirname,'sugfix-s5.json'),'utf8'), Q5=fs.readFileSync(path.join(__dirname,'sugfix-s5q1.txt'),'utf8');
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1400,height:1000}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
  await p.goto('file://'+path.resolve(__dirname,'ict2217-topology-config-builder.html')); await p.waitForTimeout(200);
  const cfgs=()=>p.evaluate(()=>window.TOOL.result.configs.map(k=>k.name+'\n'+k.lines.join('\n')).join('\n#\n'));
  // 1. Set 3 layout: OSPF + tracking suggested, nothing changed yet
  await p.evaluate(s=>window.TOOL.set(JSON.parse(s)),S3); await p.waitForTimeout(250);
  ok(await p.locator('#sug').isVisible(),'pop-up shows on the Set 3 layout');
  ok(/Use OSPF \+ Cable-pull tracking\?/.test(await p.locator('#sug').innerText()),'it suggests OSPF + Cable-pull tracking');
  const before=await cfgs(); ok(!/router ospf/.test(before),'configs still static before Apply');
  // Hide and open
  await p.locator('#sug [data-sg="min"]').click(); await p.waitForTimeout(100); ok(/1 suggestion to check/.test(await p.locator('#sug').innerText()),'Hide leaves a small button');
  await p.locator('#sug [data-sg="open"]').click(); await p.waitForTimeout(100); ok(await p.locator('#sug [data-sg="apply"]').count()===1,'the button opens it again');
  // Apply
  await p.locator('#sug [data-sg="apply"]').first().click(); await p.waitForTimeout(300);
  const after=await cfgs(); ok(/router ospf 1/.test(after)&&/^track 1 interface/m.test(after),'Apply turned on OSPF and tracking');
  ok(await p.evaluate(()=>window.TOOL.state.opts.ospf&&window.TOOL.state.opts.track),'state has ospf + track');
  ok(!(await p.locator('#sug').isVisible()),'pop-up gone after Apply');
  // Undo brings it back
  await p.keyboard.press('Control+z'); await p.waitForTimeout(300); ok((await cfgs())===before,'Ctrl+Z restores the static configs'); ok(await p.locator('#sug').isVisible(),'and the suggestion is back');
  // Keep as is
  await p.locator('#sug [data-sg="keep"]').first().click(); await p.waitForTimeout(300);
  ok(!(await p.locator('#sug').isVisible()),'Keep as is hides it'); ok((await cfgs())===before,'Keep as is changes no config');
  ok(await p.evaluate(()=>!!window.TOOL.state.dismissed.ospfTrack),'the choice is remembered');
  // 2. Set 5 Q1: paste the question, Detect, nothing suggested
  await p.evaluate(s=>window.TOOL.set(JSON.parse(s)),S5); await p.waitForTimeout(200);
  if(!(await p.locator('#qText').isVisible())) await p.locator('#qBox > summary').click();
  await p.fill('#qText',Q5); await p.click('#bDetect'); await p.waitForTimeout(300);
  ok(!(await p.locator('#sug').isVisible()),'Set 5 Q1 after Detect: no suggestions');
  const clean=await cfgs();
  // tick an extra defence by hand
  await p.evaluate(()=>{ const st=window.TOOL.state, sw=st.devices.find(d=>d.name==='SW1'); sw.cfg.ranges[0].d.dtp=true; window.TOOL.refresh(); }); await p.waitForTimeout(300);
  const t2=await p.locator('#sug').innerText(); ok(/Untick Switch spoofing \(DTP\) on SW1/.test(t2),'an unasked DTP tick is caught: '+t2.split('\n')[1]);
  ok(/switchport nonegotiate/.test(await cfgs()),'DTP lines present before Apply');
  await p.locator('#sug [data-sg="apply"]').first().click(); await p.waitForTimeout(300);
  ok((await cfgs())===clean,'Apply removes exactly the DTP lines');
  // NTP with a key the question does not give
  await p.evaluate(()=>{ const st=window.TOOL.state, r=st.devices.find(d=>d.name==='R1'); r.cfg.t3.ntp.mode='master'; r.cfg.t3.ntp.auth=true; window.TOOL.refresh(); }); await p.waitForTimeout(300);
  ok(!/NTP/.test((await p.locator('#sug').isVisible())?await p.locator('#sug').innerText():''),'no NTP suggestion while the detected text says nothing about NTP');
  await p.fill('#qText','Configure R1 as the NTP master so that DSW1 synchronises its clock with R1.'); await p.click('#bDetect'); await p.waitForTimeout(300);
  ok(/Untick NTP "Authenticated"\?/.test(await p.locator('#sug').innerText()),'NTP sentence with no key: untick suggested');
  // Detect on a second question keeps the first one's defences (no false untick)
  await p.fill('#qText','Question 2. Configure NTP so that R1 is the NTP master using authentication key NTPKEY.'); await p.click('#bDetect'); await p.waitForTimeout(300);
  const t3=(await p.locator('#sug').isVisible())?await p.locator('#sug').innerText():''; ok(!/Untick DHCP starvation|Untick IP \+ MAC/.test(t3),'Q1 defences are not flagged after detecting Q2');
  ok(!/NTP/.test(t3),'NTP key now asked, so no NTP suggestion');
  // pasting a new question over the old one without Detect still keeps the old one's defences
  await p.evaluate(s=>window.TOOL.set(JSON.parse(s)),S5); await p.waitForTimeout(200);
  await p.fill('#qText',Q5); await p.click('#bDetect'); await p.waitForTimeout(300);
  await p.evaluate(()=>{ window.TOOL.state.qHist=[]; }); await p.fill('#qText','Question 2. Configure FW1 so the web server is reachable.'); await p.waitForTimeout(200);
  await p.evaluate(()=>window.TOOL.refresh()); await p.waitForTimeout(300);
  const t4=(await p.locator('#sug').isVisible())?await p.locator('#sug').innerText():''; ok(!/Untick/.test(t4),'paste-over without Detect: Q1 defences still count as asked');
  // Detect pressed on the NAT sentence only, defences ticked by hand: nothing to untick
  await p.evaluate(s=>{ const st=JSON.parse(s); st.question=''; st.qHist=[]; window.TOOL.set(st); },S5); await p.waitForTimeout(200);
  await p.evaluate(()=>{ const st=window.TOOL.state, sw=st.devices.find(d=>d.name==='SW1'); sw.cfg.ranges[0].d.starv=true; sw.cfg.ranges[1].d.dai=true; window.TOOL.refresh(); }); await p.waitForTimeout(200);
  await p.fill('#qText','Configure R2 to use NAT pool overload with the first four usable addresses of the public IP address block.'); await p.click('#bDetect'); await p.waitForTimeout(300);
  const t5=(await p.locator('#sug').isVisible())?await p.locator('#sug').innerText():''; ok(!/Untick/.test(t5),'Detect on the NAT sentence only: hand-ticked defences are left alone');
  console.log('errors:',errs.length?errs:'none'); if(errs.length) bad++; console.log(bad?('sugui: '+bad+' FAILED'):'sugui: all ok'); await b.close(); })();
