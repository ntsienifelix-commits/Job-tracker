/* ====== JobFlow Pro v16.5 ====== */
const $=id=>document.getElementById(id);
const KEY='jobflow_v16';
let jobs=[];
let activeId=null;

const COMPANIES=['Absa','Adobe','Amazon','Apple','Capitec','Clicks','Dis-Chem','Discovery','Eskom','FNB','Google','Investec','Liberty','Massmart','Meta','Microsoft','Momentum','Mr Price','MTN','Multichoice','Naspers','Nedbank','Netflix','Nvidia','Old Mutual','Pepkor','Pick n Pay','RMB','Salesforce','Sanlam','Sasol','Shoprite','Spar','Standard Bank','Takealot','Telkom','Transnet','Vodacom','Woolworths'];
const ROLES=['Frontend Engineer','Backend Engineer','Full Stack Engineer','Data Scientist','Data Analyst','Machine Learning Engineer','DevOps Engineer','QA Engineer','Product Manager'];
const STATUSES=['Applied','Screening','Interview','Offer','Rejected'];
const REFERRALS=['Employee Referral','Recruiter DM','LinkedIn Apply','Company Website','Pnet','CareerJunction','Cold Apply','University Career Fair'];
const TAGS=['','Dream','Ghoster','Scam'];
const NOTES_TEMPLATES=['Applied via portal','Waiting for feedback','Coding test sent','Interview scheduled 10AM','Ghosted after 1st round','Salary too low','Remote only','Hybrid 3x/week'];
const MARKET_DATA={
  'Frontend Engineer':{avg:55000,p90:75000},'Backend Engineer':{avg:62000,p90:85000},
  'Full Stack Engineer':{avg:60000,p90:82000},'Data Scientist':{avg:68000,p90:92000},
  'Data Analyst':{avg:42000,p90:60000},'Machine Learning Engineer':{avg:70000,p90:95000},
  'DevOps Engineer':{avg:64000,p90:88000},'QA Engineer':{avg:40000,p90:55000},
  'Product Manager':{avg:66000,p90:90000},'Default':{avg:50000,p90:70000}
};
const PREP_DATA={
  Google:{DSA:['Arrays','Graphs','DP'],System:'Design YouTube'},
  Meta:{DSA:['Trees','Backtracking'],System:'Design Facebook Feed'},
  Takealot:{DSA:['Arrays','Strings'],System:'Design eCommerce'},
  Default:{DSA:['Arrays','Strings'],System:'Design URL Shortener'}
};
const STATUS_COLOR={Applied:'#6b8afd',Screening:'#e8b339',Interview:'#2fb7b0',Offer:'#4cc38a',Rejected:'#ef5f5f'};

/* ====== HELPERS ====== */
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>(v!==''&&v!=null&&+v>0)?'R'+(+v).toLocaleString():'-';
let touring=false;
const saveJobs=()=>{if(touring) return;try{localStorage.setItem(KEY,JSON.stringify(jobs));}catch(e){}};
const loadJobs=()=>{try{const a=JSON.parse(localStorage.getItem(KEY));return Array.isArray(a)?a:null;}catch(e){return null;}};
const getLogoHtml=name=>`<div class="logo">${esc((name||'?')[0])}</div>`;
const getTagBadge=tag=>({Dream:'<span class="badge dream">Dream</span>',Ghoster:'<span class="badge ghost">Ghoster</span>',Scam:'<span class="badge scam">Scam</span>'}[tag]||'');
let toastT;
const toast=msg=>{const t=$('toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),2600);};

const daysLeft=dateStr=>{
  if(!dateStr) return null;
  const d=new Date(dateStr+'T00:00:00');
  if(isNaN(d)) return null;
  const today=new Date();today.setHours(0,0,0,0);
  return Math.round((d-today)/86400000);
};
const getUrgencyClass=(dateStr,status)=>{
  if(status==='Rejected'||status==='Offer') return '';
  const d=daysLeft(dateStr);
  if(d==null) return '';
  if(d<0) return 'bad';
  if(d<=3) return 'urgent';
  if(d<=7) return 'warn';
  return '';
};
const isoIn=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.toISOString().slice(0,10);};
const open_=j=>j.status!=='Rejected'&&j.status!=='Offer';

/* ====== SIMULATION ====== */
function simulate(){
  const r=Math.random();
  if(r<0.3) return {status:'Rejected',reply:'Rejected: lacked experience for scope.'};
  if(r<0.85) return {status:'Interview',reply:'Interview scheduled!'};
  return {status:'Offer',reply:'Offer extended!'};
}

/* ====== RENDER ====== */
function renderSelects(){
  const opts=a=>a.map(c=>`<option value="${esc(c)}">${esc(c)||'No tag'}</option>`).join('');
  $('company').innerHTML=opts(COMPANIES);
  $('role').innerHTML=opts(ROLES);
  $('referral').innerHTML=opts(REFERRALS);
  $('tag').innerHTML=opts(TAGS);
  $('notesTpl').innerHTML='<option value="">Note template...</option>'+opts(NOTES_TEMPLATES);
  $('notesTpl').onchange=e=>{if(e.target.value) $('notes').value=e.target.value;};
}

function renderAll(){
  renderAlerts();renderStats();renderBoard();renderMarket();drawChart();saveJobs();
}

function renderAlerts(){
  const upcoming=jobs.filter(j=>open_(j)&&daysLeft(j.nextDate)!=null&&daysLeft(j.nextDate)>=0&&daysLeft(j.nextDate)<=7);
  const overdue=jobs.filter(j=>open_(j)&&daysLeft(j.nextDate)!=null&&daysLeft(j.nextDate)<0);
  let html='';
  if(overdue.length) html+=`<div class="alert bad">${overdue.length} overdue: ${esc(overdue[0].company)}${overdue.length>1?' and more':''}</div>`;
  if(upcoming.length) html+=`<div class="alert warn">${upcoming.length} due in 7 days. Next: ${esc(upcoming[0].company)} in ${daysLeft(upcoming[0].nextDate)}d</div>`;
  $('alertArea').innerHTML=html;
}

function renderStats(){
  const n=jobs.length;
  $('sApps').textContent=n;
  const pct=s=>n?Math.round(jobs.filter(j=>j.status===s).length/n*100)+'%':'0%';
  $('sInt').textContent=pct('Interview');
  $('sOffer').textContent=pct('Offer');
  const raises=jobs.filter(j=>j.status==='Offer'&&+j.salaryOffered>0).map(j=>{
    const m=(MARKET_DATA[j.role]||MARKET_DATA.Default).avg;
    return Math.round(((+j.salaryOffered)-m)/m*100);
  });
  if(raises.length){
    const avg=Math.round(raises.reduce((a,b)=>a+b,0)/raises.length);
    $('sRaise').textContent=(avg>0?'+':'')+avg+'%';
    $('sRaiseBar').style.width=Math.min(100,Math.max(0,50+avg))+'%';
  }else{$('sRaise').textContent='--';$('sRaiseBar').style.width='0%';}
}

function renderMarket(){
  const role=$('role').value||'Frontend Engineer';
  const m=MARKET_DATA[role]||MARKET_DATA.Default;
  const c=jobs.filter(j=>j.role===role).length;
  $('marketCard').innerHTML=`${esc(role)} market: avg <b>R${m.avg.toLocaleString()}</b> · P90 <b>R${m.p90.toLocaleString()}</b> · you have ${c} application${c===1?'':'s'}.`;
}

function renderBoard(){
  $('board').innerHTML=STATUSES.map(s=>{
    const list=jobs.filter(j=>j.status===s);
    return `<div class="kanban-col" data-status="${s}">
      <h4>${s}<span class="badge">${list.length}</span></h4>
      ${list.map(j=>{
        const u=getUrgencyClass(j.nextDate,j.status),d=daysLeft(j.nextDate);
        return `<div class="job-card ${u}" draggable="true" data-id="${j.id}">
          <div style="display:flex;gap:8px;align-items:center">
            ${getLogoHtml(j.company)}
            <div style="flex:1;min-width:0">
              <div style="font-weight:700">${esc(j.company)} ${u==='urgent'?`<span class="badge urgent">${d}d</span>`:''}</div>
              <div style="font-size:12px;color:var(--muted)">${esc(j.role)}</div>
            </div>${getTagBadge(j.tag)}
          </div>
          <div class="meta">${money(j.salaryOffered)}${d!=null?` · ${d<0?Math.abs(d)+'d overdue':d+'d left'}`:''}${j.matchScore?` · ${esc(j.matchScore)}% match`:''}${j.referral?` · ${esc(j.referral)}`:''}</div>
          <div class="note">${esc(j.notes)}</div>
        </div>`;}).join('')}
    </div>`;}).join('');
}

/* ====== BOARD EVENTS (delegated) ====== */
function wireBoard(){
  const b=$('board');
  b.addEventListener('click',e=>{const c=e.target.closest('.job-card');if(c) openModal(+c.dataset.id);});
  b.addEventListener('dragstart',e=>{const c=e.target.closest('.job-card');if(c) e.dataTransfer.setData('text/plain',c.dataset.id);});
  b.addEventListener('dragover',e=>{const col=e.target.closest('.kanban-col');if(col){e.preventDefault();col.classList.add('over');}});
  b.addEventListener('dragleave',e=>{const col=e.target.closest('.kanban-col');if(col) col.classList.remove('over');});
  b.addEventListener('drop',e=>{
    e.preventDefault();
    const col=e.target.closest('.kanban-col');if(!col) return;
    const j=jobs.find(x=>x.id===+e.dataTransfer.getData('text/plain'));
    if(j){j.status=col.dataset.status;renderAll();}
  });
}

/* ====== ACTIONS ====== */
function addJob(force){
  const c=$('company').value,r=$('role').value;
  if(!c||!r){toast('Pick company and role');return;}
  const sim=force||simulate();
  jobs.push({
    id:(force&&force.id)||Date.now(),company:c,role:r,url:$('jobUrl').value.trim(),nextDate:$('nextDate').value,
    salaryOffered:$('salaryOffered').value,referral:$('referral').value,
    matchScore:$('matchScore').value||Math.floor(60+Math.random()*35),
    tag:$('tag').value,notes:$('notes').value,status:sim.status
  });
  renderAll();if(!force) toast(sim.reply);
  ['jobUrl','nextDate','notes','salaryOffered','matchScore'].forEach(i=>$(i).value='');
}

function openModal(id){
  const j=jobs.find(x=>x.id===id);if(!j) return;
  activeId=id;
  $('mTitle').textContent=`${j.company} - ${j.role}`;
  const prep=PREP_DATA[j.company]||PREP_DATA.Default,d=daysLeft(j.nextDate);
  const link=/^https?:\/\//i.test(j.url||'')?`<a href="${esc(j.url)}" target="_blank" rel="noopener" style="color:var(--accent)">Open posting</a><br>`:'';
  $('mBody').innerHTML=`
    <b>Status:</b> ${esc(j.status)}<br>
    <b>Next action:</b> ${esc(j.nextDate)||'--'} ${d!=null?`(${d}d)`:''}<br>
    <b>Salary:</b> ${money(j.salaryOffered)}<br>
    <b>Match:</b> ${esc(j.matchScore)}%<br>
    <b>Referral:</b> ${esc(j.referral)||'Cold Apply'}<br>
    <b>Tag:</b> ${esc(j.tag)||'None'}<br>
    <b>Notes:</b> ${esc(j.notes)||'--'}<br>${link}<hr>
    <b>Prep if interview</b><br>DSA: ${prep.DSA.join(', ')}<br>System: ${prep.System}`;
  $('jobModal').classList.add('open');
}
const closeModal=()=>$('jobModal').classList.remove('open');

/* ====== DEMO DATA ====== */
// [company, role, status, days-until-next-action|null, salary, match, tag, referral, notes]
const DEMO=[
['Takealot','Frontend Engineer','Interview',3,52000,88,'Dream','Employee Referral','Tech interview next week. Prep DSA.'],
['Naspers','Backend Engineer','Applied',6,58000,75,'','LinkedIn Apply','Applied via portal. No response yet.'],
['Capitec','Full Stack Engineer','Screening',2,60000,82,'','Recruiter DM','Recruiter sent coding test.'],
['MTN','DevOps Engineer','Applied',8,62000,70,'','Company Website','Applied. Hybrid 3x/week.'],
['Standard Bank','Data Analyst','Interview',4,42000,78,'','Pnet','Interview scheduled 10AM.'],
['Discovery','Product Manager','Applied',9,65000,80,'Dream','CareerJunction','Dream company. Waiting for feedback.'],
['Sasol','Backend Engineer','Rejected',null,0,60,'Ghoster','Cold Apply','Ghosted after 1st round.'],
['FNB','Frontend Engineer','Offer',null,55000,90,'','Employee Referral','Offer extended. Salary too low.'],
['Absa','Data Scientist','Interview',3,68000,85,'','Recruiter DM','2nd round interview.'],
['Shoprite','QA Engineer','Applied',null,38000,65,'','Company Website','Entry level. Remote only.'],
['Woolworths','Frontend Engineer','Screening',5,50000,72,'','LinkedIn Apply','CV screened.'],
['Vodacom','Backend Engineer','Interview',1,59000,84,'','Employee Referral','Coding test done.'],
['Multichoice','DevOps Engineer','Applied',null,61000,74,'','Cold Apply','Applied last week.'],
['Pick n Pay','Product Manager','Rejected',null,0,68,'Scam','Pnet','Fake job posting.'],
['Telkom','Data Analyst','Applied',7,41000,70,'','University Career Fair','Graduate program.'],
['Eskom','Frontend Engineer','Interview',2,53000,86,'','Recruiter DM','Prep system design.'],
['Transnet','Backend Engineer','Screening',null,57000,73,'','Company Website','Screening call pending.'],
['Nedbank','Full Stack Engineer','Applied',10,63000,79,'','LinkedIn Apply','Applied. Remote only.'],
['Old Mutual','Data Scientist','Interview',-2,70000,87,'Ghoster','Employee Referral','Overdue. No feedback.'],
['Sanlam','QA Engineer','Applied',null,40000,66,'','CareerJunction','Entry level.'],
['Pepkor','Frontend Engineer','Rejected',null,0,62,'','Cold Apply','Rejected same day.'],
['Mr Price','Backend Engineer','Offer',null,60000,89,'','Recruiter DM','Accepted. Start Feb.'],
['Spar','DevOps Engineer','Interview',6,64000,81,'','Company Website','Final interview.'],
['Massmart','Product Manager','Screening',null,66000,77,'','LinkedIn Apply','Screening.'],
['Investec','Data Analyst','Applied',11,45000,71,'','Pnet','Applied.'],
['Liberty','Frontend Engineer','Interview',-1,54000,83,'','Employee Referral','Overdue. Follow up.'],
['Momentum','Backend Engineer','Applied',null,58000,76,'','Cold Apply','Applied.'],
['RMB','Full Stack Engineer','Screening',12,65000,80,'','Recruiter DM','Screening call booked.'],
['Clicks','QA Engineer','Rejected',null,0,64,'','Company Website','Not a fit.'],
['Dis-Chem','Data Scientist','Applied',null,69000,88,'Dream','LinkedIn Apply','Dream role. Waiting.']
];
const demoJobs=()=>DEMO.map((r,i)=>({id:i+1,company:r[0],role:r[1],status:r[2],nextDate:r[3]==null?'':isoIn(r[3]),salaryOffered:r[4],matchScore:r[5],tag:r[6],referral:r[7],notes:r[8],url:''}));

/* ====== CSV / BACKUP / IMPORT / RESET ====== */
const download=(blob,name)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
const csvCell=v=>{v=String(v??'');return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;};

function wireButtons(){
  $('exportBtn').onclick=()=>{
    const head='Company,Role,Status,Salary,Match,Tag,Referral,NextDate,Notes\n';
    const rows=jobs.map(j=>[j.company,j.role,j.status,j.salaryOffered,j.matchScore,j.tag,j.referral,j.nextDate,j.notes].map(csvCell).join(','));
    download(new Blob([head+rows.join('\n')],{type:'text/csv'}),'jobflow.csv');
  };
  $('backupBtn').onclick=()=>download(new Blob([JSON.stringify(jobs,null,2)],{type:'application/json'}),'jobflow_backup.json');
  $('importFile').onchange=e=>{
    const f=e.target.files[0];if(!f) return;
    const r=new FileReader();
    r.onload=()=>{
      try{
        const a=JSON.parse(r.result);
        if(!Array.isArray(a)) throw 0;
        jobs=a.filter(j=>j&&j.company).map((j,i)=>({...j,id:+j.id||Date.now()+i,status:STATUSES.includes(j.status)?j.status:'Applied'}));
        renderAll();toast('Imported '+jobs.length+' jobs');
      }catch{toast('Invalid file. Use a Backup JSON.');}
      e.target.value='';
    };
    r.readAsText(f);
  };
  $('resetBtn').onclick=()=>{if(confirm('Delete ALL applications? This cannot be undone.')){jobs=[];renderAll();}};
  $('demoBtn').onclick=startTour;
  $('delBtn').onclick=()=>{if(confirm('Delete this application?')){jobs=jobs.filter(x=>x.id!==activeId);renderAll();closeModal();}};
  $('closeBtn').onclick=closeModal;
  $('jobModal').addEventListener('click',e=>{if(e.target===$('jobModal')) closeModal();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape') closeModal();});
  $('addBtn').addEventListener('click',()=>addJob());
  $('role').addEventListener('change',renderMarket);
  $('themeBtn').onclick=()=>{
    document.body.classList.toggle('light');
    try{localStorage.setItem(KEY+'_theme',document.body.classList.contains('light')?'light':'dark');}catch(e){}
    drawChart();
  };
}

/* ====== CANVAS: pipeline chart ====== */
function drawChart(){
  const cv=$('chart');if(!cv) return;
  const dpr=window.devicePixelRatio||1,w=cv.clientWidth,h=cv.clientHeight;
  if(!w||!h) return;
  cv.width=w*dpr;cv.height=h*dpr;
  const g=cv.getContext('2d');g.scale(dpr,dpr);g.clearRect(0,0,w,h);
  const css=getComputedStyle(document.body);
  const ink=css.getPropertyValue('--ink').trim(),muted=css.getPropertyValue('--muted').trim();
  const counts=STATUSES.map(s=>jobs.filter(j=>j.status===s).length),max=Math.max(1,...counts);
  const rowH=h/STATUSES.length,labelW=70;
  g.font='11px system-ui,sans-serif';g.textBaseline='middle';
  STATUSES.forEach((s,i)=>{
    const y=i*rowH+rowH/2,bw=Math.max(2,(w-labelW-34)*counts[i]/max);
    g.fillStyle=muted;g.textAlign='left';g.fillText(s,4,y);
    g.fillStyle=STATUS_COLOR[s];
    g.beginPath();g.roundRect(labelW,y-5,bw,10,5);g.fill();
    g.fillStyle=ink;g.fillText(counts[i],labelW+bw+6,y);
  });
}
window.addEventListener('resize',drawChart);

/* ====== CANVAS: animated dot-grid background ====== */
function startBackground(){
  const cv=$('bgCanvas'),g=cv.getContext('2d');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w,h,dpr,mx=-999,my=-999;
  const size=()=>{dpr=window.devicePixelRatio||1;w=innerWidth;h=innerHeight;cv.width=w*dpr;cv.height=h*dpr;g.setTransform(dpr,0,0,dpr,0,0);};
  size();addEventListener('resize',()=>{size();frame(0);});
  addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY;});
  const gap=32;
  function frame(t){
    g.clearRect(0,0,w,h);
    const css=getComputedStyle(document.body),acc=css.getPropertyValue('--accent').trim(),dot=css.getPropertyValue('--muted').trim();
    for(let x=gap/2;x<w;x+=gap) for(let y=gap/2;y<h;y+=gap){
      const wave=Math.sin(x*0.012+y*0.008+t*0.0006),dx=x-mx,dy=y-my,near=Math.max(0,1-Math.hypot(dx,dy)/140);
      g.globalAlpha=0.10+0.10*wave+0.6*near;
      g.fillStyle=near>0.05?acc:dot;
      g.beginPath();g.arc(x,y,1.2+1.8*near,0,6.283);g.fill();
    }
    g.globalAlpha=1;
    if(!reduce) requestAnimationFrame(frame);
  }
  frame(0);
}


/* ====== GUIDED TUTORIAL (Run demo) ====== */
let tourIdx=0,tourBackup=null,tourEls=null,tourTimer=null;
const DEMO_ID=9999;
const TOUR=[
 {title:'Welcome to JobFlow',text:'This quick tour shows how to track your job hunt from first application to offer. We loaded 30 sample jobs so there is something to look at. Your own data is untouched.'},
 {sel:'#step1',title:'1. Add an application',text:'Pick the company and role, then add details like the next action date (an interview or follow-up), salary, where you found the job, and a note. We filled in a sample for you.',on:fillSample},
 {sel:'#addBtn',title:'2. Simulate + Add',text:'Click this to save the job. JobFlow also simulates how the company might reply (rejection, interview or offer), which is a fun way to practise. In real use you would move the card yourself.'},
 {sel:()=>'.job-card[data-id="'+DEMO_ID+'"]',title:'3. Your card appears on the board',text:'Every application becomes a card in a column: Applied, Screening, Interview, Offer or Rejected. Cards show salary, days left, match score and source.',on:()=>{jobs=jobs.filter(x=>x.id!==DEMO_ID);if(!$('nextDate').value) fillSample();addJob({status:'Applied',id:DEMO_ID});}},
 {sel:()=>'.job-card[data-id="'+DEMO_ID+'"]',title:'4. Drag cards between columns',text:'As things progress, drag a card to the next column. We just moved this one to Interview for you. Stats and the chart update instantly.',on:()=>{later(()=>{const x=jobs.find(k=>k.id===DEMO_ID);if(x){x.status='Interview';renderAll();}},500);}},
 {sel:'.sheet',title:'5. Click a card for details',text:'The detail view shows everything about the job, a link to the posting, and interview prep topics for that company. You can also delete it here.',on:()=>openModal(DEMO_ID),off:closeModal},
 {sel:'#alertArea',title:'6. Deadline alerts',text:'Jobs with a next action date get colour-coded. Red means overdue, amber means due within 7 days. Cards due in 3 days or less show a countdown badge.'},
 {sel:'.stats',title:'7. Your stats',text:'See how many applications you have, your interview and offer rates, how your offers compare with market pay, and a live pipeline chart.'},
 {sel:'#marketCard',title:'8. Market pay check',text:'Choose a role in the form and this line shows the average and top 10% salary in South Africa, so you know whether an offer is fair.'},
 {sel:'.actions',title:'9. Export, back up and import',text:'Download your list as CSV, save a JSON backup, or import one later. Your data is also stored in this browser automatically.'},
 {sel:'#themeBtn',title:'10. You are ready',text:'Switch between dark and light here. When you finish, we will restore your own applications. Or keep the demo data to keep exploring.',last:true}
];
function later(fn,ms){clearTimeout(tourTimer);tourTimer=setTimeout(()=>{fn();placeTour();},ms);}
function fillSample(){
  const v={company:'Google',role:'Frontend Engineer',nextDate:isoIn(5),salaryOffered:58000,referral:'Employee Referral',matchScore:85,tag:'Dream',notes:'Applied via portal'};
  for(const k in v) $(k).value=v[k];
  renderMarket();
}
function startTour(){
  if(touring) return;
  tourBackup=jobs;touring=true;tourIdx=0;
  jobs=demoJobs();renderAll();
  const b=document.createElement('div');b.className='tour-block';
  const hole=document.createElement('div');hole.className='tour-hole';
  const pop=document.createElement('div');pop.className='tour-pop';
  document.body.append(b,hole,pop);
  tourEls={b,hole,pop};
  addEventListener('resize',placeTour);addEventListener('scroll',placeTour,true);
  addEventListener('keydown',tourKey);
  showStep(0);
}
function tourKey(e){
  if(!touring) return;
  if(e.key==='ArrowRight') nextStep(1);
  else if(e.key==='ArrowLeft') nextStep(-1);
  else if(e.key==='Escape') endTour(false);
}
function nextStep(d){
  const cur=TOUR[tourIdx];
  const n=tourIdx+d;
  if(n<0) return;
  if(n>=TOUR.length){endTour(false);return;}
  if(cur.off) cur.off();
  showStep(n);
}
function showStep(i){
  tourIdx=i;const s=TOUR[i];
  if(s.on) s.on();
  const last=i===TOUR.length-1;
  tourEls.pop.innerHTML=`<div class="meta2">Step ${i+1} of ${TOUR.length}</div>
    <div class="tour-dots">${TOUR.map((_,k)=>`<i class="${k<=i?'on':''}"></i>`).join('')}</div>
    <h4>${esc(s.title)}</h4><p>${esc(s.text)}</p>
    <div class="tour-btns">
      ${last?'':'<button class="skip" data-a="skip">Skip tour</button>'}
      ${i>0?'<button class="btn" data-a="back">Back</button>':''}
      ${last?'<button class="btn" data-a="keep">Keep demo data</button><button class="btn primary" data-a="finish">Finish</button>':'<button class="btn primary" data-a="next">Next</button>'}
    </div>`;
  tourEls.pop.onclick=e=>{
    const a=e.target.dataset.a;if(!a) return;
    if(a==='next') nextStep(1);else if(a==='back') nextStep(-1);
    else if(a==='keep') endTour(true);else endTour(false);
  };
  const t=typeof s.sel==='function'?s.sel():s.sel;
  const el=t&&document.querySelector(t);
  if(el&&!el.closest('.sheet')&&s.sel!=='.sheet') el.scrollIntoView({block:'center',behavior:'smooth'});
  placeTour();setTimeout(placeTour,350);setTimeout(placeTour,700);
}
function placeTour(){
  if(!touring||!tourEls) return;
  const s=TOUR[tourIdx],t=typeof s.sel==='function'?s.sel():s.sel;
  const el=t&&document.querySelector(t);
  const {hole,pop}=tourEls,vw=innerWidth,vh=innerHeight,pw=pop.offsetWidth,ph=pop.offsetHeight,m=12;
  let x,y;
  if(el){
    const r=el.getBoundingClientRect(),pad=6;
    Object.assign(hole.style,{left:r.left-pad+'px',top:r.top-pad+'px',width:r.width+pad*2+'px',height:r.height+pad*2+'px'});
    x=r.left+r.width/2-pw/2;
    if(r.bottom+ph+m*2<vh) y=r.bottom+pad+m;
    else if(r.top-ph-m*2>0) y=r.top-pad-ph-m;
    else y=Math.min(vh-ph-m,Math.max(m,r.top+16));
    if(r.height>vh*0.6) {y=vh-ph-m;}
  }else{
    Object.assign(hole.style,{left:vw/2+'px',top:vh/2+'px',width:'0px',height:'0px'});
    x=vw/2-pw/2;y=vh/2-ph/2;
  }
  pop.style.left=Math.min(vw-pw-m,Math.max(m,x))+'px';
  pop.style.top=Math.min(vh-ph-m,Math.max(m,y))+'px';
}
function endTour(keepDemo){
  if(!touring) return;
  clearTimeout(tourTimer);closeModal();
  removeEventListener('resize',placeTour);removeEventListener('scroll',placeTour,true);removeEventListener('keydown',tourKey);
  tourEls.b.remove();tourEls.hole.remove();tourEls.pop.remove();tourEls=null;
  touring=false;
  if(keepDemo){jobs=jobs.filter(x=>x.id!==DEMO_ID);toast('Demo data kept. Reset clears it.');}
  else{jobs=tourBackup;toast('Tour finished. Your data is restored.');}
  tourBackup=null;
  ['company','role','referral','tag'].forEach(k=>$(k).selectedIndex=0);
  ['nextDate','salaryOffered','matchScore','notes','jobUrl'].forEach(k=>$(k).value='');
  renderAll();scrollTo({top:0,behavior:'smooth'});
}

/* ====== INIT ====== */
try{if(localStorage.getItem(KEY+'_theme')==='light') document.body.classList.add('light');}catch(e){}
renderSelects();
wireBoard();
wireButtons();
jobs=loadJobs()||demoJobs();
renderAll();
startBackground();
