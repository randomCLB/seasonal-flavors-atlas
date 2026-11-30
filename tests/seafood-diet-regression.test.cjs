'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const dist=path.join(__dirname,'..','dist'), ctx=vm.createContext({});
ctx.window=ctx;
const page=name=>fs.readFileSync(path.join(dist,name+'.html'),'utf8');
const files=[...page('tarot').matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"/g)].map(m=>m[1]);
for(const file of files.slice(0,files.indexOf('food-records.js'))) {
  vm.runInContext(fs.readFileSync(path.join(dist,file),'utf8'),ctx,{filename:file});
}
const {FengwuLottery:C,FengwuTarot:T,FengwuTarotSpread:S,LOTTERY_PROFILES:profiles}=ctx;
const foods=ctx.ReaderAccess.filter(ctx.FOODS).filter(f=>ctx.FoodMedia.hasIngredient(f));
const events=C.eventsFrom(ctx.SOLAR_TERM_TIMES,ctx.SOLAR_TERM_NAMES);
const knownSeafood=["ningbo-youdai","sanmen-qingxie","gongliao-autumn-japanese-horse-mackerel","longyangxia-salmon","qidong-lyusi-winter-solstice-hairtail","suao-jingzhe-huahui","suao-jingzhe-muhou","suao-jingzhe-dingmian","keelung-jingzhe-jiaranyu","keelung-jingzhe-wenyu","suao-xiaoman-flying-fish-fishery"];
const cases=[
  ['sanmen-qingxie','2026-11-30T15:31:30Z','seafood','diet-check-12'],
  ['ningbo-youdai','2026-12-21T20:50:14Z','vegan','diet-check-14'],
  ['qidong-lyusi-winter-solstice-hairtail','2026-12-21T20:50:14Z','vegan','diet-check-42'],
];
test('named crab and fish recipes stay explicitly tagged as seafood',()=>{
  for(const id of knownSeafood){
    assert.ok(profiles[id]?.avoid.includes('seafood'),id);
    const target=ctx.FOODS.find(f=>f.id===id);
    assert.ok(target,id);
    assert.equal(C.eligible(target,profiles[id],T.preferences()),true,id);
    for(const flag of ['vegan','seafood']) assert.equal(C.eligible(target,profiles[id],T.preferences([flag])),false,id+'/'+flag);
  }
  for(const [id,p] of Object.entries(profiles)){
    if(p.family==='seafood'&&!p.disabled) assert.ok(p.avoid.includes('seafood')||p.uncertain?.includes('seafood'),id);
  }
});
test('both published entries use the same versioned profile file',()=>{
  const source=name=>page(name).match(/src="(lottery-profiles\.js\?v=[^"]+)"/)?.[1];
  assert.equal(source('tarot'),'lottery-profiles.js?v=20261130-diet1');
  assert.equal(source('lottery'),source('tarot'));
});
test('named live regressions exclude seafood and keep valid controls in both draw engines',()=>{
  for(const [id,at,originalFlag,seed] of cases){
    const now=Date.parse(at), day=C.dayAt(now), target=foods.find(f=>f.id===id);
    const options={foods,profiles,events,now};
    const slot={startDay:day,endDay:day,key:'diet-regression'};
    assert.ok(target,id);
    assert.ok(T.pool(options).some(x=>x.food.id===id),id);
    let round=S.cut(S.shuffle(seed),0);
    for(const i of [0,1,2]) round=S.take(round,i);
    assert.notEqual(S.resolve({...options,round,avoid:[originalFlag]}).foodId,id);
    const run=(input,prefs)=>C.draw({foods:input,profiles,prefs,events,slots:[slot],seed});
    assert.equal(run([target],T.preferences())[0].foodId,id);
    for(const flag of ['vegan','seafood']){
      const avoid=[flag], prefs=T.preferences(avoid);
      const pool=T.pool({...options,avoid});
      assert.ok(!pool.some(x=>x.food.id===id),id+'/'+flag);
      const plant=pool.find(x=>['fruit','vegetable'].includes(profiles[x.food.id].family));
      assert.ok(plant,'plant control survives '+flag);
      assert.equal(run([target],prefs)[0].foodId,null);
      assert.equal(run([plant.food],prefs)[0].foodId,plant.food.id);
    }
  }
});
