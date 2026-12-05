"use client";

import { FormEvent, useEffect, useState } from "react";
import { upload as uploadBlob } from "@vercel/blob/client";
import { Radio, UploadCloud, PlayCircle, Copy, RefreshCw, CalendarPlus } from "lucide-react";
import PromotionInbox from "./PromotionInbox";
import AdminOperations from "./AdminOperations";

type LiveItem = { id:string; title:string; status:string; playback_id:string|null; mux_live_stream_id:string };
type MediaChoice = { id:string; title:string };
export default function AdminStudio() {
  const [title,setTitle]=useState("");
  const [description,setDescription]=useState("");
  const [stream,setStream]=useState<{streamKey:string;rtmpUrl:string}|null>(null);
  const [live,setLive]=useState<LiveItem[]>([]);
  const [file,setFile]=useState<File|null>(null);
  const [mediaTitle,setMediaTitle]=useState("");
  const [mediaType,setMediaType]=useState("movie");
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const [mediaChoices,setMediaChoices]=useState<MediaChoice[]>([]);
  const [program,setProgram]=useState({title:"",description:"",media_id:"",starts_at:"",ends_at:""});
  const refresh=async()=>{const r=await fetch("/api/admin/live",{cache:"no-store"});const d=await r.json();if(r.ok)setLive(d.items||[]);else setMessage(d.error||"Unable to load broadcasts");};
  const refreshMedia=async()=>{const r=await fetch("/api/media",{cache:"no-store"});const d=await r.json();if(r.ok)setMediaChoices(d.items||[]);};
  useEffect(()=>{void refresh();void refreshMedia();},[]);
  async function createLive(e:FormEvent){e.preventDefault();setBusy(true);setMessage("");try{const r=await fetch("/api/admin/live",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({title,description})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to create broadcast");setStream({streamKey:d.streamKey,rtmpUrl:d.rtmpUrl});setTitle("");setDescription("");await refresh();setMessage("Live channel created. Keep the stream key private.");}catch(err){setMessage(err instanceof Error?err.message:"Broadcast failed");}finally{setBusy(false);}}
  async function createProgram(e:FormEvent){e.preventDefault();setBusy(true);setMessage("");try{const r=await fetch("/api/admin/programs",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...program,starts_at:new Date(program.starts_at).toISOString(),ends_at:program.ends_at?new Date(program.ends_at).toISOString():null})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to schedule programme");setProgram({title:"",description:"",media_id:"",starts_at:"",ends_at:""});setMessage("Programme added to the published schedule.");}catch(err){setMessage(err instanceof Error?err.message:"Unable to schedule programme");}finally{setBusy(false);}}
  async function upload(e:FormEvent){e.preventDefault();if(!file||!mediaTitle.trim())return;setBusy(true);setMessage("Creating media draft…");try{
    const init=await fetch("/api/admin/uploads/init",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({title:mediaTitle,fileName:file.name,contentType:file.type||"application/octet-stream",size:file.size,media_type:mediaType})});
    const draft=await init.json();if(!init.ok)throw new Error(draft.error||"Unable to prepare upload");
    setMessage("Uploading directly to secure media storage…");
    await uploadBlob(file.name,file,{access:"public",handleUploadUrl:"/api/admin/uploads",clientPayload:JSON.stringify({mediaId:draft.item.id}),contentType:file.type||"application/octet-stream",multipart:file.size>100*1024*1024,onUploadProgress:(p)=>setMessage("Uploading video… "+Math.round(p.percentage)+"%")});
    const publish=await fetch("/api/admin/uploads",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({media_id:draft.item.id,action:"publish"})});
    const result=await publish.json();if(!publish.ok)throw new Error(result.error||"Upload complete but publishing is still processing. Refresh and retry shortly.");
    setMessage("Video uploaded and published successfully.");setFile(null);setMediaTitle("");await refreshMedia();
  }catch(err){setMessage(err instanceof Error?err.message:"Upload failed");}finally{setBusy(false);}}
  return <div className="studio-section">
    <div className="section-head"><div><div className="eyebrow">ADMIN CONTROL ROOM</div><h2>Broadcast Studio</h2></div><button className="secondary" onClick={()=>void refresh()}><RefreshCw size={15}/> Refresh</button></div>
    <div className="notice"><Radio size={17}/> Only the administrator can create live broadcasts and publish media. Never share the stream key with viewers.</div>
    <form className="promotion-form" onSubmit={createLive}>
      <h3>Start a live channel</h3><label>Broadcast title<input required value={title} onChange={e=>setTitle(e.target.value)} placeholder="Zembora Live News"/></label>
      <label>Description<textarea rows={3} value={description} onChange={e=>setDescription(e.target.value)} placeholder="What is this broadcast about?"/></label>
      <button className="primary" disabled={busy} type="submit"><PlayCircle size={16}/> Create live broadcast</button>
    </form>
    {stream&&<div className="notice"><div><b>RTMP ingest URL</b><p>{stream.rtmpUrl}</p><b>Private stream key</b><p>{stream.streamKey}</p><button className="secondary" type="button" onClick={()=>void navigator.clipboard.writeText(stream.rtmpUrl+"\n"+stream.streamKey)}><Copy size={15}/> Copy ingest details</button></div></div>}
    <form className="promotion-form" onSubmit={createProgram}>
      <h3>Schedule a programme</h3><label>Programme title<input required value={program.title} onChange={e=>setProgram({...program,title:e.target.value})} placeholder="Zembora News"/></label>
      <label>Description<textarea rows={2} value={program.description} onChange={e=>setProgram({...program,description:e.target.value})}/></label>
      <label>Published video (optional)<select value={program.media_id} onChange={e=>setProgram({...program,media_id:e.target.value})}><option value="">No linked video</option>{mediaChoices.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
      <label>Start time<input required type="datetime-local" value={program.starts_at} onChange={e=>setProgram({...program,starts_at:e.target.value})}/></label>
      <label>End time (optional)<input type="datetime-local" value={program.ends_at} onChange={e=>setProgram({...program,ends_at:e.target.value})}/></label>
      <button className="primary" disabled={busy||!program.title.trim()||!program.starts_at} type="submit"><CalendarPlus size={16}/> Publish programme</button>
    </form>
    <form className="promotion-form" onSubmit={upload}>
      <h3>Upload and publish a video</h3><label>Video title<input required value={mediaTitle} onChange={e=>setMediaTitle(e.target.value)} placeholder="Programme title"/></label>
      <label>Content type<select value={mediaType} onChange={e=>setMediaType(e.target.value)}><option value="movie">Movie</option><option value="episode">Episode</option><option value="music">Music</option><option value="clip">Clip</option><option value="recording">Recording</option><option value="other">Other</option></select></label>
      <label>Select video file<input required type="file" accept="video/*,audio/*" onChange={e=>setFile(e.target.files?.[0]||null)}/></label>
      {file&&<p className="feed-note">{file.name} · {(file.size/1024/1024).toFixed(1)} MB</p>}
      <button className="primary" disabled={busy||!file||!mediaTitle.trim()} type="submit"><UploadCloud size={16}/> {busy?"Processing…":"Upload and publish"}</button>
    </form>
    {message&&<p className="feed-note">{message}</p>}
    <div className="studio-section"><div className="section-head"><div><div className="eyebrow">LIVE CHANNELS</div><h2>Broadcast history</h2></div></div>
      {live.length?live.map(item=><div className="media-row" key={item.id}><Radio/><div className="media-name"><b>{item.title}</b><small>{item.status.toUpperCase()} · {item.mux_live_stream_id}</small></div><span>{item.playback_id?"Playback ready":"Awaiting signal"}</span></div>):<div className="empty-library"><Radio/><div><b>No broadcasts created</b><p>Create a live channel above once Mux credentials are configured.</p></div></div>}
    </div>
    <PromotionInbox />
    <AdminOperations />
  </div>;
}