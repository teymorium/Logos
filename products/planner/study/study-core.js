(function(root){
  'use strict';
  const VERSION=3;
  const uid=()=>root.crypto&&root.crypto.randomUUID?root.crypto.randomUUID():'st-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);
  const blank=()=>({version:VERSION,theme:'dark',tracks:[],activeTrackId:null,subjects:[],tasks:[],exams:[],sessions:[],suggestions:[],history:[],legacyArchive:null,createdAt:new Date().toISOString()});
  function migrate(raw){
    const base=blank(); if(!raw||typeof raw!=='object')return base;
    if(raw.version===VERSION)return Object.assign(base,raw);
    base.legacyArchive={version:raw.version||null,archivedAt:new Date().toISOString(),data:raw};
    const track={id:uid(),name:'مسیر منتقل‌شده از Planner',level:'عمومی',status:'active',createdAt:new Date().toISOString(),legacy:true};
    base.tracks=[track];base.activeTrackId=track.id;
    const subjects=Array.isArray(raw.subjects)?raw.subjects:[];
    const byName=new Map();
    subjects.forEach(s=>{const id=uid(),item={id,trackId:track.id,name:String(s.name||'درس بدون نام'),catalogSubjectId:null,importance:s.importance||'متوسط',weeklyTarget:Number(s.weeklyTarget)||0,createdAt:s.createdAt||new Date().toISOString(),legacyId:s.id||null};base.subjects.push(item);byName.set(item.name.toLocaleLowerCase(),id);});
    (Array.isArray(raw.assignments)?raw.assignments:[]).forEach(a=>base.tasks.push({id:uid(),trackId:track.id,subjectId:byName.get(String(a.subject||'').toLocaleLowerCase())||null,title:String(a.title||'تکلیف منتقل‌شده'),dueAt:a.date||null,status:a.done?'completed':'open',priority:'normal',legacyId:a.id||null}));
    (Array.isArray(raw.exams)?raw.exams:[]).forEach(e=>base.exams.push({id:uid(),trackId:track.id,subjectId:byName.get(String(e.subject||'').toLocaleLowerCase())||null,title:String(e.title||'آزمون منتقل‌شده'),startsAt:e.date||null,legacyId:e.id||null}));
    (Array.isArray(raw.studySessions)?raw.studySessions:[]).forEach(s=>base.sessions.push({id:uid(),trackId:track.id,subjectId:byName.get(String(s.subject||'').toLocaleLowerCase())||null,subjectLabel:String(s.subject||'درس نامشخص'),date:s.date||null,minutes:Number(s.minutes)||0,questions:Number(s.questions)||0,pages:Number(s.pages)||0,note:s.note||'',legacyId:s.id||null}));
    return base;
  }
  function validateTask(input){const title=String(input.title||'').trim();if(!title)throw new Error('عنوان تکلیف الزامی است');if(title.length>160)throw new Error('عنوان بیش از حد طولانی است');return Object.assign({},input,{title});}
  function createSuggestion(state,changes,reason){return {id:uid(),baseVersion:state.version,baseSnapshot:JSON.stringify({tracks:state.tracks,tasks:state.tasks,exams:state.exams,sessions:state.sessions}),changes,reason,status:'pending',createdAt:new Date().toISOString()};}
  function applySuggestion(state,suggestionId,confirm){const s=state.suggestions.find(x=>x.id===suggestionId);if(!s||s.status!=='pending')throw new Error('پیشنهاد معتبر و در انتظار تأیید نیست');if(!confirm)throw new Error('اعمال تغییر نیازمند تأیید صریح است');const now=JSON.stringify({tracks:state.tracks,tasks:state.tasks,exams:state.exams,sessions:state.sessions});if(now!==s.baseSnapshot){s.status='stale';throw new Error('داده‌های مبنا تغییر کرده‌اند؛ پیشنهاد منقضی شد');}const before=JSON.parse(now);(s.changes||[]).forEach(c=>{if(c.type==='add-task')state.tasks.push(validateTask(Object.assign({id:uid(),trackId:state.activeTrackId,status:'open',priority:'normal'},c.value)));});s.status='applied';s.appliedAt=new Date().toISOString();state.history.push({id:uid(),suggestionId:s.id,action:'assistant_suggestion_applied',before,after:{tasks:state.tasks},createdAt:s.appliedAt});return state;}
  function stats(state){return {tracks:state.tracks.length,tasksOpen:state.tasks.filter(t=>t.status!=='completed').length,minutes:state.sessions.reduce((n,s)=>n+(Number(s.minutes)||0),0),exams:state.exams.length};}
  const api={VERSION,blank,migrate,validateTask,createSuggestion,applySuggestion,stats,uid};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.StudyCore=api;
})(typeof globalThis!=='undefined'?globalThis:this);
