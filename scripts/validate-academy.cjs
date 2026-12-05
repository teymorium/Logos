const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");
const html=read("products/academy/index.html");
const js=read("products/academy/academy.js");
const css=read("products/academy/academy.css");
const required=["math","physics","biology","chemistry","geology"];
const checks=[
["Editor actions use one delegated click handler",(js.match(/document\.addEventListener\("click"/g)||[]).length===1 && !js.includes('#addChapter").onclick')],
["Academy HTML exists",html.includes('<html lang="fa" dir="rtl"')],
["Stylesheet is linked",html.includes('href="./academy.css"')],
["Application script is linked",(html.includes('src="./academy.js"') || html.includes('data-entry="./academy.js"'))],
["All five subject modules exist",required.every(id=>js.includes('id:"'+id+'"'))],
["Local storage namespace is versioned",js.includes("logos-academy-v1")],
["Theme preference is shared",js.includes("logos-theme")],
["Student, teacher and admin modes exist",["student","teacher","admin"].every(x=>js.includes('"'+x+'"'))],
["Course/chapter/lesson flows exist",["createCourseForm","addChapterForm","addLessonForm"].every(x=>js.includes(x))],
["Quiz and progress flows exist",js.includes("openQuiz")&&js.includes("function stats()")],
["Responsive styles exist",css.includes("@media(max-width:640px)")],
["Reduced-motion support exists",css.includes("prefers-reduced-motion")]
];
let failed=0;
for(const [label,ok] of checks){console.log((ok?"PASS":"FAIL")+" "+label);if(!ok)failed++}
if(failed){console.error(failed+" validation check(s) failed.");process.exit(1)}
console.log("Academy static validation passed.");
