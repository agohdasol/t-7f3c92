const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||path.join(path.dirname(process.execPath),'../node_modules/playwright-core'));
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
 const page=await browser.newPage({viewport:{width:412,height:740},hasTouch:true});
 page.on('pageerror',e=>{throw e});
 await page.goto(require('url').pathToFileURL(path.resolve('docs/native-r5/index.html')).href);
 const ids=await page.locator('#game option').evaluateAll(nodes=>nodes.map(o=>o.value));
 assert.equal(new Set(ids).size,26);
 const check=async()=>await page.evaluate(async()=>{
   const list=[...document.images];await Promise.all(list.map(el=>el.decode()));
   return list.every(el=>el.naturalWidth===412&&el.naturalHeight===740&&el.src.includes('/'+document.querySelector('#game').value+'/'))&&document.documentElement.scrollWidth<=innerWidth;
 });
 for(const id of ids){
  await page.selectOption('#game',id);await page.waitForFunction(id=>location.hash==='#'+id,id);
  for(const scene of ['first','personal','target']){
   await page.locator('[data-scene='+scene+']').tap();
   assert(await check(),id+' / '+scene);
  }
 }
 await page.setViewportSize({width:1440,height:900});assert(await check());
 console.log(ids.length,'games,',ids.length*6,'screenshots loaded');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
