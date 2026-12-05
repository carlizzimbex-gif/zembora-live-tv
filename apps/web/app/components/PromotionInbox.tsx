"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, ExternalLink, RefreshCw, X } from "lucide-react";

type RequestItem = { id:string; contact_name:string; contact_email:string|null; contact_phone:string|null; promotion_type:string; description:string; content_url:string|null; status:string; created_at:string };

export default function PromotionInbox() {
  const [items,setItems]=useState<RequestItem[]>([]);
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState<string|null>(null);
  const refresh=useCallback(async()=>{
    try { const r=await fetch("/api/admin/promotions",{cache:"no-store"}); const d=await r.json(); if(!r.ok) throw new Error(d.error||"Unable to load requests"); setItems(d.items||[]); }
    catch(e){setMessage(e instanceof Error?e.message:"Unable to load requests");}
  },[]);
  useEffect(()=>{void refresh();},[refresh]);
  async function update(id:string,status:"reviewing"|"approved"|"rejected") {
    setBusy(id);setMessage("");
    try { const r=await fetch("/api/admin/promotions",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,status})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to update request");setItems(current=>current.map(item=>item.id===id?{...item,status}:item)); }
    catch(e){setMessage(e instanceof Error?e.message:"Unable to update request");}
    finally{setBusy(null);}
  }
  return <div className="studio-section">
    <div className="section-head"><div><div className="eyebrow">CREATOR & BUSINESS SUBMISSIONS</div><h2>Promotion requests</h2></div><button className="secondary" onClick={()=>void refresh()}><RefreshCw size={15}/> Refresh</button></div>
    {message&&<p className="feed-note">{message}</p>}
    {!items.length?<div className="empty-library"><div><b>No promotion requests</b><p>New submissions from viewers will appear here.</p></div></div>:items.map(item=><article className="volume-card" key={item.id}>
      <div className="volume-top"><b>{item.contact_name} · {item.promotion_type}</b><span className="count">{item.status.toUpperCase()}</span></div>
      <p>{item.description}</p><small>{item.contact_email||"No email"} {item.contact_phone? " · "+item.contact_phone:""} · {new Date(item.created_at).toLocaleString()}</small>
      {item.content_url&&<p><a href={item.content_url} target="_blank" rel="noreferrer"><ExternalLink size={14}/> Open submitted content</a></p>}
      <div className="studio-toolbar"><button className="secondary" disabled={busy===item.id||item.status==="reviewing"} onClick={()=>void update(item.id,"reviewing")}><RefreshCw size={14}/> Reviewing</button><button className="primary" disabled={busy===item.id||item.status==="approved"} onClick={()=>void update(item.id,"approved")}><Check size={14}/> Approve</button><button className="secondary" disabled={busy===item.id||item.status==="rejected"} onClick={()=>void update(item.id,"rejected")}><X size={14}/> Reject</button></div>
    </article>)}
  </div>;
}
