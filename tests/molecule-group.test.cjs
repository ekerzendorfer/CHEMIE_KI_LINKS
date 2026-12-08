"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict"),path=require("node:path");
const root=path.join(__dirname,".."),items=JSON.parse(fs.readFileSync(path.join(root,"data/tools.json"),"utf8"));
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
new Function(script);
const code=script.slice(0,script.indexOf('  $("qTools").addEventListener'))+
  '\nTOOLS=items;globalThis.api={visibleTools,groupMembers,filteredTools,cardTemplate,state};';
const ctx={items,console};vm.createContext(ctx);vm.runInContext(code,ctx);
const api=ctx.api,group=items.find(i=>i.id==="kch_molekuel_werkstatt");
assert(group && api.visibleTools().includes(group));
assert.equal(api.groupMembers(group).length,3);
assert.equal(api.visibleTools().length,22);
for(const id of ["kch_mol_lab_tasks","kch_mollab_pro","kch_mol_lab_didactic","kch_mol_lab"])assert(!api.visibleTools().some(i=>i.id===id));
assert(items.find(i=>i.id==="kch_mol_lab_tasks").hidden===true);
const rendered=api.cardTemplate(group);assert(rendered.includes("tool-group"));assert(rendered.includes("Forschungswege öffnen"));
for(const name of ["MOLLAB PRO","MOL_LAB DIDACTIC","MOL_LAB – Rechenlabor"])assert(rendered.includes(name));
assert(!rendered.includes("MOL_LAB_TASKS"));
for(const q of ["MOLLAB PRO","DIDACTIC","xTB"]){api.state.q=q;assert(api.filteredTools().some(x=>x.id===group.id),q);}
api.state.q="MOL_LAB_TASKS";assert(!api.filteredTools().some(x=>x.id==="kch_mol_lab_tasks"));
api.state.q="";api.state.category="Moleküle & Struktur";assert(api.filteredTools().some(x=>x.id===group.id));
api.state.category="featured";assert(api.filteredTools().some(x=>x.id===group.id));
const cox=items.find(x=>x.id==="kch_cox_labor");assert(!api.cardTemplate(cox).includes("tool-group"));
assert(!items.find(x=>x.id==="kch_mollab_pro").desc.includes("quantenchemisch"));
console.log("Molecule family: 22 visible cards, 3 child tools, hidden archive, search/category and existing COX card OK");
