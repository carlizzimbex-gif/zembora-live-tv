"use client";

import { useState } from "react";
import { Radio, Play, CalendarDays, Film, MessageCircle, Heart, Megaphone, ShieldCheck, Menu, Search, Bell, MonitorPlay } from "lucide-react";

const programs = [
  { time: "18:00", title: "Zembora News", type: "LIVE NEWS", image: "news" },
  { time: "19:30", title: "Music Spotlight", type: "MUSIC", image: "music" },
  { time: "21:00", title: "Cinema Night", type: "FILM", image: "cinema" }
];

export default function Home() {
  const [tab, setTab] = useState("Home");
  return <main className="shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark"><Radio size={23}/></span><span>ZEMBORA <b>LIVE TV</b></span></div>
      <div className="side-label">CHANNEL</div>
      {["Home", "Live Now", "Programs", "Movies & Shows", "My Account"].map((item) =>
        <button key={item} className={tab === item ? "nav active" : "nav"} onClick={() => setTab(item)}>
          {item === "Home" ? <MonitorPlay/> : item === "Live Now" ? <Radio/> : item === "Programs" ? <CalendarDays/> : item === "Movies & Shows" ? <Film/> : <ShieldCheck/>}{item}
        </button>)}
      <div className="sidebar-bottom"><div className="live-dot"/> Broadcast channel online</div>
    </aside>
    <section className="content">
      <header className="topbar"><div className="mobile-brand">ZEMBORA LIVE TV</div><div className="search"><Search size={17}/><span>Search programs, films...</span></div><button className="icon-btn"><Bell/></button><button className="sign-in">Sign in</button></header>
      <div className="hero">
        <div className="hero-copy"><div className="eyebrow"><span className="live-pill">● ON AIR</span> THE ZEMBORA CHANNEL</div><h1>Stories worth<br/><em>watching.</em></h1><p>Live broadcasts, original programs and entertainment — all in one place.</p><div className="hero-actions"><button className="primary"><Play size={17} fill="currentColor"/> Watch live</button><button className="secondary"><CalendarDays size={17}/> View schedule</button></div></div>
        <div className="hero-screen"><div className="screen-glow"/><div className="screen-content"><Radio size={54}/><span>ZEMBORA</span><small>LIVE BROADCAST</small></div><div className="screen-tag"><span className="live-dot"/> CHANNEL 01 · LIVE</div></div>
      </div>
      <section className="section"><div className="section-head"><div><div className="eyebrow">DON'T MISS OUT</div><h2>On the schedule</h2></div><button className="text-link">Full schedule <span>→</span></button></div>
        <div className="program-grid">{programs.map(p => <article className="program" key={p.title}><div className={"program-art "+p.image}><span>{p.type}</span><Play size={22}/></div><div className="program-meta"><b>{p.title}</b><small><CalendarDays size={13}/> Today · {p.time}</small></div></article>)}</div>
      </section>
      <section className="section lower"><div className="section-head"><div><div className="eyebrow">WATCH ANYTIME</div><h2>Featured on Zembora</h2></div></div><div className="empty-library"><Film size={27}/><div><b>Your entertainment library</b><p>Published films and programs will appear here.</p></div></div></section>
      <footer><span>© {new Date().getFullYear()} Zembora Live TV</span><span>Broadcast responsibly · All rights reserved</span></footer>
    </section>
    <aside className="admin-rail"><div className="admin-card"><div className="admin-icon"><ShieldCheck/></div><b>Broadcast Studio</b><p>Administrator access only. Sign in with your approved admin account to manage the channel.</p><button className="studio-btn">Admin sign in <span>→</span></button></div><div className="promo-card"><Megaphone/><b>Promote your work</b><p>Want to feature your music, video or business?</p><button className="text-link">Contact our team →</button></div><div className="rail-note"><Heart size={14}/> Watch. Enjoy. Share your thoughts.</div></aside>
  </main>;
}