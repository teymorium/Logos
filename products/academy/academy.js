(() => {
"use strict";
const $ = (s,root=document) => root.querySelector(s);
const $$ = (s,root=document) => [...root.querySelectorAll(s)];
const subjects = [
{id:"math",name:"ریاضی",en:"MATHEMATICS",symbol:"∑",color:"#f2bd61",desc:"از منطق و الگو تا تحلیل و حل مسئله",courses:[{id:"math-foundations",title:"مبانی ریاضی و تفکر تحلیلی",level:"مقدماتی",desc:"مفاهیم پایه، الگوها و روش حل مسئله",chapters:[{title:"زبان ریاضی",lessons:["گزاره‌ها و نمادها","مجموعه‌ها و نمایش آن‌ها","الگو و استدلال"]},{title:"جبر مقدماتی",lessons:["عبارت‌های جبری","معادله‌های خطی","تمرین جمع‌بندی"]}]}]},
{id:"physics",name:"فیزیک",en:"PHYSICS",symbol:"⚛",color:"#9db5f5",desc:"قانون‌های طبیعت را کشف و تجربه کن",courses:[{id:"physics-motion",grades:[8,9,10],title:"آشنایی با مکانیک و حرکت",level:"مقدماتی",desc:"حرکت، نیرو و نگاه فیزیکی به جهان",chapters:[{title:"اندازه‌گیری و حرکت",lessons:["کمیت‌های فیزیکی","مکان و جابه‌جایی","سرعت متوسط"]},{title:"نیرو و برهم‌کنش",lessons:["مفهوم نیرو","قانون‌های نیوتن","کاربردهای روزمره"]}]},
{id:"physics-grade-7",title:"فیزیک پایه هفتم",level:"پایهٔ هفتم",grades:[7],desc:"چهار فصل منتخب فیزیک پایه هفتم بر اساس شماره فصل‌های کتاب",chapters:[{title:"اندازه‌گیری در علوم تجربی و ابزارهای آن",bookChapter:2,lessons:[]},{title:"انرژی و تبدیل‌های آن",bookChapter:8,lessons:[]},{title:"منابع انرژی",bookChapter:9,lessons:[]},{title:"گرما و بهینه‌سازی مصرف انرژی",bookChapter:10,lessons:[]}]}]},
{id:"biology",name:"زیست‌شناسی",en:"BIOLOGY",symbol:"⌬",color:"#80d6b1",desc:"ساختار حیات و سازوکارهای زنده",courses:[{id:"bio-cell",grades:[8,9],title:"سلول؛ واحد بنیادین حیات",level:"مقدماتی",desc:"ساختار سلول و کارکرد اندامک‌ها",chapters:[{title:"شناخت سلول",lessons:["نظریهٔ سلولی","سلول پروکاریوت و یوکاریوت","غشای سلولی"]},{title:"اندامک‌ها",lessons:["هسته و مادهٔ ژنتیکی","میتوکندری و کلروپلاست","مرور ساختار سلول"]}]},{id:"biology-grade-7",title:"زیست‌شناسی پایه هفتم",level:"پایهٔ هفتم",grades:[7],desc:"پنج فصل منتخب زیست‌شناسی پایه هفتم بر اساس شماره فصل‌های کتاب",chapters:[{title:"یاخته و سازمان‌بندی آن",bookChapter:11,lessons:[]},{title:"سفره سلامت",bookChapter:12,lessons:[]},{title:"سفر غذا",bookChapter:13,lessons:[]},{title:"گردش مواد",bookChapter:14,lessons:[]},{title:"تبادل با محیط",bookChapter:15,lessons:[]}]}]},
{id:"chemistry",name:"شیمی",en:"CHEMISTRY",symbol:"⚗",color:"#c4a4ef",desc:"از اتم و پیوند تا واکنش و ماده",courses:[{id:"chem-atoms",grades:[8,9],title:"اتم، عنصر و پیوند شیمیایی",level:"مقدماتی",desc:"ساختار ماده و زبان شیمی",chapters:[{title:"ساختار اتم",lessons:["ذرات زیراتمی","عدد اتمی و جرمی","جدول تناوبی"]},{title:"پیوندها",lessons:["پیوند یونی","پیوند کووالانسی","تمرین تشخیص پیوند"]}]},
{id:"chemistry-grade-7",title:"شیمی پایه هفتم",level:"پایهٔ هفتم",grades:[7],desc:"دو فصل منتخب شیمی پایه هفتم بر اساس شماره فصل‌های کتاب",chapters:[{title:"اتم‌ها، الفبای مواد",bookChapter:3,lessons:[]},{title:"مواد پیرامون ما",bookChapter:4,lessons:[]}]}]},
{id:"geology",name:"زمین‌شناسی",en:"GEOLOGY",symbol:"◇",color:"#d9a77d",desc:"زمین، سنگ‌ها و داستان سیارهٔ ما",courses:[{id:"geo-earth",grades:[8,9],title:"شناخت زمین و فرایندهای آن",level:"مقدماتی",desc:"ساختار زمین، کانی‌ها و چرخهٔ سنگ",chapters:[{title:"سیارهٔ زمین",lessons:["لایه‌های درونی زمین","سنگ‌کره و زمین‌ساخت","زمان زمین‌شناختی"]},{title:"مواد سازندهٔ زمین",lessons:["کانی‌ها و ویژگی‌ها","انواع سنگ","چرخهٔ سنگ"]}]},{id:"geology-grade-7",title:"زمین‌شناسی پایه هفتم",level:"پایهٔ هفتم",grades:[7],desc:"سه فصل منتخب زمین‌شناسی پایه هفتم بر اساس شماره فصل‌های کتاب",chapters:[{title:"از معدن تا خانه",bookChapter:5,lessons:[]},{title:"سفر آب روی زمین",bookChapter:6,lessons:[]},{title:"سفر آب درون زمین",bookChapter:7,lessons:[]}]}]}
];
const seed = {version:1,role:"student",enrolled:[],completed:[],notes:{},quizResults:[],customCourses:[]};
let state;
try{state={...seed,...JSON.parse(localStorage.getItem("logos-academy-v1")||"{}")}}catch{state={...seed}}
const save=()=>{try{localStorage.setItem("logos-academy-v1",JSON.stringify(state))}catch{toast("ذخیره‌سازی مرورگر در دسترس نیست.")}};
const allCourses=()=>subjects.flatMap(s=>s.courses.map(c=>({...c,subjectId:s.id,subjectName:s.name,subjectColor:s.color}))).concat(state.customCourses||[]);
const getCourse=id=>allCourses().find(c=>c.id===id);
const lessonId=(course,chapter,lesson)=>[course,chapter,lesson].join("::");
const fa=n=>new Intl.NumberFormat("fa-IR").format(n);
let activeSubject=null,activeGrade=null,activeChapter=0,toastTimer;
const gradesBySubject={math:[7,8,9],physics:[7,8,9,10],biology:[7,8,9],chemistry:[7,8,9],geology:[7,8,9]};
function toast(message){const el=$("#toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2600)}
let browseMode="subject";
function setBrowseMode(mode){browseMode=mode;$("[data-browse-mode]").forEach(b=>{const active=b.dataset.browseMode===mode;b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active))});renderSubjects()}
function renderSubjects(){
const grid=$("#subjectGrid");
if(browseMode==="grade"){
const grades=[...new Set(Object.values(gradesBySubject).flat())].sort((a,b)=>a-b);
grid.classList.add("grade-mode-grid");
grid.innerHTML=grades.map(grade=>'<button class="grade-card" type="button" data-grade-all="'+grade+'" style="--accent:var(--blue)"><span class="grade-number">'+fa(grade)+'</span><span>پایهٔ '+fa(grade)+'</span><small>'+fa(subjects.filter(s=>(gradesBySubject[s.id]||[]).includes(grade)).length)+' رشتهٔ فعال</small><b>←</b></button>').join("");
}else{
grid.classList.remove("grade-mode-grid");
grid.innerHTML=subjects.map(s=>{const count=s.courses.length+(state.customCourses||[]).filter(c=>c.subjectId===s.id).length;return '<button class="subject-card" type="button" data-subject="'+s.id+'" style="--accent:'+s.color+'"><span class="subject-symbol">'+s.symbol+'</span><h3>'+s.name+'</h3><p>'+s.desc+'</p><small>'+fa(count)+' دورهٔ آموزشی</small><span class="arrow">←</span></button>'}).join("");
}
$("#courseCount").textContent=fa(allCourses().length);
}
function browseAllByGrade(grade){
const n=Number(grade);const available=subjects.filter(s=>(gradesBySubject[s.id]||[]).includes(n));
const sections=available.map(s=>{const courses=allCourses().filter(c=>c.subjectId===s.id&&(!Array.isArray(c.grades)||c.grades.includes(n)));const cards=courses.map(c=>'<article class="course-card"><span class="tag">'+esc(c.level||"مقدماتی")+' · نمونهٔ آموزشی</span><h3>'+esc(c.title)+'</h3><p>'+esc(c.desc||"دورهٔ آموزشی")+'</p><button data-open-course="'+c.id+'">مشاهدهٔ سرفصل‌ها ←</button></article>').join("");return '<section class="grade-subject-block" style="--accent:'+s.color+'"><div class="grade-subject-heading"><span>'+s.symbol+'</span><div><h3>'+s.name+'</h3><small>'+fa(courses.length)+' دوره</small></div></div><div class="course-grid">'+(cards||'<p class="empty-state">هنوز دوره‌ای برای این رشته در این پایه ثبت نشده است.</p>')+'</div></section>'}).join("");
openModal("پایهٔ "+fa(n),'<p class="notice">رشته‌ها و دوره‌های فعال پایهٔ '+fa(n)+' در این بخش نمایش داده می‌شوند.</p>'+(sections||'<p class="empty-state">برای این پایه رشته‌ای فعال نیست.</p>'),"GRADE / "+fa(n));
}
function stats(){
const total=allCourses().reduce((n,c)=>n+c.chapters.reduce((m,ch)=>m+ch.lessons.length,0),0);
const completed=state.completed.length;
$("#completedCount").textContent=fa(completed);
$("#quizCount").textContent=fa(state.quizResults.length);
$("#enrolledCount").textContent=fa(state.enrolled.length);
$("#progressPercent").textContent=fa(total?Math.round(completed/total*100):0)+"٪";
const list=$("#continueList");
const active=allCourses().filter(c=>state.enrolled.includes(c.id));
list.innerHTML=active.length?active.map(c=>{const done=c.chapters.reduce((n,ch,i)=>n+ch.lessons.filter((l,j)=>state.completed.includes(lessonId(c.id,i,j))).length,0);const count=c.chapters.reduce((n,ch)=>n+ch.lessons.length,0);return `<div class="continue-item"><span class="continue-symbol">${subjects.find(s=>s.id===c.subjectId)?.symbol||"▤"}</span><div class="continue-info"><b>${esc(c.title)}</b><small>${fa(done)} از ${fa(count)} درس تکمیل شده</small><div class="progress-track"><span style="width:${count?done/count*100:0}%"></span></div></div><button data-course="${c.id}">ادامه</button></div>`}).join(""):'<p class="empty-state">هنوز دوره‌ای به مسیرت اضافه نشده است. از یکی از رشته‌ها آغاز کن.</p>';
}
function renderRole(){
$$("[data-role]").forEach(b=>b.classList.toggle("active",b.dataset.role===state.role));
const tools={student:["ادامهٔ دوره‌های ثبت‌نام‌شده","یادداشت‌های شخصی درس‌ها","نتایج آزمون‌های تمرینی","نمایش میزان پیشرفت"],teacher:["ساخت دوره و تعریف فصل‌ها","افزودن درس و محتوای متنی","مدیریت وضعیت پیش‌نویس و انتشار","مرور ساختار دوره‌های موجود"],admin:["مشاهدهٔ فهرست دوره‌ها","بررسی محتوای نمونه و سفارشی","گزارش کلی فعالیت همین مرورگر","ابزار بازنشانی دادهٔ نمایشی"]};
$("#roleTools").innerHTML=tools[state.role].map(x=>`<div class="role-tool">◇ &nbsp;${x}</div>`).join("")+(state.role==="teacher"?'<button class="action-btn primary" data-role-open="teacher">ورود به استودیو مدرس ←</button>':state.role==="admin"?'<button class="action-btn" data-role-open="admin">مشاهدهٔ گزارش آکادمی ←</button>':'<button class="action-btn" data-role-open="student">مرور دوره‌ها ←</button>');
$("#roleTools").insertAdjacentHTML("beforeend", '<p class="role-demo-note">انتخاب نقش در این نسخه فقط نمایشی است و مجوز واقعی ایجاد نمی‌کند. برای ساخت هویت مرکزی از <a href="../../login/">حساب LOGOStik</a> استفاده کن.</p>');
$("#profileLabel").textContent=state.role==="teacher"?"فضای مدرس":state.role==="admin"?"فضای مدیر":"فضای یادگیرنده";
$("#welcomeTitle").textContent=state.role==="teacher"?"فضای طراحی دورهٔ آموزشی":state.role==="admin"?"نمای کلی مدیریت آکادمی":"خوش آمدی به مسیر یادگیری";
$("#welcomeText").textContent=state.role==="teacher"?"می‌توانی دورهٔ نمونه بسازی و ساختار فصل‌ها و درس‌ها را تعریف کنی.":state.role==="admin"?"داده‌های این نسخه فقط در همین مرورگر نگهداری می‌شوند.":"یک رشته را انتخاب کن، در دوره ثبت‌نام کن و یادگیری را آغاز کن.";
}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function openModal(title,body,eyebrow="ACADEMY"){
$("#modalTitle").textContent=title;$("#modalEyebrow").textContent=eyebrow;$("#modalBody").innerHTML=body;$("#appModal").showModal();
}
function browseSubject(id){
activeSubject=subjects.find(s=>s.id===id);if(!activeSubject)return;
const grades=gradesBySubject[id]||[];
openModal(activeSubject.name,`<p class="notice">${activeSubject.desc} · ابتدا پایهٔ تحصیلی خود را انتخاب کن.</p><div class="grade-grid">${grades.map(grade=>`<button class="grade-card" type="button" data-grade="${grade}" style="--accent:${activeSubject.color}"><span class="grade-number">${fa(grade)}</span><span>پایهٔ ${fa(grade)}</span><small>مشاهدهٔ دوره‌ها و درس‌ها</small><b>←</b></button>`).join("")}</div>`, "SUBJECT / "+activeSubject.en);
}
function browseGrade(grade){
if(!activeSubject)return;
activeGrade=Number(grade);
const courses=allCourses().filter(c=>c.subjectId===activeSubject.id&&(!Array.isArray(c.grades)||c.grades.includes(activeGrade)));
openModal(activeSubject.name+" · پایهٔ "+fa(activeGrade),`<p class="notice">${activeSubject.desc} · پایهٔ انتخاب‌شده: ${fa(activeGrade)}. دوره‌های فعلی در حال دسته‌بندی دقیق بر اساس پایه هستند؛ محتوای نمونه به‌عنوان محتوای رسمی پایه معرفی نمی‌شود.</p><div class="course-grid">${courses.map(c=>`<article class="course-card"><span class="tag">${esc(c.level||"مقدماتی")} · نمونهٔ آموزشی</span><h3>${esc(c.title)}</h3><p>${esc(c.desc||"دورهٔ نمونه؛ پایه‌بندی رسمی محتوا هنوز انجام نشده است.")}</p><button data-open-course="${c.id}">مشاهدهٔ سرفصل‌ها ←</button></article>`).join("")||'<p class="empty-state">هنوز دوره‌ای برای این رشته ثبت نشده است.</p>'}</div>`,"GRADE / "+fa(activeGrade));
}
function openCourse(id){
const c=getCourse(id);if(!c)return;
if(!state.enrolled.includes(id)){state.enrolled.push(id);save();stats()}
activeChapter=0;renderCourse(c);
}
function renderCourse(c){
const chapter=c.chapters[activeChapter]||c.chapters[0];
const chapters=c.chapters.map((ch,i)=>`<button class="chapter-btn ${i===activeChapter?"active":""}" data-chapter="${i}">${fa(i+1)}. ${esc(ch.title)}${ch.bookChapter?` <small>· فصل ${fa(ch.bookChapter)} کتاب</small>`:""}</button>`).join("");
const lessons=chapter.lessons.map((l,i)=>{const done=state.completed.includes(lessonId(c.id,activeChapter,i));return `<div class="lesson-row"><span class="continue-symbol">${done?"✓":"▤"}</span><div><b>${esc(l)}</b><small>${done?"تکمیل شده":"درس آموزشی · متن و تمرین"}</small></div><button data-lesson="${i}">باز کردن</button></div>`}).join("");
openModal(c.title,`<p class="notice">${esc(c.desc||"مسیر یادگیری")} · ثبت‌نام در این نسخه به‌صورت محلی ذخیره می‌شود.</p><div class="course-layout"><div><h3>فصل‌ها</h3><div class="chapter-list">${chapters}</div></div><div><h3>${esc(chapter?.title||"درس‌ها")}</h3><div class="lesson-list">${lessons}</div><div style="margin-top:14px"><button class="action-btn" data-quiz="${c.id}">آزمون تمرینی دوره</button></div></div></div>`,"COURSE / CURRICULUM");
}
function openLesson(courseId,index){
const c=getCourse(courseId),ch=c?.chapters[activeChapter],name=ch?.lessons[index];if(!name)return;
const id=lessonId(courseId,activeChapter,index),done=state.completed.includes(id);
const note=state.notes[id]||"";
openModal(name,`<div class="lesson-content"><span class="tag">${esc(c.title)}</span><div class="video-placeholder"><div><div style="font-size:30px">▷</div><b>جایگاه محتوای آموزشی</b><br><small>ویدئو هنوز بارگذاری نشده است. این قسمت برای اتصال امن به سرویس ویدئو آماده شده.</small></div></div><h3>هدف این درس</h3><p>در این بخش، مفهوم «${esc(name)}» را به‌صورت گام‌به‌گام بررسی می‌کنی. مدرس می‌تواند توضیح، مثال، تصویر و منابع تکمیلی این درس را در نسخهٔ متصل به سرور قرار دهد.</p><h3>یادداشت‌های من</h3><textarea id="lessonNote" rows="3" placeholder="نکته‌ها و پرسش‌های خودت را اینجا بنویس...">${esc(note)}</textarea><div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px"><button class="action-btn primary" data-complete="${index}" data-course-id="${courseId}">${done?"✓ درس تکمیل شده":"علامت‌گذاری به‌عنوان تکمیل‌شده"}</button><button class="action-btn" data-save-note="${id}">ذخیرهٔ یادداشت</button><button class="action-btn" data-back-course="${courseId}">بازگشت به سرفصل‌ها</button></div></div>`,"LESSON / LEARNING");
}
const quizData=[
{q:"کدام گزینه برای نمایش یک مقدار نامعلوم در عبارت جبری به‌کار می‌رود؟",a:["متغیر","واحد","بردار"],correct:0},
{q:"واحد استاندارد اندازه‌گیری طول در SI چیست؟",a:["ثانیه","متر","کیلوگرم"],correct:1},
{q:"واحد بنیادین ساختار جانداران چیست؟",a:["مولکول آب","بافت","سلول"],correct:2},
{q:"نماد شیمیایی اکسیژن کدام است؟",a:["O","Ox","Og"],correct:0},
{q:"کدام شاخه به مطالعهٔ سنگ‌ها و فرایندهای زمین می‌پردازد؟",a:["نجوم","زمین‌شناسی","زیست‌شناسی"],correct:1}
];
function openQuiz(courseId){
const c=getCourse(courseId),subjectIndex=subjects.findIndex(s=>s.id===c.subjectId),q=quizData[subjectIndex]||quizData[0];
openModal("آزمون کوتاه · "+c.title,`<form id="quizForm"><div class="quiz-question"><h4>${q.q}</h4>${q.a.map((a,i)=>`<label class="quiz-option"><input type="radio" name="answer" value="${i}" required> ${esc(a)}</label>`).join("")}</div><p class="notice">این آزمون نمونه و نمره‌دهی آن در مرورگر انجام می‌شود؛ برای آزمون رسمی و امن باید پاسخ‌ها در سرور ارزیابی شوند.</p><button class="action-btn primary" type="submit">ثبت پاسخ</button></form>`,"PRACTICE / QUIZ");
$("#quizForm").addEventListener("submit",e=>{e.preventDefault();const answer=Number(new FormData(e.currentTarget).get("answer"));const correct=answer===q.correct;state.quizResults.push({courseId,correct,at:new Date().toISOString()});save();stats();$("#modalBody").innerHTML=`<div class="notice">${correct?"آفرین! پاسخ درست بود.":"پاسخ درست: "+esc(q.a[q.correct])}</div><h3 style="margin-top:18px">${correct?"نتیجهٔ موفق":"برای یادگیری بیشتر، درس را مرور کن"}</h3><button class="action-btn" id="quizDone">بستن</button>` ;$("#quizDone").onclick=()=>$("#appModal").close()});
}
function createCourseForm(){
const opts=subjects.map(s=>`<option value="${s.id}">${s.name}</option>`).join("");
openModal("ساخت دورهٔ جدید",`<form id="courseForm"><div class="form-grid"><div class="form-field full"><label>عنوان دوره</label><input name="title" required maxlength="90" placeholder="مثلاً مبانی هندسه"></div><div class="form-field"><label>رشته</label><select name="subjectId">${opts}</select></div><div class="form-field"><label>سطح</label><select name="level"><option>مقدماتی</option><option>متوسط</option><option>پیشرفته</option></select></div><div class="form-field full"><label>توضیح کوتاه</label><textarea name="desc" rows="2" maxlength="240" placeholder="هدف و محتوای دوره"></textarea></div></div><p class="notice">دوره در این نسخه فقط در حافظهٔ همین مرورگر ایجاد می‌شود و وضعیت آن «پیش‌نویس نمایشی» است.</p><button class="action-btn primary" type="submit">ایجاد دوره</button></form>`,"TEACHER / COURSE BUILDER");
$("#courseForm").addEventListener("submit",e=>{e.preventDefault();const f=new FormData(e.currentTarget),subjectId=f.get("subjectId");const id="custom-"+Date.now();state.customCourses.push({id,subjectId,subjectName:subjects.find(s=>s.id===subjectId).name,title:f.get("title"),level:f.get("level"),desc:f.get("desc"),status:"draft",chapters:[{title:"فصل اول",lessons:["درس اول"]}]});save();renderSubjects();stats();toast("دورهٔ نمایشی ساخته شد.");$("#appModal").close()});
}
function addChapterForm(courseId){
const c=getCourse(courseId);openModal("افزودن فصل",`<form id="chapterForm"><div class="form-field"><label>عنوان فصل</label><input name="title" required maxlength="80"></div><button class="action-btn primary" type="submit">افزودن فصل</button></form>`,"TEACHER / CURRICULUM");
$("#chapterForm").addEventListener("submit",e=>{e.preventDefault();c.chapters.push({title:new FormData(e.currentTarget).get("title"),lessons:[]});save();toast("فصل اضافه شد.");$("#appModal").close();openCourse(courseId)});
}
function addLessonForm(courseId){
const c=getCourse(courseId);openModal("افزودن درس",`<form id="lessonForm"><div class="form-field"><label>فصل مقصد</label><select name="chapter">${c.chapters.map((ch,i)=>`<option value="${i}">${esc(ch.title)}</option>`).join("")}</select></div><div class="form-field"><label>عنوان درس</label><input name="title" required maxlength="100"></div><button class="action-btn primary" type="submit">افزودن درس</button></form>`,"TEACHER / CONTENT");
$("#lessonForm").addEventListener("submit",e=>{e.preventDefault();const f=new FormData(e.currentTarget);c.chapters[Number(f.get("chapter"))].lessons.push(f.get("title"));save();toast("درس به دوره اضافه شد.");$("#appModal").close();openCourse(courseId)});
}
function teacherDashboard(){
const courses=allCourses();
openModal("مدیریت محتوای آموزشی",`<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:15px"><p style="font-size:11px;color:var(--muted);margin:0">ابزارهای طراحی دوره در نسخهٔ نمایشی</p><button class="action-btn primary" id="newCourse">+ ساخت دوره</button></div><div class="course-grid">${courses.map(c=>`<article class="course-card"><span class="tag">${c.status==="draft"?"پیش‌نویس نمایشی":"دورهٔ نمونه"}</span><h3>${esc(c.title)}</h3><p>${esc(c.subjectName||"")}</p><button data-manage-course="${c.id}">مدیریت ساختار</button></article>`).join("")}</div><p class="notice" style="margin-top:14px">مدیریت مدرس واقعی، انتشار عمومی، فایل‌های درس و کنترل دسترسی پس از اتصال بک‌اند فعال می‌شوند.</p>`,"TEACHER / CONTENT STUDIO");
}
function manageCourse(id){
const c=getCourse(id);openModal("ساختار دوره · "+c.title,`<p class="notice">وضعیت فعلی: پیش‌نویس محلی. تغییرات فقط روی همین مرورگر ذخیره می‌شوند.</p><div class="course-grid">${c.chapters.map((ch,i)=>`<article class="course-card"><h3>${esc(ch.title)}</h3><p>${fa(ch.lessons.length)} درس</p><ul style="font-size:10px;color:var(--muted);padding-right:17px">${ch.lessons.map(l=>`<li>${esc(l)}</li>`).join("")}</ul></article>`).join("")}</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><button class="action-btn primary" id="addChapter">+ افزودن فصل</button><button class="action-btn" id="addLesson">+ افزودن درس</button></div>`,"TEACHER / EDITOR");$("#modalTitle").dataset.course=id;
// Actions are delegated once at the document level to avoid reopening the same dialog twice.
}
function report(){
const total=allCourses().reduce((n,c)=>n+c.chapters.reduce((m,ch)=>m+ch.lessons.length,0),0);
openModal("گزارش پیشرفت",`<div class="stats-grid"><article class="stat-card"><span>کل درس‌ها</span><b>${fa(total)}</b></article><article class="stat-card"><span>تکمیل‌شده</span><b>${fa(state.completed.length)}</b></article><article class="stat-card"><span>آزمون‌ها</span><b>${fa(state.quizResults.length)}</b></article></div><p class="notice" style="margin-top:14px">این گزارش بر اساس داده‌های محلی همین مرورگر محاسبه شده است؛ گزارش‌گیری چندکاربره و تحلیلی نیازمند پایگاه داده است.</p>`,"LEARNING / ANALYTICS");
}
document.addEventListener("click",e=>{
const editorAction=e.target.closest("#newCourse, #addChapter, #addLesson");
if(editorAction){const courseId=$("#modalTitle").dataset.course;if(editorAction.id==="newCourse")createCourseForm();else if(editorAction.id==="addChapter")addChapterForm(courseId);else if(editorAction.id==="addLesson")addLessonForm(courseId);return}
const mode=e.target.closest("[data-browse-mode]");if(mode){setBrowseMode(mode.dataset.browseMode);return}
const allGrade=e.target.closest("[data-grade-all]");if(allGrade){browseAllByGrade(allGrade.dataset.gradeAll);return}
const subject=e.target.closest("[data-subject]");if(subject){browseSubject(subject.dataset.subject);return}
const grade=e.target.closest("[data-grade]");if(grade){browseGrade(grade.dataset.grade);return}
const open=e.target.closest("[data-open-course]");if(open){openCourse(open.dataset.openCourse);return}
const chapter=e.target.closest("[data-chapter]");if(chapter){activeChapter=Number(chapter.dataset.chapter);renderCourse(getCourse($("#modalTitle").dataset.course||activeCourseId));return}
const lesson=e.target.closest("[data-lesson]");if(lesson){const c=allCourses().find(x=>x.id===activeCourseId);if(c)openLesson(c.id,Number(lesson.dataset.lesson));return}
const cont=e.target.closest("[data-course]");if(cont){openCourse(cont.dataset.course);return}
const quiz=e.target.closest("[data-quiz]");if(quiz){openQuiz(quiz.dataset.quiz);return}
const done=e.target.closest("[data-complete]");if(done){const id=lessonId(done.dataset.courseId,activeChapter,Number(done.dataset.complete));if(!state.completed.includes(id))state.completed.push(id);save();stats();toast("پیشرفت درس ذخیره شد.");openLesson(done.dataset.courseId,Number(done.dataset.complete));return}
const note=e.target.closest("[data-save-note]");if(note){state.notes[note.dataset.saveNote]=$("#lessonNote").value;save();toast("یادداشت ذخیره شد.");return}
const back=e.target.closest("[data-back-course]");if(back){openCourse(back.dataset.backCourse);return}
const role=e.target.closest("[data-role]");if(role){state.role=role.dataset.role;save();renderRole();return}
const roleOpen=e.target.closest("[data-role-open]");if(roleOpen){if(roleOpen.dataset.roleOpen==="teacher")teacherDashboard();else if(roleOpen.dataset.roleOpen==="admin")report();else $("#subjects").scrollIntoView({behavior:"smooth"});return}
const action=e.target.closest("[data-action]");if(action){if(action.dataset.action==="browse")$("#subjects").scrollIntoView({behavior:"smooth"});if(action.dataset.action==="progress")report();if(action.dataset.action==="reset"&&confirm("تمام پیشرفت‌ها، یادداشت‌ها و دوره‌های نمایشی این مرورگر پاک شوند؟")){state={...seed};save();renderSubjects();stats();renderRole();toast("داده‌های نمایشی بازنشانی شد.")}return}
const manage=e.target.closest("[data-manage-course]");if(manage){manageCourse(manage.dataset.manageCourse);return}
});
let activeCourseId=null;
const originalRenderCourse=renderCourse;
renderCourse=function(c){activeCourseId=c.id;$("#modalTitle").dataset.course=c.id;originalRenderCourse(c)};
$("#modalClose").addEventListener("click",()=>$("#appModal").close());
$("#themeToggle").addEventListener("click",()=>{const next=document.documentElement.dataset.theme==="dark"?"light":"dark";document.documentElement.dataset.theme=next;try{localStorage.setItem("logos-theme",next)}catch{}});
$("#profileButton").addEventListener("click",()=>{$("#workspace").scrollIntoView({behavior:"smooth"})});
// Modal/editor actions are handled by the single delegated click listener above.
try{const theme=localStorage.getItem("logos-theme");if(theme==="light"||theme==="dark")document.documentElement.dataset.theme=theme}catch{}
renderSubjects();stats();renderRole();
})();