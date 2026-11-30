import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowRight, BookOpen, CalendarDays, ClipboardCheck, FileText, Megaphone, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { errorMessage, request } from "../api";
import { useAuthenticatedUser } from "../auth";
import { animateNumericCounters, EASE_EDITORIAL, gsap, revealCardBatch, revealClipElements, useEditorialMotion } from "../motion";
import type { Announcement, AnnouncementDraft, FacultySummary } from "../types";

const shortcuts: Array<{ label: string; tab: string; icon: ReactNode; note: string }> = [
  { label: "Publish an event", tab: "events", icon: <CalendarDays size={18} />, note: "Keep campus activities visible." },
  { label: "Post an assignment", tab: "assignments", icon: <FileText size={18} />, note: "Share coursework and review submissions." },
  { label: "Take attendance", tab: "attendance", icon: <ClipboardCheck size={18} />, note: "Create a session and manage its roster." },
  { label: "Share a resource", tab: "resources", icon: <BookOpen size={18} />, note: "Collect useful course materials in one place." }
];

export default function FacultyDashboard() {
  const { user } = useAuthenticatedUser();
  const pageRef = useRef<HTMLDivElement>(null);
  const [summary, setSummary] = useState<FacultySummary | null>(null);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<AnnouncementDraft>({ title: "", body: "", category: "Campus" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      request<FacultySummary>("/campus/faculty/summary"),
      request<{ announcements: Announcement[] }>("/announcements")
    ])
      .then(([facultySummary, announcementFeed]) => {
        setSummary(facultySummary);
        setAnnouncements(announcementFeed.announcements.slice(0, 5));
      })
      .catch((err: unknown) => setError(errorMessage(err)));
  }, []);

  useEditorialMotion(() => {
    revealClipElements(".page-title h1");
    gsap.from(".page-title p, .faculty-announcement-composer", {
      y: 16,
      opacity: 0,
      duration: 0.55,
      stagger: 0.08,
      ease: EASE_EDITORIAL,
      clearProps: "transform,opacity"
    });
    const shortcutCards = Array.from(pageRef.current?.querySelectorAll(".shortcut-card") ?? []);
    revealCardBatch(shortcutCards, { stagger: 0.06 });
  }, pageRef);

  useEditorialMotion(
    () => {
      if (!summary) return;
      gsap.from(".faculty-stats article", {
        y: 18,
        scale: 0.97,
        opacity: 0,
        duration: 0.55,
        stagger: 0.06,
        ease: EASE_EDITORIAL,
        clearProps: "transform,opacity"
      });
      const counters = Array.from(pageRef.current?.querySelectorAll(".faculty-stats strong") ?? []);
      animateNumericCounters(counters);
    },
    pageRef,
    [Boolean(summary)]
  );

  useEditorialMotion(
    () => {
      if (!announcements.length) return;
      const items = Array.from(pageRef.current?.querySelectorAll(".faculty-announcement") ?? []);
      revealCardBatch(items, { stagger: 0.05 });
    },
    pageRef,
    [announcements.length]
  );

  const publishAnnouncement = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const { announcement } = await request<{ announcement: Announcement }>("/announcements", { method: "POST", body: JSON.stringify(draft) });
      setDraft({ title: "", body: "", category: "Campus" });
      setSummary((current) => current ? { ...current, announcements: current.announcements + 1 } : current);
      setAnnouncements((current) => [announcement, ...current].slice(0, 5));
    } catch (err: unknown) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div ref={pageRef} className="faculty-page">
      <div className="page-title"><div className="section-kicker">FACULTY WORKSPACE</div><h1>Welcome, {user.name.split(" ")[0]}</h1><p>Manage your classes and keep students up to date.</p></div>
      {error && <div className="notice notice-error">{error}</div>}
      <details className="feature-composer faculty-announcement-composer"><summary><Plus size={16} /> Publish campus announcement</summary><form onSubmit={publishAnnouncement}>
        <label className="field"><span>Announcement title</span><input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} maxLength={120} required /></label>
        <label className="field"><span>Category</span><select value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value as AnnouncementDraft["category"] })}><option>Campus</option><option>Academic</option><option>Events</option></select></label>
        <label className="field"><span>Details</span><textarea rows={3} value={draft.body} onChange={(event) => setDraft({ ...draft, body: event.target.value })} maxLength={2000} required /></label>
        <button className="button button-primary" disabled={saving}>{saving ? "Publishing…" : "Publish announcement"}</button>
      </form></details>
      <section className="faculty-stats">
        <article><span><Megaphone size={18} /></span><strong>{summary?.announcements ?? "—"}</strong><small>Announcements</small></article>
        <article><span><CalendarDays size={18} /></span><strong>{summary?.events ?? "—"}</strong><small>Events</small></article>
        <article><span><FileText size={18} /></span><strong>{summary?.assignments ?? "—"}</strong><small>Assignments</small></article>
        <article><span><ClipboardCheck size={18} /></span><strong>{summary?.attendanceSessions ?? "—"}</strong><small>Attendance sessions</small></article>
      </section>
      <section className="faculty-shortcuts">
        <div className="panel-heading"><div><div className="section-kicker">QUICK ACTIONS</div><h2>Teaching tools</h2></div></div>
        <div className="feature-grid">{shortcuts.map((item) => <Link className="feature-card shortcut-card" to={`/campus?tab=${item.tab}`} key={item.tab}><span className="feature-card-icon">{item.icon}</span><h2>{item.label}</h2><p>{item.note}</p><span className="resource-link">Open workspace <ArrowRight size={14} /></span></Link>)}</div>
      </section>
      <section className="faculty-announcements">
        <div className="panel-heading"><div><div className="section-kicker">CAMPUS UPDATES</div><h2>Recent announcements</h2></div><Link className="text-action" to="/campus?tab=notifications">Notifications <ArrowRight size={14} /></Link></div>
        {announcements.length ? announcements.map((item) => <article className="faculty-announcement" key={item._id}><span className={`category-tag ${item.category.toLowerCase()}`}>{item.category}</span><div><strong>{item.title}</strong><p>{item.body}</p></div><small>{new Date(item.createdAt).toLocaleDateString()}</small></article>) : <div className="table-empty">Campus announcements will appear here.</div>}
      </section>
    </div>
  );
}
