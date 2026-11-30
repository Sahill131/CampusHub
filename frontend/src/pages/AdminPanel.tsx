import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, Bell, BookOpen, CalendarDays, ClipboardCheck, FileText, GraduationCap, Plus, Search, Trash2, Users, X } from "lucide-react";
import type { FormEvent, ReactNode } from "react";
import { errorMessage, request } from "../api";
import { Avatar } from "../components";
import { animateNumericCounters, bindMagneticHover, EASE_EDITORIAL, gsap, revealCardBatch, revealClipElements, useEditorialMotion } from "../motion";
import type { AdminSummary, Announcement, AnnouncementDraft, User } from "../types";

interface DashboardData {
  announcements: Announcement[];
}

interface UsersData {
  users: User[];
}

function StatCard({ label, value, icon, note }: { label: string; value: number | string; icon: ReactNode; note: string }) {
  return <article className="stat-card"><div className="stat-icon">{icon}</div><span className="stat-label">{label}</span><div className="stat-value"><span className="stat-number">{value}</span><span className="stat-indicator" aria-hidden="true"><ArrowUpRight size={14} /></span></div><span className="stat-note">{note}</span></article>;
}

function ModalDialog({
  open,
  onClose,
  labelledBy,
  children
}: {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="modal-dialog"
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
    >
      {open ? children : null}
    </dialog>
  );
}

export default function AdminPanel() {
  const pageRef = useRef<HTMLDivElement>(null);
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [facultyModal, setFacultyModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<AnnouncementDraft>({ title: "", body: "", category: "Campus" });
  const [facultyDraft, setFacultyDraft] = useState({ name: "", email: "", department: "", password: "" });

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

  const toggleMember = async (student: User) => {
    try {
      await request(`/admin/users/${student.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ active: !student.active })
      });
      setUsers((current) => current.map((user) => user.id === student.id ? { ...user, active: !student.active } : user));
      if (student.role === "student") {
        setSummary((current) => current ? { ...current, activeStudents: current.activeStudents + (student.active ? -1 : 1) } : current);
      }
    } catch (err: unknown) {
      setError(errorMessage(err));
    }
  };

  const createFaculty = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await request("/admin/faculty", { method: "POST", body: JSON.stringify(facultyDraft) });
      setFacultyDraft({ name: "", email: "", department: "", password: "" });
      setFacultyModal(false);
      await load();
    } catch (err: unknown) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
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

  useEditorialMotion(
    ({ isFinePointer }) => {
      if (loading) return;
      revealClipElements(".admin-heading h1");
      gsap.from(".admin-heading p, .admin-actions .button", {
        y: 14,
        opacity: 0,
        duration: 0.55,
        stagger: 0.06,
        ease: EASE_EDITORIAL,
        clearProps: "transform,opacity"
      });
      const statCards = Array.from(pageRef.current?.querySelectorAll(".stat-card") ?? []);
      revealCardBatch(statCards, { stagger: 0.045 });
      const counters = Array.from(pageRef.current?.querySelectorAll(".stat-number") ?? []);
      animateNumericCounters(counters);
      const panels = Array.from(pageRef.current?.querySelectorAll(".panel-card") ?? []);
      revealCardBatch(panels, { stagger: 0.08 });

      if (isFinePointer) {
        const primaryBtns = Array.from(pageRef.current?.querySelectorAll<HTMLElement>(".admin-actions .button-primary") ?? []);
        return bindMagneticHover(primaryBtns, 4);
      }
    },
    pageRef,
    [loading]
  );

  if (loading) return <div className="loading-inline"><span className="spinner" /> Loading admin workspace…</div>;

  return (
    <div ref={pageRef} className="admin-page">
      <div className="admin-heading">
        <div><div className="section-kicker">CAMPUSHUB CONTROL ROOM</div><h1>Admin panel</h1><p>Manage your campus community and keep everyone in the loop.</p></div>
        <div className="admin-actions"><button className="button button-outline" onClick={() => setFacultyModal(true)}><Plus size={17} /> Add faculty</button><button className="button button-primary" onClick={() => setModal(true)}><Plus size={17} /> New announcement</button></div>
      </div>
      {error && <div className="notice notice-error" role="alert">{error}</div>}
      <div className="stats-grid">
        <StatCard label="Total students" value={summary?.totalStudents ?? "—"} icon={<Users size={19} />} note="Registered campus members" />
        <StatCard label="Active students" value={summary?.activeStudents ?? "—"} icon={<GraduationCap size={19} />} note="Accounts with access" />
        <StatCard label="Faculty" value={summary?.totalFaculty ?? "—"} icon={<GraduationCap size={19} />} note="Provisioned staff accounts" />
        <StatCard label="Announcements" value={summary?.announcementCount ?? "—"} icon={<Bell size={19} />} note="Updates shared with campus" />
        <StatCard label="Events" value={summary?.eventCount ?? "—"} icon={<CalendarDays size={19} />} note="Campus events listed" />
        <StatCard label="Assignments" value={summary?.assignmentCount ?? "—"} icon={<FileText size={19} />} note="Coursework published" />
        <StatCard label="Resources" value={summary?.resourceCount ?? "—"} icon={<BookOpen size={19} />} note="Learning materials shared" />
        <StatCard label="Attendance sessions" value={summary?.attendanceSessionCount ?? "—"} icon={<ClipboardCheck size={19} />} note="Classes tracked" />
      </div>

      <div className="admin-columns">
        <section className="panel-card students-panel">
          <div className="panel-heading"><div><div className="section-kicker">THE COMMUNITY</div><h2>Students and faculty</h2></div><span className="count-pill">{users.length}</span></div>
          <label className="search-field"><Search size={16} /><input placeholder="Search campus members…" aria-label="Search campus members" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
          {users.length ? <div className="table-scroll"><table><caption className="visually-hidden">Campus members</caption><thead><tr><th scope="col">MEMBER</th><th scope="col">ROLE</th><th scope="col">DEPARTMENT</th><th scope="col">STATUS</th><th scope="col"><span className="visually-hidden">Actions</span></th></tr></thead><tbody>
            {users.map((student) => <tr key={student.id}><td><div className="table-user"><Avatar name={student.name} small /><span><b>{student.name}</b><small>{student.email}</small></span></div></td><td>{student.role === "faculty" ? "Faculty" : "Student"}</td><td>{student.department}</td><td><span className={`status-tag ${student.active ? "status-active" : "status-inactive"}`}>{student.active ? "Active" : "Suspended"}</span></td><td><button className={`text-action${student.active ? " action-danger" : ""}`} onClick={() => toggleMember(student)}>{student.active ? "Suspend" : "Restore"}</button></td></tr>)}
          </tbody></table></div> : <div className="table-empty">{search ? "No members match your search." : "No student or faculty accounts yet."}</div>}
        </section>

        <section className="panel-card">
          <div className="panel-heading"><div><div className="section-kicker">CAMPUS UPDATES</div><h2>Recent announcements</h2></div><span className="count-pill">{announcements.length}</span></div>
          <div className="admin-announcements">
            {announcements.length ? announcements.slice(0, 6).map((item) => <div className="admin-announcement" key={item._id}><div className="admin-announcement-content"><span className={`category-tag ${item.category.toLowerCase()}`}>{item.category}</span><strong>{item.title}</strong><small>{new Date(item.createdAt).toLocaleDateString()}</small></div><button className="icon-btn delete-btn" onClick={() => deleteAnnouncement(item._id)} aria-label={`Delete ${item.title}`}><Trash2 size={16} /></button></div>) : <div className="table-empty">Your announcements will show up here.</div>}
          </div>
          {summary && summary.departments.length > 0 && <div className="department-summary"><div className="form-section-label">TOP DEPARTMENTS</div>{summary.departments.slice(0, 4).map((dept) => <div className="department-row" key={dept.name}><span>{dept.name}</span><span>{dept.count}</span></div>)}</div>}
        </section>
      </div>
      <ModalDialog open={modal} onClose={() => setModal(false)} labelledBy="announcement-modal-title">
        <form className="modal-card" onSubmit={publish}><div className="modal-top"><div><div className="section-kicker">SPEAK TO YOUR CAMPUS</div><h2 id="announcement-modal-title">New announcement</h2></div><button type="button" className="icon-btn" onClick={() => setModal(false)} aria-label="Close"><X size={20} /></button></div><label className="field"><span>Title</span><input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} maxLength={120} required autoFocus placeholder="Give your update a clear title" /></label><label className="field"><span>Category</span><select value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value as AnnouncementDraft["category"] })}><option>Campus</option><option>Academic</option><option>Events</option></select></label><label className="field"><span>Details</span><textarea value={draft.body} onChange={(event) => setDraft({ ...draft, body: event.target.value })} maxLength={2000} required rows={5} placeholder="What should everyone know?" /></label><div className="modal-actions"><button type="button" className="button button-outline" onClick={() => setModal(false)}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? "Publishing…" : "Publish update"} <ArrowRight size={16} /></button></div></form>
      </ModalDialog>
      <ModalDialog open={facultyModal} onClose={() => setFacultyModal(false)} labelledBy="faculty-modal-title">
        <form className="modal-card" onSubmit={createFaculty}><div className="modal-top"><div><div className="section-kicker">STAFF ACCESS</div><h2 id="faculty-modal-title">Create faculty account</h2></div><button type="button" className="icon-btn" onClick={() => setFacultyModal(false)} aria-label="Close"><X size={20} /></button></div><p className="faculty-provision-note">Share the initial password with the faculty member securely. Public registration cannot create staff accounts.</p><label className="field"><span>Full name</span><input value={facultyDraft.name} onChange={(event) => setFacultyDraft({ ...facultyDraft, name: event.target.value })} maxLength={80} required /></label><label className="field"><span>College email</span><input type="email" value={facultyDraft.email} onChange={(event) => setFacultyDraft({ ...facultyDraft, email: event.target.value })} required /></label><label className="field"><span>Department / course</span><input value={facultyDraft.department} onChange={(event) => setFacultyDraft({ ...facultyDraft, department: event.target.value })} maxLength={80} required /></label><label className="field"><span>Initial password</span><input type="password" value={facultyDraft.password} onChange={(event) => setFacultyDraft({ ...facultyDraft, password: event.target.value })} minLength={8} required /></label><div className="modal-actions"><button type="button" className="button button-outline" onClick={() => setFacultyModal(false)}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? "Creating…" : "Create account"} <ArrowRight size={16} /></button></div></form>
      </ModalDialog>
    </div>
  );
}
