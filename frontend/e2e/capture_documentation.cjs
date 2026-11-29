// Real production captures for the README. Uses an explicitly seeded local save only to unlock showcase screens.
const fs=require('fs'),path=require('path'),browsers=require('./browsers.cjs');
const {loadData,fullSave,openMission}=require('./common.cjs'),{drivers}=require('./drivers.cjs');
(async()=>{
 const base=process.argv[2]||'http://127.0.0.1:4173/',out=process.argv[3]||'/workspace/documentation-captures';fs.mkdirSync(out,{recursive:true});
 const browser=await browsers.launch(),data=loadData(),records=[];
 const capture=async(page,name,details)=>{await page.waitForTimeout(450);await page.screenshot({path:path.join(out,name+'.png')});records.push({name,...details,viewport:{width:1440,height:900},source:'local production build',seeded_progress:true});};
 let ctx=await browser.newContext({viewport:{width:1440,height:900}}),page=await ctx.newPage();await page.goto(base);
 for (const [scene,name] of [['studio','intro-studio'],['bohr','intro'],['feynman','intro-feynman'],['bell','intro-bell'],['shor','intro-shor']]) {
   await page.waitForSelector(`.opening[data-scene="${scene}"]`);
   await capture(page,name,{screen:`Cinematic opening: ${scene}; fixed single progress track`,seeded_progress:false});
 }
 await ctx.close();
 ctx=await browser.newContext({viewport:{width:1440,height:900}});page=await ctx.newPage();await page.addInitScript(s=>{sessionStorage.setItem('qta6.intro.seen','1');localStorage.setItem('qta6.save',s)},fullSave(data));
 const home=async()=>{await page.goto(base);await page.getByRole('navigation',{name:'Main menu'}).waitFor();};await home();await capture(page,'menu',{screen:'Main menu'});await page.getByRole('button',{name:/^City Map$/}).click();await capture(page,'city',{screen:'Six-district city map'});
 await home();await page.getByRole('button',{name:'Open Q-PHONE'}).click();await capture(page,'qphone',{screen:'Q-PHONE'});
 for(const [id,name]of [['D1','detection'],['M2','mitigation'],['C3','correction'],['N1','final']]){await home();await openMission(page,data,id);const m=data.missions.find(m=>m.id===id);await drivers[m.kind](page,m,{afterExecute:async()=>{await page.evaluate(()=>scrollTo(0,0));await capture(page,name,{screen:'Executed mission workspace',mission:id});}});if(id==='D1'){await page.locator('.metrics').first().evaluate(e=>e.scrollIntoView({block:'center'}));await capture(page,'result',{screen:'Executed result; contained metric labels',mission:id});}}
 await home();await page.getByRole('button',{name:'Circuit Lab',exact:true}).click();await capture(page,'lab',{screen:'Circuit Lab'});
 await home();await page.getByRole('button',{name:'Credits',exact:true}).click();for(const n of ['Emre Yücel','Atakan Berkan Karadeniz','Mert Efe Sakaroğlu','Kadir Korkut'])await page.getByText(n,{exact:true}).waitFor();await capture(page,'credits',{screen:'Developer names and separate AI disclosure'});
 await page.goto(base+'#/demo');await page.getByRole('heading',{name:'Quick Demo',exact:true}).waitFor();await capture(page,'demo',{screen:'Six-step Quick Demo'});
 fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify({base,recorded_at:new Date().toISOString(),browser:browsers.name,version:browser.version(),note:'Seeded showcase save unlocks screens; recorded workspace results were executed through real UI drivers.',captures:records},null,2));await browser.close();console.log('Captured',records.length,'production views');
})();
