const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const core=require('../products/planner/study/study-core.js');

const oldPlanner={
  version:2,
  profile:{name:'Legacy'},
  accounts:[{id:'cash'}],
  transactions:[{id:'money-1',amount:1200}],
  jobs:[{id:'job-1',name:'legacy'}],
  subjects:[{id:'subject-old',name:'ریاضی',weeklyTarget:3}],
  assignments:[{id:'task-old',title:'تمرین فصل اول',subject:'ریاضی',date:'2026-12-20',done:false}],
  exams:[{id:'exam-old',title:'آزمون ریاضی',subject:'ریاضی',date:'2026-12-22'}],
  studySessions:[{id:'session-old',subject:'ریاضی',date:'2026-12-10',minutes:50,questions:12}]
};
const migrated=core.migrate(oldPlanner);
assert.equal(migrated.version,4);
assert.equal(migrated.tracks.length,1);
assert.equal(migrated.subjects.length,1);
assert.equal(migrated.subjects[0].weeklyTargetMinutes,180);
assert.equal(migrated.tasks.length,1);
assert.equal(migrated.exams.length,1);
assert.equal(migrated.sessions.length,1);
assert.equal(migrated.legacyArchive.data.transactions[0].id,'money-1');
assert.equal(migrated.legacyArchive.data.jobs[0].id,'job-1');

const stagedV3=core.migrate({
  version:3,theme:'dark',
  tracks:[{id:'t3',name:'پایه هفتم',status:'active'}],
  activeTrackId:'t3',
  subjects:[{id:'s3',trackId:'t3',name:'فیزیک',weeklyTarget:2,currentLevel:2}],
  tasks:[],exams:[],sessions:[],suggestions:[],history:[]
});
assert.equal(stagedV3.tracks[0].id,'t3');
assert.equal(stagedV3.subjects[0].weeklyTargetMinutes,120);
assert.equal(stagedV3.version,4);

assert.throws(()=>core.validateTask({title:'   '}));
assert.equal(core.validateTask({title:'مرور فصل'}).title,'مرور فصل');
assert.throws(()=>core.validateSession({trackId:'t',subjectId:'s',date:'2026-12-16',minutes:0}));

const state=core.blank();
state.tracks.push({id:'t1',name:'هفتم',grade:'7',status:'active'});
state.activeTrackId='t1';
state.subjects.push({id:'s1',trackId:'t1',name:'ریاضی',currentLevel:2,weeklyTargetMinutes:180});
state.tasks.push({id:'task1',trackId:'t1',subjectId:'s1',title:'تمرین فصل اول',dueAt:'2026-12-18',status:'open'});
const proposals=core.buildSuggestions(state,'2026-12-15');
assert.equal(proposals.length,1);
assert.equal(proposals[0].changes[0].value.date,'2026-12-17');
state.suggestions.push(proposals[0]);
assert.throws(()=>core.applySuggestion(state,proposals[0].id,false));
core.applySuggestion(state,proposals[0].id,true);
assert.equal(state.sessions.length,1);
assert.equal(state.sessions[0].status,'planned');
assert.equal(state.suggestions[0].status,'applied');
assert.equal(state.history.length,1);

const multi=core.blank();
multi.tracks.push({id:'t2',name:'نهم',status:'active'});
multi.subjects.push({id:'s2',trackId:'t2',name:'شیمی'});
multi.activeTrackId='t2';
const first=core.createSuggestion(multi,[{type:'add-session',value:{trackId:'t2',subjectId:'s2',date:'2026-12-16',minutes:45}}],'دلیل اول','جلسه اول');
const second=core.createSuggestion(multi,[{type:'add-session',value:{trackId:'t2',subjectId:'s2',date:'2026-12-17',minutes:45}}],'دلیل دوم','جلسه دوم');
multi.suggestions.push(first,second);
core.applySuggestion(multi,first.id,true);
core.applySuggestion(multi,second.id,true);
assert.equal(multi.sessions.length,2);

const stale=core.blank();
stale.tracks.push({id:'t3',name:'دهم'});
stale.subjects.push({id:'s3',trackId:'t3',name:'فیزیک'});
const staleSuggestion=core.createSuggestion(stale,[{type:'add-session',value:{trackId:'t3',subjectId:'s3',date:'2026-12-16',minutes:45}}],'دلیل','جلسه');
stale.suggestions.push(staleSuggestion);
stale.tasks.push({id:'new-data',title:'تغییر مستقل'});
assert.throws(()=>core.applySuggestion(stale,staleSuggestion.id,true),/تغییر کرده/);
assert.equal(staleSuggestion.status,'stale');

const vmRoot={innerHTML:'',addEventListener(){}};
const store=new Map();
const context={
  window:{StudyCore:core},
  document:{getElementById:id=>id==='study-app'?vmRoot:null,documentElement:{dataset:{}}},
  localStorage:{getItem:key=>store.get(key)||null,setItem:(key,value)=>store.set(key,value)},
  console,Date,Intl,Math,JSON,Object,String,Number,Array,Map,Blob:function(){},URL:{},alert(){},confirm(){return true}
};
const appSource=fs.readFileSync(path.join(__dirname,'../products/planner/study/study-app.js'),'utf8');
vm.runInNewContext(appSource,context,{timeout:1500});
assert.match(vmRoot.innerHTML,/LOGOStik Study/);
assert.match(vmRoot.innerHTML,/مشاور تحصیلی/);
assert.match(vmRoot.innerHTML,/مسیرها و درس‌ها/);
assert.ok(store.has('logostik.planner.v1'));
console.log('PASS: legacy archive + study migration + validation + advisor proposal preview + explicit approval + multi-proposal safety + stale detection + UI bootstrap');

const plannerHtml=fs.readFileSync(path.join(__dirname,'../products/planner/index.html'),'utf8');
const homeHtml=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../products/planner/manifest.webmanifest'),'utf8'));
assert.match(plannerHtml,/study\/study-core\.js/);
assert.match(plannerHtml,/data-entry="\.\.\/study\/study-app\.js"/);
assert.match(plannerHtml,/study\/study\.css/);
assert.match(homeHtml,/مشاور تحصیلی و برنامه‌ریز یادگیری/);
assert.equal(manifest.short_name,'LOGOStik Study');
console.log('PASS: current Planner URL, homepage product card, app entry, stylesheet and PWA identity are wired to Study');

