import { useEffect, useState } from "react";
import { ArrowDownRight, ArrowRight, Bell, GraduationCap, Plus, Search, Trash2, Users, X } from "lucide-react";
import type { FormEvent, ReactNode } from "react";
import { errorMessage, request } from "../api";
import { Avatar } from "../components";
import type { AdminSummary, Announcement, AnnouncementDraft, User } from "../types";

interface DashboardData {
  announcements: Announcement[];
}

interface UsersData {
  users: User[];
}

function StatCard({ label, value, icon, note }: { label: string; value: number | string; icon: ReactNode; note: string }) {
  return <article className="stat-card"><div className="stat-icon">{icon}</div><span className="stat-label">{label}</span><div className="stat-value">{value}<span className="stat-indicator"><ArrowDownRight size={15} /></span></div><span className="stat-note">{note}</span></article>;
}

export default function AdminPanel() {
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<AnnouncementDraft>({ title: "", body: "", category: "Campus" });

  const load = async () => {
    setError("");
    try {
      const [stats, studentData, announcementData] = await Promise.all([
        request<AdminSummary>("/admin/summary"),
        request<UsersData>(`/admin/users?search=${encodeURIComponent(search)}`),
        request<DashboardData>("/announcements")
      ]);
      setSummary(stats);
      setUsers(studentData.users);
      setAnnouncements(announcementData.announcements);
    } catch (err: unknown) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const toggleStudent = async (student: User) => {
    try {
      await request(`/admin/users/${student.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ active: !student.active })
      });
      setUsers((current) => current.map((user) => user.id === student.id ? { ...user, active: !student.active } : user));
      setSummary((current) => current ? { ...current, activeStudents: current.activeStudents + (student.active ? -1 : 1) } : current);
    } catch (err: unknown) {
      setError(errorMessage(err));
    }
  };

  const publish = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await request<{ announcement: Announcement }>("/announcements", { method: "POST", body: JSON.stringify(draft) });
      setDraft({ title: "", body: "", category: "Campus" });
      setModal(false);
      await load();
    } catch (err: unknown) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const deleteAnnouncement = async (id: string) => {
    try {
      await request<{ message: string }>(`/announcements/${id}`, { method: "DELETE" });
      setAnnouncements((current) => current.filter((item) => item._id !== id));
      setSummary((current) => current ? { ...current, announcementCount: Math.max(0, current.announcementCount - 1) } : current);
    } catch (err: unknown) {
      setError(errorMessage(err));
    }
  };

  if (loading) return <div className="loading-inline"><span className="spinner" /> Loading admin workspace…</div>;

  return (
    <div className="admin-page">
      <div className="admin-heading">
        <div><div className="section-kicker">CAMPUSHUB CONTROL ROOM</div><h1>Admin panel</h1><p>Manage your campus community and keep everyone in the loop.</p></div>
        <button className="button button-primary" onClick={() => setModal(true)}><Plus size={17} /> New announcement</button>
      </div>
      {error && <div className="notice notice-error">{error}</div>}
      <div className="stats-grid">
        <StatCard label="Total students" value={summary?.totalStudents ?? "—"} icon={<Users size={19} />} note="Registered campus members" />
        <StatCard label="Active students" value={summary?.activeStudents ?? "—"} icon={<GraduationCap size={19} />} note="Accounts with access" />
        <StatCard label="Announcements" value={summary?.announcementCount ?? "—"} icon={<Bell size={19} />} note="Updates shared with campus" />
      </div>

      <div className="admin-columns">
        <section className="panel-card students-panel">
          <div className="panel-heading"><div><div className="section-kicker">THE COMMUNITY</div><h2>Students</h2></div><span className="count-pill">{users.length}</span></div>
          <label className="search-field"><Search size={16} /><input placeholder="Search students…" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
          {users.length ? <div className="table-scroll"><table><thead><tr><th>STUDENT</th><th>COURSE</th><th>YEAR</th><th>STATUS</th><th></th></tr></thead><tbody>
            {users.map((student) => <tr key={student.id}><td><div className="table-user"><Avatar name={student.name} small /><span><b>{student.name}</b><small>{student.email}</small></span></div></td><td>{student.department}</td><td>{student.year}</td><td><span className={`status-tag ${student.active ? "status-active" : "status-inactive"}`}>{student.active ? "Active" : "Suspended"}</span></td><td><button className={`text-action${student.active ? " action-danger" : ""}`} onClick={() => toggleStudent(student)}>{student.active ? "Suspend" : "Restore"}</button></td></tr>)}
          </tbody></table></div> : <div className="table-empty">{search ? "No students match your search." : "No student accounts yet."}</div>}
        </section>

        <section className="panel-card">
          <div className="panel-heading"><div><div className="section-kicker">CAMPUS UPDATES</div><h2>Recent announcements</h2></div><span className="count-pill">{announcements.length}</span></div>
          <div className="admin-announcements">
            {announcements.length ? announcements.slice(0, 6).map((item) => <div className="admin-announcement" key={item._id}><div className="admin-announcement-content"><span className={`category-tag ${item.category.toLowerCase()}`}>{item.category}</span><strong>{item.title}</strong><small>{new Date(item.createdAt).toLocaleDateString()}</small></div><button className="icon-btn delete-btn" onClick={() => deleteAnnouncement(item._id)} aria-label={`Delete ${item.title}`}><Trash2 size={16} /></button></div>) : <div className="table-empty">Your announcements will show up here.</div>}
          </div>
          {summary && summary.departments.length > 0 && <div className="department-summary"><div className="form-section-label">TOP DEPARTMENTS</div>{summary.departments.slice(0, 4).map((dept) => <div className="department-row" key={dept.name}><span>{dept.name}</span><span>{dept.count}</span></div>)}</div>}
        </section>
      </div>
      {modal && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(false); }}><form className="modal-card" onSubmit={publish}><div className="modal-top"><div><div className="section-kicker">SPEAK TO YOUR CAMPUS</div><h2>New announcement</h2></div><button type="button" className="icon-btn" onClick={() => setModal(false)} aria-label="Close"><X size={20} /></button></div><label className="field"><span>Title</span><input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} maxLength={120} required autoFocus placeholder="Give your update a clear title" /></label><label className="field"><span>Category</span><select value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value as AnnouncementDraft["category"] })}><option>Campus</option><option>Academic</option><option>Events</option></select></label><label className="field"><span>Details</span><textarea value={draft.body} onChange={(event) => setDraft({ ...draft, body: event.target.value })} maxLength={2000} required rows={5} placeholder="What should everyone know?" /></label><div className="modal-actions"><button type="button" className="button button-outline" onClick={() => setModal(false)}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? "Publishing…" : "Publish update"} <ArrowRight size={16} /></button></div></form></div>}
    </div>
  );
}
