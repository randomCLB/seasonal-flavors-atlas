'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const C=require('../dist/lottery-core.js'),root=path.join(__dirname,'../dist');
const runtimeData=new Set(['solar-terms','data','editorial','editorial-notes','november-additions','core-refinements','winter-additions','seasonal-additions','term-gap-additions','editorial-copy','photo-review','catalog-photos','ingredient-identity','reader-depth','season-features','season-selection','reader-copy','reader-copy-curation']);
const categoryOf=food=>food.category==='vegetable'||food.category==='fruit'?food.category:['protein','seafood'].includes(food.category)?'protein':'other';
function fixture(now='2026-10-22T04:00:00Z'){
 const nodes=new Map(),document={getElementById:id=>{if(!nodes.has(id))nodes.set(id,{style:{},classList:{toggle(){}},querySelectorAll:()=>[]});return nodes.get(id)},querySelectorAll:()=>[]};
 class Clock extends Date{constructor(...args){super(...(args.length?args:[now]))}static now(){return Date.parse(now)}}
 const ctx={window:{FengwuLottery:C},document,Date:Clock};vm.createContext(ctx);
 const scripts=[...fs.readFileSync(path.join(root,'index.html'),'utf8').matchAll(/<script\b[^>]*\bsrc="([^"?]+)(?:\?[^" ]*)?"/g)].map(m=>m[1].replace(/\.js$/,'')),loaded=scripts.filter(name=>runtimeData.has(name));
 assert.deepEqual(new Set(loaded),runtimeData,'the fixture includes every production catalog, identity and editorial layer');for(const name of loaded)vm.runInContext(fs.readFileSync(path.join(root,name+'.js'),'utf8'),ctx);
 const app=fs.readFileSync(path.join(root,'app.js'),'utf8');vm.runInContext(app.slice(0,app.indexOf('function renderTermRail')),ctx);vm.runInContext(app.slice(app.indexOf('function renderCategoryFilter'),app.indexOf("$('termPrev').onclick")),ctx);return {ctx,nodes};
}
function counts(nodes){return Object.fromEntries([...nodes.get('categoryFilter').innerHTML.matchAll(/data-category="([^"]+)"[^>]*>[^<]*<span>(\d+)<\/span>/g)].map(m=>[m[1],Number(m[2])]))}
function cardIds(nodes){return [...nodes.get('seasonCards').innerHTML.matchAll(/<article\b[\s\S]*?<\/article>/g)].map(m=>m[0].match(/data-food="([^"]+)"/)?.[1])}
function heroId(nodes){return nodes.get('hero').innerHTML.match(/data-food="([^"]+)"/)?.[1]}
test('the full live catalog has a readable category and every displayed category contributes to the total',()=>{const {ctx,nodes}=fixture(),foods=ctx.window.FOODS;vm.runInContext('renderSeason()',ctx);const labels=vm.runInContext('categoryNames',ctx),totals=counts(nodes);assert.deepEqual(Object.values(labels),['蔬菜','水果','肉类','其他']);for(const food of foods){assert.ok(labels[categoryOf(food)],food.id);assert.equal(vm.runInContext(`foodCategory(byId[${JSON.stringify(food.id)}])`,ctx),categoryOf(food));}assert.equal(totals.all,Object.entries(totals).filter(([key])=>key!=='all').reduce((sum,[,n])=>sum+n,0));assert.equal(totals.all,cardIds(nodes).length);assert.ok(totals.protein>0);assert.ok(totals.other>0);});
test('the three-year term window keeps category filters and a source-backed seasonal hero',()=>{
 const {ctx,nodes}=fixture(),byId=Object.fromEntries(ctx.window.FOODS.map(food=>[food.id,food])),events=vm.runInContext('termWindow',ctx),allEvents=vm.runInContext('termEvents',ctx),heroes=[];assert.equal(events.length,73);
 for(let index=0;index<events.length;index++){
  vm.runInContext(`selectedTerm=termWindow[${index}];selectedCategory='all';renderSeason()`,ctx);const totals=counts(nodes),allIds=cardIds(nodes),hero=heroId(nodes),label=ctx.window.SOLAR_TERM_NAMES[events[index].index];assert.ok(allIds.length,`${label}: seasonal selection`);assert.equal(totals.all,allIds.length,label);assert.equal(totals.all,Object.entries(totals).filter(([key])=>key!=='all').reduce((sum,[,n])=>sum+n,0),label);assert.equal(new Set(allIds).size,allIds.length,label);
  const families=allIds.map(id=>ctx.window.SeasonSelection.group(byId[id]));assert.equal(new Set(families).size,families.length,`${label}: unique families`);assert.ok(hero&&allIds.includes(hero),label);if(events[index].year===2026)assert.equal(hero,ctx.window.SEASON_FEATURES[events[index].index].foodId,label);
  const next=allEvents[allEvents.findIndex(event=>event.time===events[index].time)+1],firstDay=C.dayAt(events[index].time),lastDay=C.addDays(C.dayAt(next.time),-1);let sourcedDay=false;for(let day=firstDay;day<=lastDay;day=C.addDays(day,1))if(C.isPeakDay(byId[hero],day,allEvents)){sourcedDay=true;break;}assert.ok(sourcedDay,`${label}/${hero}: source-backed dates`);heroes.push(hero);
  for(const category of Object.keys(totals)){vm.runInContext(`selectedCategory=${JSON.stringify(category)};renderSeason()`,ctx);const visible=cardIds(nodes),expected=category==='all'?allIds:allIds.filter(id=>categoryOf(byId[id])===category);assert.deepEqual(visible,expected,`${label}/${category}`);assert.deepEqual(counts(nodes),totals,`${label}/${category}`);assert.equal(heroId(nodes),hero,label);assert.ok(nodes.get('seasonHeading').textContent.includes(`${visible.length} 味`));if(!visible.length){assert.match(nodes.get('seasonCards').innerHTML,/empty|暂无|没有|留白/);assert.match(nodes.get('seasonIntro').textContent,/暂无|没有|留白/);nodes.get('showAllSeasonFoods').onclick();assert.deepEqual(cardIds(nodes),allIds);}}
 }
 assert.ok(new Set(heroes).size>=24);
});
test('the Daxue edit keeps the same foods when it becomes the current term',()=>{
 const daxueIds=now=>{
  const {ctx}=fixture(now);
  return Array.from(vm.runInContext('seasonFoodsFor(termWindow.find(term=>term.year===2026&&term.index===22)).map(food=>food.id)',ctx));
 };
 const preview=daxueIds('2026-12-05T04:00:00Z'),inSeason=daxueIds('2026-12-09T04:00:00Z');
 assert.deepEqual(inSeason,preview);
 assert.ok(inSeason.length>=16&&inSeason.length<=18);
});
test('January keeps the autumn-to-autumn year cycle and selects the current winter term',()=>{const {ctx,nodes}=fixture('2027-01-16T04:00:00Z');vm.runInContext('renderSeason()',ctx);const selected=vm.runInContext('selectedTerm',ctx),events=vm.runInContext('termWindow',ctx);assert.equal(selected.year,2027);assert.equal(selected.index,0);assert.equal(events[0].year,2027);assert.equal(events[0].index,0);assert.ok(cardIds(nodes).includes(heroId(nodes)));assert.equal(counts(nodes).all,cardIds(nodes).length);});
test('unfinished fishery identities remain searchable but are absent from every seasonal selection',()=>{const {ctx}=fixture(),heldIds=Object.keys(ctx.window.SeasonSelection.holds),catalogIds=new Set(ctx.window.FOODS.map(food=>food.id));for(const id of ['suao-jingzhe-huahui','suao-jingzhe-muhou','suao-jingzhe-dingmian','keelung-jingzhe-jiaranyu','keelung-jingzhe-wenyu'])assert.ok(heldIds.includes(id));const displayed=new Set(vm.runInContext('termWindow.flatMap(event=>seasonFoodsFor(event).map(food=>food.id))',ctx));for(const id of heldIds){assert.ok(catalogIds.has(id));assert.ok(!displayed.has(id));}});
test('all details show useful optional guidance and preserve canonical recipe evidence',()=>{
 const {ctx}=fixture();ctx.window.FoodPurchase=require('../dist/food-purchase.js');ctx.document.addEventListener=()=>{};ctx.window.addEventListener=()=>{};for(const name of ['food-records','food-detail'])vm.runInContext(fs.readFileSync(path.join(root,name+'.js'),'utf8'),ctx);
 for(const food of ctx.window.FOODS){const before=C.signature(food),f=ctx.window.ReaderCopy.view({...food,...ctx.window.EDITORIAL_DETAILS?.[food.id]}),html=ctx.window.FoodDetail.html(food,{recognition:{src:'',alt:'',note:'',fit:'contain'},seasonLabel:food.seasonLabel||'',category:categoryOf(food),originHtml:'',similar:[],imageAttrs:''});assert.doesNotMatch(html,/\b(?:undefined|NaN)\b|第一次试 · 2 人份|<h[23]>\s*<\/h[23]>/,food.id);for(const [field,label]of [['finish','做到什么程度'],['pitfall','最容易失手'],['pair','搭配']]){if(f.eatingMode==='fresh'||!f[field])assert.ok(!html.includes(`<strong>${label}</strong>`),`${food.id}: empty ${field} hidden`);else assert.ok(html.includes(ctx.window.FoodPurchase.esc(f[field])),`${food.id}: useful ${field} retained`);}for(const [,url]of food.sources||[])assert.ok(html.includes(ctx.window.FoodPurchase.esc(url)),food.id);assert.equal(C.signature(food),before,`${food.id}: recipe evidence unchanged`);}
});
