"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { CalendarDays, Film, Heart, MessageCircle, Radio, Send, Video } from "lucide-react";
import { getSupabaseClient } from "../../lib/supabase";

type Media = { id: string; title: string; description: string | null; media_type: string; playback_id: string | null; published_at: string | null };
type Program = { id: string; title: string; description: string | null; starts_at: string; ends_at: string | null; status: string; media: { title: string } | null };
type Comment = { id: string; body: string; created_at: string; user_id: string };

export default function ContentFeed({ signedIn, mode }: { signedIn: boolean; mode: "library" | "schedule" | "promotion" }) {
  const [media, setMedia] = useState<Media[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState("");
  const [liked, setLiked] = useState<Record<string, boolean>>({});
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [promotion, setPromotion] = useState({ name: "", email: "", phone: "", type: "Video clip", description: "", url: "" });

  const load = useCallback(async () => {
    const client = getSupabaseClient();
    if (!client || !signedIn) return;
    if (mode === "library") {
      const { data } = await client.from("media").select("id,title,description,media_type,playback_id,published_at").eq("status", "published").order("published_at", { ascending: false });
      setMedia((data || []) as Media[]);
      const { data: likeData } = await client.from("likes").select("media_id,user_id").not("media_id", "is", null);
      const counts: Record<string, number> = {}; const own: Record<string, boolean> = {};
      for (const row of likeData || []) { counts[row.media_id] = (counts[row.media_id] || 0) + 1; if (row.user_id === (await client.auth.getUser()).data.user?.id) own[row.media_id] = true; }
      setLikeCounts(counts); setLiked(own);
    } else if (mode === "schedule") {
      const { data } = await client.from("programs").select("id,title,description,starts_at,ends_at,status,media(title)").eq("status", "published").gte("starts_at", new Date().toISOString()).order("starts_at").limit(30);
      setPrograms((data || []) as unknown as Program[]);
    }
  }, [mode, signedIn]);

  useEffect(() => { void load(); }, [load]);
  async function toggleLike(id: string) {
    const client = getSupabaseClient(); if (!client || !signedIn) return;
    const user = (await client.auth.getUser()).data.user; if (!user) return;
    const exists = liked[id];
    const result = exists ? await client.from("likes").delete().eq("media_id", id).eq("user_id", user.id) : await client.from("likes").insert({ media_id: id, user_id: user.id });
    if (result.error) { setMessage(result.error.message); return; }
    setLiked(prev => ({ ...prev, [id]: !exists })); setLikeCounts(prev => ({ ...prev, [id]: Math.max(0, (prev[id] || 0) + (exists ? -1 : 1)) }));
  }
  async function openComments(id: string) {
    setSelected(id); const client = getSupabaseClient(); if (!client) return;
    const { data, error } = await client.from("comments").select("id,body,created_at,user_id").eq("media_id", id).order("created_at", { ascending: true }).limit(100);
    if (error) setMessage(error.message); else setComments((data || []) as Comment[]);
  }
  async function addComment(event: FormEvent) {
    event.preventDefault(); const client = getSupabaseClient(); if (!client || !selected || !commentText.trim()) return;
    const user = (await client.auth.getUser()).data.user; if (!user) return;
    const { error } = await client.from("comments").insert({ media_id: selected, user_id: user.id, body: commentText.trim() });
    if (error) setMessage(error.message); else { setCommentText(""); await openComments(selected); }
  }
  async function sendPromotion(event: FormEvent) {
    event.preventDefault(); const client = getSupabaseClient();
    if (!client || !signedIn) { setMessage("Inicia sessão para enviar um pedido de promoção."); return; }
    const user = (await client.auth.getUser()).data.user; if (!user) return;
    setBusy(true); setMessage("");
    const { error } = await client.from("promotion_requests").insert({ user_id: user.id, contact_name: promotion.name, contact_email: promotion.email || user.email, contact_phone: promotion.phone, promotion_type: promotion.type, description: promotion.description, content_url: promotion.url || null });
    setBusy(false); setMessage(error ? error.message : "Pedido enviado à administração. Obrigado!");
    if (!error) setPromotion({ name: "", email: "", phone: "", type: "Video clip", description: "", url: "" });
  }

  if (mode === "promotion") return <form className="promotion-form" onSubmit={sendPromotion}>
    {!signedIn && <p className="feed-note">Inicia sessão para enviar o teu pedido. As mensagens são recebidas apenas pela administração.</p>}
    <label>Nome<input required value={promotion.name} onChange={e => setPromotion({ ...promotion, name: e.target.value })}/></label>
    <label>Email<input type="email" value={promotion.email} onChange={e => setPromotion({ ...promotion, email: e.target.value })}/></label>
    <label>Telefone<input value={promotion.phone} onChange={e => setPromotion({ ...promotion, phone: e.target.value })}/></label>
    <label>Tipo de promoção<select value={promotion.type} onChange={e => setPromotion({ ...promotion, type: e.target.value })}><option>Video clip</option><option>Music</option><option>Business</option><option>Event</option><option>Other</option></select></label>
    <label>Descrição<textarea required rows={4} value={promotion.description} onChange={e => setPromotion({ ...promotion, description: e.target.value })}/></label>
    <label>Link do conteúdo (opcional)<input type="url" value={promotion.url} onChange={e => setPromotion({ ...promotion, url: e.target.value })}/></label>
    <button className="primary" disabled={!signedIn || busy} type="submit"><Send size={16}/> {busy ? "A enviar..." : "Enviar pedido"}</button>{message && <p className="feed-note">{message}</p>}
  </form>;

  if (!signedIn) return <div className="empty-library"><Film/><div><b>Sign in to explore Zembora</b><p>Registered viewers can watch published content, like and comment.</p></div></div>;
  if (mode === "schedule") return <div className="schedule-list">{programs.length ? programs.map(p => <article className="schedule-row" key={p.id}><CalendarDays/><div><b>{p.title}</b><p>{p.description || p.media?.title || "Zembora programme"}</p><small>{new Date(p.starts_at).toLocaleString()}</small></div></article>) : <div className="empty-library"><CalendarDays/><div><b>No published programmes yet</b><p>The administrator's confirmed schedule will appear here.</p></div></div>}</div>;
  return <div className="feed-grid">{media.length ? media.map(item => <article className="feed-card" key={item.id}><div className="feed-art"><Video size={34}/><span>{item.media_type.replace("_", " ").toUpperCase()}</span></div><div className="feed-copy"><b>{item.title}</b><p>{item.description || "Watch this programme on Zembora Live TV."}</p>{item.playback_id ? <div className="feed-note">Playback is being prepared by the streaming service.</div> : <div className="feed-note">Video awaiting streaming publication.</div>}<div className="feed-actions"><button onClick={() => void toggleLike(item.id)}><Heart size={15} fill={liked[item.id] ? "currentColor" : "none"}/>{likeCounts[item.id] || 0}</button><button onClick={() => void openComments(item.id)}><MessageCircle size={15}/> Comments</button></div>{selected === item.id && <div className="comments-panel">{comments.map(c => <p key={c.id}>{c.body}</p>)}<form onSubmit={addComment}><input value={commentText} onChange={e => setCommentText(e.target.value)} placeholder="Write a comment..." maxLength={1500}/><button type="submit" aria-label="Send comment"><Send size={15}/></button></form></div>}</div></article>) : <div className="empty-library"><Film/><div><b>No published videos yet</b><p>New films and programmes will appear here after admin publication.</p></div></div>}{message && <p className="feed-note">{message}</p>}</div>;
}
