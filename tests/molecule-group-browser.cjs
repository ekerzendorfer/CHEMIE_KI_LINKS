"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http");
const {execFileSync}=require("node:child_process");
const {chromium}=require("playwright-core");
const root=path.join(__dirname,"..");
const mime={".html":"text/html; charset=utf-8",".json":"application/json",".webp":"image/webp",".svg":"image/svg+xml",".png":"image/png"};
const server=http.createServer((req,res)=>{
 let file=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));
 if(file===root)file=path.join(root,"index.html");
 if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
 fs.readFile(file,(err,b)=>{if(err){res.writeHead(404);res.end();return;}res.writeHead(200,{"Content-Type":mime[path.extname(file)]||"application/octet-stream"});res.end(b);});
});
(async()=>{
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 let browser;
 try {
  const executablePath=execFileSync("which",["google-chrome"],{encoding:"utf8"}).trim();
  browser=await chromium.launch({executablePath,headless:true,args:["--no-sandbox"]});
  const page=await browser.newPage({viewport:{width:1366,height:900}});
  await page.goto("http://127.0.0.1:"+server.address().port+"/");
  const group=page.locator("#kch_molekuel_werkstatt"),cox=page.locator("#kch_cox_labor");
  await group.waitFor();
  await page.locator("#gridTools img").evaluateAll(imgs=>Promise.all(imgs.filter(i=>i.getBoundingClientRect().top<1200).map(i=>i.decode().catch(()=>{}))));
  const rect=async(el)=>el.evaluate(e=>{const r=e.getBoundingClientRect();return {width:r.width,height:r.height};});
  const g=await rect(group),c=await rect(cox);
  console.log("Desktop 1366 px: molecule group "+g.height.toFixed(1)+" px; COX "+c.height.toFixed(1)+" px; widths "+g.width.toFixed(1)+"/"+c.width.toFixed(1));
  assert(Math.abs(g.width-c.width)<1);
  assert(g.height<=c.height*1.25+15,"Molecule group should remain near COX height");
  assert.equal(await group.locator(".group-tool").count(),3);
  assert.equal(await page.locator("#kch_mol_lab_tasks").count(),0);
  for(const q of ["MOLLAB PRO","DIDACTIC","xTB"]){
   await page.locator("#qTools").fill(q);
   assert.equal(await group.count(),1,q);
   assert.equal(await page.locator("#kch_mol_lab").count(),0);
  }
  await page.locator("#qTools").fill("");
  for(const width of [768,390]){
   await page.setViewportSize({width,height:900});
   const overflow=await group.evaluate(e=>({scroll:e.scrollWidth,client:e.clientWidth,document:document.documentElement.scrollWidth,viewport:window.innerWidth}));
   console.log(width+" px: group client/scroll "+overflow.client+"/"+overflow.scroll+", page "+overflow.document+"/"+overflow.viewport);
   assert(overflow.scroll<=overflow.client+1);
   assert(overflow.document<=overflow.viewport+1);
  }
  console.log("Real Chrome: grouped card dimensions, searches, hidden TASKS and mobile layout OK");
 }finally{if(browser)await browser.close();server.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
