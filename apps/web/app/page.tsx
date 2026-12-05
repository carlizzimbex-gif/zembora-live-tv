"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Radio, Play, CalendarDays, Film, ShieldCheck, Search, Bell, MonitorPlay, HardDrive, FolderOpen, RefreshCw, Database, AlertTriangle, CheckCircle2, Clock3 } from "lucide-react";
import AuthPanel from "./components/AuthPanel";
import ContentFeed from "./components/ContentFeed";
import AdminStudio from "./components/AdminStudio";

type Volume = { root: string; label: string; driveType: string; totalBytes: number; freeBytes: number; isOnline: boolean };
type MediaFile = { name: string; path: string; size: number; modifiedAt: string };
declare global { interface Window { zemboraMedia?: { listVolumes: () => Promise<Volume[]>; chooseFolder: () => Promise<string | null>; scanSelectedFolder: () => Promise<MediaFile[]>; getCatalog: () => Promise<MediaFile[]>; createLibraryFolders: () => Promise<string[]> } } }

const programs = [
  { time: "18:00", title: "Zembora News", type: "LIVE NEWS", image: "news" },
  { time: "19:30", title: "Music Spotlight", type: "MUSIC", image: "music" },
  { time: "21:00", title: "Cinema Night", type: "FILM", image: "cinema" }
];
const formatBytes = (bytes: number) => bytes >= 1024 ** 4 ? (bytes / 1024 ** 4).toFixed(2) + " TB" : bytes >= 1024 ** 3 ? (bytes / 1024 ** 3).toFixed(1) + " GB" : (bytes / 1024 ** 2).toFixed(0) + " MB";

export default function Home() {
  const [tab, setTab] = useState("Home");
  const [volumes, setVolumes] = useState<Volume[]>([]);
  const [files, setFiles] = useState<MediaFile[]>([]);
  const [folder, setFolder] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [desktopAvailable, setDesktopAvailable] = useState(false);
  const [viewerRole, setViewerRole] = useState("viewer");
  const [signedIn, setSignedIn] = useState(false);
  const isDesktop = desktopAvailable;
  const handleAuth = useCallback((user: { id: string } | null, role: string) => { setSignedIn(!!user); setViewerRole(role); if (!user) setTab("Home"); }, []);

  const refreshVolumes = useCallback(async () => {
    if (!window.zemboraMedia) { setMessage("A gestão dos discos está disponível na aplicação Windows de administração."); return; }
    setBusy(true);
    try { setVolumes(await window.zemboraMedia.listVolumes()); setMessage("Unidades de armazenamento atualizadas."); }
    catch (e) { setMessage(e instanceof Error ? e.message : "Não foi possível consultar os discos."); }
    finally { setBusy(false); }
  }, []);

  useEffect(() => { const available = !!window.zemboraMedia; setDesktopAvailable(available); if (available) { void refreshVolumes(); void window.zemboraMedia!.getCatalog().then(setFiles).catch(() => undefined); } }, [refreshVolumes]);

  const chooseFolder = async () => {
    if (!window.zemboraMedia) return;
    setBusy(true);
    try { const selected = await window.zemboraMedia.chooseFolder(); if (selected) { setFolder(selected); setFiles([]); setMessage("Biblioteca selecionada. Agora podes indexar os vídeos."); } }
    catch (e) { setMessage(e instanceof Error ? e.message : "Falha ao selecionar a pasta."); }
    finally { setBusy(false); }
  };
  const scanFolder = async () => {
    if (!window.zemboraMedia) return;
    setBusy(true);
    try { const found = await window.zemboraMedia.scanSelectedFolder(); setFiles(found); setMessage(found.length + " ficheiro(s) de vídeo encontrados. Os originais não foram alterados."); }
    catch (e) { setMessage(e instanceof Error ? e.message : "Falha ao analisar a pasta."); }
    finally { setBusy(false); }
  };
  const createFolders = async () => {
    if (!window.zemboraMedia) return;
    setBusy(true);
    try { const created = await window.zemboraMedia.createLibraryFolders(); setMessage(created.length ? "Estrutura criada: " + created.join(", ") : "A estrutura da biblioteca já existe."); }
    catch (e) { setMessage(e instanceof Error ? e.message : "Seleciona primeiro uma pasta de destino."); }
    finally { setBusy(false); }
  };
  const filteredFiles = useMemo(() => files.filter(f => f.name.toLowerCase().includes(query.toLowerCase())), [files, query]);

  return <main className="shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark"><Radio size={23}/></span><span>ZEMBORA <b>LIVE TV</b></span></div>
      <div className="side-label">CHANNEL</div>
      {["Home", "Live Now", "Programs", "Movies & Shows", "My Account", ...(signedIn && viewerRole === "admin" ? ["Broadcast Studio", "Media Library"] : [])].map((item) =>
        <button key={item} className={tab === item ? "nav active" : "nav"} onClick={() => setTab(item)}>
          {item === "Home" ? <MonitorPlay/> : item === "Live Now" ? <Radio/> : item === "Programs" ? <CalendarDays/> : item === "Movies & Shows" || item === "Media Library" ? <Film/> : item === "Broadcast Studio" ? <Radio/> : <ShieldCheck/>}{item}
        </button>)}
      <div className="sidebar-bottom"><div className="live-dot"/> Broadcast channel online</div>
    </aside>
    <section className="content">
      <header className="topbar"><div className="mobile-brand">ZEMBORA LIVE TV</div><div className="search"><Search size={17}/><input aria-label="Pesquisar" placeholder="Search programs, films..." value={query} onChange={e => setQuery(e.target.value)}/></div><button className="icon-btn" aria-label="Notifications"><Bell/></button><AuthPanel onAuth={handleAuth} /></header>
      {tab === "Programs" ? <section className="studio"><div className="eyebrow">ZEMBORA · PROGRAM GUIDE</div><h1>Programme <em>Schedule</em></h1><ContentFeed signedIn={signedIn} mode="schedule" /></section> : tab === "Movies & Shows" ? <section className="studio"><div className="eyebrow">WATCH ANYTIME</div><h1>Movies <em>& Shows</em></h1><ContentFeed signedIn={signedIn} mode="library" /></section> : tab === "My Account" ? <section className="studio"><div className="eyebrow">VIEWER PROFILE</div><h1>My <em>Account</em></h1><p className="studio-intro">Manage your Zembora sign-in from the account controls in the top bar. Registered viewers can watch, like and comment. Video uploads and private messaging between viewers are not available.</p>{message && <div className="notice">{message}</div>}{!signedIn && <div className="notice"><ShieldCheck size={17}/> Sign in or create an account using the controls above.</div>}</section> : tab === "Live Now" ? <section className="studio"><div className="eyebrow">ZEMBORA · ON AIR</div><h1>Live <em>Now</em></h1><ContentFeed signedIn={signedIn} mode="live" /></section> : tab === "Broadcast Studio" && signedIn && viewerRole === "admin" ? <section className="studio"><div className="eyebrow">ADMINISTRATOR · LIVE CONTROL</div><h1>Broadcast <em>Studio</em></h1><AdminStudio /></section> : tab === "Promote" ? <section className="studio"><div className="eyebrow">CREATOR & BUSINESS PROMOTION</div><h1>Promote your <em>work.</em></h1><ContentFeed signedIn={signedIn} mode="promotion" /></section> : tab === "Media Library" && signedIn && viewerRole === "admin" ? <section className="studio">
        <div className="eyebrow">ADMINISTRATOR · LOCAL WINDOWS APP</div><h1>Media <em>Library</em></h1><p className="studio-intro">Organiza os teus filmes, séries, programas e gravações nos discos do computador. Os ficheiros originais permanecem no teu disco.</p>
        {!isDesktop && <div className="notice"><AlertTriangle size={18}/> Liga esta página através da aplicação Windows Zembora para aceder aos discos locais.</div>}
        <div className="studio-toolbar"><button className="primary" disabled={!isDesktop || busy} onClick={chooseFolder}><FolderOpen size={16}/> Escolher pasta da biblioteca</button><button className="secondary" disabled={!isDesktop || busy || !folder} onClick={createFolders}><Database size={16}/> Criar pastas Zembora</button><button className="secondary" disabled={!isDesktop || busy} onClick={refreshVolumes}><RefreshCw size={16}/> Atualizar discos</button><button className="secondary" disabled={!isDesktop || busy || !folder} onClick={scanFolder}><Search size={16}/> Analisar vídeos</button></div>
        {folder && <div className="selected-folder"><FolderOpen size={15}/> Pasta selecionada: <b>{folder}</b></div>}
        {message && <div className="status-message"><CheckCircle2 size={16}/>{message}</div>}
        <div className="studio-section"><div className="section-head"><div><div className="eyebrow">STORAGE DEVICES</div><h2>Discos detetados</h2></div><span className="count">{volumes.length} unidades</span></div>
          <div className="volume-grid">{volumes.map(v => <article className="volume-card" key={v.root}><div className="volume-top"><HardDrive/><span className={v.isOnline ? "online" : "offline"}>{v.isOnline ? "ONLINE" : "OFFLINE"}</span></div><b>{v.root} · {v.label}</b><small>{v.driveType === "removable" ? "Disco removível" : v.driveType === "fixed" ? "Disco interno" : v.driveType}</small><div className="spacebar"><i style={{width: Math.max(0,Math.min(100,((v.totalBytes-v.freeBytes)/Math.max(v.totalBytes,1))*100))+"%"}}/></div><div className="space-meta"><span>{formatBytes(v.freeBytes)} livres</span><span>{formatBytes(v.totalBytes)} total</span></div></article>)}</div>
          {!volumes.length && <div className="empty-library"><HardDrive/><div><b>Sem informação de discos</b><p>Atualiza as unidades quando a aplicação Windows estiver aberta.</p></div></div>}
        </div>
        <div className="studio-section"><div className="section-head"><div><div className="eyebrow">LOCAL MEDIA INDEX</div><h2>Vídeos encontrados</h2></div><span className="count">{files.length} ficheiros</span></div>
          <div className="media-list">{filteredFiles.slice(0,250).map(f => <div className="media-row" key={f.path}><Film/><div className="media-name"><b>{f.name}</b><small>{f.path}</small></div><span>{formatBytes(f.size)}</span></div>)}</div>
          {files.length > 250 && <p className="muted">A mostrar os primeiros 250 resultados de {files.length}.</p>}
          {files.length === 0 && <div className="empty-library"><Film/><div><b>A biblioteca ainda não foi indexada</b><p>Escolhe uma pasta e seleciona “Analisar vídeos”.</p></div></div>}
        </div>
        <div className="notice"><AlertTriangle size={17}/> A indexação local já está ligada. O envio para streaming, a base de dados persistente e a publicação pública ainda precisam de configuração do servidor e do fornecedor de vídeo.</div>
      </section> : <>
        <div className="hero">
          <div className="hero-copy"><div className="eyebrow"><span className="live-pill">● ON AIR</span> THE ZEMBORA CHANNEL</div><h1>Stories worth<br/><em>watching.</em></h1><p>Live broadcasts, original programs and entertainment — all in one place.</p><div className="hero-actions"><button className="primary" onClick={() => setTab("Live Now")}><Play size={17} fill="currentColor"/> Watch live</button><button className="secondary" onClick={() => setTab("Programs")}><CalendarDays size={17}/> View schedule</button></div></div>
          <div className="hero-screen"><div className="screen-glow"/><div className="screen-content"><Radio size={54}/><span>ZEMBORA</span><small>LIVE BROADCAST</small></div><div className="screen-tag"><span className="live-dot"/> CHANNEL 01 · LIVE</div></div>
        </div>
        <section className="section"><div className="section-head"><div><div className="eyebrow">DON'T MISS OUT</div><h2>On the schedule</h2></div><button className="text-link" onClick={() => setTab("Programs")}>Full schedule <span>→</span></button></div><ContentFeed signedIn={signedIn} mode="schedule" /></section>
        <section className="section lower"><div className="section-head"><div><div className="eyebrow">WATCH ANYTIME</div><h2>Featured on Zembora</h2></div></div><ContentFeed signedIn={signedIn} mode="library" /></section>
      </>}
      <footer><span>© {new Date().getFullYear()} Zembora Live TV</span><span>Broadcast responsibly · All rights reserved</span></footer>
    </section>
    <aside className="admin-rail"><div className="admin-card"><div className="admin-icon"><ShieldCheck/></div><b>Broadcast Studio</b><p>Administrator access only. Sign in with your approved admin account to manage the channel.</p><button className="studio-btn" onClick={async () => { setMessage(""); try { const response = await fetch("/api/me", { cache: "no-store" }); const data = await response.json(); if (response.ok && data?.user?.role === "admin") { setViewerRole("admin"); setSignedIn(true); setTab("Broadcast Studio"); } else { setMessage(signedIn ? "Esta sessão não tem privilégios de administrador. Termina a sessão e entra com a conta Google autorizada." : "Inicia sessão com a conta Google de administrador para abrir o estúdio."); setTab("My Account"); } } catch { setMessage("Não foi possível validar a sessão. Atualiza a página e tenta novamente."); setTab("My Account"); } }}>{signedIn && viewerRole === "admin" ? "Open Broadcast Studio" : "Administrator access required"} <span>→</span></button></div><div className="promo-card"><b>Promote your work</b><p>Want to feature your music, video or business?</p><button className="text-link" onClick={() => setTab("Promote")}>Contact our team →</button></div><div className="rail-note"><Clock3 size={14}/> Watch. Enjoy. Share your thoughts.</div></aside>
  </main>;
}
