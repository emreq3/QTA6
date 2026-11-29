// Real-browser cinematic contract: original studio/portraits, scene order, fixed single track, first-frame skip, save integrity.
const fs=require('fs'),path=require('path'),browsers=require('./browsers.cjs');
const scenes=['studio','bohr','feynman','bell','shor'];
const sizes=[[1280,720],[360,800],[640,360],[1920,1080],[2560,1440],[3840,2160]];
(async()=>{
 const base=process.argv[2]||'http://127.0.0.1:4173/';const out=process.argv[3]||path.resolve(__dirname,`../../results/cinematic/opening_${browsers.name}.json`);
 const dir=process.env.QTA6_UI_SHOTS||path.resolve(__dirname,'../../results/cinematic/screenshots');fs.mkdirSync(dir,{recursive:true});
 const browser=await browsers.launch(),checks=[],issues=[],measurements=[];const check=(name,ok)=>checks.push({name,ok:!!ok});
 try{
 for(const [width,height]of sizes){
  const label=`${width}x${height}`;const ctx=await browser.newContext({viewport:{width,height}});const p=await ctx.newPage();p.on('pageerror',e=>issues.push(String(e)));
  await p.goto(base);await p.locator('.opening').waitFor();check(label+' immediate studio',await p.locator('.opening').getAttribute('data-scene')==='studio');
  const before=await p.evaluate(()=>localStorage.getItem('qta6.save'));await p.getByRole('button',{name:'Skip Intro',exact:true}).click();await p.getByRole('navigation',{name:'Main menu'}).waitFor();check(label+' immediate skip preserves save',await p.evaluate(()=>localStorage.getItem('qta6.save'))===before);await p.reload();check(label+' no session replay',await p.locator('.opening').count()===0);
  const q=await ctx.newPage();q.on('pageerror',e=>issues.push(String(e)));
  await q.addInitScript(()=>{window.__intro=[];new MutationObserver(()=>{const e=document.querySelector('.opening');if(!e)return;const sc=e.getAttribute('data-scene'),bar=e.querySelector('[role=progressbar]');if(bar&&window.__intro.at(-1)?.scene!==sc)window.__intro.push({scene:sc,time:performance.now(),percent:Number(bar.getAttribute('aria-valuenow'))});}).observe(document,{subtree:true,childList:true,attributes:true});});
  await q.goto(base);
  let originalBar=null;
  for(const scene of scenes){
   await q.waitForSelector(`.opening[data-scene="${scene}"]`,{timeout:20000});
   const bar=q.getByRole('progressbar',{name:'Intro progress'});check(label+' '+scene+' one bar',await q.getByRole('progressbar').count()===1);
   const bounds=await bar.boundingBox();if(!originalBar)originalBar=bounds;
   check(label+' '+scene+' fixed bar',Object.keys(bounds).every(k=>Math.abs(bounds[k]-originalBar[k])<1));
   check(label+' '+scene+' percentage',Number(await bar.getAttribute('aria-valuenow'))===scenes.indexOf(scene)*25);
   check(label+' '+scene+' skip visible',await q.getByRole('button',{name:'Skip Intro',exact:true}).isVisible());
   const geo=await q.evaluate(()=>{const ui=document.querySelector('.opening-ui').getBoundingClientRect(),foot=document.querySelector('.opening-foot').getBoundingClientRect(),title=document.querySelector('.poster[data-state="active"] .poster-title')?.getBoundingClientRect();return {overflow:document.documentElement.scrollWidth-innerWidth,ui:ui.top>=0&&ui.right<=innerWidth+1&&ui.bottom<=foot.top,title:!title||(title.left>=-1&&title.right<=innerWidth+1&&title.bottom<=foot.top+1),footer:foot.bottom<=innerHeight+1};});check(label+' '+scene+' layout',geo.overflow<=0&&geo.ui&&geo.title&&geo.footer);
   if(width===1280||width===360||width===640){await q.waitForTimeout(scene==='studio'?600:180);await q.screenshot({path:path.join(dir,`${scene}_${label}.png`)});}
  }
  await q.getByRole('navigation',{name:'Main menu'}).waitFor({timeout:20000});const seen=await q.evaluate(()=>window.__intro);check(label+' ordered scientists',JSON.stringify(seen.map(x=>x.scene))===JSON.stringify(scenes));const studioTime=(seen[1].time-seen[0].time)/1000;check(label+' studio 2–3 seconds',studioTime>=2.35&&studioTime<=3.15);measurements.push({viewport:label,studioTime,seen});await ctx.close();
 }
 // A real completed record must survive a skip on every poster, not only a fresh empty save.
 for(const scene of scenes){const ctx=await browser.newContext();const p=await ctx.newPage();await p.addInitScript(()=>localStorage.setItem('qta6.save',JSON.stringify({schema:'qta6.save/2',completed:{A1:{best_score:85,attempts:2}},failures:{},difficulty:'beginner',tutorial_done:true})));await p.goto(base);await p.waitForSelector(`.opening[data-scene="${scene}"]`);const save=await p.evaluate(()=>localStorage.getItem('qta6.save'));await p.getByRole('button',{name:'Skip Intro',exact:true}).click();await p.getByRole('navigation',{name:'Main menu'}).waitFor();check(scene+' skip preserves existing progress',save===await p.evaluate(()=>localStorage.getItem('qta6.save')));await ctx.close();}
 const ctx=await browser.newContext({reducedMotion:'reduce'}),p=await ctx.newPage();await p.goto(base);await p.locator('.opening[data-reduced]').waitFor();check('reduced motion no studio fade',await p.locator('.studio').evaluate(e=>getComputedStyle(e).animationName==='none'));await p.getByRole('navigation',{name:'Main menu'}).waitFor({timeout:15000});check('reduced motion automatic menu',true);await ctx.close();
 }catch(e){issues.push(String(e));}
 const report={browser:browsers.name,version:browser.version(),checks,measurements,issues,ok:checks.every(c=>c.ok)&&!issues.length};fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2));console.log('checks',checks.length,'failures',checks.filter(c=>!c.ok),'issues',issues);await browser.close();process.exitCode=report.ok?0:1;
})();
