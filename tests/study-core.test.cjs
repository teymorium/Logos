const assert=require('node:assert/strict');
const core=require('../products/planner/study/study-core.js');
const legacy={version:2,profile:{name:'old'},subjects:[{id:'s1',name:'ریاضی',weeklyTarget:3}],assignments:[{id:'a1',title:'تمرین فصل اول',subject:'ریاضی',date:'2026-12-20',done:false}],exams:[{id:'e1',title:'آزمون',subject:'ریاضی',date:'2026-12-22'}],studySessions:[{id:'x1',subject:'ریاضی',date:'2026-12-10',minutes:50,questions:12,pages:4}],transactions:[{id:'money1',amount:100}],workouts:[{id:'w1'}]};
const migrated=core.migrate(legacy);
assert.equal(migrated.version,3);assert.equal(migrated.tracks.length,1);assert.equal(migrated.subjects.length,1);assert.equal(migrated.tasks.length,1);assert.equal(migrated.exams.length,1);assert.equal(migrated.sessions.length,1);assert.equal(migrated.legacyArchive.data.transactions[0].id,'money1');assert.equal(migrated.legacyArchive.data.workouts[0].id,'w1');
assert.throws(()=>core.validateTask({title:'   '}));assert.equal(core.validateTask({title:'تمرین'}).title,'تمرین');
const st=core.blank();const track={id:'t1',name:'هفتم'};st.tracks.push(track);st.activeTrackId='t1';const sug=core.createSuggestion(st,[{type:'add-task',value:{title:'مرور'}}],'دلیل');st.suggestions.push(sug);assert.throws(()=>core.applySuggestion(st,sug.id,false));core.applySuggestion(st,sug.id,true);assert.equal(st.tasks.length,1);assert.equal(sug.status,'applied');assert.equal(st.history.length,1);
const st2=core.blank();st2.tracks.push(track);st2.activeTrackId='t1';const sug2=core.createSuggestion(st2,[{type:'add-task',value:{title:'مرور'}}],'دلیل');st2.suggestions.push(sug2);st2.tasks.push({id:'external',title:'تغییر بیرونی'});assert.throws(()=>core.applySuggestion(st2,sug2.id,true),/تغییر کرده/);assert.equal(sug2.status,'stale');
assert.deepEqual(core.stats(core.blank()),{tracks:0,tasksOpen:0,minutes:0,exams:0});
console.log('PASS: legacy migration, archive preservation, validation, explicit approval, atomic proposal guard, stale detection, stats');
const vm=require('node:vm');const fs=require('node:fs');const appSource=fs.readFileSync(require('node:path').join(__dirname,'../products/planner/study/study-app.js'),'utf8');
const fakeRoot={innerHTML:'',addEventListener(){}};const store=new Map();const fakeWindow={StudyCore:core};const fakeDocument={getElementById(id){return id==='study-app'?fakeRoot:null},documentElement:{dataset:{}}};
const context={window:fakeWindow,document:fakeDocument,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},console,alert(){},FormData:function(){},Date,Math,JSON,Object,String,Number,Array,Map};vm.runInNewContext(appSource,context,{timeout:1000});
assert.match(fakeRoot.innerHTML,/فضای یادگیری تو/);assert.match(fakeRoot.innerHTML,/مسیرهای تحصیلی/);assert.ok(store.has('logostik.planner.v1'));
console.log('PASS: app bootstrap render and initial persistence smoke test');

const sql=fs.readFileSync(require('node:path').join(__dirname,'../supabase/migrations/20261213000200_study_core.sql'),'utf8');
for (const table of ['study_tracks','study_track_subjects','study_tasks','study_exams','study_sessions','study_ai_suggestions']) {
  assert.ok(sql.includes('create table if not exists public.'+table));
}
assert.equal(sql.split('foreign key(track_subject_id,user_id,track_id)').length-1,3);
assert.ok(sql.includes('unique(id,user_id,track_id)'));
assert.ok(sql.includes('(select auth.uid()) = user_id'));
assert.ok(sql.includes('grant select, insert, update, delete'));
assert.ok(!sql.toLowerCase().includes('to anon'));
assert.ok(sql.includes('from pg_policies'));
console.log('PASS: migration static safety checks (tables, ownership, same-track FK, grants, idempotent policies)');
