// Run the R3 checks with the new opponent panel and action bar selectors.
const fs=require('fs'),path=require('path'),{spawnSync}=require('child_process');
const out='work/table-ui-r4';fs.mkdirSync(out,{recursive:true});
for(const suite of ['features','privacy','forced']){
 const src=fs.readFileSync('tools/table-r3-'+suite+'.cjs','utf8')
 .replaceAll('work/table-ui-r3/','work/table-ui-r4/')
 .replace('.twenty-mobile-all','.six-mobile-sheet .six-action-bar [data-ui-all]')
 .replace(".last().click();r.help",".last().dispatchEvent('click');r.help")
 .replace('.six-sheet-body .six-opponent','.r4-chips [data-inspect]:last-child')
 .replace('r.opponentDetail=await f.evaluate(()=>({text:',"await p.waitForTimeout(100);r.opponentDetail=await f.evaluate(()=>{const el=document.querySelector('.six-sheet-body');return {text:")
 .replace("document.querySelector('.six-dialog').textContent.slice(0,1000)","el.innerText.slice(0,1000)")
 .replace("test(document.querySelector('.six-dialog').textContent),open:document.querySelector('.six-dialog').open}));r.menus","test(el.innerText+document.querySelector('.r4-strip').innerText),open:!!el.querySelector('.r4-mat')}});r.menus");
 const file=out+'/'+suite+'.cjs';fs.writeFileSync(file,src);
 const result=spawnSync(process.execPath,[file,...process.argv.slice(2)],{encoding:'utf8',env:{...process.env,PLAYWRIGHT_MODULE:process.env.PLAYWRIGHT_MODULE||path.join(path.dirname(process.execPath),'../node_modules/playwright-core')}});
 fs.writeFileSync(out+'/'+suite+'.log',result.stdout+result.stderr);
 console.log(suite,result.status,result.stderr.slice(0,300));if(result.status)process.exitCode=1
}
