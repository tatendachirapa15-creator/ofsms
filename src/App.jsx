import { useState, useEffect } from 'react'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)

function grade(m){ if(m>=80) return 'A'; if(m>=70) return 'B'; if(m>=60) return 'C'; if(m>=50) return 'D'; if(m>=40) return 'E'; return 'U' }

export default function App(){
  const [user,setUser]=useState(null)
  const [profile,setProfile]=useState(null)
  const [page,setPage]=useState('dashboard')
  const [students,setStudents]=useState([])
  const [assignments,setAssignments]=useState([])
  const [marks,setMarks]=useState([])
  const [attendance,setAttendance]=useState([])
  const [fees,setFees]=useState([])
  const [announcements,setAnnouncements]=useState([])
  const [loading,setLoading]=useState(true)

  // FORM STATES - ALL FIELDS
  const [sForm,setSForm]=useState({admission_no:'',first_name:'',last_name:'',class:'Form 1',stream:'',gender:'Male',dob:'',address:'',village:'',district:'',parent_name:'',parent_phone:'',parent_email:'',emergency_name:'',emergency_phone:'',medical_notes:'',allergies:'',blood_group:'',previous_school:''})
  const [aForm,setAForm]=useState({title:'',subject:'Maths',class:'Form 1',description:'',instructions:'',due_date:'',total_marks:100})
  const [mForm,setMForm]=useState({student_id:'',subject:'Maths',exam_name:'Mid-Term',exam_type:'Test',term:'Term 1',year:2027,marks:'',release_date:'',remarks:''})
  const [fForm,setFForm]=useState({student_id:'',term:'Term 1',year:2027,amount_due:'',amount_paid:''})
  const [qrInput,setQrInput]=useState('')
  const [msg,setMsg]=useState('')

  useEffect(()=>{ supabase.auth.getSession().then(({data})=>{ setUser(data.session?.user||null); setLoading(false) }); supabase.auth.onAuthStateChange((_,s)=>setUser(s?.user||null)) },[])
  useEffect(()=>{ if(user) loadAll() },[user])

  async function loadAll(){
    const {data:prof}=await supabase.from('profiles').select('*').eq('id',user.id).single(); setProfile(prof)
    const {data:st}=await supabase.from('students').select('*').order('created_at',{ascending:false}); setStudents(st||[])
    const {data:as}=await supabase.from('assignments').select('*').order('created_at',{ascending:false}); setAssignments(as||[])
    const {data:mk}=await supabase.from('marks').select('*').order('created_at',{ascending:false}); setMarks(mk||[])
    const {data:at}=await supabase.from('attendance').select('*').eq('date',new Date().toISOString().slice(0,10)); setAttendance(at||[])
    const {data:fe}=await supabase.from('fees').select('*').order('created_at',{ascending:false}); setFees(fe||[])
    const {data:an}=await supabase.from('announcements').select('*').order('created_at',{ascending:false}); setAnnouncements(an||[])
  }

  // ADD STUDENT - NO DUPLICATION + AUTO QR + AUTO ID CARD
  async function addStudent(e){ e.preventDefault(); setMsg('')
    const full_name = `${sForm.first_name} ${sForm.last_name}`.trim()
    const qr_code = `OFSMS-${sForm.admission_no}-${Date.now().toString().slice(-4)}`
    const {error}=await supabase.from('students').insert([{...sForm, full_name, qr_code}])
    if(error){ setMsg('❌ '+error.message); if(error.message.includes('duplicate')) setMsg('⚠️ This student already exists! Admission No / Email / QR duplicate.') }
    else{ setMsg('✅ Student added! ID Card + QR generated.'); setSForm({admission_no:'',first_name:'',last_name:'',class:'Form 1',stream:'',gender:'Male',dob:'',address:'',village:'',district:'',parent_name:'',parent_phone:'',parent_email:'',emergency_name:'',emergency_phone:'',medical_notes:'',allergies:'',blood_group:'',previous_school:''}); loadAll() }
  }

  async function addAssignment(e){ e.preventDefault(); const {error}=await supabase.from('assignments').insert([{...aForm, teacher_id:user.id}]); setMsg(error?'❌ '+error.message:'✅ Assignment added for all students in '+aForm.class); if(!error) loadAll() }
  async function addMark(e){ e.preventDefault(); const m=Number(mForm.marks); const {error}=await supabase.from('marks').insert([{...mForm, marks:m, grade:grade(m), teacher_id:user.id}]); setMsg(error?'❌ '+error.message:'✅ Mark saved! Grade: '+grade(m)); if(!error) loadAll() }
  async function addFee(e){ e.preventDefault(); const {error}=await supabase.from('fees').insert([{...fForm, amount_due:Number(fForm.amount_due), amount_paid:Number(fForm.amount_paid)}]); setMsg(error?'❌ '+error.message:'✅ Fee record saved!'); if(!error) loadAll() }

  // QR ATTENDANCE - SCAN ID CARD - NO DUPLICATE
  async function markAttendance(e){ e.preventDefault(); const stu=students.find(s=>s.qr_code===qrInput.trim() || s.admission_no===qrInput.trim()); if(!stu){ setMsg('❌ Student not found. Scan QR or type Admission No.'); return }
    const {error}=await supabase.from('attendance').insert([{student_id:stu.id, status:'Present', scanned_by:user.id, method:'QR', time_in:new Date().toTimeString().slice(0,8)}])
    if(error) setMsg('⚠️ Already marked Present today for '+stu.full_name)
    else{ setMsg('✅ '+stu.full_name+' marked Present at '+new Date().toLocaleTimeString()); setQrInput(''); loadAll() }
  }

  async function login(e){ e.preventDefault(); const fd=new FormData(e.target); const {error}=await supabase.auth.signInWithPassword({email:fd.get('email'),password:fd.get('password')}); if(error) setMsg('❌ '+error.message) }

  if(loading) return <div style={{padding:40}}>Loading...</div>
  if(!user) return <div style={{maxWidth:400,margin:'60px auto',padding:24,background:'#fff',borderRadius:16,boxShadow:'0 10px 30px rgba(0,0,0,.1)'}}><h1>🎓 OFSMS Login</h1><p>Admin / Teacher / Student / Parent</p><form onSubmit={login}><input name="email" placeholder="Email" required style={{width:'100%',padding:12,margin:'8px 0',borderRadius:8,border:'1px solid #ddd'}}/><input name="password" type="password" placeholder="Password" required style={{width:'100%',padding:12,margin:'8px 0',borderRadius:8,border:'1px solid #ddd'}}/><button style={{width:'100%',padding:12,background:'#2563eb',color:'#fff',border:'none',borderRadius:8}}>Login</button></form>{msg&&<p>{msg}</p>}<p style={{fontSize:12,color:'#666'}}>First time? Create user in Supabase → Auth → Add User, then add profile row with role.</p></div>

  // ROLE FILTERING - PARENT SEES ONLY OWN CHILDREN
  const myChildren = profile?.role==='parent' ? students.filter(s=>s.parent_id===user.id || s.parent_email===profile.email) : students
  const myMarks = profile?.role==='parent' ? marks.filter(m=>myChildren.some(c=>c.id===m.student_id)) : profile?.role==='student' ? marks.filter(m=>{ const me=students.find(s=>s.id===profile.student_id); return me && m.student_id===me.id }) : marks
  const myFees = profile?.role==='parent' ? fees.filter(f=>myChildren.some(c=>c.id===f.student_id)) : fees

  const nav = profile?.role==='parent' ? ['dashboard','my-children','results','fees','assignments','timetable','announcements'] : profile?.role==='student' ? ['dashboard','results','assignments','timetable','announcements'] : ['dashboard','students','teachers','parents','assignments','marks','attendance','fees','timetable','id-cards','announcements']

  return <div style={{display:'flex',minHeight:'100vh',background:'#f1f5f9',fontFamily:'sans-serif'}}>
    <div style={{width:220,background:'#1e293b',color:'#fff',padding:20}}><h2>🎓 OFSMS</h2><p style={{fontSize:12,opacity:.7}}>{profile?.full_name||user.email}<br/>Role: <b>{profile?.role||'...'}</b></p>{nav.map(n=><button key={n} onClick={()=>setPage(n)} style={{display:'block',width:'100%',textAlign:'left',padding:10,margin:'4px 0',borderRadius:8,border:'none',background:page===n?'#2563eb':'transparent',color:'#fff',textTransform:'capitalize'}}>{n.replace('-',' ')}</button>)}<button onClick={()=>supabase.auth.signOut()} style={{marginTop:20,padding:10,width:'100%',borderRadius:8}}>Logout</button></div>
    <div style={{flex:1,padding:24,overflowY:'auto'}}>
      {msg&&<div style={{background:'#fff',padding:12,borderRadius:8,marginBottom:12}}>{msg}</div>}
      {page==='dashboard'&&<div><h1>Dashboard — {profile?.role}</h1><div style={{display:'flex',gap:12,flexWrap:'wrap'}}>{[{l:'Students',v:myChildren.length},{l:'Assignments',v:assignments.length},{l:'Today Attendance',v:attendance.length},{l:'Results',v:myMarks.length}].map(c=><div key={c.l} style={{background:'#fff',padding:20,borderRadius:12,minWidth:140}}><h3>{c.v}</h3><p>{c.l}</p></div>)}</div><h3 style={{marginTop:20}}>📢 Announcements</h3>{announcements.map(a=><div key={a.id} style={{background:'#fff',padding:12,borderRadius:8,margin:'6px 0'}}><b>{a.title}</b><p>{a.message}</p></div>)}</div>}

      {(page==='students'||page==='my-children')&&<div><h1>{page==='my-children'?'My Children':'Students — Add New (All Fields)'}</h1>
      {(profile?.role==='admin'||profile?.role==='teacher')&&<form onSubmit={addStudent} style={{background:'#fff',padding:16,borderRadius:12,display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
        {Object.keys(sForm).map(k=><input key={k} placeholder={k.replace('_',' ').toUpperCase()} value={sForm[k]} onChange={e=>setSForm({...sForm,[k]:e.target.value})} style={{padding:10,borderRadius:8,border:'1px solid #ddd'}} />)}
        <button style={{gridColumn:'span 2',padding:12,background:'#16a34a',color:'#fff',border:'none',borderRadius:8}}>➕ Add Student + Auto Generate ID Card + QR</button></form>}
      <div style={{marginTop:16}}>{myChildren.map(s=><div key={s.id} style={{background:'#fff',padding:12,borderRadius:8,margin:'6px 0',display:'flex',justifyContent:'space-between'}}><div><b>{s.full_name}</b> — {s.admission_no} — {s.class} {s.stream}<br/><small>Parent: {s.parent_name} {s.parent_phone} | QR: {s.qr_code} | DOB: {s.dob} | Address: {s.address} | Medical: {s.medical_notes}</small></div><span>{s.status}</span></div>)}</div></div>}

      {page==='assignments'&&<div><h1>Assignments</h1>{(profile?.role==='teacher'||profile?.role==='admin')&&<form onSubmit={addAssignment} style={{background:'#fff',padding:16,borderRadius:12,display:'grid',gap:10}}><input placeholder="Title" value={aForm.title} onChange={e=>setAForm({...aForm,title:e.target.value})} required style={{padding:10,borderRadius:8,border:'1px solid #ddd'}}/><input placeholder="Subject" value={aForm.subject} onChange={e=>setAForm({...aForm,subject:e.target.value})} style={{padding:10,borderRadius:8,border:'1px solid #ddd'}}/><input placeholder="Class" value={aForm.class} onChange={e=>setAForm({...aForm,class:e.target.value})} style={{padding:10,borderRadius:8,border:'1px solid #ddd'}}/><textarea placeholder="Description + Instructions" value={aForm.description} onChange={e=>setAForm({...aForm,description:e.target.value})} style={{padding:10,borderRadius:8,border:'1px solid #ddd'}}/><input type="date" value={aForm.due_date} onChange={e=>setAForm({...aForm,due_date:e.target.value})} required style={{padding:10,borderRadius:8,border:'1px solid #ddd'}}/><button style={{padding:12,background:'#2563eb',color:'#fff',border:'none',borderRadius:8}}>Add Assignment</button></form>}{assignments.map(a=><div key={a.id} style={{background:'#fff',padding:12,borderRadius:8,margin:'6px 0'}}><b>{a.title}</b> — {a.subject} — {a.class} — Due: {a.due_date}<p>{a.description}</p></div>)}</div>}

      {page==='marks'&&<div><h1>Enter Marks — Auto Grade</h1><form onSubmit={addMark} style={{background:'#fff',padding:16,borderRadius:12,display:'grid',gap:10}}><select value={mForm.student_id} onChange={e=>setMForm({...mForm,student_id:e.target.value})} required style={{padding:10}}><option value="">Select Student</option>{students.map(s=><option key={s.id} value={s.id}>{s.full_name} — {s.admission_no}</option>)}</select><input placeholder="Subject" value={mForm.subject} onChange={e=>setMForm({...mForm,subject:e.target.value})} style={{padding:10,borderRadius:8,border:'1px solid #ddd'}}/><input placeholder="Exam Name e.g Mid-Term" value={mForm.exam_name} onChange={e=>setMForm({...mForm,exam_name:e.target.value})} style={{padding:10,borderRadius:8,border:'1px solid #ddd'}}/><input placeholder="Term" value={mForm.term} onChange={e=>setMForm({...mForm,term:e.target.value})} style={{padding:10,borderRadius:8,border:'1px solid #ddd'}}/><input type="number" placeholder="Marks /100" value={mForm.marks} onChange={e=>setMForm({...mForm,marks:e.target.value})} required style={{padding:10,borderRadius:8,border:'1px solid #ddd'}}/><label>Release Date (students see after this)<input type="date" value={mForm.release_date} onChange={e=>setMForm({...mForm,release_date:e.target.value})} required style={{padding:10,display:'block',width:'100%'}}/></label><button style={{padding:12,background:'#16a34a',color:'#fff',border:'none',borderRadius:8}}>Save Mark</button></form></div>}

      {page==='results'&&<div><h1>{profile?.role==='parent'?'My Children Results':'My Results'}</h1>{myMarks.length===0?<p>No results released yet. Check after Release Date.</p>:myMarks.map(m=>{const st=students.find(s=>s.id===m.student_id); return <div key={m.id} style={{background:'#fff',padding:12,borderRadius:8,margin:'6px 0'}}><b>{st?.full_name}</b> — {m.subject} — {m.exam_name} — <b>{m.marks}/100 — Grade {m.grade}</b> — Released: {m.release_date}</div>})}</div>}

      {page==='attendance'&&<div><h1>QR Attendance — Scan ID Card</h1><form onSubmit={markAttendance} style={{background:'#fff',padding:16,borderRadius:12}}><p>Scan QR with camera OR type Admission No / QR code:</p><input autoFocus placeholder="Scan QR / Admission No here" value={qrInput} onChange={e=>setQrInput(e.target.value)} style={{padding:14,width:'100%',borderRadius:8,border:'2px solid #2563eb',fontSize:18}}/><button style={{marginTop:10,padding:12,background:'#16a34a',color:'#fff',border:'none',borderRadius:8,width:'100%'}}>✅ Mark Present</button></form><p>Today Present: {attendance.length}</p>{attendance.map(a=>{const st=students.find(s=>s.id===a.student_id); return <div key={a.id} style={{background:'#fff',padding:10,borderRadius:8,margin:'4px 0'}}>✅ {st?.full_name} — {a.time_in}</div>})}</div>}

      {page==='fees'&&<div><h1>Fees</h1>{(profile?.role==='admin')&&<form onSubmit={addFee} style={{background:'#fff',padding:16,borderRadius:12,display:'grid',gap:10}}><select value={fForm.student_id} onChange={e=>setFForm({...fForm,student_id:e.target.value})} required style={{padding:10}}><option value="">Select Student</option>{students.map(s=><option key={s.id} value={s.id}>{s.full_name}</option>)}</select><input placeholder="Amount Due" type="number" value={fForm.amount_due} onChange={e=>setFForm({...fForm,amount_due:e.target.value})} style={{padding:10,borderRadius:8,border:'1px solid #ddd'}}/><input placeholder="Amount Paid" type="number" value={fForm.amount_paid} onChange={e=>setFForm({...fForm,amount_paid:e.target.value})} style={{padding:10,borderRadius:8,border:'1px solid #ddd'}}/><button style={{padding:12,background:'#2563eb',color:'#fff',border:'none',borderRadius:8}}>Save Fee</button></form>}{myFees.map(f=>{const st=students.find(s=>s.id===f.student_id); return <div key={f.id} style={{background:'#fff',padding:12,borderRadius:8,margin:'6px 0'}}><b>{st?.full_name}</b> — {f.term} — Due: ${f.amount_due} Paid: ${f.amount_paid} <b>Balance: ${f.balance}</b></div>})}</div>}

      {page==='id-cards'&&<div><h1>ID Cards — Auto Generated</h1><div style={{display:'flex',gap:12,flexWrap:'wrap'}}>{students.map(s=><div key={s.id} style={{background:'#fff',width:260,padding:16,borderRadius:12,border:'2px solid #2563eb',textAlign:'center'}}><h3>🎓 OFSMS</h3><p><b>{s.full_name}</b><br/>{s.admission_no} — {s.class}<br/>Parent: {s.parent_name}</p><div style={{background:'#111',color:'#fff',padding:10,fontSize:11,borderRadius:6}}>QR: {s.qr_code}<br/>SCAN FOR ATTENDANCE</div><button onClick={()=>window.print()} style={{marginTop:10,padding:8}}>🖨️ Print</button></div>)}</div></div>}

      {page==='announcements'&&<div><h1>Announcements</h1>{announcements.map(a=><div key={a.id} style={{background:'#fff',padding:12,borderRadius:8,margin:'6px 0'}}><b>{a.title}</b><p>{a.message}</p></div>)}</div>}
    </div>
  </div>
}