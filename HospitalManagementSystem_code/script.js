const $=s=>document.querySelector(s);
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const day=(n=0)=>{const d=new Date();d.setDate(d.getDate()+n);return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const nice=s=>new Date(s+'T00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
const rs=n=>'₹'+Number(n).toLocaleString('en-IN');

/* Demo accounts. Real systems must check passwords on a server. */
const USERS={admin:{pw:'admin123',name:'Anita Rao',role:'Administrator',pages:['dashboard','patients','doctors','appointments','wards','billing']},
 doctor:{pw:'doctor123',name:'Dr. Kabir Sen',role:'Doctor',pages:['dashboard','patients','appointments','wards']},
 reception:{pw:'reception123',name:'Ravi Kumar',role:'Receptionist',pages:['dashboard','patients','doctors','appointments','wards','billing']}};
const DEPTS=['General Medicine','Cardiology','Orthopaedics','Paediatrics','Neurology'];
const WARDS={'General':8,'Private':6,'ICU':4};

const seed=()=>({
 patients:[[1001,'Meera Iyer',34,'Female','B+','90000 00101','Migraine'],[1002,'Arjun Nair',58,'Male','O+','90000 00102','Hypertension'],[1003,'Sana Sheikh',8,'Female','A+','90000 00103','Viral fever'],[1004,'Devendra Patil',67,'Male','AB+','90000 00104','Knee arthritis'],[1005,'Lakshmi Menon',45,'Female','O-','90000 00105','Chest pain']].map(([id,name,age,gender,blood,phone,issue])=>({id,name,age,gender,blood,phone,issue})),
 doctors:[[1,'Dr. Kabir Sen','Cardiology','Mon to Fri, 9–1'],[2,'Dr. Priya Das','General Medicine','Mon to Sat, 10–4'],[3,'Dr. Farhan Ali','Orthopaedics','Tue to Sat, 11–3'],[4,'Dr. Neha Joshi','Paediatrics','Mon to Fri, 2–6'],[5,'Dr. Vikram Shah','Neurology','Wed to Sat, 9–12']].map(([id,name,dept,hours])=>({id,name,dept,hours,on:id!==5})),
 appts:[[1,1002,1,0,'09:30','Completed'],[2,1005,1,0,'10:15','Scheduled'],[3,1003,4,0,'14:00','Scheduled'],[4,1001,2,0,'15:30','Scheduled'],[5,1004,3,1,'11:00','Scheduled']].map(([id,pid,did,d,time,status])=>({id,pid,did,date:day(d),time,status})),
 beds:Object.entries(WARDS).flatMap(([w,n])=>Array.from({length:n},(_,i)=>({id:w[0]+'-'+(i+1),ward:w,pid:null}))).map(b=>({...b,pid:{'G-2':1003,'P-1':1004,'I-1':1005}[b.id]||null})),
 bills:[[1,1002,'Cardiology consultation',900,true,0],[2,1004,'Private room, 2 days',8400,false,-1],[3,1005,'ECG and blood tests',2650,false,0],[4,1001,'Consultation',600,true,-2]].map(([id,pid,item,amount,paid,d])=>({id,pid,item,amount,paid,date:day(d)}))
});

const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
let db=store.get('mch-data')||seed(), me=USERS[store.get('mch-user')]||null, q='', page=location.hash.slice(1);
const save=()=>store.set('mch-data',db);
const pat=id=>db.patients.find(p=>p.id===id)||{name:'Removed patient'};
const doc=id=>db.doctors.find(d=>d.id===id)||{name:'Removed doctor'};
const next=(list,base=0)=>Math.max(base,...list.map(x=>x.id))+1;
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,2500)}

const btn=(label,act,id,cls='sm')=>`<button class="${cls}" data-act="${act}" data-id="${id}">${label}</button>`;
const table=(heads,rows,empty)=>rows.length?`<div class="scroll"><table><thead><tr>${heads.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:`<p class="mute">${empty}</p>`;
const pill=(t,c)=>`<span class="pill ${c}">${t}</span>`;
const sPill=s=>pill(s,s==='Completed'?'ok':s==='Cancelled'?'bad':'warn');
const apptRows=(list,actions)=>list.sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).map(a=>[actions?nice(a.date):a.time,esc(pat(a.pid).name),esc(doc(a.did).name),sPill(a.status),...(actions?[a.status==='Scheduled'?btn('Complete','done',a.id)+' '+btn('Cancel','cancel',a.id):'']:[])]);

const PAGES={
 dashboard(){
  const today=db.appts.filter(a=>a.date===day()&&a.status!=='Cancelled'), used=db.beds.filter(b=>b.pid).length, due=db.bills.filter(b=>!b.paid).reduce((s,b)=>s+b.amount,0);
  const stats=[['Registered patients',db.patients.length],["Today's appointments",today.length],['Beds available',db.beds.length-used+' / '+db.beds.length],me.pages.includes('billing')?['Unpaid bills',rs(due)]:['Doctors on duty',db.doctors.filter(d=>d.on).length]];
  return `<div class="stats">${stats.map(([l,v])=>`<div class="card stat"><span class="mute">${l}</span><b>${v}</b></div>`).join('')}</div>
  <div class="two"><div class="card"><h2>Today's appointments</h2>${table(['Time','Patient','Doctor','Status'],apptRows(today),'No appointments today.')}</div>
  <div class="card"><h2>Bed occupancy</h2>${Object.keys(WARDS).map(w=>{const all=db.beds.filter(b=>b.ward===w),n=all.filter(b=>b.pid).length;return `<div class="row"><div class="bar"><span>${w}</span><span class="mute">${n} of ${all.length}</span></div><div class="meter"><span style="width:${n/all.length*100}%"></span></div></div>`}).join('')}</div></div>`},
 patients(){return `<div class="card"><input id="search" type="search" placeholder="Search by name, ID, phone or condition" aria-label="Search patients" value="${esc(q)}"><div id="list">${patientList()}</div></div>`},
 doctors(){return `<div class="docs">${db.doctors.map(d=>`<div class="card"><div><h2>${esc(d.name)}</h2><p class="mute">${esc(d.dept)}</p></div><p>${esc(d.hours)}</p><div class="bar">${d.on?pill('On duty','ok'):pill('Off duty','warn')}${me.role==='Administrator'?btn(d.on?'Mark off duty':'Mark on duty','duty',d.id):''}</div></div>`).join('')}</div>`},
 appointments(){return `<div class="card">${table(['Date','Patient','Doctor','Status',''],apptRows([...db.appts],true),'No appointments yet. Book one to get started.')}</div>`},
 wards(){return Object.keys(WARDS).map(w=>`<div class="card"><h2>${w} ward</h2><div class="beds">${db.beds.filter(b=>b.ward===w).map(b=>`<div class="bed ${b.pid?'used':''}"><b>${b.id}</b><span class="${b.pid?'':'mute'}">${b.pid?esc(pat(b.pid).name):'Available'}</span>${b.pid?btn('Discharge','discharge',b.id):btn('Admit','admit',b.id)}</div>`).join('')}</div></div>`).join('')},
 billing(){return `<div class="card">${table(['Invoice','Date','Patient','Details','Amount','Status',''],[...db.bills].reverse().map(b=>['INV-'+String(b.id).padStart(4,'0'),nice(b.date),esc(pat(b.pid).name),esc(b.item),rs(b.amount),b.paid?pill('Paid','ok'):pill('Unpaid','bad'),b.paid?'':btn('Mark paid','pay',b.id)]),'No invoices yet.')}</div>`}
};
function patientList(){
 const s=q.toLowerCase(), list=db.patients.filter(p=>[p.id,p.name,p.phone,p.issue].join(' ').toLowerCase().includes(s));
 return table(['ID','Name','Age','Gender','Blood','Phone','Condition',''],list.map(p=>[p.id,esc(p.name),p.age,p.gender,p.blood,esc(p.phone),esc(p.issue),btn('Edit','editp',p.id)+(me.role==='Administrator'?' '+btn('Delete','delp',p.id):'')]),'No patient matches this search.');
}
const ADD={patients:['Add patient','addp'],appointments:['Book appointment','adda'],billing:['Create invoice','addb'],doctors:['Add doctor','addd']};

function render(){
 $('#login').hidden=!!me; $('#app').hidden=!me; if(!me)return;
 if(!me.pages.includes(page))page='dashboard';
 const T=s=>s==='wards'?'Wards and beds':s[0].toUpperCase()+s.slice(1);
 $('#nav').innerHTML=`<div class="logo"><i></i><span>Meridian Care</span></div>`+me.pages.map(p=>`<a href="#${p}" ${p===page?'aria-current="page"':''}>${T(p)}</a>`).join('');
 const add=ADD[page]&&(page!=='doctors'||me.role==='Administrator')?btn(ADD[page][0],ADD[page][1],'','pri'):'';
 $('#main').innerHTML=`<header class="top"><div><h1>${T(page)}</h1><p class="mute">${nice(day())}</p></div><div class="who"><div><b>${me.name}</b><div class="mute">${me.role}</div></div><button data-act="logout">Sign out</button></div></header>${add?`<div>${add}</div>`:''}${PAGES[page]()}${me.role==='Administrator'&&page==='dashboard'?'<div><button class="sm" data-act="reset">Reset sample data</button></div>':''}`;
}

/* One dialog builds every form. fields: [name,label,type or options,value] */
function ask(title,fields,done,ok='Save'){
 const d=$('#dlg');
 d.innerHTML=`<form novalidate><h2>${title}</h2>${fields.map(([n,l,t,v=''])=>`<label for="f-${n}">${l}${Array.isArray(t)?`<select id="f-${n}" name="${n}">${t.map(o=>{const[val,text]=Array.isArray(o)?o:[o,o];return `<option value="${esc(val)}" ${String(val)===String(v)?'selected':''}>${esc(text)}</option>`}).join('')}</select>`:`<input id="f-${n}" name="${n}" type="${t}" value="${esc(v)}">`}</label>`).join('')}<p class="err" role="alert"></p><div class="bar"><button type="button" data-close>Cancel</button><button type="button" class="pri" data-ok>${ok}</button></div></form>`;
 d.querySelector('[data-close]').onclick=()=>d.close();
 const submit=()=>{
  const data=Object.fromEntries(new FormData(d.querySelector('form'))); for(const k in data)data[k]=data[k].trim();
  const miss=fields.find(f=>!data[f[0]]);
  const error=miss?`Enter ${miss[1].toLowerCase()}.`:done(data);
  if(error){d.querySelector('.err').textContent=error;return}
  save();d.close();render();toast('Saved')};
 d.querySelector('[data-ok]').onclick=submit;
 d.querySelector('form').onkeydown=e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();submit()}};
 d.showModal();
}
const pOpts=()=>db.patients.map(p=>[p.id,`${p.name} (${p.id})`]);
function patientForm(p){
 ask(p?'Edit patient':'Add patient',[['name','Full name','text',p?.name],['age','Age','number',p?.age],['gender','Gender',['Female','Male','Other'],p?.gender],['blood','Blood group',['A+','A-','B+','B-','AB+','AB-','O+','O-'],p?.blood],['phone','Phone','tel',p?.phone],['issue','Condition','text',p?.issue]],v=>{
  v.age=Number(v.age); if(!(v.age>=0&&v.age<=120))return 'Enter an age from 0 to 120.';
  if(p)Object.assign(p,v); else db.patients.push({id:next(db.patients,1000),...v})});
}
const ACT={
 logout(){me=null;store.set('mch-user',null);$('#pass').value='';page='dashboard';render()},
 reset(){ask('Reset all records to the sample data?',[],()=>{db=seed()},'Reset')},
 addp(){patientForm()},
 editp(id){patientForm(pat(+id))},
 delp(id){ask(`Delete ${esc(pat(+id).name)}? Their appointments, bills and bed are removed too.`,[],()=>{db.patients=db.patients.filter(p=>p.id!==+id);db.appts=db.appts.filter(a=>a.pid!==+id);db.bills=db.bills.filter(b=>b.pid!==+id);db.beds.forEach(b=>{if(b.pid===+id)b.pid=null})},'Delete')},
 addd(){ask('Add doctor',[['name','Name','text'],['dept','Department',DEPTS],['hours','Consulting hours','text']],v=>{db.doctors.push({id:next(db.doctors),on:true,...v})})},
 duty(id){const d=doc(+id);d.on=!d.on;save();render()},
 adda(){const docs=db.doctors.filter(d=>d.on);if(!db.patients.length||!docs.length)return toast('Add a patient and an on-duty doctor first');
  ask('Book appointment',[['pid','Patient',pOpts()],['did','Doctor',docs.map(d=>[d.id,`${d.name}, ${d.dept}`])],['date','Date','date',day()],['time','Time','time','10:00']],v=>{
   if(v.date<day())return 'Choose today or a later date.';
   if(db.appts.some(a=>a.did===+v.did&&a.date===v.date&&a.time===v.time&&a.status!=='Cancelled'))return 'That doctor is already booked then. Choose another time.';
   db.appts.push({id:next(db.appts),pid:+v.pid,did:+v.did,date:v.date,time:v.time,status:'Scheduled'})})},
 done(id){db.appts.find(a=>a.id===+id).status='Completed';save();render();toast('Appointment completed')},
 cancel(id){db.appts.find(a=>a.id===+id).status='Cancelled';save();render();toast('Appointment cancelled')},
 admit(id){const free=pOpts().filter(([p])=>!db.beds.some(b=>b.pid===p));if(!free.length)return toast('Every patient already has a bed');
  ask('Admit to bed '+id,[['pid','Patient',free]],v=>{db.beds.find(b=>b.id===id).pid=+v.pid},'Admit')},
 discharge(id){const b=db.beds.find(x=>x.id===id);ask(`Discharge ${esc(pat(b.pid).name)} from bed ${id}?`,[],()=>{b.pid=null},'Discharge')},
 addb(){if(!db.patients.length)return toast('Add a patient first');
  ask('Create invoice',[['pid','Patient',pOpts()],['item','Details','text'],['amount','Amount in rupees','number']],v=>{
   if(!(+v.amount>0))return 'Enter an amount above zero.';
   db.bills.push({id:next(db.bills),pid:+v.pid,item:v.item,amount:+v.amount,paid:false,date:day()})})},
 pay(id){db.bills.find(b=>b.id===+id).paid=true;save();render();toast('Marked paid')}
};
document.addEventListener('click',e=>{
 const link=e.target.closest('#nav a'); if(link){e.preventDefault();go(link.hash.slice(1))}
 const a=e.target.closest('[data-act]'); if(a)ACT[a.dataset.act](a.dataset.id);
 const d=e.target.closest('[data-demo]'); if(d){$('#user').value=d.dataset.demo;$('#pass').value=USERS[d.dataset.demo].pw;$('#lerr').textContent=''}
});
document.addEventListener('input',e=>{if(e.target.id==='search'){q=e.target.value;$('#list').innerHTML=patientList()}});
function signIn(){
 const u=$('#user').value.trim().toLowerCase(), acc=Object.hasOwn(USERS,u)&&USERS[u];
 if(!acc||acc.pw!==$('#pass').value){$('#lerr').textContent='Wrong username or password. Try a demo account below.';return}
 me=acc;store.set('mch-user',u);$('#lerr').textContent='';render()}
$('#signin').onclick=signIn;
$('#lf').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();signIn()}});
function go(p){page=p;q='';try{history.replaceState(null,'','#'+p)}catch{}render()}
addEventListener('hashchange',()=>{page=location.hash.slice(1);q='';render()});
render();
