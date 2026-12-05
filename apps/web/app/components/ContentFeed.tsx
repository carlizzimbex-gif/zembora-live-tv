"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { CalendarDays, Film, Heart, MessageCircle, Send, Video } from "lucide-react";

type Media = { id: string; title: string; description: string | null; media_type: string; playback_id: string | null; storage_url?: string | null; published_at: string | null };
type Program = { id: string; title: string; description: string | null; starts_at: string; ends_at: string | null; status: string; media_title?: string | null };
type Comment = { id: string; body: string; created_at: string; user_id: string };
type LiveStream = { id:string; title:string; description:string; playback_id:string; started_at:string|null };

export default function ContentFeed({ signedIn, mode }: { signedIn: boolean; mode: "library" | "schedule" | "promotion" | "live" }) {
  const [media, setMedia] = useState<Media[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [liveStreams, setLiveStreams] = useState<LiveStream[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState("");
  const [liked, setLiked] = useState<Record<string, boolean>>({});
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [promotion, setPromotion] = useState({ name: "", email: "", phone: "", type: "Video clip", description: "", url: "" });

  const load = useCallback(async () => {
    try {
      if (mode === "library") {
        const response = await fetch("/api/media", { cache: "no-store" });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load content");
        setMedia(data.items || []);
        if (signedIn) {
          const likesResponse = await fetch("/api/likes", { cache: "no-store" });
          if (likesResponse.ok) {
            const likes = await likesResponse.json();
            setLikeCounts(likes.counts || {});
            setLiked(likes.liked || {});
          }
        }
      } else if (mode === "live") {\n        const response = await fetch("/api/live", { cache: "no-store" });\n        const data = await response.json();\n        if (!response.ok) throw new Error(data.error || "Unable to load live channels");\n        setLiveStreams(data.items || []);\n      } else if (mode === "schedule") {
        const response = await fetch("/api/programs", { cache: "no-store" });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load schedule");
        setPrograms(data.items || []);
      }
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to load content"); }
  }, [mode, signedIn]);

  useEffect(() => { void load(); }, [load]);

  async function toggleLike(id: string) {
    if (!signedIn) return;
    const response = await fetch("/api/likes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ media_id: id }) });
    const data = await response.json();
    if (!response.ok) { setMessage(data.error || "Unable to update like"); return; }
    setLiked(data.liked || {});
    setLikeCounts(data.counts || {});
  }

  async function openComments(id: string) {
    setSelected(id);
    const response = await fetch(`/api/comments?media_id=${encodeURIComponent(id)}`, { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) setMessage(data.error || "Unable to load comments");
    else setComments(data.items || []);
  }

  async function addComment(event: FormEvent) {
    event.preventDefault();
    if (!selected || !commentText.trim()) return;
    const response = await fetch("/api/comments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ media_id: selected, body: commentText.trim() }) });
    const data = await response.json();
    if (!response.ok) setMessage(data.error || "Unable to post comment");
    else { setCommentText(""); await openComments(selected); }
  }

  async function sendPromotion(event: FormEvent) {
    event.preventDefault();
    if (!signedIn) { setMessage("Sign in to send a promotion request."); return; }
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/promotions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(promotion) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to send request");
      setMessage("Request sent to the Zembora administration. Thank you!");
      setPromotion({ name: "", email: "", phone: "", type: "Video clip", description: "", url: "" });
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to send request"); }
    finally { setBusy(false); }
  }

  if (mode === "promotion") return <form className="promotion-form" onSubmit={sendPromotion}>
    {!signedIn && <p className="feed-note">Sign in to send a request. Only the administration receives it.</p>}
    <label>Name<input required value={promotion.name} onChange={e => setPromotion({ ...promotion, name: e.target.value })}/></label>
    <label>Email<input type="email" value={promotion.email} onChange={e => setPromotion({ ...promotion, email: e.target.value })}/></label>
    <label>Phone<input value={promotion.phone} onChange={e => setPromotion({ ...promotion, phone: e.target.value })}/></label>
    <label>Promotion type<select value={promotion.type} onChange={e => setPromotion({ ...promotion, type: e.target.value })}><option>Video clip</option><option>Music</option><option>Business</option><option>Event</option><option>Other</option></select></label>
    <label>Description<textarea required rows={4} value={promotion.description} onChange={e => setPromotion({ ...promotion, description: e.target.value })}/></label>
    <label>Content link (optional)<input type="url" value={promotion.url} onChange={e => setPromotion({ ...promotion, url: e.target.value })}/></label>
    <button className="primary" disabled={!signedIn || busy} type="submit"><Send size={16}/> {busy ? "Sending..." : "Send request"}</button>{message && <p className="feed-note">{message}</p>}
  </form>;

  if (mode === "live") return <div className="feed-grid">{liveStreams.length ? liveStreams.map(item => <article className="feed-card" key={item.id}><div className="feed-copy"><span className="live-pill">● ON AIR</span><b>{item.title}</b><p>{item.description}</p><video controls autoPlay playsInline src={"https://stream.mux.com/" + item.playback_id + ".m3u8"} className="feed-video" /></div></article>) : <div className="empty-library"><Film/><div><b>No live broadcast at this moment</b><p>When the administrator starts a channel, it will appear here.</p></div></div>}</div>;\n\n  if (!signedIn) return <div className="empty-library"><Film/><div><b>Sign in to explore Zembora</b><p>Registered viewers can watch published content, like and comment.</p></div></div>;
  if (mode === "schedule") return <div className="schedule-list">{programs.length ? programs.map(p => <article className="schedule-row" key={p.id}><CalendarDays/><div><b>{p.title}</b><p>{p.description || p.media_title || "Zembora programme"}</p><small>{new Date(p.starts_at).toLocaleString()}</small></div></article>) : <div className="empty-library"><CalendarDays/><div><b>No published programmes yet</b><p>The administrator's confirmed schedule will appear here.</p></div></div>}</div>;
  return <div className="feed-grid">{media.length ? media.map(item => <article className="feed-card" key={item.id}><div className="feed-art"><Video size={34}/><span>{item.media_type.replace("_", " ").toUpperCase()}</span></div><div className="feed-copy"><b>{item.title}</b><p>{item.description || "Watch this programme on Zembora Live TV."}</p>{item.playback_id ? <video controls playsInline preload="metadata" src={"https://stream.mux.com/" + item.playback_id + ".m3u8"} className="feed-video" /> : item.storage_url ? <video controls playsInline preload="metadata" src={item.storage_url} className="feed-video" /> : <div className="feed-note">Video playback URL is not available yet.</div>}<div className="feed-actions"><button onClick={() => void toggleLike(item.id)}><Heart size={15} fill={liked[item.id] ? "currentColor" : "none"}/>{likeCounts[item.id] || 0}</button><button onClick={() => void openComments(item.id)}><MessageCircle size={15}/> Comments</button></div>{selected === item.id && <div className="comments-panel">{comments.map(c => <p key={c.id}>{c.body}</p>)}<form onSubmit={addComment}><input value={commentText} onChange={e => setCommentText(e.target.value)} placeholder="Write a comment..." maxLength={1500}/><button type="submit" aria-label="Send comment"><Send size={15}/></button></form></div>}</div></article>) : <div className="empty-library"><Film/><div><b>No published videos yet</b><p>New films and programmes will appear here after admin publication.</p></div></div>}{message && <p className="feed-note">{message}</p>}</div>;
}
