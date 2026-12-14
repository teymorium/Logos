(function(root){
  'use strict';
  const VERSION=4;
  const arrays=['tracks','subjects','tasks','exams','sessions','suggestions','history'];
  const uid=()=>root.crypto&&root.crypto.randomUUID?root.crypto.randomUUID():'st-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);
  const blank=()=>({version:VERSION,theme:'dark',profile:null,tracks:[],activeTrackId:null,subjects:[],tasks:[],exams:[],sessions:[],suggestions:[],history:[],legacyArchive:null,createdAt:new Date().toISOString()});
  const clone=value=>JSON.parse(JSON.stringify(value));
  const safeArray=value=>Array.isArray(value)?value:[];
  function migrate(raw){
    const base=blank();
    if(!raw||typeof raw!=='object')return base;
    if(raw.version===VERSION){
      Object.assign(base,raw);
      arrays.forEach(k=>{base[k]=safeArray(base[k]);});
      return base;
    }
    if(raw.version===3){
      base.theme=raw.theme==='light'?'light':'dark';
      base.profile=raw.profile||null;
      base.tracks=safeArray(raw.tracks);
      base.activeTrackId=raw.activeTrackId||null;
      base.subjects=safeArray(raw.subjects).map(s=>Object.assign({},s,{weeklyTargetMinutes:s.weeklyTargetMinutes!=null?Number(s.weeklyTargetMinutes)||0:Math.round((Number(s.weeklyTarget)||0)*60)}));
      base.tasks=safeArray(raw.tasks).map(t=>Object.assign({status:'open',priority:'normal',estimatedMinutes:45},t));
      base.exams=safeArray(raw.exams);
      base.sessions=safeArray(raw.sessions).map(s=>Object.assign({status:'completed'},s));
      base.suggestions=safeArray(raw.suggestions);
      base.history=safeArray(raw.history);
      base.legacyArchive=raw.legacyArchive||null;
      base.migratedFromVersion=3;
      return base;
    }
    base.theme=raw.theme==='light'?'light':'dark';
    base.legacyArchive={version:raw.version||null,archivedAt:new Date().toISOString(),data:clone(raw)};
    const oldStudy=raw.studyProfile||{};
    const oldSubjects=safeArray(raw.subjects);
    const oldAssignments=safeArray(raw.assignments);
    const oldExams=safeArray(raw.exams);
    const oldSessions=safeArray(raw.studySessions);
    if(oldSubjects.length||oldAssignments.length||oldExams.length||oldSessions.length){
      const track={id:uid(),name:'مسیر منتقل‌شده از پلنر قبلی',grade:oldStudy.grade||'عمومی',status:'active',createdAt:new Date().toISOString(),legacy:true};
      base.tracks.push(track);base.activeTrackId=track.id;
      const byName=new Map();
      oldSubjects.forEach(s=>{
        const item={id:uid(),trackId:track.id,name:String(s.name||'درس منتقل‌شده'),weeklyTargetMinutes:Math.max(0,s.weeklyTargetMinutes!=null?Number(s.weeklyTargetMinutes)||0:(Number(s.weeklyTarget)||0)*60),priority:'normal',currentLevel:3,targetLevel:4,createdAt:s.createdAt||new Date().toISOString(),legacyId:s.id||null};
        base.subjects.push(item);byName.set(item.name.toLocaleLowerCase(),item.id);
      });
      oldAssignments.forEach(a=>base.tasks.push({id:uid(),trackId:track.id,subjectId:byName.get(String(a.subject||'').toLocaleLowerCase())||null,title:String(a.title||'تکلیف منتقل‌شده'),dueAt:a.date||null,status:a.done?'completed':'open',priority:'normal',estimatedMinutes:45,legacyId:a.id||null}));
      oldExams.forEach(e=>base.exams.push({id:uid(),trackId:track.id,subjectId:byName.get(String(e.subject||'').toLocaleLowerCase())||null,title:String(e.title||'آزمون منتقل‌شده'),date:e.date||null,score:null,maxScore:20,legacyId:e.id||null}));
      oldSessions.forEach(s=>base.sessions.push({id:uid(),trackId:track.id,subjectId:byName.get(String(s.subject||'').toLocaleLowerCase())||null,subjectLabel:String(s.subject||'درس نامشخص'),date:s.date||null,minutes:Number(s.minutes)||0,questions:Number(s.questions)||0,status:'completed',legacyId:s.id||null}));
    }
    return base;
  }
  function validateTask(input){
    const title=String(input.title||'').trim();
    if(!title)throw new Error('عنوان تکلیف الزامی است');
    if(title.length>160)throw new Error('عنوان تکلیف بیش از حد طولانی است');
    const minutes=Math.max(0,Number(input.estimatedMinutes)||0);
    return Object.assign({},input,{title,estimatedMinutes:minutes});
  }
  function validateSession(input){
    const minutes=Number(input.minutes);
    if(!input.trackId||!input.subjectId)throw new Error('مسیر و درس برای ثبت جلسه الزامی است');
    if(!input.date)throw new Error('تاریخ جلسه را مشخص کن');
    if(!Number.isFinite(minutes)||minutes<1||minutes>1440)throw new Error('مدت جلسه باید بین ۱ تا ۱۴۴۰ دقیقه باشد');
    return Object.assign({},input,{minutes});
  }
  function snapshot(state){
    return JSON.stringify({tracks:state.tracks,subjects:state.subjects,tasks:state.tasks,exams:state.exams,sessions:state.sessions});
  }
  function createSuggestion(state,changes,reason,preview){
    return {id:uid(),baseSnapshot:snapshot(state),changes:clone(changes),reason:String(reason||''),preview:String(preview||''),status:'pending',createdAt:new Date().toISOString()};
  }
  function applySuggestion(state,id,confirm){
    const suggestion=state.suggestions.find(s=>s.id===id);
    if(!suggestion||suggestion.status!=='pending')throw new Error('این پیشنهاد دیگر قابل اعمال نیست');
    if(confirm!==true)throw new Error('اعمال پیشنهاد به تأیید صریح نیاز دارد');
    if(snapshot(state)!==suggestion.baseSnapshot){suggestion.status='stale';throw new Error('اطلاعات برنامه از زمان ساخت پیشنهاد تغییر کرده است؛ دوباره پیشنهاد بگیر');}
    const next=clone(state);
    const target=next.suggestions.find(s=>s.id===id);
    (target.changes||[]).forEach(change=>{
      if(change.type==='add-session'){
        const value=validateSession(change.value);
        if(!next.tracks.some(t=>t.id===value.trackId)||!next.subjects.some(s=>s.id===value.subjectId&&s.trackId===value.trackId))throw new Error('درس یا مسیر این پیشنهاد دیگر موجود نیست');
        next.sessions.push(Object.assign({id:uid(),status:'planned',createdAt:new Date().toISOString()},value));
      }else if(change.type==='add-task'){
        next.tasks.push(validateTask(Object.assign({id:uid(),status:'open',priority:'normal'},change.value)));
      }else{
        throw new Error('نوع تغییر پیشنهادی پشتیبانی نمی‌شود');
      }
    });
    target.status='applied';target.appliedAt=new Date().toISOString();
    next.suggestions.filter(s=>s.status==='pending'&&s.id!==id).forEach(s=>{s.baseSnapshot=snapshot(next);});
    next.history.push({id:uid(),suggestionId:id,action:'advisor_suggestion_applied',createdAt:target.appliedAt,summary:target.preview});
    Object.keys(state).forEach(k=>delete state[k]);
    Object.assign(state,next);
    return state;
  }
  function addDays(iso,amount){
    const d=new Date(String(iso)+'T12:00:00');
    d.setDate(d.getDate()+amount);
    return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  }
  function buildSuggestions(state,today){
    const date=today||new Date().toISOString().slice(0,10);
    const proposals=[];
    const tracks=state.tracks.filter(t=>t.status!=='archived'&&t.status!=='completed');
    tracks.forEach(track=>{
      const subjects=state.subjects.filter(s=>s.trackId===track.id&&!s.archived);
      const openTasks=state.tasks.filter(t=>t.trackId===track.id&&t.status!=='completed'&&t.status!=='cancelled'&&t.subjectId&&t.dueAt).sort((a,b)=>String(a.dueAt).localeCompare(String(b.dueAt)));
      openTasks.forEach(task=>{
        if(proposals.length>=3)return;
        const day=String(task.dueAt)<date?date:(addDays(task.dueAt,-1)<date?date:addDays(task.dueAt,-1));
        const exists=state.sessions.some(s=>s.trackId===track.id&&s.subjectId===task.subjectId&&s.date===day&&s.status!=='cancelled');
        if(exists)return;
        const subject=subjects.find(s=>s.id===task.subjectId);
        const value={trackId:track.id,subjectId:task.subjectId,date:day,minutes:45,title:'آمادگی برای تکلیف: '+task.title,kind:'assignment-prep'};
        const preview='افزودن یک جلسهٔ ۴۵ دقیقه‌ای برای «'+(subject?subject.name:'درس انتخاب‌شده')+'» در '+day;
        proposals.push(createSuggestion(state,[{type:'add-session',value}],'این تکلیف در تاریخ '+task.dueAt+' مهلت دارد؛ یک نوبت مطالعه پیش از مهلت آن پیشنهاد می‌شود.',preview));
      });
      const upcoming=state.exams.filter(e=>e.trackId===track.id&&e.subjectId&&e.date&&String(e.date)>=date&&String(e.date)<=addDays(date,14)).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
      upcoming.forEach(exam=>{
        if(proposals.length>=3)return;
        const day=addDays(exam.date,-2)<date?date:addDays(exam.date,-2);
        const exists=state.sessions.some(s=>s.trackId===track.id&&s.subjectId===exam.subjectId&&s.date===day&&s.status!=='cancelled');
        if(exists)return;
        const subject=subjects.find(s=>s.id===exam.subjectId);
        const value={trackId:track.id,subjectId:exam.subjectId,date:day,minutes:60,title:'مرور پیش از آزمون: '+exam.title,kind:'exam-review'};
        const preview='افزودن یک جلسهٔ ۶۰ دقیقه‌ای مرور «'+(subject?subject.name:'درس انتخاب‌شده')+'» در '+day;
        proposals.push(createSuggestion(state,[{type:'add-session',value}],'آزمون در '+exam.date+' ثبت شده است؛ مرور دو روز پیش از آن پیشنهاد می‌شود.',preview));
      });
      if(proposals.length===0&&subjects.length){
        const weakest=subjects.slice().sort((a,b)=>(Number(a.currentLevel)||3)-(Number(b.currentLevel)||3))[0];
        const day=addDays(date,1);
        const exists=state.sessions.some(s=>s.trackId===track.id&&s.subjectId===weakest.id&&s.date===day&&s.status!=='cancelled');
        if(!exists){
          const value={trackId:track.id,subjectId:weakest.id,date:day,minutes:45,title:'تقویت مبحث نیازمند تمرین',kind:'subject-practice'};
          proposals.push(createSuggestion(state,[{type:'add-session',value}],'بر پایهٔ سطحی که برای این درس ثبت کرده‌ای، یک جلسهٔ تمرین تکمیلی پیشنهاد می‌شود. این پیشنهاد صرفاً یک قاعدهٔ ساده است، نه تحلیل یک مدل هوش مصنوعی.','افزودن یک جلسهٔ ۴۵ دقیقه‌ای برای «'+weakest.name+'» در '+day));
        }
      }
    });
    return proposals.slice(0,3);
  }
  function stats(state){
    const completed=state.sessions.filter(s=>s.status==='completed');
    const totalMinutes=completed.reduce((n,s)=>n+(Number(s.minutes)||0),0);
    return {tracks:state.tracks.filter(t=>t.status!=='archived').length,tasksOpen:state.tasks.filter(t=>t.status!=='completed'&&t.status!=='cancelled').length,exams:state.exams.filter(e=>e.date&&e.date>=new Date().toISOString().slice(0,10)).length,totalMinutes,completedSessions:completed.length};
  }
  root.StudyCore={VERSION,blank,migrate,validateTask,validateSession,createSuggestion,applySuggestion,buildSuggestions,stats,uid,addDays};
  if(typeof module!=='undefined'&&module.exports)module.exports=root.StudyCore;
})(typeof globalThis!=='undefined'?globalThis:this);
