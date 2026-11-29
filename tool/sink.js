const E=require('./engine.js');
const st=E.preset('A3');
const D=n=>E.devByName(st,n);
// every L2 defence on SW1
const sw=D('SW1'); sw.cfg.ranges[0].d={mac:true,dtp:true,bpdu:true,starv:true,rogue:true,dai:true,ipsg:false,ipsgm:true}; sw.cfg.ranges[1].d.ipsg=true;
sw.cfg.dtag=true; sw.cfg.unusedShut=true; sw.cfg.errSec='30'; sw.cfg.daiRate='15'; sw.cfg.psSticky=true; sw.cfg.snoopMac=true; sw.cfg.psViol='restrict';
sw.cfg.staticHosts=[{ip:'192.168.20.50',mac:'aabb.cc00.0100',vlan:'20',port:'G1/0/15'}]; sw.cfg.mgmtVlan='10'; sw.cfg.mgmtIp='192.168.10.10/24';
sw.cfg.t3.ssh.on=true; sw.cfg.t3.syslog.on=true; sw.cfg.t3.ntp.mode='client';
st.opts.track=true; st.opts.segHsrp=true; D('DSW1').cfg.rootGuard=true;
const r1=D('R1'); r1.cfg.smurf=true; r1.cfg.t3.ntp.mode='master'; r1.cfg.t3.ntp.serveOnly=true; r1.cfg.t3.ntp.serveNet='192.168.30.80/29';
r1.cfg.t3.netflow.on=true; r1.cfg.t3.netflow.port='G0/0/1'; r1.cfg.t3.netflow.both=true; r1.cfg.t3.vrf.on=true; r1.cfg.t3.vrf.port='G0/0/2'; r1.cfg.t3.vrf.ip='10.99.90.2/24';
r1.cfg.t3.ssh.on=true; r1.cfg.t3.ssh.acl=true; r1.cfg.t3.ssh.aclNet='10.99.90.0/24'; r1.cfg.t3.ssh.timeout='5';
r1.cfg.t3.aaa={on:true,srv:'both',scope:'all',fallback:true,authzExec:true,authzCmd:true,acctExec:true,acctCmd:true,enableSrv:true,tacIp:'',radIp:''};
r1.cfg.t3.login={failLog:true,okLog:true,block:true,blockFor:'120',attempts:'3',within:'60'}; r1.cfg.t3.priv.on=true; r1.cfg.t3.priv.enLevel=true; r1.cfg.t3.view.on=true; r1.cfg.t3.view.user='viewer'; r1.cfg.t3.view.superOn=true;
const r2=D('R2'); r2.cfg.edgeIn=true; r2.cfg.bogonIn=true; r2.cfg.t3.aaa.on=true; r2.cfg.t3.aaa.srv='rad'; r2.cfg.t3.aaa.scope='vty'; r2.cfg.t3.ssh.on=true; r2.cfg.t3.ntp.mode='client'; r2.cfg.t3.ntp.server='172.17.9.18';
const fw=D('FW1'); fw.cfg.syn=true; fw.cfg.idle=true; fw.cfg.intercept=true; fw.cfg.scan=true; fw.cfg.shun=true; fw.cfg.https=true; fw.cfg.t3.aaa.on=true; fw.cfg.t3.aaa.scope='vty'; fw.cfg.t3.ssh.on=true; fw.cfg.t3.syslog.on=true; fw.cfg.t3.ntp.mode='client';
// servers on the dmz
const pcb=D('PC-B'); pcb.cfg.roles.tacacs=true; pcb.cfg.roles.radius=true; pcb.cfg.roles.syslog=true; pcb.cfg.roles.netflow=true;
const r=E.run(st);
const want=process.argv.slice(2);
r.configs.forEach(k=>{ if(want.length&&!want.includes(k.name)) return; console.log('#### '+k.name); console.log(k.lines.join('\n')); if(k.part2.length) console.log('--- part2\n'+k.part2.join('\n')); });
console.log('--- WARNS'); r.warns.forEach(w=>console.log((w.dev||'')+': '+w.m));
console.log('--- PATHS'); r.paths.forEach(p=>console.log((p.na?'-- ':p.ok?'OK ':'XX ')+p.from+' -> '+p.to+': '+p.text));
