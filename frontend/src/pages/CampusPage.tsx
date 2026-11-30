import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ArrowUpRight, Bell, BookOpen, CalendarDays, Check, ClipboardCheck, FileText, Plus, Search, Trash2 } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { errorMessage, request } from "../api";
import { useAuthenticatedUser } from "../auth";
import { EASE_EDITORIAL, gsap, revealCardBatch, revealClipElements, useEditorialMotion } from "../motion";
import type {
  AssignmentItem,
  AssignmentSubmission,
  AttendanceItem,
  AttendanceRosterStudent,
  CampusNotification,
  EventItem,
  ResourceItem
} from "../types";

type CampusTab = "events" | "attendance" | "assignments" | "resources" | "notifications";
const tabs: Array<{ id: CampusTab; label: string }> = [
  { id: "events", label: "Events" },
  { id: "attendance", label: "Attendance" },
  { id: "assignments", label: "Assignments" },
  { id: "resources", label: "Notes & resources" },
  { id: "notifications", label: "Notifications" }
];

function localDateTime(): string {
  const date = new Date(Date.now() - new Date().getTimezoneOffset() * 60000);
  return date.toISOString().slice(0, 16);
}

function createdByMe(item: { createdBy?: { _id?: string } | null }, id: string): boolean {
  return item.createdBy?._id === id;
}

export default function CampusPage() {
  const { user } = useAuthenticatedUser();
  const pageRef = useRef<HTMLDivElement>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get("tab");
  const tab: CampusTab = tabs.some((item) => item.id === requestedTab) ? requestedTab as CampusTab : "events";
  const [events, setEvents] = useState<EventItem[]>([]);
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>([]);
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [attendance, setAttendance] = useState<AttendanceItem[]>([]);
  const [notifications, setNotifications] = useState<CampusNotification[]>([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submissionDrafts, setSubmissionDrafts] = useState<Record<string, string>>({});
  const [selectedSession, setSelectedSession] = useState("");
  const [roster, setRoster] = useState<AttendanceRosterStudent[]>([]);
  const [rosterLoading, setRosterLoading] = useState(false);
  const canManage = user.role === "faculty" || user.role === "admin";

  const load = async () => {
    setError("");
    try {
      const [eventData, assignmentData, resourceData, attendanceData, notificationData] = await Promise.all([
        request<{ events: EventItem[] }>("/campus/events"),
        request<{ assignments: AssignmentItem[]; mySubmissions: AssignmentSubmission[] }>("/campus/assignments"),
        request<{ resources: ResourceItem[] }>("/campus/resources"),
        request<{ sessions: AttendanceItem[] }>("/campus/attendance"),
        request<{ notifications: CampusNotification[] }>("/campus/notifications")
      ]);
      setEvents(eventData.events);
      setAssignments(assignmentData.assignments);
      setSubmissions(assignmentData.mySubmissions);
      setResources(resourceData.resources);
      setAttendance(attendanceData.sessions);
      setNotifications(notificationData.notifications);
    } catch (err: unknown) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const setTab = (next: CampusTab) => {
    setSearchParams(next === "events" ? {} : { tab: next });
    setSearch("");
  };

  const visibleEvents = useMemo(() => events.filter((item) => `${item.title} ${item.description} ${item.location}`.toLowerCase().includes(search.trim().toLowerCase())), [events, search]);
  const visibleAssignments = useMemo(() => assignments.filter((item) => `${item.title} ${item.description} ${item.course}`.toLowerCase().includes(search.trim().toLowerCase())), [assignments, search]);
  const visibleResources = useMemo(() => resources.filter((item) => `${item.title} ${item.description} ${item.course}`.toLowerCase().includes(search.trim().toLowerCase())), [resources, search]);
  const visibleAttendance = useMemo(() => attendance.filter((item) => `${item.title} ${item.course}`.toLowerCase().includes(search.trim().toLowerCase())), [attendance, search]);
  const visibleNotifications = useMemo(() => notifications.filter((item) => `${item.title} ${item.body} ${item.kind}`.toLowerCase().includes(search.trim().toLowerCase())), [notifications, search]);

  const createItem = async (event: FormEvent<HTMLFormElement>, endpoint: string, data: Record<string, string>) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    setSaving(true);
    setError("");
    try {
      await request(endpoint, { method: "POST", body: JSON.stringify(data) });
      formElement.reset();
      await load();
    } catch (err: unknown) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const removeItem = async (endpoint: string) => {
    setError("");
    try {
      await request(endpoint, { method: "DELETE" });
      if (selectedSession && endpoint.includes(selectedSession)) {
        setSelectedSession("");
        setRoster([]);
      }
      await load();
    } catch (err: unknown) {
      setError(errorMessage(err));
    }
  };

  const submitAssignment = async (assignmentId: string) => {
    const content = submissionDrafts[assignmentId] || "";
    setSaving(true);
    setError("");
    try {
      const result = await request<{ submission: AssignmentSubmission }>(`/campus/assignments/${assignmentId}/submissions`, {
        method: "POST",
        body: JSON.stringify({ content })
      });
      setSubmissions((current) => [...current.filter((item) => item.assignment !== assignmentId), result.submission]);
    } catch (err: unknown) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const openRoster = async (sessionId: string) => {
    if (selectedSession === sessionId) {
      setSelectedSession("");
      setRoster([]);
      return;
    }
    setSelectedSession(sessionId);
    setRosterLoading(true);
    setError("");
    try {
      const result = await request<{ students: AttendanceRosterStudent[] }>(`/campus/attendance/${sessionId}/roster`);
      setRoster(result.students);
    } catch (err: unknown) {
      setError(errorMessage(err));
      setRoster([]);
    } finally {
      setRosterLoading(false);
    }
  };

  const updateAttendance = async (studentId: string, status: string) => {
    if (!selectedSession) return;
    setError("");
    try {
      await request(`/campus/attendance/${selectedSession}/records`, {
        method: "PUT",
        body: JSON.stringify({ studentId, status })
      });
      setRoster((current) => current.map((student) => student.id === studentId ? { ...student, status: status as AttendanceRosterStudent["status"] } : student));
      setAttendance((current) => current.map((session) => session._id === selectedSession
        ? { ...session, recordCount: (session.recordCount || 0) + (roster.find((student) => student.id === studentId)?.status === "unmarked" ? 1 : 0), presentCount: Math.max(0, (session.presentCount || 0) + (status === "present" ? 1 : 0) - (roster.find((student) => student.id === studentId)?.status === "present" ? 1 : 0)) }
        : session));
    } catch (err: unknown) {
      setError(errorMessage(err));
    }
  };

  const markNotificationRead = async (notification: CampusNotification) => {
    if (notification.read) return;
    setError("");
    try {
      await request(`/campus/notifications/${notification._id}/read`, { method: "PUT" });
      setNotifications((current) => current.map((item) => item._id === notification._id ? { ...item, read: true } : item));
    } catch (err: unknown) {
      setError(errorMessage(err));
    }
  };

  const openSubmissions = async (assignmentId: string) => {
    setError("");
    try {
      const result = await request<{ submissions: AssignmentSubmission[] }>(`/campus/assignments/${assignmentId}/submissions`);
      setSubmissions((current) => [...current.filter((item) => !result.submissions.some((submission) => submission._id === item._id)), ...result.submissions]);
    } catch (err: unknown) {
      setError(errorMessage(err));
    }
  };

  const unreadCount = notifications.filter((item) => !item.read).length;

  useEditorialMotion(() => {
    revealClipElements(".page-title h1");
    gsap.from(".page-title p, .campus-tab", {
      y: 14,
      opacity: 0,
      duration: 0.5,
      stagger: 0.04,
      ease: EASE_EDITORIAL,
      clearProps: "transform,opacity"
    });
  }, pageRef);

  useEditorialMotion(
    () => {
      if (loading) return;
      const items = Array.from(pageRef.current?.querySelectorAll(".feature-card, .feature-row, .notification-card") ?? []);
      revealCardBatch(items, { stagger: 0.05 });
    },
    pageRef,
    [loading, tab, search]
  );

  return (
    <div ref={pageRef} className="campus-page">
      <div className="page-title">
        <div className="section-kicker">CAMPUS LIFE</div>
        <h1>Campus hub</h1>
        <p>Events, coursework, attendance, and learning resources in one place.</p>
      </div>
      {error && <div className="notice notice-error" role="alert">{error}</div>}
      <div className="campus-tabs" role="tablist" aria-label="Campus features">
        {tabs.map((item) => (
          <button key={item.id} role="tab" aria-selected={tab === item.id} className={`campus-tab${tab === item.id ? " active" : ""}`} onClick={() => setTab(item.id)}>
            {item.label}{item.id === "notifications" && unreadCount > 0 && <span className="campus-tab-count">{unreadCount}</span>}
          </button>
        ))}
      </div>
      <label className="search-field campus-search"><Search size={16} /><input type="search" placeholder={`Search ${tabs.find((item) => item.id === tab)?.label.toLowerCase()}…`} aria-label="Search current campus section" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
      {loading ? <div className="loading-inline"><span className="spinner" /> Loading campus workspace…</div> : (
        <div className="campus-content">
          {tab === "events" && <>
            {canManage && <details className="feature-composer"><summary><Plus size={16} /> Create event</summary><form onSubmit={(event) => {
              const form = new FormData(event.currentTarget);
              void createItem(event, "/campus/events", { title: String(form.get("title")), description: String(form.get("description")), location: String(form.get("location")), startsAt: String(form.get("startsAt")) });
            }}>
              <label className="field"><span>Event name</span><input name="title" maxLength={120} required /></label><label className="field"><span>Location</span><input name="location" maxLength={160} required /></label><label className="field"><span>Date and time</span><input name="startsAt" type="datetime-local" defaultValue={localDateTime()} required /></label><label className="field"><span>Details</span><textarea name="description" rows={3} maxLength={2000} required /></label><button className="button button-primary" disabled={saving}>{saving ? "Saving…" : "Publish event"}</button>
            </form></details>}
            <div className="feature-grid">{visibleEvents.map((item) => <article className="feature-card" key={item._id}><div className="feature-card-icon"><CalendarDays size={18} /></div><div className="feature-card-meta">{new Date(item.startsAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</div><h2>{item.title}</h2><p>{item.description}</p><div className="feature-card-footer"><span>{item.location} · {item.createdBy?.name || "Campus"}</span>{canManage && (user.role === "admin" || createdByMe(item, user.id)) && <button className="icon-btn delete-btn" aria-label={`Delete ${item.title}`} onClick={() => void removeItem(`/campus/events/${item._id}`)}><Trash2 size={15} /></button>}</div></article>)}</div>
            {!visibleEvents.length && <div className="table-empty">{search ? "No events match your search." : "No events have been posted yet."}</div>}
          </>}

          {tab === "assignments" && <>
            {canManage && <details className="feature-composer"><summary><Plus size={16} /> Create assignment</summary><form onSubmit={(event) => {
              const form = new FormData(event.currentTarget);
              void createItem(event, "/campus/assignments", { title: String(form.get("title")), description: String(form.get("description")), course: String(form.get("course")), dueAt: String(form.get("dueAt")) });
            }}>
              <label className="field"><span>Assignment title</span><input name="title" maxLength={120} required /></label><label className="field"><span>Course / department</span><input name="course" defaultValue={user.department} maxLength={100} required /></label><label className="field"><span>Due date</span><input name="dueAt" type="datetime-local" defaultValue={localDateTime()} required /></label><label className="field"><span>Instructions</span><textarea name="description" rows={3} maxLength={3000} required /></label><button className="button button-primary" disabled={saving}>{saving ? "Saving…" : "Publish assignment"}</button>
            </form></details>}
            <div className="feature-list">{visibleAssignments.map((item) => {
              const ownSubmission = submissions.find((submission) => submission.assignment === item._id);
              const assignmentSubmissions = submissions.filter((submission) => submission.assignment === item._id && submission.student);
              return <article className="feature-row" key={item._id}><div className="feature-row-icon"><FileText size={18} /></div><div className="feature-row-main"><div className="feature-card-meta">{item.course} · Due {new Date(item.dueAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</div><h2>{item.title}</h2><p>{item.description}</p><span className="feature-byline">Posted by {item.createdBy?.name || "Faculty"}</span>
                {user.role === "student" && <div className="submission-form"><label className="field"><span>Your submission {ownSubmission && <em>Last submitted {new Date(ownSubmission.submittedAt).toLocaleString()}</em>}</span><textarea rows={3} maxLength={4000} value={submissionDrafts[item._id] ?? ownSubmission?.content ?? ""} onChange={(event) => setSubmissionDrafts((current) => ({ ...current, [item._id]: event.target.value }))} placeholder="Write your response or paste a shareable document link." /></label><button className="button button-primary" disabled={saving || !(submissionDrafts[item._id] ?? ownSubmission?.content ?? "").trim()} onClick={() => void submitAssignment(item._id)}>{ownSubmission ? "Update submission" : "Submit assignment"}</button></div>}
                {canManage && (user.role === "admin" || createdByMe(item, user.id)) && <div className="assignment-actions"><button className="text-action" onClick={() => void openSubmissions(item._id)}>View submissions</button><button className="icon-btn delete-btn" aria-label={`Delete ${item.title}`} onClick={() => void removeItem(`/campus/assignments/${item._id}`)}><Trash2 size={15} /></button></div>}
                {!!assignmentSubmissions.length && <div className="submission-results">{assignmentSubmissions.map((submission) => <div key={submission._id}><strong>{submission.student?.name || "Student"} · {submission.student?.email}</strong><p>{submission.content}</p><small>{new Date(submission.submittedAt).toLocaleString()}</small></div>)}</div>}
              </div></article>;
            })}</div>
            {!visibleAssignments.length && <div className="table-empty">{search ? "No assignments match your search." : "No assignments have been posted yet."}</div>}
          </>}

          {tab === "resources" && <>
            {canManage && <details className="feature-composer"><summary><Plus size={16} /> Add notes or resource</summary><form onSubmit={(event) => {
              const form = new FormData(event.currentTarget);
              void createItem(event, "/campus/resources", { title: String(form.get("title")), description: String(form.get("description")), course: String(form.get("course")), url: String(form.get("url")) });
            }}>
              <label className="field"><span>Resource title</span><input name="title" maxLength={120} required /></label><label className="field"><span>Course / department</span><input name="course" defaultValue={user.department} maxLength={100} required /></label><label className="field"><span>Resource URL</span><input name="url" type="url" placeholder="https://…" maxLength={2048} required /></label><label className="field"><span>Description</span><textarea name="description" rows={3} maxLength={2000} required /></label><button className="button button-primary" disabled={saving}>{saving ? "Saving…" : "Share resource"}</button>
            </form></details>}
            <div className="feature-grid">{visibleResources.map((item) => <article className="feature-card" key={item._id}><div className="feature-card-icon"><BookOpen size={18} /></div><div className="feature-card-meta">{item.course}</div><h2>{item.title}</h2><p>{item.description}</p><div className="resource-actions"><a className="resource-link" href={item.url} target="_blank" rel="noreferrer">Open resource <ArrowUpRight size={14} /></a>{canManage && (user.role === "admin" || createdByMe(item, user.id)) && <button className="icon-btn delete-btn" aria-label={`Delete ${item.title}`} onClick={() => void removeItem(`/campus/resources/${item._id}`)}><Trash2 size={15} /></button>}</div><span className="feature-byline">Shared by {item.createdBy?.name || "Faculty"}</span></article>)}</div>
            {!visibleResources.length && <div className="table-empty">{search ? "No resources match your search." : "No learning resources have been shared yet."}</div>}
          </>}

          {tab === "attendance" && <>
            {canManage && <details className="feature-composer"><summary><Plus size={16} /> Create attendance session</summary><form onSubmit={(event) => {
              const form = new FormData(event.currentTarget);
              void createItem(event, "/campus/attendance", { title: String(form.get("title")), course: String(form.get("course")), heldAt: String(form.get("heldAt")) });
            }}>
              <label className="field"><span>Class / session name</span><input name="title" maxLength={120} required /></label><label className="field"><span>Course / department</span><input name="course" defaultValue={user.department} maxLength={100} required /></label><label className="field"><span>Class date and time</span><input name="heldAt" type="datetime-local" defaultValue={localDateTime()} required /></label><button className="button button-primary" disabled={saving}>{saving ? "Saving…" : "Create session"}</button>
            </form></details>}
            <div className="feature-list">{visibleAttendance.map((item) => <article className="feature-row attendance-row" key={item._id}><div className="feature-row-icon"><ClipboardCheck size={18} /></div><div className="feature-row-main"><div className="feature-card-meta">{item.course} · {new Date(item.heldAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</div><h2>{item.title}</h2>{user.role === "student" ? <span className={`attendance-status ${item.status || "unmarked"}`}>{item.status ? item.status[0].toUpperCase() + item.status.slice(1) : "Not recorded"}</span> : <p>{item.presentCount ?? 0} present · {item.recordCount ?? 0} marked {item.createdBy?.name ? `· ${item.createdBy.name}` : ""}</p>}{canManage && <div className="assignment-actions"><button className="text-action" onClick={() => void openRoster(item._id)}>{selectedSession === item._id ? "Hide class roster" : "Manage class roster"}</button>{(user.role === "admin" || createdByMe(item, user.id)) && <button className="icon-btn delete-btn" aria-label={`Delete ${item.title}`} onClick={() => void removeItem(`/campus/attendance/${item._id}`)}><Trash2 size={15} /></button>}</div>}
                {selectedSession === item._id && <div className="roster-list">{rosterLoading ? <span>Loading roster…</span> : roster.length ? roster.map((student) => <label className="roster-row" key={student.id}><span>{student.name}<small>{student.email}</small></span><select value={student.status === "unmarked" ? "" : student.status} onChange={(event) => void updateAttendance(student.id, event.target.value)}><option value="" disabled>Mark attendance</option><option value="present">Present</option><option value="absent">Absent</option><option value="late">Late</option></select></label>) : <span>No active students in this course/department.</span>}</div>}
              </div></article>)}</div>
            {!visibleAttendance.length && <div className="table-empty">{search ? "No attendance sessions match your search." : "No attendance sessions have been created yet."}</div>}
          </>}

          {tab === "notifications" && <>
            <div className="notification-list">{visibleNotifications.map((item) => <article className={`notification-card${item.read ? "" : " notification-unread"}`} key={item._id}><span className="notification-icon"><Bell size={16} /></span><div className="notification-copy"><div className="feature-card-meta">{item.kind} · {new Date(item.createdAt).toLocaleString()}</div><h2>{item.title}</h2><p>{item.body}</p><div className="notification-actions"><Link to={item.target} onClick={() => void markNotificationRead(item)}>Open update <ArrowUpRight size={14} /></Link>{!item.read && <button className="text-action" onClick={() => void markNotificationRead(item)}><Check size={14} /> Mark read</button>}</div></div></article>)}</div>
            {!visibleNotifications.length && <div className="table-empty">{search ? "No notifications match your search." : "You’re all caught up. New campus updates will appear here."}</div>}
          </>}
        </div>
      )}
    </div>
  );
}
