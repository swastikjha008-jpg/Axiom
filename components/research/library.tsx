"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Bookmark, BookOpen, LayoutGrid, List, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SessionActions } from "@/components/research/session-actions";
import { SessionStatus } from "@/components/research/session-status";
import BoxLoader from "@/components/ui/box-loader";
import { modes } from "@/data/research";
import { useResearch, useResearchReady } from "@/stores/research";

const sessionDate = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

export function ResearchLibrary() {
  const ready = useResearchReady();
  const sessions = useResearch((state) => state.sessions);
  const historyLoading = useResearch((state) => state.historyLoading);
  const historyError = useResearch((state) => state.historyError);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("newest");
  const [bookmarks, setBookmarks] = useState(false);
  const [view, setView] = useState("grid");
  const filtered = sessions.filter((item) => (status === "all" || status === item.status) && (!bookmarks || item.bookmarked) && `${item.title} ${item.question}`.toLowerCase().includes(search.trim().toLowerCase())).sort((a, b) => sort === "newest" ? b.createdAt - a.createdAt : a.createdAt - b.createdAt);

  return (
    <section className="workspace-page" aria-labelledby="library-title">
      <div className="workspace-page-heading"><div><h1 id="library-title" className="display-title">Research library</h1><p>Find, organize, and revisit your saved sessions.</p></div><Button asChild><Link href="/research"><Plus size={16} /> New research</Link></Button></div>
      {historyError && <div className="report-placeholder" role="alert"><p>{historyError}</p><Button size="sm" variant="outline" onClick={() => window.location.reload()}>Reload library</Button></div>}
      <div className="library-toolbar">
        <label className="search-field"><Search size={17} /><input name="sessionSearch" autoComplete="off" value={search} onChange={(event) => setSearch(event.target.value)} type="search" aria-label="Search research sessions" placeholder="Search sessions" /></label>
        <select className="field" value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter by research status"><option value="all">All statuses</option><option value="complete">Complete</option><option value="running">In progress</option><option value="paused">Paused</option><option value="cancelled">Cancelled</option><option value="failed">Retry needed</option></select>
        <select className="field" value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort sessions by date"><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select>
        <Button size="icon" variant={bookmarks ? "secondary" : "ghost"} aria-pressed={bookmarks} aria-label="Show only bookmarked sessions" title="Bookmarked only" onClick={() => setBookmarks(!bookmarks)}><Bookmark size={17} fill={bookmarks ? "currentColor" : "none"} /></Button>
        <div className="library-view" aria-label="Library layout"><Button size="icon" variant={view === "grid" ? "secondary" : "ghost"} aria-label="Grid view" title="Grid view" aria-pressed={view === "grid"} onClick={() => setView("grid")}><LayoutGrid size={16} /></Button><Button size="icon" variant={view === "list" ? "secondary" : "ghost"} aria-label="List view" title="List view" aria-pressed={view === "list"} onClick={() => setView("list")}><List size={18} /></Button></div>
      </div>
      {!ready || (historyLoading && !sessions.length) ? <div className="workspace-loading"><BoxLoader /><p>Opening research library…</p></div> : filtered.length ? <div className={`library-results library-${view}`}>
        {filtered.map((item) => <article className="library-card" key={item.id}>
          <div className="library-card-top"><SessionStatus status={item.status} /><SessionActions session={item} allowDelete={!item.backend || item.status !== "running"} /></div>
          <Link href={`/research/${item.id}`} className="library-title" title={item.title}><h2>{item.title}</h2><ArrowUpRight size={17} /></Link>
          <p>{modes[item.mode].label} research <span>·</span> <time dateTime={new Date(item.createdAt).toISOString()}>{sessionDate.format(item.createdAt)}</time></p>
        </article>)}
      </div> : !historyError && <div className="workspace-empty library-empty"><BookOpen size={25} /><h2>{sessions.length ? "No matching sessions" : "Your library is empty"}</h2><p>{sessions.length ? "Try a different search or clear the filters." : "Start a research session to save your work here automatically."}</p>{sessions.length ? <Button variant="outline" onClick={() => { setSearch(""); setStatus("all"); setBookmarks(false); }}>Clear filters</Button> : <Button asChild variant="outline"><Link href="/research">Start research <ArrowUpRight size={15} /></Link></Button>}</div>}
    </section>
  );
}
