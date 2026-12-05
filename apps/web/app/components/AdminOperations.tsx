"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, Users, MessageSquare, FileClock, HardDrive, CalendarDays, RefreshCw, ShieldBan, ShieldCheck, Eye, EyeOff, Archive } from "lucide-react";

type UserRow = { clerk_user_id:string; email:string|null; display_name:string|null; role:string; status:string; created_at:string };
type CommentRow = { id:string; body:string; user_id:string; created_at:string; moderation_status:string; media_title:string|null };
type AuditRow = { id:string; actor_user_id:string; action:string; target_type:string; target_id:string|null; created_at:string };
type MediaRow = { id:string; title:string; media_type:string; status:string; storage_provider:string|null; storage_url:string|null; file_size_bytes:number|null; created_at:string };
type ProgramRow = { id:string; title:string; starts_at:string; status:string };
type Metrics = Record<string,number>;
const pretty=(n:number)=>new Intl.NumberFormat().format(Number(n||0));
const bytes=(n:number|null)=>!n?"—":n>=1024**3?(n/1024**3).toFixed(2)+" GB":(n/1024**2).toFixed(1)+" MB";

export default function AdminOperations(){
  const [metrics,setMetrics]=useState<Metrics>({});
  const [users,setUsers]=useState<UserRow[]>([]);
  const [comments,setComments]=useState<CommentRow[]>([]);
  const [audit,setAudit]=useState<AuditRow[]>([]);
  const [media,setMedia]=useState<MediaRow[]>([]);
  const [programs,setPrograms]=useState<ProgramRow[]>([]);
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState<string|null>(null);
  const refresh=useCallback(async()=>{
    setMessage("");
    const endpoints=["/api/admin/analytics","/api/admin/users","/api/admin/comments","/api/admin/audit","/api/admin/storage","/api/admin/programs"];
    try{
      const responses=await Promise.all(endpoints.map(url=>fetch(url,{cache:"no-store"})));
      const payloads=await Promise.all(responses.map(r=>r.json()));
      const failed=responses.findIndex(r=>!r.ok);
      if(failed>=0) throw new Error(payloads[failed]?.error||"Unable to load administrator data");
      setMetrics(payloads[0].metrics||{});setUsers(payloads[1].items||[]);setComments(payloads[2].items||[]);setAudit(payloads[3].items||[]);setMedia(payloads[4].items||[]);setPrograms(payloads[5].items||[]);
    }catch(e){setMessage(e instanceof Error?e.message:"Unable to load admin workspace");}
  },[]);
  useEffect(()=>{void refresh();},[refresh]);
  async function updateUser(user_id:string,status:string){
    setBusy(user_id);setMessage("");
    try{const r=await fetch("/api/admin/users",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({user_id,status})});const d=await r.json();if(!r.ok)throw new Error(d.error||"User update failed");await refresh();}
    catch(e){setMessage(e instanceof Error?e.message:"User update failed");}finally{setBusy(null);}
  }
  async function moderate(id:string,status:string){
    setBusy(id);setMessage("");
    try{const r=await fetch("/api/admin/comments",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,status})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Moderation failed");await refresh();}
    catch(e){setMessage(e instanceof Error?e.message:"Moderation failed");}finally{setBusy(null);}
  }
  async function archive(id:string){
    setBusy(id);setMessage("");
    try{const r=await fetch("/api/admin/uploads",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({media_id:id,action:"archive"})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to archive media");await refresh();}
    catch(e){setMessage(e instanceof Error?e.message:"Unable to archive media");}finally{setBusy(null);}
  }
  async function cancelProgram(id:string){
    setBusy(id);setMessage("");
    try{const r=await fetch("/api/admin/programs",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,status:"cancelled"})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to cancel programme");await refresh();}
    catch(e){setMessage(e instanceof Error?e.message:"Unable to cancel programme");}finally{setBusy(null);}
  }
  const stats=[["Registered viewers",metrics.users_total],["Published videos",metrics.media_published],["Live channels",metrics.live_now],["Published programmes",metrics.programs_published],["Comments",metrics.comments_total],["Likes",metrics.likes_total],["Pending promotions",metrics.promotions_pending],["Hidden comments",metrics.comments_hidden]];
  return <section className="studio-section">
    <div className="section-head"><div><div className="eyebrow">PLATFORM OPERATIONS</div><h2>Administration & reports</h2></div><button className="secondary" onClick={()=>void refresh()}><RefreshCw size={15}/> Refresh all</button></div>
    {message&&<div className="notice">{message}</div>}
    <div className="volume-grid">{stats.map(([label,value])=><article className="volume-card" key={String(label)}><div className="eyebrow">{label}</div><h2>{pretty(Number(value||0))}</h2></article>)}</div>
    <div className="studio-section">
      <div className="section-head"><div><div className="eyebrow">ACCOUNT CONTROL</div><h2><Users size={18}/> Viewer accounts</h2></div><span className="count">{users.length} accounts</span></div>
      {!users.length?<p className="feed-note">Accounts appear here after they sign in to Zembora.</p>:users.map(u=><article className="media-row" key={u.clerk_user_id}><Users/><div className="media-name"><b>{u.display_name||u.email||u.clerk_user_id}</b><small>{u.email||u.clerk_user_id} · {u.role.toUpperCase()} · {new Date(u.created_at).toLocaleDateString()}</small></div><span>{u.status.toUpperCase()}</span>{u.role!=="admin"&&<button className="secondary" disabled={busy===u.clerk_user_id} onClick={()=>void updateUser(u.clerk_user_id,u.status==="active"?"suspended":"active")}>{u.status==="active"?<><ShieldBan size={14}/> Suspend</>:<><ShieldCheck size={14}/> Reactivate</>}</button>}</article>)}
    </div>
    <div className="studio-section">
      <div className="section-head"><div><div className="eyebrow">COMMUNITY SAFETY</div><h2><MessageSquare size={18}/> Comment moderation</h2></div><span className="count">{comments.length} comments</span></div>
      {!comments.length?<p className="feed-note">No viewer comments yet.</p>:comments.map(c=><article className="volume-card" key={c.id}><div className="volume-top"><b>{c.media_title||"Live broadcast comment"}</b><span className="count">{c.moderation_status.toUpperCase()}</span></div><p>{c.body}</p><small>{c.user_id} · {new Date(c.created_at).toLocaleString()}</small><div className="studio-toolbar"><button className="secondary" disabled={busy===c.id||c.moderation_status==="hidden"} onClick={()=>void moderate(c.id,"hidden")}><EyeOff size={14}/> Hide</button><button className="secondary" disabled={busy===c.id||c.moderation_status==="visible"} onClick={()=>void moderate(c.id,"visible")}><Eye size={14}/> Restore</button></div></article>)}
    </div>
    <div className="studio-section">
      <div className="section-head"><div><div className="eyebrow">MEDIA STORAGE</div><h2><HardDrive size={18}/> Media storage manager</h2></div><span className="count">{media.length} records</span></div>
      {!media.length?<p className="feed-note">No media stored yet.</p>:media.map(m=><article className="media-row" key={m.id}><HardDrive/><div className="media-name"><b>{m.title}</b><small>{m.media_type.toUpperCase()} · {m.storage_provider||"not uploaded"} · {bytes(m.file_size_bytes)}</small></div><span>{m.status.toUpperCase()}</span>{m.status==="published"&&<button className="secondary" disabled={busy===m.id} onClick={()=>void archive(m.id)}><Archive size={14}/> Archive</button>}{m.storage_url&&<a href={m.storage_url} target="_blank" rel="noreferrer">Open</a>}</article>)}
    </div>
    <div className="studio-section">
      <div className="section-head"><div><div className="eyebrow">PROGRAMMING</div><h2><CalendarDays size={18}/> Programme schedule manager</h2></div><span className="count">{programs.length} programmes</span></div>
      {!programs.length?<p className="feed-note">No programmes scheduled yet.</p>:programs.map(p=><article className="media-row" key={p.id}><CalendarDays/><div className="media-name"><b>{p.title}</b><small>{new Date(p.starts_at).toLocaleString()}</small></div><span>{p.status.toUpperCase()}</span>{p.status==="published"&&<button className="secondary" disabled={busy===p.id} onClick={()=>void cancelProgram(p.id)}>Cancel</button>}</article>)}
    </div>
    <div className="studio-section">
      <div className="section-head"><div><div className="eyebrow">SECURITY & TRACEABILITY</div><h2><FileClock size={18}/> Audit log</h2></div><span className="count">{audit.length} events</span></div>
      {!audit.length?<p className="feed-note">Administrative actions will be recorded here.</p>:audit.map(a=><article className="media-row" key={a.id}><Activity/><div className="media-name"><b>{a.action}</b><small>{a.actor_user_id} · {a.target_type} {a.target_id||""}</small></div><span>{new Date(a.created_at).toLocaleString()}</span></article>)}
    </div>
  </section>;
}