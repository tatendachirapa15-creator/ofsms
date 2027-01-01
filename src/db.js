import Dexie from 'dexie';
import { createClient } from '@supabase/supabase-js';

// Connect to YOUR OFSMS project via .env
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
export const isSupabaseConfigured = !!SUPABASE_URL && !!SUPABASE_KEY;

export const db = new Dexie('OFSMS_DB');
db.version(1).stores({
  students: 'student_number, name, class_id, sync_status',
  teachers: '++id, name, class_id',
  attendance: '++id, student_number, date',
  marks: '++id, student_number, subject',
  fees: '++id, student_number, receipt',
  messages: '++id, title',
  audit_logs: '++id, created_at',
  sync_queue: '++id, table_name'
});

export async function addAudit(email, role, action, details){
  const rec = { user_email: email, user_role: role, action, details, created_at: new Date().toISOString() };
  await db.audit_logs.add(rec);
  if (navigator.onLine && isSupabaseConfigured) {
    try { await supabase.from('audit_logs').insert([{ user_email: email, user_role: role, action, details }]); } catch(e){}
  } else {
    await db.sync_queue.add({ table_name: 'audit_logs', data: rec });
  }
}

export async function saveToCloud(table, data){
  if (navigator.onLine && isSupabaseConfigured) {
    try {
      const { error } = await supabase.from(table).insert([data]);
      if (error) throw error;
      return 'synced';
    } catch(e) {
      await db.sync_queue.add({ table_name: table, data });
      return 'pending';
    }
  } else {
    await db.sync_queue.add({ table_name: table, data });
    return 'pending';
  }
}

export async function syncToCloud(){
  if (!navigator.onLine || !isSupabaseConfigured) return 0;
  const queue = await db.sync_queue.toArray();
  let done = 0;
  for (let q of queue) {
    try {
      if (q.table_name === 'students') await supabase.from('students').upsert([q.data]);
      else await supabase.from(q.table_name).insert([q.data]);
      await db.sync_queue.delete(q.id); done++;
    } catch(e){}
  }
  return done;
}
// For the big OFSMS App.jsx
export const syncToSupabase = syncToCloud;

export async function pullFromSupabase(){
  if (!navigator.onLine || !isSupabaseConfigured) return;
  try {
    const { data: s } = await supabase.from('students').select('*');
    if (s?.length) await db.students.bulkPut(s);
  } catch(e){}
}