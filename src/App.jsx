import { useState, useEffect, useRef } from 'react';
import { db, supabase, addAudit } from './db.js';
const CLASSES = [];
for(let f=1; f<=6; f++) for(let s of ['A','B','C','D']) CLASSES.push(`F${f}${s}`);
const OFFLINE_PIN = '2026';
const SUBJECTS = ['Maths','English','Science','Shona','History','Geography','Accounts','Biology','Physics','Chemistry'];
const TABS = ['Dashboard','Students','Class Assigning','Teachers','Attendance','Exams','Fees','Messages','Reports','ID Card','Audit Log','Settings'];
const ICONS = {Dashboard:'🏠',Students:'👨‍🎓','Class Assigning':'🏫',Teachers:'👩‍🏫',Attendance:'✅',Exams:'📝',Fees:'💰',Messages:'💬',Reports:'📊','ID Card':'🪪','Audit Log':'📜',Settings:'⚙️'};

export default function App(){
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState('tatendachirapa15@gmail.com');
  const [password, setPassword] = useState('');
  const [tab, setTab] = useState('Dashboard');
  const [history, setHistory] = useState(['Dashboard']);
  const [hIndex, setHIndex] = useState(0);
  const touchX = useRef(null);
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [fees, setFees] = useState([]);
  const [audit, setAudit] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [marks, setMarks] = useState([]);
  const [messages, setMessages] = useState([]);
  const [online, setOnline] = useState(navigator.onLine);
  const [pending, setPending] = useState(0);
  const [showProfile, setShowProfile] = useState(false);
  const [feeSetting, setFeeSetting] = useState(0);
  const [sName, setSName] = useState(''); const [sClass, setSClass] = useState('F1A'); const [sPhone, setSPhone] = useState('');
  const [tName, setTName] = useState(''); const [tSubject, setTSubject] = useState('Maths'); const [tClass, setTClass] = useState('F1A'); const [tPhone, setTPhone] = useState('');
  const [attClass, setAttClass] = useState('F1A'); const [attDate, setAttDate] = useState(new Date().toISOString().slice(0,10)); const [attMap, setAttMap] = useState({}); const [scanCode, setScanCode] = useState(''); const [scanMsg, setScanMsg] = useState('');
  const [exClass, setExClass] = useState('F1A'); const [exSubject, setExSubject] = useState('Maths'); const [exMarks, setExMarks] = useState({});
  const [feeStudent, setFeeStudent] = useState(''); const [feeAmount, setFeeAmount] = useState(''); const [feeMethod, setFeeMethod] = useState('Cash');
  const [msgTitle, setMsgTitle] = useState(''); const [msgBody, setMsgBody] = useState(''); const [msgTo, setMsgTo] = useState('All Parents');
  const [reportClass, setReportClass] = useState('F1A'); const [idStudent, setIdStudent] = useState('');

  useEffect(()=>{ const on=()=>setOnline(true), off=()=>setOnline(false); window.addEventListener('online',on); window.addEventListener('offline',off); loadAll(); return ()=>{window.removeEventListener('online',on); window.removeEventListener('offline',off);} },[]);
  async function loadAll(){ setStudents(await db.students.toArray()); setTeachers(await db.teachers.toArray()); setFees(await db.fees.toArray()); setAudit((await db.audit_logs.toArray()).reverse().slice(0,50)); setAttendance(await db.attendance.toArray()); setMarks(await db.marks.toArray()); setMessages((await db.messages.toArray()).reverse()); setPending(await db.sync_queue.count()); }

  function goTab(t){ if(t===tab) return; const h=history.slice(0,hIndex+1); h.push(t); setHistory(h); setHIndex(h.length-1); setTab(t); window.scrollTo(0,0); }
  function goBack(){ if(hIndex>0){ const i=hIndex-1; setHIndex(i); setTab(history[i]); } }
  function goForward(){ if(hIndex<history.length-1){ const i=hIndex+1; setHIndex(i); setTab(history[i]); } }
  function swipeStart(e){ touchX.current=e.touches[0].clientX; }
  function swipeEnd(e){ if(touchX.current===null) return; const dx=e.changedTouches[0].clientX-touchX.current; if(Math.abs(dx)>70){ const i=TABS.indexOf(tab); if(dx<0 && i<TABS.length-1) goTab(TABS[i+1]); if(dx>0 && i>0) goTab(TABS[i-1]); } touchX.current=null; }

  async function login(){
    if(!online){
      if(password===OFFLINE_PIN){ setUser({name:'Admin', email, role:'Super Admin', photo:'👤'}); return; }
      return alert('Wrong Offline PIN');
    }
    if(!email.includes('@')) return alert('Enter real email');
    if(!password) return alert('Enter password');
    let { error } = await supabase.auth.signInWithPassword({ email, password });
    if(error){
      const { error: signError } = await supabase.auth.signUp({ email, password });
      if(signError) return alert(error.message);
      const res2 = await supabase.auth.signInWithPassword({ email, password });
      if(res2.error) return alert('Account created! Click Login again');
    }
    const u=(await supabase.auth.getUser()).data.user;
    setUser({name:'Admin', email:u?.email||email, role:'Super Admin', photo:'👤'});
  }
  async function addStudent(){ if(!sName||!sPhone) return alert('Fill name + phone'); const num='SCH'+String(students.length+1).padStart(3,'0'); await db.students.add({student_number:num, name:sName, class_id:sClass, phone:sPhone, sync_status: online?'synced':'pending'}); if(!online) await db.sync_queue.add({table_name:'students'}); await addAudit(email,'Admin','Added Student', sName+' -> '+sClass+' ('+num+')'); setSName(''); setSPhone(''); loadAll(); }
  async function assignClass(num, nc){ await db.students.where('student_number').equals(num).modify({class_id:nc}); await addAudit(email,'Admin','Class Assigning', num+' moved to '+nc); loadAll(); }
  async function addTeacher(){ if(!tName) return alert('Teacher name?'); await db.teachers.add({name:tName, subject:tSubject, class_id:tClass, phone:tPhone}); await addAudit(email,'Admin','Added Teacher', tName+' - '+tSubject+' - '+tClass); setTName(''); setTPhone(''); loadAll(); }
  async function delTeacher(id){ await db.teachers.delete(id); loadAll(); }
  function markAtt(num, st){ setAttMap(p=>({...p,[num]:st})); }
  function handleScan(){ const code=scanCode.trim().toUpperCase(); const st=students.find(s=>s.student_number===code); if(!st){ setScanMsg('❌ Not found: '+code); return; } setAttMap(p=>({...p,[st.student_number]:'Present'})); setScanMsg('✅ '+st.name+' - PRESENT'); setScanCode(''); }
  async function saveAttendance(){ for(let num in attMap){ await db.attendance.add({student_number:num, class_id:attClass, date:attDate, status:attMap[num]}); } await addAudit(email,'Admin','Attendance Saved', attClass+' '+attDate+' - '+Object.keys(attMap).length); alert('Attendance Saved!'); loadAll(); }
  async function saveMarks(){ for(let num in exMarks){ await db.marks.add({student_number:num, class_id:exClass, subject:exSubject, mark:Number(exMarks[num]), term:'Term 1'}); } await addAudit(email,'Admin','Marks Saved', exSubject+' '+exClass); alert('Marks Saved!'); loadAll(); }
  async function addFee(){ if(!feeStudent||!feeAmount) return alert('Choose student + amount'); const st=students.find(s=>s.student_number===feeStudent); const receipt='RCT'+String(fees.length+1).padStart(4,'0'); await db.fees.add({student_number:feeStudent, name:st?st.name:'', class_id:st?st.class_id:'', amount:Number(feeAmount), method:feeMethod, receipt, date:new Date().toISOString().slice(0,10)}); await addAudit(email,'Admin','Fee Payment', receipt+' - '+feeStudent+' $'+feeAmount+' '+feeMethod); setFeeAmount(''); loadAll(); alert('Receipt: '+receipt); }
  async function sendMsg(){ if(!msgTitle||!msgBody) return alert('Fill title + message'); await db.messages.add({title:msgTitle, body:msgBody, to:msgTo, date:new Date().toISOString().slice(0,10)}); await addAudit(email,'Admin','Message Sent', msgTitle+' to '+msgTo); setMsgTitle(''); setMsgBody(''); loadAll(); }

  if(!user){ return (
    <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',padding:16,background:'linear-gradient(135deg,#0F2A4D,#2563EB 55%,#7C3AED)',fontFamily:'Arial'}}>
      <div style={{background:'white',padding:'32px 26px',borderRadius:24,width:'100%',maxWidth:380,textAlign:'center',boxShadow:'0 24px 60px rgba(0,0,0,.35)'}}>
        <img src="/logo.png" alt="OFSMS" style={{width:190,maxWidth:'80%',display:'block',margin:'0 auto'}} onError={e=>e.currentTarget.style.display='none'} />
        <div style={{fontSize:64,lineHeight:1}}>🎓</div>
        <h1 style={{margin:'6px 0 2px',fontSize:42,letterSpacing:2,color:'#0F2A4D'}}>OFSMS</h1>
        <p style={{margin:0,fontSize:12,letterSpacing:1,color:'#64748B',fontWeight:'bold'}}>OFFLINE SCHOOL MANAGEMENT SYSTEM<br/>SINCE 2026</p>
        <p style={{fontSize:13,color:online?'#15803D':'#DC2626',fontWeight:'bold',background:online?'#DCFCE7':'#FEE2E2',padding:10,borderRadius:12}}>{online?'🟢 ONLINE - Email + Password':'🟡 OFFLINE - Use PIN 2026'}</p>
        <input style={inp} value={email} onChange={e=>setEmail(e.target.value)} placeholder="📧 Admin Email" />
        <input style={inp} type="password" value={password} onChange={e=>setPassword(e.target.value)} onKeyDown={e=>e.key==='Enter'&&login()} placeholder={online?'🔒 Password':'🔒 Offline PIN (2026)'} />
        <button style={{...btn,background:'linear-gradient(90deg,#2563EB,#7C3AED)',padding:15,fontSize:16,borderRadius:14}} onClick={login}>{online?'Login':'Login Offline'}</button>
        <p style={{fontSize:12,color:'#64748B'}}>First time? Type email + new password, tap Login to create account.</p>
      </div>
    </div>); }

  const totalFees = fees.reduce((a,f)=>a+Number(f.amount||0),0);
  const todayAtt = attendance.filter(a=>a.date===attDate);
  return (
    <div onTouchStart={swipeStart} onTouchEnd={swipeEnd} style={{display:'flex',minHeight:'100vh',fontFamily:'Arial',background:'#EEF2F7'}}>
      <div style={{width:230,background:'linear-gradient(180deg,#0F2A4D,#1E40AF)',color:'white',padding:18,flexShrink:0}} className="sidebar">
        <div style={{textAlign:'center',marginBottom:18}}><img src="/logo.png" style={{width:130,borderRadius:16}} onError={e=>e.currentTarget.style.display='none'} /><div style={{fontSize:38}}>🎓</div><b style={{fontSize:22}}>OFSMS</b><br/><span style={{fontSize:10}}>SINCE 2026</span></div>
        {TABS.map(t=>(<div key={t} onClick={()=>goTab(t)} style={{padding:'11px 12px',marginBottom:5,borderRadius:12,cursor:'pointer',fontWeight:tab===t?'bold':'normal',background:tab===t?'white':'rgba(255,255,255,.12)',color:tab===t?'#0F2A4D':'white'}}>{ICONS[t]} {t}</div>))}
        <div style={{marginTop:16,fontSize:12,background:online?'#16A34A':'#DC2626',padding:9,borderRadius:10,textAlign:'center'}}>{online?'🟢 ONLINE':'🔴 OFFLINE'} - Pending: {pending}</div>
        <button onClick={()=>setUser(null)} style={{marginTop:10,width:'100%',padding:11,borderRadius:10,border:'none',fontWeight:'bold',cursor:'pointer'}}>Logout</button>
      </div>
      <div style={{flex:1,padding:16,paddingBottom:92,minWidth:0}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,background:'white',padding:'12px 14px',borderRadius:16,marginBottom:14,boxShadow:'0 4px 18px rgba(0,0,0,.06)'}}>
          <div style={{display:'flex',alignItems:'center',gap:8}}>
            <button onClick={goBack} disabled={hIndex===0} style={navBtn}>←</button>
            <button onClick={goForward} disabled={hIndex>=history.length-1} style={navBtn}>→</button>
            <div><h2 style={{margin:0}}>{ICONS[tab]} {tab}</h2><small style={{color:'#64748B'}}>Swipe ◀ ▶ to move • F1A to F6D • {attDate}</small></div>
          </div>
          <div onClick={()=>setShowProfile(!showProfile)} style={{cursor:'pointer',display:'flex',alignItems:'center',gap:8}}><span style={{fontSize:30}}>{user.photo}</span><div><b>{user.name}</b><br/><small>{user.role}</small></div></div>
        </div>
        {showProfile && (<div style={panel}><h3>👤 My Profile - {user.role}</h3><p><b>Name:</b> {user.name} | <b>Email:</b> {user.email}</p><p><b>Role:</b> {user.role} | <b>Offline PIN:</b> 2026 | <b>Status:</b> Active</p></div>)}
        {tab==='Dashboard' && (<div><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:12}}><Card color="#2563EB" title="👨‍🎓 Total Students" val={students.length} sub="24 Classes F1A-F6D"/><Card color="#F97316" title="👩‍🏫 Teachers" val={teachers.length} sub="Active"/><Card color="#16A34A" title="💰 Fees Collected" val={'$'+totalFees} sub="This Term"/><Card color="#7C3AED" title="✅ Today Attendance" val={todayAtt.length+' marked'} sub={attDate}/></div><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(260px,1fr))',gap:12,marginTop:12}}><div style={panel}><h3>📊 Per Class</h3>{CLASSES.slice(0,8).map(c=><div key={c} style={row}><span>{c}</span><b>{students.filter(s=>s.class_id===c).length} students</b></div>)}</div><div style={panel}><h3>📋 Recent Activity</h3>{audit.slice(0,8).map((a,i)=><div key={i} style={{...row,fontSize:13}}><span><b>{a.action}</b> - {a.details}</span></div>)}</div></div></div>)}
        {tab==='Students' && (<div style={panel}><h3>👨‍🎓 Add Student</h3><input style={inp} placeholder="Full Name" value={sName} onChange={e=>setSName(e.target.value)}/><select style={inp} value={sClass} onChange={e=>setSClass(e.target.value)}>{CLASSES.map(c=><option key={c}>{c}</option>)}</select><input style={inp} placeholder="Parent Phone" value={sPhone} onChange={e=>setSPhone(e.target.value)}/><button style={btn} onClick={addStudent}>Add Student</button><h4>Students: {students.length}</h4>{students.map(s=><div key={s.student_number} style={row}><span>{s.student_number} - <b>{s.name}</b> - {s.class_id} - {s.phone}</span><span>{s.sync_status==='pending'?'🟡 Pending':'✅ Synced'}</span></div>)}</div>)}
        {tab==='Class Assigning' && (<div style={panel}><h3>🏫 Class Assigning - F1A-F6D</h3>{students.length===0?<p>Add students first.</p>:students.map(s=>(<div key={s.student_number} style={row}><span><b>{s.name}</b> ({s.student_number}) - Now: {s.class_id}</span><select value={s.class_id} onChange={e=>assignClass(s.student_number,e.target.value)} style={{padding:8,borderRadius:8}}>{CLASSES.map(c=><option key={c}>{c}</option>)}</select></div>))}</div>)}
        {tab==='Teachers' && (<div style={panel}><h3>👩‍🏫 Teachers</h3><input style={inp} placeholder="Teacher Full Name" value={tName} onChange={e=>setTName(e.target.value)}/><select style={inp} value={tSubject} onChange={e=>setTSubject(e.target.value)}>{SUBJECTS.map(s=><option key={s}>{s}</option>)}</select><select style={inp} value={tClass} onChange={e=>setTClass(e.target.value)}>{CLASSES.map(c=><option key={c}>{c}</option>)}</select><input style={inp} placeholder="Teacher Phone" value={tPhone} onChange={e=>setTPhone(e.target.value)}/><button style={btn} onClick={addTeacher}>Add Teacher</button><h4>Teachers: {teachers.length}</h4>{teachers.map(t=><div key={t.id} style={row}><span><b>{t.name}</b> - {t.subject} - {t.class_id} - {t.phone}</span><button onClick={()=>delTeacher(t.id)} style={{background:'#DC2626',color:'white',border:'none',padding:'7px 11px',borderRadius:8}}>Remove</button></div>)}</div>)}
        {tab==='Attendance' && (<div style={panel}><h3>📷 QR Attendance</h3><select style={inp} value={attClass} onChange={e=>setAttClass(e.target.value)}>{CLASSES.map(c=><option key={c}>{c}</option>)}</select><input style={inp} type="date" value={attDate} onChange={e=>setAttDate(e.target.value)}/><div style={{background:'#FFFBEB',padding:12,borderRadius:12}}><b>SCAN QR:</b><input style={inp} value={scanCode} onChange={e=>setScanCode(e.target.value)} onKeyDown={e=>e.key==='Enter'&&handleScan()} placeholder="Scan QR / Type SCH001 + Enter"/><button style={btn} onClick={handleScan}>Mark Present ✅</button>{scanMsg&&<p><b>{scanMsg}</b></p>}</div>{students.filter(s=>s.class_id===attClass).map(s=>(<div key={s.student_number} style={row}><span><b>{s.name}</b> ({s.student_number}) - <b>{attMap[s.student_number]||'Not Marked'}</b></span><span style={{display:'flex',gap:4}}><button onClick={()=>markAtt(s.student_number,'Present')} style={smBtn}>✅</button><button onClick={()=>markAtt(s.student_number,'Absent')} style={smBtn}>❌</button><button onClick={()=>markAtt(s.student_number,'Late')} style={smBtn}>🕐</button></span></div>))}<button style={{...btn,marginTop:12}} onClick={saveAttendance}>💾 Save Attendance</button></div>)}
        {tab==='Exams' && (<div style={panel}><h3>📝 Exams - Marks</h3><select style={inp} value={exClass} onChange={e=>setExClass(e.target.value)}>{CLASSES.map(c=><option key={c}>{c}</option>)}</select><select style={inp} value={exSubject} onChange={e=>setExSubject(e.target.value)}>{SUBJECTS.map(s=><option key={s}>{s}</option>)}</select>{students.filter(s=>s.class_id===exClass).map(s=>(<div key={s.student_number} style={row}><span><b>{s.name}</b> ({s.student_number})</span><input style={{width:85,padding:9,borderRadius:8,border:'1px solid #ddd'}} type="number" placeholder="/100" value={exMarks[s.student_number]||''} onChange={e=>setExMarks(p=>({...p,[s.student_number]:e.target.value}))}/></div>))}<button style={btn} onClick={saveMarks}>💾 Save Marks</button><h4>Saved Marks: {marks.length}</h4>{marks.filter(m=>m.subject===exSubject).slice(-10).map((m,i)=><div key={i}>{m.student_number} - {m.subject} - {m.mark}/100 - Grade: {m.mark>=80?'A':m.mark>=70?'B':m.mark>=60?'C':m.mark>=50?'D':m.mark>=40?'E':'U'}</div>)}</div>)}
        {tab==='Fees' && (<div style={panel}><h3>💰 Fees</h3><p>Fee Setting: <b>{feeSetting===0?'Not Set - Go to Settings':'$'+feeSetting+' per term'}</b> | Total: <b>${totalFees}</b></p><select style={inp} value={feeStudent} onChange={e=>setFeeStudent(e.target.value)}><option value="">-- Choose Student --</option>{students.map(s=><option key={s.student_number} value={s.student_number}>{s.name} ({s.student_number}) - {s.class_id}</option>)}</select><input style={inp} type="number" placeholder="Amount $" value={feeAmount} onChange={e=>setFeeAmount(e.target.value)}/><select style={inp} value={feeMethod} onChange={e=>setFeeMethod(e.target.value)}><option>Cash</option><option>EcoCash</option><option>Bank Transfer</option><option>USD Cash</option></select><button style={btn} onClick={addFee}>💵 Record Payment</button><h4>Payments: {fees.length}</h4>{fees.map(f=><div key={f.id} style={row}><span><b>{f.receipt}</b> - {f.name} ({f.student_number})</span><span><b>${f.amount}</b> - {f.method} - {f.date}</span></div>)}</div>)}
        {tab==='Messages' && (<div style={panel}><h3>💬 Messages</h3><select style={inp} value={msgTo} onChange={e=>setMsgTo(e.target.value)}><option>All Parents</option><option>All Teachers</option><option>One Class</option><option>One Parent</option></select><input style={inp} placeholder="Title" value={msgTitle} onChange={e=>setMsgTitle(e.target.value)}/><textarea style={{...inp,height:85}} placeholder="Message..." value={msgBody} onChange={e=>setMsgBody(e.target.value)}/><button style={btn} onClick={sendMsg}>📤 Send Message</button><h4>Sent: {messages.length}</h4>{messages.map(m=><div key={m.id} style={{padding:10,borderBottom:'1px solid #eee'}}><b>{m.title}</b> - {m.to} - {m.date}<br/>{m.body}</div>)}</div>)}
        {tab==='Reports' && (<div style={panel}><h3>📊 Reports</h3><select style={inp} value={reportClass} onChange={e=>setReportClass(e.target.value)}>{CLASSES.map(c=><option key={c}>{c}</option>)}</select><p><b>{reportClass}:</b> Students {students.filter(s=>s.class_id===reportClass).length} | Fees ${fees.filter(f=>f.class_id===reportClass).reduce((a,f)=>a+Number(f.amount||0),0)}</p>{students.filter(s=>s.class_id===reportClass).map(s=>{const sm=marks.filter(m=>m.student_number===s.student_number); const avg=sm.length?(sm.reduce((a,m)=>a+Number(m.mark),0)/sm.length).toFixed(1):'No marks'; return <div key={s.student_number} style={row}><span><b>{s.name}</b> ({s.student_number})</span><span>Avg: {avg} | Fees: ${fees.filter(f=>f.student_number===s.student_number).reduce((a,f)=>a+Number(f.amount||0),0)}</span></div>})}<button style={btn} onClick={()=>window.print()}>🖨️ Print Report</button></div>)}
        {tab==='ID Card' && (<div style={panel}><h3>🪪 ID Card</h3><select style={inp} value={idStudent} onChange={e=>setIdStudent(e.target.value)}><option value="">-- Choose Student --</option>{students.map(s=><option key={s.student_number} value={s.student_number}>{s.name} ({s.student_number})</option>)}</select>{(()=>{const st=students.find(s=>s.student_number===idStudent); if(!st) return <p>Choose a student.</p>; return <div style={{border:'3px solid #2563EB',borderRadius:18,padding:18,maxWidth:340,textAlign:'center',margin:'0 auto',background:'linear-gradient(180deg,#EFF6FF,white)'}}><div style={{fontSize:34}}>🎓</div><b>OFSMS SCHOOL</b><div style={{fontSize:52}}>👤</div><h3 style={{margin:5}}>{st.name}</h3><p><b>ID:</b> {st.student_number} | <b>Class:</b> {st.class_id}</p><div style={{background:'#E2E8F0',padding:12,borderRadius:10}}><b>QR:</b><br/><span style={{fontSize:22,fontFamily:'monospace'}}>{st.student_number}</span></div><button style={{...btn,marginTop:12}} onClick={()=>window.print()}>🖨️ Print ID Card</button></div>;})()}</div>)}
        {tab==='Audit Log' && (<div style={panel}><h3>📜 Audit Log</h3>{audit.map((a,i)=><div key={i} style={{padding:8,borderBottom:'1px solid #eee',fontSize:13}}><b>{a.action}</b> - {a.details} - <small>{a.created_at?new Date(a.created_at).toLocaleString():''}</small></div>)}</div>)}
        {tab==='Settings' && (<div style={panel}><h3>⚙️ Settings</h3><label>Fee Per Term ($)</label><input style={inp} type="number" value={feeSetting} onChange={e=>setFeeSetting(Number(e.target.value))}/><p>Offline PIN: <b>2026</b></p><p>Admin Email: {email}</p><p>Classes: F1A-F6D (24 classes)</p><p>Logo: Put logo.png in public folder</p></div>)}
      </div>
      <div style={{position:'fixed',left:8,right:8,bottom:8,background:'#0F2A4D',borderRadius:18,display:'flex',justifyContent:'space-around',padding:'9px 4px',boxShadow:'0 10px 30px rgba(0,0,0,.3)',zIndex:50}}>
        {['Dashboard','Students','Attendance','Fees','Reports'].map(t=>(<button key={t} onClick={()=>goTab(t)} style={{background:tab===t?'white':'transparent',color:tab===t?'#0F2A4D':'white',border:'none',borderRadius:12,padding:'7px 9px',fontSize:11,fontWeight:'bold',cursor:'pointer'}}>{ICONS[t]}<br/>{t}</button>))}
      </div>
    </div>
  );
}
function Card({title,val,sub,color}){ return <div style={{background:'white',padding:18,borderRadius:16,borderTop:`6px solid ${color}`,boxShadow:'0 4px 18px rgba(0,0,0,.06)'}}><small style={{color:'#64748B',fontWeight:'bold'}}>{title}</small><h2 style={{margin:'6px 0',fontSize:30,color}}>{val}</h2><small>{sub}</small></div> }
const panel={background:'white',padding:18,borderRadius:16,marginBottom:14,boxShadow:'0 4px 18px rgba(0,0,0,.06)'};
const row={display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,padding:'10px 2px',borderBottom:'1px solid #EEF2F7'};
const inp={width:'100%',padding:13,margin:'6px 0',borderRadius:12,border:'1px solid #CBD5E1',boxSizing:'border-box',fontSize:15};
const btn={width:'100%',padding:13,background:'#0F2A4D',color:'white',border:'none',borderRadius:12,cursor:'pointer',fontWeight:'bold',fontSize:15};
const smBtn={padding:'8px 11px',borderRadius:9,border:'1px solid #ddd',cursor:'pointer',background:'white'};
const navBtn={width:40,height:40,borderRadius:12,border:'1px solid #CBD5E1',background:'white',fontSize:19,fontWeight:'bold',cursor:'pointer'};