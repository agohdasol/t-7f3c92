const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||path.join(path.dirname(process.execPath),'../node_modules/playwright-core'));
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
   const p=await b.newPage({viewport:{width:412,height:740},hasTouch:true});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(require('node:url').pathToFileURL(path.resolve('docs/native-r51/index.html')).href);
   const urls=await p.evaluate(async()=>{
     const select=document.querySelector('#games'),urls=[];
     if(select.options.length!==28)throw Error('missing option');
     for(const opt of select.options){
       select.value=opt.value;select.dispatchEvent(new Event('change'));
       const nav=document.querySelector('#views');
       for(let i=0;i<nav.children.length;i++){
         nav.children[i].click();
         const images=[...document.images];
         await Promise.all(images.map(img=>img.decode()));
         if(document.documentElement.scrollWidth>innerWidth)throw Error('overflow '+opt.value);
         for(const img of images){
           if(!img.src.includes('/'+opt.value+'/')||img.naturalWidth!==412||img.naturalHeight!==740)throw Error(img.src);
           urls.push(img.getAttribute('src'));
         }
       }
     }
     return urls;
   });
   const expected=fs.readFileSync('docs/native-r51/metrics.csv','utf8').trim().split(/\r?\n/).slice(1).map(line=>line.split(',').at(-1));
   assert.deepEqual(urls.sort(),expected.sort());
   await p.setViewportSize({width:1440,height:900});
   await p.locator('#next').click();
   assert(await p.evaluate(()=>document.images.length===2&&document.documentElement.scrollWidth<=innerWidth));
   assert.deepEqual(errors,[]);
   console.log(urls.length,'images match the measurements, 412px and 1440px viewports checked');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
