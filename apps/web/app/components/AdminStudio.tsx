"use client";

import { FormEvent, useEffect, useState } from "react";
import { Radio, UploadCloud, PlayCircle, Copy, RefreshCw } from "lucide-react";
import PromotionInbox from "./PromotionInbox";

type LiveItem = { id:string; title:string; status:string; playback_id:string|null; mux_live_stream_id:string };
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
  const refresh=async()=>{const r=await fetch("/api/admin/live",{cache:"no-store"});const d=await r.json();if(r.ok)setLive(d.items||[]);else setMessage(d.error||"Unable to load broadcasts");};
  useEffect(()=>{void refresh();},[]);
  async function createLive(e:FormEvent){e.preventDefault();setBusy(true);setMessage("");try{const r=await fetch("/api/admin/live",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({title,description})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to create broadcast");setStream({streamKey:d.streamKey,rtmpUrl:d.rtmpUrl});setTitle("");setDescription("");await refresh();setMessage("Live channel created. Keep the stream key private.");}catch(err){setMessage(err instanceof Error?err.message:"Broadcast failed");}finally{setBusy(false);}}
  async function upload(e:FormEvent){e.preventDefault();if(!file||!mediaTitle.trim())return;setBusy(true);setMessage("Preparing secure upload…");try{const r=await fetch("/api/admin/uploads",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({title:mediaTitle,fileName:file.name,contentType:file.type||"application/octet-stream",size:file.size,media_type:mediaType})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to prepare upload");const put=await fetch(d.uploadUrl,{method:"PUT",headers:{"Content-Type":file.type||"application/octet-stream"},body:file});if(!put.ok)throw new Error("Upload to R2 failed. The draft is saved; retry after checking the storage configuration.");const publish=await fetch("/api/admin/uploads",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({media_id:d.item.id,action:"publish"})});const pd=await publish.json();if(!publish.ok)throw new Error(pd.error||"Upload complete, but publishing failed.");setMessage("Video uploaded and published successfully.");setFile(null);setMediaTitle("");}catch(err){setMessage(err instanceof Error?err.message:"Upload failed");}finally{setBusy(false);}}
  return <div className="studio-section">
    <div className="section-head"><div><div className="eyebrow">ADMIN CONTROL ROOM</div><h2>Broadcast Studio</h2></div><button className="secondary" onClick={()=>void refresh()}><RefreshCw size={15}/> Refresh</button></div>
    <div className="notice"><Radio size={17}/> Only the administrator can create live broadcasts and publish media. Never share the stream key with viewers.</div>
    <form className="promotion-form" onSubmit={createLive}>
      <h3>Start a live channel</h3>
      <label>Broadcast title<input required value={title} onChange={e=>setTitle(e.target.value)} placeholder="Zembora Live News"/></label>
      <label>Description<textarea rows={3} value={description} onChange={e=>setDescription(e.target.value)} placeholder="What is this broadcast about?"/></label>
      <button className="primary" disabled={busy} type="submit"><PlayCircle size={16}/> Create live broadcast</button>
    </form>
    {stream&&<div className="notice"><div><b>RTMP ingest URL</b><p>{stream.rtmpUrl}</p><b>Private stream key</b><p>{stream.streamKey}</p><button className="secondary" type="button" onClick={()=>void navigator.clipboard.writeText(stream.rtmpUrl+"\n"+stream.streamKey)}><Copy size={15}/> Copy ingest details</button></div></div>}
    <form className="promotion-form" onSubmit={upload}>
      <h3>Upload and publish a video</h3>
      <label>Video title<input required value={mediaTitle} onChange={e=>setMediaTitle(e.target.value)} placeholder="Programme title"/></label>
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
  </div>;
}
