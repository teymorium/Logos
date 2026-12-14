(function(){
  'use strict';
  const KEY='logostik.planner.v1';
  const core=window.StudyCore;
  const root=document.getElementById('study-app');
  if(!core||!root){if(root)root.textContent='بارگذاری مشاور تحصیلی کامل نشد. صفحه را تازه‌سازی کن.';return;}
  function read(){
    try{return core.migrate(JSON.parse(localStorage.getItem(KEY)||'null'));}
    catch(error){console.error('Study data could not be read',error);return core.blank();}
  }
  let state=read();
  let currentTab='dashboard';
  let advisorMessage='';
  let showArchive=false;
  function persist(){
    try{localStorage.setItem(KEY,JSON.stringify(state));return true;}
    catch(error){console.error(error);alert('ذخیره‌سازی در مرورگر انجام نشد. از بخش پشتیبان، اطلاعات را خروجی بگیر.');return false;}
  }
  function esc(value){
    return String(value==null?'':value).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});
  }
  function todayISO(){
    const d=new Date();
    return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  }
  function faDate(value){
    if(!value)return 'تاریخ مشخص نشده';
    const d=new Date(String(value)+'T12:00:00');
    if(Number.isNaN(d.getTime()))return esc(value);
    return new Intl.DateTimeFormat('fa-IR-u-ca-persian',{weekday:'long',day:'numeric',month:'long'}).format(d);
  }
  function faNum(value){return new Intl.NumberFormat('fa-IR').format(Number(value)||0);}
  function hours(mins){return (Math.round((Number(mins)||0)/6)/10).toLocaleString('fa-IR')+' ساعت';}
  function activeTrack(){return state.tracks.find(t=>t.id===state.activeTrackId)||state.tracks.find(t=>t.status!=='archived')||null;}
  function subjectsFor(trackId){return state.subjects.filter(s=>s.trackId===trackId&&!s.archived);}
  function subjectName(id){const s=state.subjects.find(x=>x.id===id);return s?s.name:'درس عمومی';}
  function selectSubjects(trackId,selected,includeGeneral){
    const list=subjectsFor(trackId);
    let out=includeGeneral?'<option value="">بدون انتخاب درس</option>':'<option value="">انتخاب درس</option>';
    list.forEach(s=>{out+='<option value="'+esc(s.id)+'" '+(s.id===selected?'selected':'')+'>'+esc(s.name)+'</option>';});
    return out;
  }
  function btn(label,action,extra,cls){
    return '<button type="button" class="btn '+(cls||'')+'" data-action="'+action+'" '+(extra||'')+'>'+label+'</button>';
  }
  function stat(label,value,detail,iconName){
    return '<article class="stat-card"><div class="stat-top"><span>'+label+'</span><span class="stat-icon">'+iconName+'</span></div><strong>'+value+'</strong><small>'+detail+'</small></article>';
  }
  function panel(title,desc,body,tools){
    return '<section class="panel"><div class="panel-heading"><div><h2>'+title+'</h2>'+(desc?'<p>'+desc+'</p>':'')+'</div>'+(tools||'')+'</div>'+body+'</section>';
  }
  function empty(title,desc){
    return '<div class="empty-state"><strong>'+title+'</strong><p>'+desc+'</p></div>';
  }
  function field(label,name,input,required){
    return '<label class="field"><span>'+label+(required?' <i>*</i>':'')+'</span>'+input+'</label>';
  }
  function textInput(name,placeholder,value,max){
    return '<input name="'+name+'" maxlength="'+(max||120)+'" placeholder="'+placeholder+'" value="'+esc(value||'')+'">';
  }
  function gradeOptions(value){
    const grades=[['7','هفتم'],['8','هشتم'],['9','نهم'],['10','دهم'],['11','یازدهم'],['12','دوازدهم'],['uni','دانشگاه'],['other','سایر']];
    return grades.map(g=>'<option value="'+g[0]+'" '+(String(value||'')===g[0]?'selected':'')+'>'+g[1]+'</option>').join('');
  }
  const catalog=['ریاضی','فیزیک','زیست‌شناسی','شیمی','زمین‌شناسی','ادبیات فارسی','زبان انگلیسی','عربی','مطالعات اجتماعی','دین و زندگی','هندسه','آمار و احتمال'];
  function profileForm(){
    const p=state.profile||{};
    return '<form id="profile-form" class="form-grid">'+
      field('نام نمایشی','name',textInput('name','نامت را بنویس',p.name,60),true)+
      field('پایه یا مقطع','grade','<select name="grade">'+gradeOptions(p.grade)+'</select>',true)+
      field('هدف اصلی','goal','<input name="goal" maxlength="140" placeholder="مثلاً آمادگی برای امتحانات پایان‌ترم" value="'+esc(p.goal||'')+'">')+
      field('زمان مطالعهٔ واقع‌بینانه در هفته (ساعت)','weeklyHours','<input name="weeklyHours" type="number" min="1" max="80" value="'+esc(p.weeklyHours||8)+'">',true)+
      '<div class="form-actions"><button class="btn btn-primary" type="submit">ذخیرهٔ شناخت تحصیلی</button></div></form>';
  }
  function profileSummary(){
    const p=state.profile||{};
    return '<div class="profile-summary"><div><span class="eyebrow">شناخت تحصیلی</span><h2>'+esc(p.name||'دانش‌آموز')+'، مسیرت را با هم روشن می‌کنیم.</h2><p>'+esc(p.goal||'هدف تحصیلی‌ات را در پروفایل ثبت کن.')+'</p></div><div class="profile-meta"><span>'+esc(({'7':'هفتم','8':'هشتم','9':'نهم','10':'دهم','11':'یازدهم','12':'دوازدهم','uni':'دانشگاه','other':'سایر'})[p.grade]||p.grade||'مقطع ثبت نشده')+'</span><span>'+faNum(p.weeklyHours||0)+' ساعت در هفته</span></div></div>';
  }
  function renderDashboard(){
    const s=core.stats(state);
    const today=todayISO();
    const upcomingTasks=state.tasks.filter(t=>t.status!=='completed'&&t.status!=='cancelled').sort((a,b)=>String(a.dueAt||'9999').localeCompare(String(b.dueAt||'9999'))).slice(0,4);
    const todaySessions=state.sessions.filter(x=>x.date===today&&x.status!=='cancelled');
    const upcomingExams=state.exams.filter(e=>e.date&&e.date>=today).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,3);
    let tasksHtml=upcomingTasks.map(t=>'<div class="list-row"><div><b>'+esc(t.title)+'</b><small>'+esc(subjectName(t.subjectId))+' · '+faDate(t.dueAt)+'</small></div><span class="status-pill '+(t.priority==='high'?'high':'')+'">'+(t.priority==='high'?'مهم':'در انتظار')+'</span></div>').join('');
    let sessionsHtml=todaySessions.map(x=>'<div class="list-row"><div><b>'+esc(x.title||('مطالعهٔ '+subjectName(x.subjectId)))+'</b><small>'+esc(subjectName(x.subjectId))+' · '+faNum(x.minutes)+' دقیقه</small></div><button class="btn btn-small" data-action="complete-session" data-id="'+esc(x.id)+'">'+(x.status==='completed'?'انجام‌شده':'ثبت انجام')+'</button></div>').join('');
    let examsHtml=upcomingExams.map(e=>'<div class="list-row"><div><b>'+esc(e.title)+'</b><small>'+esc(subjectName(e.subjectId))+'</small></div><span class="date-chip">'+faDate(e.date)+'</span></div>').join('');
    return (state.profile?profileSummary():panel('اول خودت را به مشاور معرفی کن','برای اینکه پیشنهادها با شرایط واقعی تو هماهنگ باشند، این چند مورد را ثبت کن.',profileForm()))+
      '<div class="stats-grid">'+stat('مسیرهای فعال',faNum(s.tracks),'مسیرهای تحصیلی مستقل','◎')+stat('تکالیف باز',faNum(s.tasksOpen),'نیازمند پیگیری','↗')+stat('مطالعهٔ ثبت‌شده',hours(s.totalMinutes),'فقط جلسات انجام‌شده','◷')+stat('آزمون‌های پیش‌رو',faNum(s.exams),'بر اساس تاریخ ثبت‌شده','◇')+'</div>'+
      '<div class="content-grid">'+panel('کارهای نزدیک','اولویت‌های ثبت‌شده بر اساس مهلت',tasksHtml||empty('هنوز تکلیفی ثبت نشده','از بخش تکالیف، کارهای درسی و مهلت آن‌ها را وارد کن.'),btn('افزودن تکلیف','go-tasks'))+
      panel('برنامهٔ امروز','جلسه‌هایی که برای امروز در نظر گرفته‌ای',sessionsHtml||empty('برای امروز جلسه‌ای نداری','از بخش برنامه، یک جلسهٔ مطالعه ثبت کن.'),btn('دیدن برنامه','go-plan'))+
      panel('آزمون‌های پیش‌رو','برای نزدیک‌شدن به تاریخ آزمون آماده شو',examsHtml||empty('آزمونی ثبت نشده','تاریخ آزمون‌ها را اضافه کن تا مشاور بتواند اولویت‌بندی کند.'),btn('ثبت آزمون','go-tasks'))+
      panel('پیشنهاد بعدی','از داده‌های واقعی خودت برای دریافت راهنمایی استفاده کن','<p class="muted">مشاور می‌تواند مهلت تکالیف، آزمون‌ها و سطحی را که برای هر درس ثبت کرده‌ای بررسی کند؛ هیچ تغییری خودکار اعمال نمی‌شود.</p>'+btn('رفتن به مشاور تحصیلی','go-advisor','','btn-primary'))+'</div>';
  }
  function renderTracks(){
    const active=activeTrack();
    const cards=state.tracks.map(t=>{
      const count=subjectsFor(t.id).length;
      return '<button class="track-card '+(active&&active.id===t.id?'selected':'')+'" data-action="select-track" data-id="'+esc(t.id)+'"><span class="track-grade">'+esc(t.gradeLabel||({'7':'هفتم','8':'هشتم','9':'نهم','10':'دهم','11':'یازدهم','12':'دوازدهم','uni':'دانشگاه'}[t.grade]||t.grade||'مسیر تحصیلی'))+'</span><b>'+esc(t.name)+'</b><small>'+faNum(count)+' درس · '+(t.status==='paused'?'متوقف‌شده':'فعال')+'</small></button>';
    }).join('');
    const subjects=active?subjectsFor(active.id):[];
    const subjectCards=subjects.map(s=>{
      return '<article class="subject-card"><div><b>'+esc(s.name)+'</b><small>هدف هفتگی: '+faNum(s.weeklyTargetMinutes||0)+' دقیقه</small><small>سطح فعلی: '+faNum(s.currentLevel||3)+' از ۵ · اهمیت: '+esc(s.priority||'معمولی')+'</small></div><button class="btn btn-small" data-action="remove-subject" data-id="'+esc(s.id)+'">حذف از مسیر</button></article>';
    }).join('');
    const trackForm='<form id="track-form" class="form-grid">'+
      field('نام مسیر','name','<input name="name" maxlength="80" placeholder="مثلاً پایه نهم یا کنکور تجربی" required>',true)+
      field('پایه / مقطع','grade','<select name="grade">'+gradeOptions(state.profile&&state.profile.grade)+'</select>',true)+
      '<div class="form-actions"><button class="btn btn-primary" type="submit">ساخت مسیر تحصیلی</button></div></form>';
    let subjectForm=active?'<form id="subject-form" class="form-grid">'+
      field('درس آماده','catalog','<select name="catalog"><option value="">انتخاب از فهرست دروس</option>'+catalog.map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join('')+'<option value="custom">درس دلخواه / سایر</option></select>')+
      field('یا نام درس دلخواه','customName','<input name="customName" maxlength="80" placeholder="در صورت نیاز نام درس را بنویس">')+
      field('هدف هفتگی (دقیقه)','weeklyTargetMinutes','<input name="weeklyTargetMinutes" type="number" min="0" max="4800" value="120">')+
      field('سطح فعلی از ۵','currentLevel','<select name="currentLevel"><option value="1">۱ · نیازمند کمک</option><option value="2">۲ · ضعیف</option><option value="3" selected>۳ · متوسط</option><option value="4">۴ · خوب</option><option value="5">۵ · مسلط</option></select>')+
      field('اهمیت درس','priority','<select name="priority"><option value="normal">معمولی</option><option value="high">زیاد</option><option value="low">کم</option></select>')+
      '<div class="form-actions"><button class="btn btn-primary" type="submit">افزودن درس به این مسیر</button></div></form>':'<p class="muted">ابتدا یک مسیر تحصیلی بساز.</p>';
    return panel('مسیرهای تحصیلی','می‌توانی چند مسیر مستقل داشته باشی؛ هر مسیر درس‌ها، تکالیف و برنامهٔ خودش را دارد.',trackForm)+
      '<div class="track-grid">'+(cards||empty('هنوز مسیری نساخته‌ای','از فرم بالا یک مسیر تحصیلی بساز.'))+'</div>'+
      (active?panel('درس‌های '+esc(active.name),'درس‌ها را از فهرست آماده انتخاب کن یا نام دلخواه وارد کن.',subjectForm+'<div class="subject-list">'+(subjectCards||empty('هنوز درسی اضافه نشده','درس‌ها را به این مسیر اضافه کن تا مشاور بتواند برایشان برنامه پیشنهاد دهد.'))+'</div>'): '');
  }
  function renderPlan(){
    const track=activeTrack();
    if(!track)return empty('هنوز مسیر تحصیلی نداری','برای ثبت برنامه، ابتدا در بخش مسیرها یک مسیر و حداقل یک درس ایجاد کن.');
    const days=[0,1,2,3,4,5,6].map(n=>core.addDays(todayISO(),n));
    const sessions=state.sessions.filter(s=>s.trackId===track.id&&s.date>=days[0]&&s.date<=days[6]&&s.status!=='cancelled').sort((a,b)=>(a.date+a.createdAt).localeCompare(b.date+b.createdAt));
    const formHtml='<form id="session-form" class="form-grid">'+
      field('درس','subjectId','<select name="subjectId" required>'+selectSubjects(track.id,null,false)+'</select>',true)+
      field('تاریخ','date','<input name="date" type="date" min="'+todayISO()+'" value="'+todayISO()+'" required>',true)+
      field('مدت (دقیقه)','minutes','<input name="minutes" type="number" min="1" max="1440" value="45" required>',true)+
      field('عنوان جلسه','title','<input name="title" maxlength="100" placeholder="مثلاً حل تمرین فصل دوم">')+
      '<div class="form-actions"><button class="btn btn-primary" type="submit">ثبت جلسه در برنامه</button></div></form>';
    const daySections=days.map(d=>{
      const items=sessions.filter(s=>s.date===d);
      return '<div class="day-block"><div class="day-heading"><b>'+faDate(d)+'</b><small>'+faNum(items.length)+' جلسه</small></div>'+
        (items.map(s=>'<div class="list-row"><div><b>'+esc(s.title||('مطالعهٔ '+subjectName(s.subjectId)))+'</b><small>'+esc(subjectName(s.subjectId))+' · '+faNum(s.minutes)+' دقیقه</small></div><button class="btn btn-small '+(s.status==='completed'?'done':'')+'" data-action="complete-session" data-id="'+esc(s.id)+'">'+(s.status==='completed'?'انجام‌شده':'ثبت انجام')+'</button></div>').join('')||'<p class="day-empty">جلسه‌ای ثبت نشده</p>')+'</div>';
    }).join('');
    return panel('برنامهٔ مطالعه','جلسه‌ها را خودت ثبت کن یا از پیشنهاد مشاور استفاده کن. برنامه بدون تأیید تو تغییر نمی‌کند.',formHtml)+panel('هفت روز آینده','نمای کلی برنامهٔ مسیر «'+esc(track.name)+'»',daySections);
  }
  function renderTasks(){
    const track=activeTrack();
    if(!track)return empty('ابتدا یک مسیر بساز','بعد از ساخت مسیر می‌توانی تکالیف و آزمون‌های آن را ثبت کنی.');
    const tasks=state.tasks.filter(t=>t.trackId===track.id).sort((a,b)=>(a.dueAt||'9999').localeCompare(b.dueAt||'9999'));
    const exams=state.exams.filter(e=>e.trackId===track.id).sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999'));
    const taskForm='<form id="task-form" class="form-grid">'+
      field('عنوان تکلیف','title','<input name="title" required maxlength="160" placeholder="مثلاً تمرین‌های فصل سوم">',true)+
      field('درس','subjectId','<select name="subjectId">'+selectSubjects(track.id,null,true)+'</select>')+
      field('مهلت','dueAt','<input name="dueAt" type="date">')+
      field('زمان تقریبی (دقیقه)','estimatedMinutes','<input name="estimatedMinutes" type="number" min="0" max="10080" value="45">')+
      field('اولویت','priority','<select name="priority"><option value="normal">معمولی</option><option value="high">زیاد</option><option value="low">کم</option><option value="urgent">فوری</option></select>')+
      '<div class="form-actions"><button class="btn btn-primary" type="submit">ثبت تکلیف</button></div></form>';
    const examForm='<form id="exam-form" class="form-grid">'+
      field('عنوان آزمون','title','<input name="title" required maxlength="140" placeholder="مثلاً آزمون فصل انرژی">',true)+
      field('درس','subjectId','<select name="subjectId">'+selectSubjects(track.id,null,true)+'</select>')+
      field('تاریخ آزمون','date','<input name="date" type="date">')+
      field('نمرهٔ کسب‌شده (اختیاری)','score','<input name="score" type="number" min="0" step="0.25" placeholder="پس از آزمون">')+
      field('از نمره','maxScore','<input name="maxScore" type="number" min="1" step="0.25" value="20">')+
      '<div class="form-actions"><button class="btn btn-primary" type="submit">ثبت آزمون</button></div></form>';
    const taskRows=tasks.map(t=>'<div class="list-row"><div><b class="'+(t.status==='completed'?'muted strike':'')+'">'+esc(t.title)+'</b><small>'+esc(subjectName(t.subjectId))+' · '+faDate(t.dueAt)+' · '+faNum(t.estimatedMinutes||0)+' دقیقه</small></div><button class="btn btn-small '+(t.status==='completed'?'done':'')+'" data-action="complete-task" data-id="'+esc(t.id)+'">'+(t.status==='completed'?'انجام‌شده':'انجام شد')+'</button></div>').join('');
    const examRows=exams.map(e=>'<div class="list-row"><div><b>'+esc(e.title)+'</b><small>'+esc(subjectName(e.subjectId))+' · '+faDate(e.date)+'</small></div><span class="score-chip">'+(e.score==null?'بدون نمره':faNum(e.score)+' از '+faNum(e.maxScore||20))+'</span></div>').join('');
    return '<div class="content-grid">'+panel('ثبت تکلیف','برای هر مسیر، کارها و مهلت‌ها را جداگانه مدیریت کن.',taskForm)+panel('ثبت آزمون','نمره را فقط پس از واردکردن نتیجهٔ واقعی ثبت کن.',examForm)+panel('فهرست تکالیف','وضعیت تکالیف این مسیر',taskRows||empty('تکلیفی وجود ندارد','تکالیف درسی را از فرم بالا ثبت کن.'))+panel('آزمون‌ها و نتایج','نمره‌های ثبت‌شده در تحلیل پیشرفت استفاده می‌شوند.',examRows||empty('آزمونی ثبت نشده','آزمون‌های آینده را اضافه کن.'))+'</div>';
  }
  function renderAdvisor(){
    const pending=state.suggestions.filter(s=>s.status==='pending');
    const cards=pending.map(s=>'<article class="suggestion-card"><span class="eyebrow">پیشنهاد قابل بررسی</span><h3>'+esc(s.preview)+'</h3><p>'+esc(s.reason)+'</p><div class="suggestion-actions">'+btn('تأیید و اعمال','accept-suggestion','data-id="'+esc(s.id)+'"','btn-primary')+btn('رد پیشنهاد','reject-suggestion','data-id="'+esc(s.id)+'"','btn-quiet')+'</div></article>').join('');
    const note='<div class="advisor-note"><span class="advisor-symbol">✦</span><div><b>مشاور تحصیلی LOGOStik</b><p>در این نسخه، پیشنهادها با قواعد شفاف و فقط از داده‌هایی ساخته می‌شوند که خودت ثبت کرده‌ای. اتصال به مدل هوش مصنوعی فعال نیست؛ هیچ ادعای تحلیل هوش مصنوعی یا دادهٔ ساختگی وجود ندارد.</p></div></div>';
    return note+panel('تحلیل وضعیت و پیشنهاد برنامه','پیشنهادها قبل از اعمال نمایش داده می‌شوند؛ تأیید، رد یا بی‌اعتنایی به آن‌ها کاملاً با توست.',btn('تحلیل دوباره و ساخت پیشنهاد','generate-advice','','btn-primary')+(advisorMessage?'<p class="inline-note">'+esc(advisorMessage)+'</p>':'')+(cards||empty('پیشنهاد در انتظاری وجود ندارد','ابتدا مسیر، درس، مهلت تکلیف یا آزمون ثبت کن و سپس تحلیل را اجرا کن.')))+
      panel('اصول مشاور','مشاور در این نسخه چه کاری انجام می‌دهد؟','<ul class="principles"><li>مهلت تکالیف و تاریخ آزمون‌ها را برای پیشنهاد زمان مرور بررسی می‌کند.</li><li>سطح فعلی درس‌ها را فقط بر اساس ارزیابی خودت می‌سنجد.</li><li>پیشنهاد را همراه با تاریخ، درس و مدت دقیق نشان می‌دهد.</li><li>بدون تأیید صریح تو هیچ جلسه‌ای به برنامه اضافه نمی‌کند.</li><li>پیشرفت را از جلسات و نتایج ثبت‌شده محاسبه می‌کند، نه دادهٔ نمونه.</li></ul>');
  }
  function renderProgress(){
    const track=activeTrack();
    if(!track)return empty('داده‌ای برای تحلیل نیست','پس از ساخت مسیر، درس و ثبت جلسه‌های مطالعه، این بخش تکمیل می‌شود.');
    const subjects=subjectsFor(track.id);
    const cards=subjects.map(s=>{
      const completed=state.sessions.filter(x=>x.trackId===track.id&&x.subjectId===s.id&&x.status==='completed');
      const mins=completed.reduce((n,x)=>n+(Number(x.minutes)||0),0);
      const target=Math.max(0,Number(s.weeklyTargetMinutes)||0);
      const last7=state.sessions.filter(x=>x.trackId===track.id&&x.subjectId===s.id&&x.status==='completed'&&x.date>=core.addDays(todayISO(),-6)&&x.date<=todayISO()).reduce((n,x)=>n+(Number(x.minutes)||0),0);
      const percent=target?Math.min(100,Math.round(last7/target*100)):0;
      return '<article class="progress-card"><div><b>'+esc(s.name)+'</b><small>'+faNum(completed.length)+' جلسهٔ تکمیل‌شده · '+hours(mins)+' در مجموع</small></div><div class="progress-track"><span style="width:'+percent+'%"></span></div><small>'+ (target?faNum(percent)+'٪ از هدف هفتگی':'هدف هفتگی تعیین نشده')+'</small></article>';
    }).join('');
    const done=state.tasks.filter(t=>t.trackId===track.id&&t.status==='completed').length;
    const all=state.tasks.filter(t=>t.trackId===track.id).length;
    const graded=state.exams.filter(e=>e.trackId===track.id&&e.score!=null&&Number(e.maxScore)>0);
    const avg=graded.length?graded.reduce((n,e)=>n+(Number(e.score)/Number(e.maxScore))*20,0)/graded.length:null;
    return '<div class="stats-grid">'+stat('تکالیف تکمیل‌شده',faNum(done)+' / '+faNum(all),'فقط تکالیف ثبت‌شده','✓')+stat('جلسه‌های تکمیل‌شده',faNum(state.sessions.filter(x=>x.trackId===track.id&&x.status==='completed').length),'جلسه‌های انجام‌شده','◷')+stat('میانگین نمرهٔ آزمون',avg==null?'—':faNum(Math.round(avg*100)/100)+' از ۲۰','بر اساس آزمون‌های نمره‌دار','◇')+stat('زمان مطالعهٔ کل',hours(state.sessions.filter(x=>x.trackId===track.id&&x.status==='completed').reduce((n,x)=>n+(Number(x.minutes)||0),0)),'مجموع ثبت‌های واقعی','⌁')+'</div>'+
      panel('عملکرد درس‌به‌درس','نوار هفتگی بر اساس جلسه‌های تکمیل‌شده در هفت روز اخیر',cards||empty('درسی ثبت نشده','ابتدا درس‌ها را در مسیر تحصیلی اضافه کن.'));
  }
  function renderSettings(){
    const archive=state.legacyArchive;
    const archiveInfo=archive?'<div class="archive-card"><b>اطلاعات پلنر قبلی حفظ شده است.</b><p>نسخهٔ قدیمی حذف نشده و نسخهٔ اصلی آن در آرشیو مهاجرت نگهداری می‌شود.</p>'+btn(showArchive?'پنهان‌کردن جزئیات آرشیو':'نمایش جزئیات آرشیو','toggle-archive')+(showArchive?'<pre>'+esc(JSON.stringify(archive.data||{},null,2).slice(0,12000))+'</pre>':'')+'</div>':'<p class="muted">آرشیو دادهٔ قدیمی وجود ندارد.</p>';
    return panel('پروفایل تحصیلی','هر زمان خواستی هدف و ظرفیت مطالعه را اصلاح کن.',profileForm())+
      panel('پشتیبان و داده‌ها','از اطلاعات خودت یک نسخهٔ JSON بگیر. این فایل را در جای امن نگه دار.',btn('دریافت نسخهٔ پشتیبان','export-data','','btn-primary')+'<p class="muted">اطلاعات در کلید ذخیره‌سازی قبلی LOGOStik نگهداری می‌شود تا اتصال حساب مرکزی حفظ شود.</p>')+
      panel('سازگاری با پلنر قبلی','اطلاعات مالی، شغلی، ورزشی و سایر داده‌های قدیمی حذف نشده‌اند.',archiveInfo);
  }
  const tabs=[['dashboard','نمای کلی'],['tracks','مسیرها و درس‌ها'],['plan','برنامهٔ مطالعه'],['tasks','تکالیف و آزمون‌ها'],['advisor','مشاور تحصیلی'],['progress','تحلیل پیشرفت'],['settings','تنظیمات']];
  function render(){
    document.documentElement.dataset.theme=state.theme==='light'?'light':'dark';
    const tab=tabs.find(x=>x[0]===currentTab)||tabs[0];
    let body='';
    if(currentTab==='dashboard')body=renderDashboard();
    else if(currentTab==='tracks')body=renderTracks();
    else if(currentTab==='plan')body=renderPlan();
    else if(currentTab==='tasks')body=renderTasks();
    else if(currentTab==='advisor')body=renderAdvisor();
    else if(currentTab==='progress')body=renderProgress();
    else body=renderSettings();
    root.innerHTML='<div class="study-shell"><header class="study-header"><a class="study-brand" href="../../../" aria-label="بازگشت به LOGOStik"><span class="brand-mark">L</span><span><b>LOGOStik Study</b><small>مشاور تحصیلی و برنامه‌ریز یادگیری</small></span></a><div class="header-actions"><span class="today-label">'+faDate(todayISO())+'</span>'+btn('تغییر پوسته','theme')+'</div></header>'+
      '<div class="study-layout"><aside class="sidebar"><div class="sidebar-label">فضای تحصیلی</div>'+tabs.map(x=>'<button class="nav-link '+(currentTab===x[0]?'active':'')+'" data-action="tab" data-tab="'+x[0]+'">'+x[1]+'</button>').join('')+'<div class="sidebar-foot">اطلاعات واقعی تو، تصمیم نهایی با تو.</div></aside><main class="main-content"><div class="page-title"><div><span class="eyebrow">STUDY ADVISOR / '+esc(tab[0].toUpperCase())+'</span><h1>'+tab[1]+'</h1></div>'+(activeTrack()?'<span class="current-track">مسیر فعال: '+esc(activeTrack().name)+'</span>':'')+'</div>'+body+'<footer class="study-footer">LOGOStik Study · نسخهٔ اولیهٔ مشاور تحصیلی · پیشنهادها نیازمند تأیید هستند</footer></main></div></div>';
  }
  function getForm(formId){
    const el=document.getElementById(formId);
    return el?Object.fromEntries(new FormData(el).entries()):{};
  }
  root.addEventListener('submit',function(event){
    const formEl=event.target;
    if(!formEl||!formEl.id)return;
    event.preventDefault();
    const id=formEl.id,data=getForm(id);
    try{
      if(id==='profile-form'){
        state.profile={name:String(data.name||'').trim(),grade:data.grade,goal:String(data.goal||'').trim(),weeklyHours:Number(data.weeklyHours)||8,updatedAt:new Date().toISOString()};
      }else if(id==='track-form'){
        const name=String(data.name||'').trim();if(!name)throw new Error('نام مسیر را وارد کن');
        const item={id:core.uid(),name,grade:data.grade,gradeLabel:({'7':'پایه هفتم','8':'پایه هشتم','9':'پایه نهم','10':'پایه دهم','11':'پایه یازدهم','12':'پایه دوازدهم','uni':'دانشگاه','other':'سایر'})[data.grade],status:'active',createdAt:new Date().toISOString()};
        state.tracks.push(item);state.activeTrackId=item.id;currentTab='tracks';
      }else if(id==='subject-form'){
        const track=activeTrack();if(!track)throw new Error('ابتدا یک مسیر بساز');
        const name=String(data.customName||'').trim()||String(data.catalog||'').trim();
        if(!name||name==='custom')throw new Error('یک درس از فهرست انتخاب کن یا نام درس دلخواه را وارد کن');
        if(subjectsFor(track.id).some(s=>s.name.toLocaleLowerCase()===name.toLocaleLowerCase()))throw new Error('این درس قبلاً به مسیر اضافه شده است');
        state.subjects.push({id:core.uid(),trackId:track.id,name,weeklyTargetMinutes:Number(data.weeklyTargetMinutes)||0,currentLevel:Number(data.currentLevel)||3,targetLevel:5,priority:data.priority||'normal',createdAt:new Date().toISOString()});
      }else if(id==='session-form'){
        const track=activeTrack();
        state.sessions.push(Object.assign({id:core.uid(),status:'planned',createdAt:new Date().toISOString()},core.validateSession({trackId:track&&track.id,subjectId:data.subjectId,date:data.date,minutes:data.minutes,title:String(data.title||'').trim()})));
      }else if(id==='task-form'){
        const track=activeTrack();if(!track)throw new Error('مسیر فعال وجود ندارد');
        state.tasks.push(core.validateTask({id:core.uid(),trackId:track.id,subjectId:data.subjectId||null,title:data.title,dueAt:data.dueAt||null,estimatedMinutes:data.estimatedMinutes,status:'open',priority:data.priority||'normal',createdAt:new Date().toISOString()}));
      }else if(id==='exam-form'){
        const track=activeTrack();if(!track)throw new Error('مسیر فعال وجود ندارد');
        const maxScore=Number(data.maxScore)||20;
        const score=data.score===''?null:Number(data.score);
        if(score!==null&&(score<0||score>maxScore))throw new Error('نمره باید بین صفر و نمرهٔ کل باشد');
        state.exams.push({id:core.uid(),trackId:track.id,subjectId:data.subjectId||null,title:String(data.title||'').trim(),date:data.date||null,score,maxScore,createdAt:new Date().toISOString()});
      }
      persist();render();
    }catch(error){alert(error.message||'ثبت اطلاعات انجام نشد');}
  });
  root.addEventListener('click',function(event){
    const b=event.target.closest('[data-action]');
    if(!b)return;
    const action=b.dataset.action,id=b.dataset.id;
    if(action==='tab')currentTab=b.dataset.tab;
    else if(action==='go-tasks')currentTab='tasks';
    else if(action==='go-plan')currentTab='plan';
    else if(action==='go-advisor')currentTab='advisor';
    else if(action==='theme')state.theme=state.theme==='light'?'dark':'light';
    else if(action==='select-track')state.activeTrackId=id;
    else if(action==='complete-task'){
      const task=state.tasks.find(x=>x.id===id);if(task)task.status=task.status==='completed'?'open':'completed';
    }else if(action==='complete-session'){
      const session=state.sessions.find(x=>x.id===id);if(session)session.status=session.status==='completed'?'planned':'completed';
    }else if(action==='remove-subject'){
      const subject=state.subjects.find(x=>x.id===id);
      if(subject&&confirm('این درس از مسیر حذف شود؟ سوابق تکالیف و جلسه‌های قبلی برای جلوگیری از حذف ناخواسته باقی می‌مانند.'))subject.archived=true;
    }else if(action==='generate-advice'){
      const proposals=core.buildSuggestions(state,todayISO());
      if(!proposals.length)advisorMessage='پیشنهاد تازه‌ای پیدا نشد. برای تحلیل دقیق‌تر، درس‌ها، مهلت تکالیف و تاریخ آزمون‌ها را کامل کن.';
      else{state.suggestions=state.suggestions.filter(s=>s.status!=='pending').concat(proposals);advisorMessage=faNum(proposals.length)+' پیشنهاد ساخته شد؛ هیچ‌کدام هنوز اعمال نشده‌اند.';}
    }else if(action==='accept-suggestion'){
      try{core.applySuggestion(state,id,true);advisorMessage='پیشنهاد تأیید شد و تغییر مشخص‌شده به برنامه اضافه شد.';}
      catch(error){advisorMessage=error.message;}
    }else if(action==='reject-suggestion'){
      const suggestion=state.suggestions.find(s=>s.id===id);if(suggestion)suggestion.status='rejected';advisorMessage='پیشنهاد رد شد و برنامه تغییری نکرد.';
    }else if(action==='toggle-archive')showArchive=!showArchive;
    else if(action==='export-data'){
      const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});
      const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='logostik-study-backup-'+todayISO()+'.json';a.click();URL.revokeObjectURL(url);
    }else return;
    persist();render();
  });
  if(state.migratedFromVersion===3)advisorMessage='اطلاعات نسخهٔ آزمایشی Study شناسایی و به قالب جدید منتقل شد.';
  else if(state.legacyArchive)advisorMessage='اطلاعات پلنر قبلی در آرشیو حفظ شده است؛ پیش از هر پاک‌سازی می‌توانی نسخهٔ پشتیبان بگیری.';
  if(!state.activeTrackId&&state.tracks.length)state.activeTrackId=state.tracks[0].id;
  persist();
  render();
})();