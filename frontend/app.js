"use strict";
/* Fundfy standalone frontend — voice-first, connected workflow, self-hosted Qwen.
   No commercial API. Labeled builtin-template fallback when no model server is connected. */
const $=s=>document.querySelector(s);
const store={get(k,d){try{return JSON.parse(localStorage.getItem("fundfy_"+k))??d}catch(e){return d}},
 set(k,v){localStorage.setItem("fundfy_"+k,JSON.stringify(v))}};
let profile=store.get("profile",{founder_name:"",startup_name:"",industry:"",stage:"idea",location:"",
 problem:"",solution:"",target_customer:"",business_model:"",traction:"",team:"",funding_need:"",competitors:"",market_size:"",pitch:""});
let contacts=store.get("contacts",[]),events=store.get("events",[]),investors=store.get("investors",[]),
 tasks=store.get("tasks",[]),apps=store.get("apps",[]),docs=store.get("docs",[]),sessions=store.get("sessions",[]);
const saveAll=()=>{store.set("profile",profile);store.set("contacts",contacts);store.set("events",events);
 store.set("investors",investors);store.set("tasks",tasks);store.set("apps",apps);store.set("docs",docs);store.set("sessions",sessions)};
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const server=()=>({url:(store.get("serverUrl","")||"").replace(/\/$/,""),key:store.get("serverKey","")});
async function api(path,body){
 const s=server();
 // Deployed site: /api/model proxy holds the server URL+key in Vercel env
 // vars, so every visitor is interconnected without pasting anything.
 // A manually saved server URL (local/Colab testing) takes precedence.
 const r=s.url
  ? await fetch(s.url+path,{method:"POST",headers:{"Content-Type":"application/json",
      ...(s.key?{Authorization:"Bearer "+s.key}:{})},body:JSON.stringify(body)})
  : await fetch("/api/model",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({path,payload:body})});
 const d=await r.json().catch(()=>({}));
 if(!r.ok) throw new Error(d.detail||d.error||JSON.stringify(d));
 return d;}
async function ai(path,fallback){
 try{const d=await api(path,{context:profile,input:""});
   return `[source: ${d.source}]\n`+(typeof d.result==="string"?d.result:JSON.stringify(d.result,null,2))+(d.advice?"\n\n"+d.advice:"");}
 catch(e){return `[source: builtin-template — ${e.message}]\n`+fallback();}}
function readiness(){const f=["problem","solution","target_customer","business_model","traction","team","funding_need","competitors","market_size","pitch"];
 const present=f.filter(k=>String(profile[k]||"").trim());return{score:Math.round(100*present.length/f.length),missing:f.filter(k=>!present.includes(k))};}
const openTasks=()=>tasks.filter(t=>String(t.status||"").toLowerCase()!=="done");

/* ---------- SVG icons (no emoji) ---------- */
const ICONS={
 dashboard:'<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
 spark:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>',
 gauge:'<path d="M4 14a8 8 0 1 1 16 0"/><path d="M12 14l4-4"/><path d="M3 18h18"/>',
 mic:'<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><path d="M12 19v3"/>',
 users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-5.5 6.5-5.5s6.5 1.9 6.5 5.5"/><path d="M16 5.2a3.5 3.5 0 0 1 0 6.1M18.5 14.9c1.9.8 3 2.4 3 5.1"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
 send:'<path d="M21 3L10 14"/><path d="M21 3l-7 18-4-7-7-4z"/>',
 coins:'<circle cx="9" cy="9" r="6"/><path d="M14.5 5.5a6 6 0 1 1-9 9"/>',
 doc:'<path d="M6 2h8l5 5v15H6z"/><path d="M14 2v5h5M9 13h6M9 17h6"/>',
 handshake:'<path d="M8 12l-5-5 3-3 4 3h4l4-3 3 3-5 5"/><path d="M8 12l4 4a2.1 2.1 0 0 0 3 0l1-1"/>',
 mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
 check:'<path d="M4 12.5l5 5L20 6.5"/>',
 briefcase:'<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V6a3 3 0 0 1 6 0v2M3 13h18"/>',
 flow:'<circle cx="5" cy="6" r="2.5"/><circle cx="19" cy="6" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="M7.5 6h9M6.5 8.2l3.7 7.3M17.5 8.2l-3.7 7.3"/>',
 settings:'<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>',
 arrow:'<path d="M4 12h15M14 6l6 6-6 6"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/>',
 chart:'<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
 play:'<path d="M7 4l13 8-13 8z"/>'};
const icon=(name,size=16)=>`<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]||ICONS.spark}</svg>`;

const VIEWS=[
 ["Dashboard","dashboard","Your connected founder workflow"],
 ["AI Co-Founder","spark","Structured analysis from your saved context"],
 ["Founder Profile","user","The context every agent works from"],
 ["Startup Readiness","gauge","Fundability score and gaps"],
 ["Training & Mock Meetings","mic","Voice investor simulations"],
 ["Networking","users","Contacts, introductions, follow-ups"],
 ["Events & Opportunities","calendar","Events matched to your stage"],
 ["Event Applications","send","Registrations and deadlines"],
 ["Investors & Funding","coins","Investor pipeline and strategy"],
 ["Documents","doc","Plans, decks and proposals from your profile"],
 ["Partnerships","handshake","Customers, channels and collaborators"],
 ["Communication","mail","Introductions and follow-ups"],
 ["Execution","check","Goals, milestones and tasks"],
 ["Career Accelerator","briefcase","Profile, skills and interview practice"],
 ["Workflow Canvas","flow","Connected agents, run end to end"],
 ["Admin","settings","Model, training and connection"]];
let cur="Dashboard";
function nav(){$("#nav").innerHTML=VIEWS.map(([v,i])=>
 `<button class="${v===cur?'on':''}" data-v="${v}">${icon(i)}<span>${v}</span></button>`).join("");
 document.querySelectorAll("#nav button").forEach(b=>b.onclick=()=>go(b.dataset.v));}
function out(html){$("#view").innerHTML=html;}
function resultBox(id){return `<pre id="${id}">Ready.</pre>`;}
async function runAI(id,path,fallback){const el=$("#"+id);if(!el)return;el.textContent="Working…";el.textContent=await ai(path,fallback);}

/* ---------- Voice: speech in + speech out ---------- */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
let recog=null,listening=false,voiceMode="command",meetingAnswerHandler=null;
const voiceOn=()=>$("#voiceToggle").checked;
function setVoice(state,text){
 $("#voiceState").textContent=state;
 if(text!==undefined)$("#voiceText").textContent=text;
 $("#wave").classList.toggle("on",listening);
 $("#micBtn").classList.toggle("listening",listening);}
function speak(text){
 if(!voiceOn()||!("speechSynthesis" in window))return;
 const clean=String(text).replace(/\[source:[^\]]*\]/g,"").replace(/[#*_`>]/g,"").slice(0,600);
 if(!clean.trim())return;
 speechSynthesis.cancel();
 const u=new SpeechSynthesisUtterance(clean);u.rate=1.02;
 u.onstart=()=>{$("#stopSpeak").hidden=false;};
 u.onend=u.onerror=()=>{$("#stopSpeak").hidden=true;};
 speechSynthesis.speak(u);}
function say(text){setVoice("Fundfy",text);speak(text);}
function startListening(mode="command"){
 if(!SR){setVoice("Voice not supported",
   "This browser has no SpeechRecognition. Use Chrome or Edge for voice; every action still works by click and text.");
   $("#micBtn").classList.add("unsupported");return;}
 if(listening){recog&&recog.stop();return;}
 voiceMode=mode;
 recog=new SR();recog.lang="en-IN";recog.interimResults=true;recog.maxAlternatives=1;
 recog.onstart=()=>{listening=true;setVoice("Listening…",mode==="meeting"?"Answer the question…":"Say a command…");};
 recog.onresult=e=>{
   let interim="",final="";
   for(const r of e.results){if(r.isFinal)final+=r[0].transcript;else interim+=r[0].transcript;}
   setVoice("Listening…",final||interim);
   if(final.trim()){const t=final.trim();
     if(voiceMode==="meeting"&&meetingAnswerHandler)meetingAnswerHandler(t);
     else handleCommand(t);}};
 recog.onerror=e=>{listening=false;
   setVoice("Voice error",e.error==="not-allowed"
     ?"Microphone permission was denied. Allow mic access in the browser address bar, then tap the mic again."
     :"Speech recognition error: "+e.error+". Tap the mic to retry.");};
 recog.onend=()=>{listening=false;setVoice($("#voiceState").textContent==="Listening…"?"Talk to Fundfy":$("#voiceState").textContent,
   $("#voiceText").textContent);$("#wave").classList.remove("on");$("#micBtn").classList.remove("listening");};
 try{recog.start();}catch(e){setVoice("Voice error","Could not start the microphone: "+e.message);}}
$("#micBtn").onclick=()=>startListening("command");
$("#stopSpeak").onclick=()=>{speechSynthesis&&speechSynthesis.cancel();$("#stopSpeak").hidden=true;};
$("#voiceToggle").onchange=e=>{store.set("voiceReplies",e.target.checked);
 if(!e.target.checked&&"speechSynthesis" in window)speechSynthesis.cancel();};
$("#voiceToggle").checked=store.get("voiceReplies",true);
if(!SR){$("#micBtn").classList.add("unsupported");
 setVoice("Talk to Fundfy","Voice input needs Chrome or Edge (SpeechRecognition unavailable here). Clicks and text still execute everything.");}

/* ---------- Voice commands that EXECUTE ---------- */
function addTask(title,due="",priority="high"){
 const t={title,due,priority,status:"open"};tasks.push(t);saveAll();return t;}
function nextActions(){
 const r=readiness(),list=[];
 if(r.missing.length)list.push("Complete your profile: "+r.missing.slice(0,3).join(", "));
 list.push("Run a mock investor meeting");
 list.push(investors.length?`Follow up with ${investors.length} tracked investor${investors.length>1?"s":""}`:"Shortlist sector-fit investors");
 list.push(events.length?`Prepare for ${events.length} tracked event${events.length>1?"s":""}`:"Apply to one relevant event this week");
 if(openTasks().length)list.push(`Clear ${openTasks().length} open execution task${openTasks().length>1?"s":""}`);
 return list;}
async function analyseStartup(speakResult=true){
 go("AI Co-Founder");
 const el=$("#r1");if(el)el.textContent="Working…";
 const txt=await ai("/v1/cofounder/analyze",()=>
  `Analysis for ${profile.startup_name||"your startup"} (${profile.industry||"sector not set"}, ${profile.stage}).\nStrengths: focused problem. Gaps: ${readiness().missing.join(", ")||"none"}.\nNext 7 days: 5 customer interviews, pricing test, optimise profile, book mock meeting.`);
 if($("#r1"))$("#r1").textContent=txt;
 const r=readiness();
 const spoken=`Analysis done. Readiness is ${r.score} percent.${r.missing.length?" Biggest gaps: "+r.missing.slice(0,3).join(", ")+".":" Profile is complete."} Next: ${nextActions()[0]}.`;
 setVoice("Fundfy",spoken);if(speakResult)speak(spoken);
 return txt;}
async function generateDocument(type="executive_summary",speakResult=true){
 go("Documents");
 const sel=$("#docType");if(sel)sel.value=type;
 const el=$("#r7");if(el)el.textContent="Working…";
 let txt;try{const d=await api("/v1/documents/generate",{context:profile,input:type});txt=`[source: ${d.source}]\n`+d.result;}
 catch(e){txt=`[source: builtin-template]\n# ${type.replaceAll("_"," ")} — ${profile.startup_name}\n\nProblem: ${profile.problem}\nSolution: ${profile.solution}\nMarket: ${profile.industry}, ${profile.target_customer}\nModel: ${profile.business_model}\nTraction: ${profile.traction}\nAsk: ${profile.funding_need}`;}
 if($("#r7"))$("#r7").textContent=txt;
 docs.push({type,date:new Date().toISOString().slice(0,10),text:txt});saveAll();
 const msg=`${type.replaceAll("_"," ")} generated and saved to Documents.`;
 setVoice("Fundfy",msg);if(speakResult)speak(msg);
 return txt;}
function handleCommand(raw){
 const t=raw.toLowerCase().trim();
 const has=(...ws)=>ws.some(w=>t.includes(w));
 // create task: "create a task to call investors tomorrow"
 let m=t.match(/(?:create|add)(?: a)? task(?: to| for|:)?\s+(.+)/);
 if(m){const title=m[1].replace(/\s+(today|tomorrow)$/,"").trim();
   const due=t.includes("tomorrow")?new Date(Date.now()+864e5).toISOString().slice(0,10)
     :t.includes("today")?new Date().toISOString().slice(0,10):"";
   addTask(title.charAt(0).toUpperCase()+title.slice(1),due);
   go("Execution");say(`Task created: ${title}${due?", due "+due:""}. It's in Execution.`);return;}
 if(has("run the workflow","run workflow","execute workflow","run the flow")){go("Workflow Canvas");
   setTimeout(()=>runWorkflow(true),60);return;}
 if(has("mock meeting","mock investor","practice pitch","start meeting","training")){go("Training & Mock Meetings");
   setTimeout(()=>startMeeting(true),60);return;}
 if(has("analyse","analyze","analysis","co-founder","cofounder")){analyseStartup(true);return;}
 if(has("readiness","how ready","fundable","score")){go("Startup Readiness");const r=readiness();
   say(`Readiness is ${r.score} percent.${r.missing.length?" Missing: "+r.missing.join(", ")+".":" Nothing missing — start outreach."}`);return;}
 if(has("next action","what should i do","what next","priorities")){go("Dashboard");
   say("Your next actions: "+nextActions().join(". ")+".");return;}
 if(has("generate document","create document","executive summary","business plan","pitch deck","grant application","partnership proposal")){
   const type=has("business plan")?"business_plan":has("pitch deck")?"pitch_deck_outline"
     :has("grant")?"grant_application":has("partnership")?"partnership_proposal":"executive_summary";
   generateDocument(type,true);return;}
 if(has("event")){go("Events & Opportunities");
   say(events.length?`You are tracking ${events.length} events: ${events.slice(0,3).map(e=>e.name).join(", ")}. Applications: ${apps.length}.`
     :"No events tracked yet. Add real events in this workspace and I will track applications and deadlines.");return;}
 if(has("investor","funding")){go("Investors & Funding");
   say(investors.length?`Investor pipeline: ${investors.length} tracked — ${investors.slice(0,3).map(i=>i.name).join(", ")}.`
     :`No investors tracked yet. Readiness is ${readiness().score} percent; reach 80 percent, then shortlist sector-fit investors here.`);return;}
 if(has("task","execution","to do","todo")){go("Execution");
   say(openTasks().length?`${openTasks().length} open tasks. First: ${openTasks()[0].title}.`:"No open tasks. Say: create a task, then the task.");return;}
 if(has("profile")){go("Founder Profile");say("Founder profile open. This context powers every agent.");return;}
 if(has("network","contact")){go("Networking");say(`Networking open. ${contacts.length} contacts tracked.`);return;}
 if(has("document")){go("Documents");say(`Documents open. ${docs.length} saved.`);return;}
 if(has("career","job","resume")){go("Career Accelerator");say("Career Accelerator open.");return;}
 if(has("dashboard","home")){go("Dashboard");say(`Dashboard. Readiness ${readiness().score} percent, ${openTasks().length} open tasks.`);return;}
 if(has("workflow","canvas","flow")){go("Workflow Canvas");say("Workflow canvas open. Say run the workflow to execute it.");return;}
 if(has("communication","email","follow up","follow-up")){go("Communication");say("Communication open.");return;}
 if(has("partnership","partner")){go("Partnerships");say("Partnerships open.");return;}
 if(has("admin","model","training job")){go("Admin");say("Admin open. Model and training controls are here.");return;}
 if(has("hello","hi ","hey")){say(`Hello${profile.founder_name?", "+profile.founder_name:""}. I can analyse your startup, run the workflow, create tasks, start a mock meeting, or show investors and events. What shall we execute?`);return;}
 say("I heard: "+raw+". I can execute: analyse my startup, run the workflow, create a task, start a mock meeting, show events, show investors, generate a document, or tell your next actions.");}

/* ---------- CRUD workspaces ---------- */
function crudList(title,items,fields,key){
 const rows=items.map((it,i)=>`<tr>${fields.map(f=>`<td>${esc(it[f])}</td>`).join("")}
  <td><button class="btn-danger" data-del="${key}:${i}">Delete</button></td></tr>`).join("");
 return `<div class="card"><h3>${title}</h3><table><tr>${fields.map(f=>`<th>${f}</th>`).join("")}<th></th></tr>
 ${rows||`<tr><td class="empty" colspan="${fields.length+1}">None yet — add your first below.</td></tr>`}</table>
 <div class="form-row">${fields.map(f=>`<input id="new_${key}_${f}" placeholder="${f}">`).join("")}
 <button class="act" data-add="${key}">Add</button></div></div>`;}
function bindCrud(){
 document.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>{const key=b.dataset.add;
  const map={contacts,events,investors,tasks,apps};const fields={contacts:["name","role","org","status"],
   events:["name","date","location","type"],investors:["name","type","focus","status"],
   tasks:["title","due","priority","status"],apps:["name","deadline","status","notes"]}[key];
  const obj={};fields.forEach(f=>obj[f]=$("#new_"+key+"_"+f).value);
  if(!Object.values(obj).some(v=>v.trim()))return alert("Fill at least one field.");
  map[key].push(obj);saveAll();render();});
 document.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{const[key,i]=b.dataset.del.split(":");
  ({contacts,events,investors,tasks,apps})[key].splice(+i,1);saveAll();render();});}

/* ---------- Connected flow pipeline (Dashboard) ---------- */
function pipelineStages(){
 const r=readiness();
 const profileFields=["founder_name","startup_name","industry","stage","location","problem","solution","target_customer","business_model","traction","team","funding_need","competitors","market_size","pitch"];
 const filled=profileFields.filter(k=>String(profile[k]||"").trim()).length;
 return [
  {name:"Founder Profile",icon:"user",view:"Founder Profile",
   meta:`${filled}/${profileFields.length} fields complete`,done:filled>=12,active:filled>0&&filled<12,
   status:filled>=12?"Complete":filled?"In progress":"Start here"},
  {name:"AI Analysis",icon:"spark",view:"AI Co-Founder",
   meta:profile.startup_name?`${profile.startup_name} · ${profile.stage}`:"Needs profile context",
   done:!!profile.startup_name,active:!!profile.startup_name,status:profile.startup_name?"Ready to run":"Waiting"},
  {name:"Readiness",icon:"gauge",view:"Startup Readiness",
   meta:`${r.score}% fundable${r.missing.length?" · gaps: "+r.missing.slice(0,2).join(", "):""}`,
   done:r.score>=80,active:r.score>=40&&r.score<80,status:r.score>=80?"Investor-ready":r.score+"%"},
  {name:"Training",icon:"mic",view:"Training & Mock Meetings",
   meta:sessions.length?`${sessions.length} session${sessions.length>1?"s":""} · last ${sessions[sessions.length-1].score}/100`:"No mock meetings yet",
   done:sessions.length>0,active:false,status:sessions.length?"Practising":"Not started"},
  {name:"Investors & Network",icon:"coins",view:"Investors & Funding",
   meta:`${investors.length} investors · ${contacts.length} contacts`,
   done:investors.length>0,active:contacts.length>0&&!investors.length,
   status:investors.length?"Pipeline live":"No pipeline"},
  {name:"Events & Applications",icon:"calendar",view:"Events & Opportunities",
   meta:`${events.length} events · ${apps.length} applications`,
   done:apps.length>0,active:events.length>0&&!apps.length,
   status:apps.length?"Applied":events.length?"Shortlisted":"None tracked"},
  {name:"Documents",icon:"doc",view:"Documents",
   meta:docs.length?`${docs.length} generated`:"No documents yet",
   done:docs.length>0,active:false,status:docs.length?"Ready":"Not generated"},
  {name:"Execution",icon:"check",view:"Execution",
   meta:`${openTasks().length} open · ${tasks.length-openTasks().length} done`,
   done:tasks.length>0&&openTasks().length===0,active:openTasks().length>0,
   status:openTasks().length?openTasks().length+" open":tasks.length?"All done":"No tasks"}];}
function pipelineHTML(){
 const stages=pipelineStages();
 return `<div class="card flow-card">
  <div class="flow-head"><div><h3>Connected founder flow</h3>
  <p>One pipeline, live from your data. Click any stage to work in it — or say “run the workflow”.</p></div>
  <button class="act" id="runFlowBtn">${icon("play",14)} Run workflow</button></div>
  <div class="flow">${stages.map((s,i)=>`
   ${i?`<div class="connector ${stages[i-1].done?"lit":""}">${icon("arrow",18)}</div>`:""}
   <button class="stage ${s.done?"done":""} ${s.active?"active":""}" data-go="${s.view}">
     <span class="stage-icon">${icon(s.icon,20)}</span>
     <span class="stage-name">${s.name}</span>
     <span class="stage-meta">${esc(s.meta)}</span>
     <span class="stage-status"><span class="badge ${s.done?"badge-good":s.active?"badge-warn":""}">${esc(s.status)}</span></span>
   </button>`).join("")}
  </div></div>`;}

/* ---------- Workflow canvas: connected edges + animated run ---------- */
const DEFAULT_NODES=[
 {t:"Founder Profile",s:"persistent context",icon:"user",x:24,y:36,view:"Founder Profile"},
 {t:"AI Co-Founder",s:"Qwen3-14B + LoRA",icon:"spark",x:252,y:36,view:"AI Co-Founder"},
 {t:"Readiness Score",s:"fundability agent",icon:"gauge",x:480,y:36,view:"Startup Readiness"},
 {t:"Mock Meetings",s:"voice training",icon:"mic",x:252,y:196,view:"Training & Mock Meetings"},
 {t:"Investors & Events",s:"discovery + pipeline",icon:"coins",x:480,y:196,view:"Investors & Funding"},
 {t:"Outreach & Follow-up",s:"approval-gated",icon:"send",x:366,y:356,view:"Communication"},
 {t:"Execution",s:"tasks + deadlines",icon:"check",x:594,y:356,view:"Execution"}];
const DEFAULT_EDGES=[[0,1],[1,2],[1,3],[2,4],[3,5],[4,5],[5,6]];
let flowRunning=false;
function getNodes(){const n=store.get("nodes",null);
 return Array.isArray(n)&&n.length&&n[0].icon?n:JSON.parse(JSON.stringify(DEFAULT_NODES));}
function drawEdges(nodes){
 const svg=$("#edges");if(!svg)return;
 const W=168,H=76;
 svg.setAttribute("viewBox",`0 0 ${$("#canvas").clientWidth} 500`);
 svg.innerHTML=`<defs><marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z"/></marker></defs>`+
  DEFAULT_EDGES.filter(([a,b])=>nodes[a]&&nodes[b]).map(([a,b],i)=>{
   const A=nodes[a],B=nodes[b];
   const x1=A.x+W/2,y1=A.y+H/2,x2=B.x+W/2,y2=B.y+H/2;
   const mx=(x1+x2)/2;
   return `<path id="edge-${i}" d="M${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}" marker-end="url(#arr)"/>`;}).join("");}
async function runWorkflow(speakResult=false){
 if(flowRunning)return;flowRunning=true;
 const nodes=getNodes(),r=readiness();
 const outputs=[
  `Profile context loaded: ${profile.startup_name||"startup not named"}, ${profile.industry||"sector unset"}, ${profile.stage}.`,
  `Co-founder analysis: gaps are ${r.missing.slice(0,3).join(", ")||"none"}. Focus this week on evidence, not features.`,
  `Readiness ${r.score}/100. ${r.score>=80?"Investor-ready: start outreach.":"Close gaps before mass outreach."}`,
  `Mock meeting queued: practise the traction and ask questions out loud.`,
  `Pipeline check: ${investors.length} investors, ${events.length} events, ${apps.length} applications tracked.`,
  `Outreach drafts prepared for your approval — nothing is sent without you.`,
  `Execution tasks created with deadlines below.`];
 const newTasks=[
  r.missing.length?`Complete profile fields: ${r.missing.slice(0,3).join(", ")}`:"Review founder profile for investor intro",
  "Run one voice mock investor meeting",
  investors.length?"Follow up with tracked investors":"Shortlist 5 sector-fit investors",
  events.length?"Prepare networking targets for next event":"Apply to one relevant event this week"];
 const log=[];
 const nodeEls=[...document.querySelectorAll(".node")];
 for(let i=0;i<nodes.length;i++){
   nodeEls.forEach((el,j)=>{el.classList.toggle("running",j===i);
     if(j<i)el.classList.add("done");
     const st=el.querySelector(".node-state .badge");
     if(st)st.textContent=j<i?"Done":j===i?"Running…":"Pending";});
   DEFAULT_EDGES.forEach(([a,b],ei)=>{const p=$("#edge-"+ei);
     if(p&&b===i)p.classList.add("lit");});
   log.push(`${nodes[i].t}: ${outputs[i]||"done"}`);
   const box=$("#r10");if(box)box.textContent="Running workflow…\n\n"+log.join("\n");
   await new Promise(res=>setTimeout(res,650));}
 nodeEls.forEach(el=>{el.classList.remove("running");el.classList.add("done");
   const st=el.querySelector(".node-state .badge");if(st)st.textContent="Done";});
 const due=new Date(Date.now()+7*864e5).toISOString().slice(0,10);
 newTasks.forEach(t=>addTask(t,due));
 const summary=`Workflow complete. Readiness ${r.score} percent. ${newTasks.length} execution tasks created, due ${due}. First: ${newTasks[0]}.`;
 const box=$("#r10");
 if(box)box.textContent="[source: workflow execution — tasks saved to Execution]\n\n"+log.join("\n")+
   "\n\nTasks created:\n"+newTasks.map(t=>"• "+t+" (due "+due+")").join("\n");
 setVoice("Fundfy",summary);if(speakResult)speak(summary);
 flowRunning=false;}

/* ---------- Voice mock meetings ---------- */
const MEETING_QS=["What problem do you solve, and who pays for it?","Why now — what changed in the market?",
 "Show me traction in numbers.","Who are your competitors, and why do you win?","Walk me through your unit economics.",
 "How much are you raising, and what milestones does it buy?","Why is this the team to win?","What is your biggest risk?"];
let meeting={active:false,i:0,answers:[],stakeholder:"VC"};
function startMeeting(speakQ=true){
 meeting={active:true,i:0,answers:[],stakeholder:($("#stake")||{}).value||"VC"};
 renderMeeting();
 const q=MEETING_QS[0];
 setVoice("Mock meeting — "+meeting.stakeholder,"Question 1 of "+MEETING_QS.length+": "+q);
 if(speakQ)speak(`Mock ${meeting.stakeholder} meeting. Question 1. ${q}`);}
function renderMeeting(){
 const wrap=$("#meetingArea");if(!wrap)return;
 if(!meeting.active){wrap.innerHTML=`<p>Questions are spoken. Answer by voice or text. Feedback is spoken and shown.</p>
   <button class="act" id="startMeeting">${icon("mic",15)} Start voice mock meeting</button>`;
   $("#startMeeting").onclick=()=>startMeeting(true);return;}
 const i=meeting.i;
 wrap.innerHTML=`
  <div class="meeting-progress">${MEETING_QS.map((_,j)=>
    `<span class="${j<i?"done":j===i?"on":""}"></span>`).join("")}</div>
  <p class="badge">${esc(meeting.stakeholder)} · Question ${i+1} of ${MEETING_QS.length}</p>
  <p class="meeting-q">${esc(MEETING_QS[i])}</p>
  <textarea id="meetingAnswer" placeholder="Answer: claim, then evidence, then a number. Or tap Answer by voice."></textarea>
  <div>
    <button class="act" id="answerVoice">${icon("mic",15)} Answer by voice</button>
    <button class="ghost" id="answerNext">Submit answer</button>
    <button class="ghost" id="repeatQ">Repeat question</button>
    <button class="ghost" id="endMeeting">End &amp; score now</button>
  </div>`;
 $("#answerVoice").onclick=()=>{meetingAnswerHandler=text=>{
    meeting.answers[i]=text;advanceMeeting();};startListening("meeting");};
 $("#answerNext").onclick=()=>{meeting.answers[i]=$("#meetingAnswer").value.trim();advanceMeeting();};
 $("#repeatQ").onclick=()=>speak(MEETING_QS[i]);
 $("#endMeeting").onclick=()=>finishMeeting();}
function advanceMeeting(){
 meeting.i++;
 if(meeting.i>=MEETING_QS.length)return finishMeeting();
 renderMeeting();
 const q=MEETING_QS[meeting.i];
 setVoice("Mock meeting — "+meeting.stakeholder,`Question ${meeting.i+1} of ${MEETING_QS.length}: ${q}`);
 speak(`Question ${meeting.i+1}. ${q}`);}
function finishMeeting(){
 const answered=meeting.answers.filter(a=>a&&a.trim());
 let total=0;MEETING_QS.forEach((_,i)=>{const a=(meeting.answers[i]||"").trim();
   total+=Math.min(10,(a.length>40?4:a.length>10?2:0)+(/\d/.test(a)?3:0)+(a.length>120?3:0));});
 const pct=Math.round(total/(MEETING_QS.length*10)*100);
 sessions.push({date:new Date().toISOString().slice(0,10),stakeholder:meeting.stakeholder,score:pct});saveAll();
 meeting.active=false;meetingAnswerHandler=null;
 const feedback=`Score ${pct} out of 100 across ${answered.length} answered questions. `+
  (pct>=70?"Strong: evidence-led answers. Tighten each to ninety seconds and end with the ask."
   :pct>=40?"Workable base. Add a number to every answer: users, revenue, growth, or cost saved."
   :"Too vague yet. Rebuild each answer as claim, evidence, number — then practise again by voice.");
 const wrap=$("#meetingArea");
 if(wrap)wrap.innerHTML=`<div class="meeting-progress">${MEETING_QS.map(()=>'<span class="done"></span>').join("")}</div>
   <p class="meeting-q">Session score: ${pct}/100</p><p>${esc(feedback)}</p>
   <pre>${esc(MEETING_QS.map((q,i)=>`Q${i+1}. ${q}\n${meeting.answers[i]||"(no answer)"}`).join("\n\n"))}</pre>
   <button class="act" id="againMeeting">${icon("mic",15)} Practise again</button>`;
 const again=$("#againMeeting");if(again)again.onclick=()=>startMeeting(true);
 setVoice("Mock meeting feedback",feedback);speak(feedback);}

/* ---------- Renderers ---------- */
const renderers={
"Dashboard"(){const r=readiness();out(pipelineHTML()+`<div class="grid">
 <div class="card stat"><div class="stat-label">Startup readiness</div><div class="big">${r.score}%</div>
   <div class="meter"><div style="width:${r.score}%"></div></div>
   <div class="stat-sub">Missing: ${esc(r.missing.join(", ")||"none")}</div></div>
 <div class="card stat"><div class="stat-label">Investors &amp; contacts</div><div class="big">${investors.length}</div>
   <div class="stat-sub">${contacts.length} contacts tracked</div></div>
 <div class="card stat"><div class="stat-label">Events</div><div class="big">${events.length}</div>
   <div class="stat-sub">${apps.length} applications in flight</div></div>
 <div class="card stat"><div class="stat-label">Open tasks</div><div class="big">${openTasks().length}</div>
   <div class="stat-sub">${sessions.length} mock sessions completed</div></div></div>
 <div class="card"><h3>Next actions</h3>
 <ol class="next">${nextActions().map(a=>`<li><b>${esc(a)}</b></li>`).join("")}</ol>
 <button class="act" onclick="go('AI Co-Founder')">Analyse with AI Co-Founder</button>
 <button class="ghost" onclick="go('Workflow Canvas')">Open workflow canvas</button>
 <button class="ghost" id="dashTalk">${icon("mic",14)} Talk to Fundfy</button></div>`);
 document.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>go(b.dataset.go));
 $("#runFlowBtn").onclick=()=>{go("Workflow Canvas");setTimeout(()=>runWorkflow(true),60);};
 $("#dashTalk").onclick=()=>startListening("command");},
"AI Co-Founder"(){out(`<div class="card"><h3>Co-Founder analysis</h3>
 <p>Uses your saved founder and startup profile as persistent context — structured analysis and an action plan, not a generic chatbot. Say “analyse my startup” to run it by voice.</p>
 <button class="act" id="go1">Analyse my startup</button>${resultBox("r1")}</div>`);
 $("#go1").onclick=()=>analyseStartup(true);},
"Founder Profile"(){const f=["founder_name","startup_name","industry","stage","location","problem","solution","target_customer","business_model","traction","team","funding_need","competitors","market_size","pitch"];
 out(`<div class="card"><h3>Founder &amp; startup profile</h3>
 <p>This is stage 1 of the flow — every agent downstream works from this context.</p>
 ${f.map(k=>`<label>${k.replaceAll("_"," ")}<textarea id="p_${k}">${esc(profile[k])}</textarea></label>`).join("")}
 <button class="act" id="saveP">Save profile</button><button class="ghost" id="optP">Optimise with AI</button>${resultBox("r2")}</div>`);
 $("#saveP").onclick=()=>{f.forEach(k=>profile[k]=$("#p_"+k).value);saveAll();say(`Profile saved. Readiness is now ${readiness().score} percent.`);};
 $("#optP").onclick=()=>{f.forEach(k=>profile[k]=$("#p_"+k).value);saveAll();
  runAI("r2","/v1/profile/optimize",()=>`Headline: Founder, ${profile.startup_name} — ${profile.industry}.\nPitch: ${profile.startup_name} helps ${profile.target_customer} with ${profile.problem}. Stage: ${profile.stage}. Ask: ${profile.funding_need}.`);} ;},
"Startup Readiness"(){const r=readiness();out(`<div class="card"><h3>Fundability readiness</h3>
 <div class="big" style="font-size:40px;font-weight:680">${r.score}%</div>
 <div class="meter"><div style="width:${r.score}%"></div></div>
 <p>Missing: ${esc(r.missing.join(", ")||"none — investor-ready profile")}</p>
 <button class="act" id="go3">Get improvement plan</button>${resultBox("r3")}</div>`);
 $("#go3").onclick=()=>runAI("r3","/v1/readiness/score",()=>`Score ${r.score}/100. Close in order: ${r.missing.join(" → ")||"run mock meetings and start outreach"}.`);},
"Training & Mock Meetings"(){out(`<div class="card"><h3>Voice mock meeting</h3>
 <label>Stakeholder<select id="stake"><option>Angel investor</option><option selected>VC</option><option>Mentor</option><option>Customer</option><option>Strategic partner</option></select></label>
 <div id="meetingArea"></div>
 ${sessions.length?`<p class="empty">Past sessions: ${esc(sessions.slice(-5).map(s=>`${s.date} ${s.stakeholder} ${s.score}/100`).join(" · "))}</p>`:""}
 </div>`);
 meeting.active=false;renderMeeting();},
"Networking"(){out(crudList("Contacts & connections",contacts,["name","role","org","status"],"contacts")+
 `<div class="card"><h3>Connection message generator</h3>
 <div class="form-row"><input id="who" placeholder="Person + role">
 <button class="act" id="msgBtn">Generate message</button></div>${resultBox("r5")}</div>`);bindCrud();
 $("#msgBtn").onclick=()=>{$("#r5").textContent=`Hi ${$("#who").value||"[Name]"}, I'm ${profile.founder_name||"the founder"} of ${profile.startup_name||"our startup"} (${profile.industry}, ${profile.stage}). Your work shaped our approach. I'd value 20 minutes on one specific question — happy to share a one-pager first. Would two time options this week work?`;};},
"Events & Opportunities"(){out(`<div class="card"><p>No live event database is bundled — add real events you find and Fundfy tracks relevance, applications and deadlines. Connect a data source later via Admin.</p></div>`+
 crudList("Events & opportunities",events,["name","date","location","type"],"events"));bindCrud();},
"Event Applications"(){out(crudList("Applications & registrations",apps,["name","deadline","status","notes"],"apps"));bindCrud();},
"Investors & Funding"(){out(crudList("Investors & funding pipeline",investors,["name","type","focus","status"],"investors")+
 `<div class="card"><h3>Funding strategy</h3><button class="act" id="fundBtn">Generate strategy</button>${resultBox("r6")}</div>`);bindCrud();
 $("#fundBtn").onclick=()=>runAI("r6","/v1/cofounder/analyze",()=>`Stage ${profile.stage}: target angels/pre-seed in ${profile.industry}, incubators and government schemes near ${profile.location}. Readiness ${readiness().score}% — reach 80% before mass outreach.`);},
"Documents"(){out(`<div class="card"><h3>Generate document from profile</h3>
 <div class="form-row"><select id="docType"><option>executive_summary</option><option>business_plan</option><option>pitch_deck_outline</option>
 <option>grant_application</option><option>partnership_proposal</option><option>company_profile</option></select>
 <button class="act" id="docBtn">Generate</button><button class="ghost" id="dlBtn">Download .md</button></div>${resultBox("r7")}</div>
 <div class="card"><h3>Saved documents</h3><pre>${esc(docs.map(d=>d.type+" — "+d.date).join("\n")||"None yet")}</pre></div>`);
 $("#docBtn").onclick=()=>generateDocument($("#docType").value,false);
 $("#dlBtn").onclick=()=>{const a=document.createElement("a");
   a.href=URL.createObjectURL(new Blob([$("#r7").textContent],{type:"text/markdown"}));a.download="fundfy-document.md";a.click();};},
"Partnerships"(){out(`<div class="card"><h3>Partnership opportunities</h3>
 <p>Track partners in Networking (role = partner, vendor or customer), then generate a proposal in Documents. Introductions are drafted for your approval — nothing sends automatically.</p>
 <button class="act" onclick="go('Networking')">Open Networking</button>
 <button class="ghost" onclick="go('Documents')">Generate proposal</button></div>`);},
"Communication"(){out(`<div class="card"><h3>Email &amp; follow-up generator</h3>
 <div class="form-row"><select id="commType"><option>Investor introduction</option><option>Meeting follow-up</option><option>Partnership outreach</option><option>Event thank-you</option></select>
 <input id="commWho" placeholder="Recipient name / org"><button class="act" id="commBtn">Generate</button></div>${resultBox("r8")}</div>`);
 $("#commBtn").onclick=()=>{$("#r8").textContent=`Subject: ${profile.startup_name} — ${$("#commType").value}\n\nHi ${$("#commWho").value||"[Name]"},\n\nI'm ${profile.founder_name}, founder of ${profile.startup_name} (${profile.industry}, ${profile.stage}). ${profile.solution}\nTraction: ${profile.traction}. We're looking for ${profile.funding_need}.\n\nWould a 20-minute call this week work? One-pager attached on request.\n\nBest,\n${profile.founder_name}`;};},
"Execution"(){out(crudList("Goals, milestones & tasks",tasks,["title","due","priority","status"],"tasks"));bindCrud();},
"Career Accelerator"(){out(`<div class="card"><h3>Career accelerator</h3>
 <div class="form-row"><input id="careerRole" placeholder="Target role"><input id="careerSkills" placeholder="Current skills">
 <button class="act" id="careerBtn">30-day plan</button></div>${resultBox("r9")}</div>`);
 $("#careerBtn").onclick=()=>{$("#r9").textContent=`Target: ${$("#careerRole").value||"your role"} · Skills: ${$("#careerSkills").value}\nWeek 1: profile/resume optimisation with measurable outcomes.\nWeek 2: portfolio project with public proof.\nWeek 3: 10 tailored applications + 5 outreach messages.\nWeek 4: voice mock interviews (Training workspace), follow-ups, negotiation prep.`;};},
"Workflow Canvas"(){const nodes=getNodes();
 out(`<div class="card"><h3>Agent workflow canvas</h3>
 <p>Connected agents, left to right: profile context feeds analysis, readiness, training, discovery, outreach and execution. Drag nodes — edges follow. Run executes node by node and creates dated tasks.</p>
 <div id="canvas"><svg id="edges" aria-hidden="true"></svg>
 ${nodes.map((n,i)=>`<div class="node" data-i="${i}" style="left:${n.x}px;top:${n.y}px">
   <span class="node-title">${icon(n.icon||"spark",15)}${esc(n.t)}</span><small>${esc(n.s)}</small>
   <span class="node-state"><span class="badge">Idle</span></span></div>`).join("")}
 </div>
 <button class="act" id="runFlow">${icon("play",14)} Run workflow</button>
 <button class="ghost" id="resetFlow">Reset layout</button>${resultBox("r10")}</div>`);
 drawEdges(nodes);
 document.querySelectorAll(".node").forEach(el=>{el.onpointerdown=e=>{
   const startX=e.clientX,startY=e.clientY,ox=el.offsetLeft,oy=el.offsetTop;let moved=false;
   const move=ev=>{const dx=ev.clientX-startX,dy=ev.clientY-startY;
     if(Math.abs(dx)+Math.abs(dy)>4)moved=true;
     const nx=Math.max(0,ox+dx),ny=Math.max(0,Math.min(424,oy+dy));
     el.style.left=nx+"px";el.style.top=ny+"px";
     nodes[+el.dataset.i].x=nx;nodes[+el.dataset.i].y=ny;drawEdges(nodes);};
   const up=()=>{removeEventListener("pointermove",move);removeEventListener("pointerup",up);
     store.set("nodes",nodes);
     if(!moved&&nodes[+el.dataset.i].view)go(nodes[+el.dataset.i].view);};
   addEventListener("pointermove",move);addEventListener("pointerup",up);};});
 $("#runFlow").onclick=()=>runWorkflow(true);
 $("#resetFlow").onclick=()=>{store.set("nodes",JSON.parse(JSON.stringify(DEFAULT_NODES)));render();};},
"Admin"(){out(`<div class="card"><h3>Admin — model &amp; training</h3>
 <p>Model: Qwen3-14B (Apache 2.0) + Fundfy QLoRA adapter · Fallback: Qwen3-8B · Stretch: Qwen3-30B-A3B (needs a bigger GPU than free T4). Set the model server URL and key in the top bar.</p>
 <button class="act" id="healthBtn">Check model server health</button>
 <button class="ghost" id="trainBtn">Start LoRA training job</button>${resultBox("r11")}</div>`);
 $("#healthBtn").onclick=async()=>{const s=server();if(!s.url)return $("#r11").textContent="No server URL saved (top right).";
   try{const r=await fetch(s.url+"/health");$("#r11").textContent=JSON.stringify(await r.json(),null,2);}
   catch(e){$("#r11").textContent="Unreachable: "+e.message;}};
 $("#trainBtn").onclick=async()=>{try{$("#r11").textContent=JSON.stringify(await api("/v1/train",{}),null,2);}
   catch(e){$("#r11").textContent="Training not started: "+e.message+"\nUse free-gpu-finetune.ipynb on Colab/Kaggle T4.";}};}
};
window.go=v=>{cur=v;render();};
function render(){const meta=VIEWS.find(([v])=>v===cur);
 $("#title").textContent=cur;$("#subtitle").textContent=meta?meta[2]:"";nav();renderers[cur]();}
async function checkConn(){const s=server();$("#serverUrl").value=s.url;$("#serverKey").value=s.key;
 const el=$("#conn");
 try{const r=await fetch(s.url?s.url+"/health":"/api/model");const d=await r.json();
  if(!r.ok)throw new Error(d.error||"not configured");
  el.innerHTML=`<span class="dot ${d.model_loaded?"dot-good":"dot-warn"}"></span><span>Model: ${d.model_loaded?"Qwen loaded":"server up, weights not loaded"}</span>`;}
 catch(e){el.innerHTML='<span class="dot dot-warn"></span><span>Model: not connected (builtin templates)</span>';}}
$("#saveServer").onclick=()=>{store.set("serverUrl",$("#serverUrl").value.trim());
 store.set("serverKey",$("#serverKey").value.trim());checkConn();say("Model server settings saved. Checking connection.");};
render();checkConn();
