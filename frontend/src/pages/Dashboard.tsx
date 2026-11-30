import { useEffect, useRef, useState } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  Bell,
  BookOpen,
  Bookmark,
  Check,
  CheckCheck,
  CircleCheck,
  Search,
  Share2,
  Sparkles
} from "lucide-react";
import { Link } from "react-router-dom";
import { errorMessage, request } from "../api";
import { useAuthenticatedUser } from "../auth";
import {
  animateNumericCounters,
  bindMagneticHover,
  bindPointerParallax,
  EASE_EDITORIAL,
  gsap,
  revealCardBatch,
  revealClipElements,
  useEditorialMotion
} from "../motion";
import type { Announcement, AnnouncementFeed, AssignmentItem, AttendanceItem, CampusNotification, EventItem, ResourceItem } from "../types";
import "./Dashboard.css";

type AnnouncementFilter = "All" | Announcement["category"] | "Saved" | "Unread";
type AnnouncementSort = "newest" | "oldest";

function AnnouncementCard({
  item,
  isSaved,
  isRead,
  saving,
  onToggleSave,
  onToggleRead,
  onShare
}: {
  item: Announcement;
  isSaved: boolean;
  isRead: boolean;
  saving: boolean;
  onToggleSave: (item: Announcement) => void;
  onToggleRead: (item: Announcement) => void;
  onShare: (item: Announcement) => void;
}) {
  const categoryClass = item.category.toLowerCase();
  return (
    <article className={`announcement-card${isRead ? "" : " announcement-unread"}`}>
      <div className="announcement-top">
        <span className={`category-tag ${categoryClass}`}>{item.category}</span>
        <div className="announcement-card-tools">
          {!isRead && <span className="unread-dot" aria-label="Unread" />}
          <button
            className={`icon-btn save-announcement${isSaved ? " is-saved" : ""}`}
            onClick={() => onToggleSave(item)}
            disabled={saving}
            aria-label={isSaved ? `Remove ${item.title} from saved announcements` : `Save ${item.title}`}
            aria-pressed={isSaved}
            title={isSaved ? "Remove from saved" : "Save for later"}
          >
            <Bookmark size={16} fill={isSaved ? "currentColor" : "none"} />
          </button>
        </div>
      </div>
      <h3>{item.title}</h3>
      <p>{item.body}</p>
      <div className="announcement-meta"><span className="meta-avatar">{(item.author?.name || "C")[0]}</span><span>{item.author?.name || "CampusHub"}</span><span className="meta-dot">·</span><time>{new Date(item.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</time></div>
      <div className="announcement-actions">
        <button className={`announcement-action${isRead ? " is-read" : ""}`} onClick={() => onToggleRead(item)} aria-pressed={isRead}>
          {isRead ? <CheckCheck size={14} /> : <CircleCheck size={14} />}
          {isRead ? "Read" : "Mark as read"}
        </button>
        <button className="announcement-action" onClick={() => onShare(item)}>
          <Share2 size={14} /> Share
        </button>
      </div>
    </article>
  );
}

export default function Dashboard() {
  const { user } = useAuthenticatedUser();
  const pageRef = useRef<HTMLDivElement>(null);
  const bannerRef = useRef<HTMLElement>(null);
  const readStorageKey = `campushub-read-announcements:${user.id}`;
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [savedAnnouncements, setSavedAnnouncements] = useState<Announcement[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [readIds, setReadIds] = useState<string[]>(() => {
    const stored = localStorage.getItem(readStorageKey);
    if (!stored) return [];
    try {
      const parsed: unknown = JSON.parse(stored);
      return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
    } catch {
      return [];
    }
  });
  const [savingId, setSavingId] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<AnnouncementFilter>("All");
  const [sort, setSort] = useState<AnnouncementSort>("newest");
  const [error, setError] = useState("");
  const [shareMessage, setShareMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [campusData, setCampusData] = useState<{ events: EventItem[]; assignments: AssignmentItem[]; resources: ResourceItem[]; attendance: AttendanceItem[]; notifications: CampusNotification[] } | null>(null);

  useEffect(() => {
    Promise.all([
      request<AnnouncementFeed>("/announcements"),
      request<{ announcements: Announcement[] }>("/announcements/saved")
    ])
      .then(([feed, savedFeed]) => {
        setAnnouncements(feed.announcements);
        setSavedIds(feed.savedAnnouncementIds);
        setSavedAnnouncements(savedFeed.announcements);
      })
      .catch((error: unknown) => setError(errorMessage(error)))
      .finally(() => setLoading(false));

    Promise.all([
      request<{ events: EventItem[] }>("/campus/events"),
      request<{ assignments: AssignmentItem[] }>("/campus/assignments"),
      request<{ resources: ResourceItem[] }>("/campus/resources"),
      request<{ sessions: AttendanceItem[] }>("/campus/attendance"),
      request<{ notifications: CampusNotification[] }>("/campus/notifications")
    ])
      .then(([eventData, assignmentData, resourceData, attendanceData, notificationData]) => {
        setCampusData({
          events: eventData.events.filter((item) => Date.parse(item.startsAt) >= Date.now()),
          assignments: assignmentData.assignments,
          resources: resourceData.resources,
          attendance: attendanceData.sessions,
          notifications: notificationData.notifications
        });
      })
      .catch((error: unknown) => setError(errorMessage(error)))
  }, []);

  const toggleSaved = async (item: Announcement) => {
    const id = item._id;
    const wasSaved = savedIds.includes(id);
    setSavingId(id);
    setError("");
    try {
      await request(`/announcements/${id}/saved`, { method: wasSaved ? "DELETE" : "PUT" });
      setSavedIds((current) => wasSaved ? current.filter((savedId) => savedId !== id) : [...current, id]);
      setSavedAnnouncements((current) => wasSaved
        ? current.filter((item) => item._id !== id)
        : [...current, item]);
    } catch (err: unknown) {
      setError(errorMessage(err));
    } finally {
      setSavingId("");
    }
  };

  const updateReadIds = (next: string[]) => {
    setReadIds(next);
    setError("");
    try {
      localStorage.setItem(readStorageKey, JSON.stringify(next));
    } catch {
      setError("Reading progress could not be saved in this browser.");
    }
  };

  const toggleRead = (item: Announcement) => {
    const isRead = readIds.includes(item._id);
    updateReadIds(isRead ? readIds.filter((id) => id !== item._id) : [...readIds, item._id]);
  };

  const markAllRead = () => {
    updateReadIds([...new Set([...readIds, ...announcements.map((item) => item._id)])]);
  };

  const shareAnnouncement = async (item: Announcement) => {
    setError("");
    setShareMessage("");
    try {
      if (navigator.share) {
        await navigator.share({
          title: item.title,
          text: item.body,
          url: `${window.location.origin}/dashboard`
        });
        setShareMessage("Announcement shared.");
      } else {
        await navigator.clipboard.writeText(`${item.title}\n${item.body}\n${window.location.origin}/dashboard`);
        setShareMessage("Announcement copied to your clipboard.");
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setError(errorMessage(err));
    }
  };

  const normalizedSearch = search.trim().toLowerCase();
  const sourceAnnouncements = filter === "Saved" ? savedAnnouncements : announcements;
  const unreadCount = announcements.filter((item) => !readIds.includes(item._id)).length;
  const visibleAnnouncements = sourceAnnouncements.filter((item) => {
    const matchesFilter = filter === "All"
      || filter === "Saved"
      || (filter === "Unread" ? !readIds.includes(item._id) : item.category === filter);
    const searchableText = `${item.title} ${item.body} ${item.category} ${item.author?.name || ""}`.toLowerCase();
    return matchesFilter && (!normalizedSearch || searchableText.includes(normalizedSearch));
  }).sort((first, second) => {
    const difference = Date.parse(first.createdAt) - Date.parse(second.createdAt);
    return sort === "newest" ? -difference : difference;
  });

  useEditorialMotion(
    ({ isFinePointer }) => {
      const tl = gsap.timeline();
      tl.from(".welcome-row .eyebrow", {
        y: 10,
        opacity: 0,
        duration: 0.45,
        ease: EASE_EDITORIAL,
        clearProps: "transform,opacity"
      })
        .add(revealClipElements(".welcome-row h1, .banner-copy h2", { stagger: 0.08 }), "-=0.25")
        .from(
          ".welcome-row p, .welcome-row .button, .welcome-banner, .banner-tag, .banner-copy > p, .banner-link",
          {
            y: 18,
            opacity: 0,
            duration: 0.6,
            stagger: 0.045,
            ease: EASE_EDITORIAL,
            clearProps: "transform,opacity"
          },
          "-=0.65"
        )
        .from(
          ".art-ring, .art-orbit, .art-card, .art-sparkle",
          {
            scale: 0.88,
            y: 22,
            opacity: 0,
            duration: 0.75,
            stagger: 0.07,
            ease: "back.out(1.4)",
            clearProps: "transform,opacity"
          },
          "-=0.55"
        );

      const overviewLinks = Array.from(pageRef.current?.querySelectorAll(".student-campus-overview > a") ?? []);
      if (overviewLinks.length) revealCardBatch(overviewLinks, { stagger: 0.05 });

      const cleanups: Array<() => void> = [];
      if (isFinePointer && bannerRef.current) {
        cleanups.push(
          bindPointerParallax(bannerRef.current, [
            { target: ".art-card-top", xRange: 18, yRange: 12, rotateRange: 2.5 },
            { target: ".art-card-bottom", xRange: -16, yRange: -12, rotateRange: -2.5 },
            { target: ".art-ring, .art-orbit", xRange: 10, yRange: 8 },
            { target: ".art-sparkle", xRange: -22, yRange: -16, rotateRange: 15 }
          ])
        );
        const magneticTargets = Array.from(pageRef.current?.querySelectorAll<HTMLElement>(".welcome-row .button, .banner-link") ?? []);
        cleanups.push(bindMagneticHover(magneticTargets, 4));
      }
      return () => cleanups.forEach((fn) => fn());
    },
    pageRef
  );

  useEditorialMotion(
    () => {
      if (loading) return;
      const counters = Array.from(pageRef.current?.querySelectorAll(".pulse-copy strong") ?? []);
      animateNumericCounters(counters);
    },
    pageRef,
    [loading]
  );

  useEditorialMotion(
    () => {
      if (loading) return;
      const cards = Array.from(pageRef.current?.querySelectorAll(".announcement-card") ?? []);
      revealCardBatch(cards, { stagger: 0.055 });
    },
    pageRef,
    [loading, filter, sort, search, visibleAnnouncements.length]
  );

  return (
    <div ref={pageRef} className="dashboard-page">
      <section className="welcome-row">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> YOUR CAMPUS, CONNECTED</div>
          <h1>Good to see you, {user.name.split(" ")[0]} <span className="wave" aria-hidden="true"><Sparkles size={22} /></span></h1>
          <p>Here’s what’s happening around your campus today.</p>
        </div>
        <Link to="/profile" className="button button-outline">View profile <ArrowRight size={16} /></Link>
      </section>

      <section ref={bannerRef} className="welcome-banner">
        <div className="banner-copy">
          <span className="banner-tag"><Sparkles size={13} /> YOUR STUDENT SPACE</span>
          <h2>A little more connected.<br /><span>A lot more campus.</span></h2>
          <p>Stay in the loop with campus news, important updates, and the people around you.</p>
          <Link to="/profile" className="banner-link">Complete your profile <ArrowRight size={15} /></Link>
        </div>
        <div className="banner-art" aria-hidden="true">
          <div className="art-ring ring-one" /><div className="art-ring ring-two" />
          <div className="art-orbit"><span className="orbit-dot" /></div>
          <div className="art-card art-card-top"><span className="art-icon"><BookOpen size={17} /></span><span><b>Keep learning</b><small>Your next big idea</small></span><ArrowDownRight size={17} /></div>
          <div className="art-card art-card-bottom"><span className="art-check"><Check size={15} /></span><span><b>You’re all caught up</b><small>Campus updates await</small></span></div>
          <span className="art-sparkle"><Sparkles size={22} /></span>
        </div>
      </section>

      <section className="campus-pulse" aria-label="Your campus overview">
        <button className="pulse-stat" onClick={() => setFilter("All")}>
          <span className="pulse-icon pulse-icon-green"><Bell size={17} /></span>
          <span className="pulse-copy"><strong>{announcements.length}</strong><span>Campus updates</span></span>
          <ArrowRight size={15} className="pulse-arrow" />
        </button>
        <button className="pulse-stat" onClick={() => setFilter("Unread")}>
          <span className="pulse-icon pulse-icon-lime"><Sparkles size={17} /></span>
          <span className="pulse-copy"><strong>{unreadCount}</strong><span>Still unread</span></span>
          <ArrowRight size={15} className="pulse-arrow" />
        </button>
        <button className="pulse-stat" onClick={() => setFilter("Saved")}>
          <span className="pulse-icon pulse-icon-sand"><Bookmark size={17} /></span>
          <span className="pulse-copy"><strong>{savedAnnouncements.length}</strong><span>Saved for later</span></span>
          <ArrowRight size={15} className="pulse-arrow" />
        </button>
      </section>

      <section className="student-campus-overview" aria-label="Campus tools overview">
        <Link to="/campus?tab=events"><span className="section-kicker">NEXT EVENT</span><strong>{campusData?.events[0]?.title || "Explore campus events"}</strong><small>{campusData?.events[0] ? new Date(campusData.events[0].startsAt).toLocaleDateString(undefined, { dateStyle: "medium" }) : "See what’s coming up"}</small></Link>
        <Link to="/campus?tab=assignments"><span className="section-kicker">COURSEWORK</span><strong>{campusData?.assignments.length ?? "—"} assignments</strong><small>{campusData?.assignments[0] ? `Next due ${new Date(campusData.assignments[0].dueAt).toLocaleDateString()}` : "Check your course work"}</small></Link>
        <Link to="/campus?tab=attendance"><span className="section-kicker">ATTENDANCE</span><strong>{campusData?.attendance.filter((item) => item.status).length ?? "—"} records</strong><small>Review your attendance</small></Link>
        <Link to="/campus?tab=resources"><span className="section-kicker">LEARNING RESOURCES</span><strong>{campusData?.resources.length ?? "—"} shared resources</strong><small>Open notes and course links</small></Link>
        <Link to="/campus?tab=notifications"><span className="section-kicker">NOTIFICATIONS</span><strong>{campusData?.notifications.filter((item) => !item.read).length ?? "—"} unread updates</strong><small>View all campus notifications</small></Link>
      </section>

      <section className="section-heading">
        <div><div className="section-kicker">THE LATEST</div><h2>Campus Announcements</h2></div>
        <div className="announcement-heading-tools">
          {unreadCount > 0 && (
            <button className="mark-all-read" onClick={markAllRead}><CheckCheck size={14} /> Mark all read</button>
          )}
          <div className="live-pill"><span /> {unreadCount} UNREAD</div>
        </div>
      </section>

      {error && <div className="notice notice-error" role="alert">{error}</div>}
      {shareMessage && <div className="announcement-status" role="status">{shareMessage}</div>}
      <section className="announcement-tools" aria-label="Filter announcements">
        <label className="search-field announcement-search">
          <Search size={16} />
          <input
            type="search"
            placeholder="Search campus updates…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search announcements"
          />
        </label>
        <div className="announcement-tool-options">
          <div className="announcement-filters" role="group" aria-label="Announcement category">
            {(["All", "Campus", "Academic", "Events", "Saved", "Unread"] as const).map((option) => (
            <button
              key={option}
              className={`filter-chip${filter === option ? " active" : ""}`}
              onClick={() => setFilter(option)}
              aria-pressed={filter === option}
            >
              {option === "Saved" && <Bookmark size={13} />}
              {option === "Unread" && <CircleCheck size={13} />}
              {option}
              {option === "Saved" && <span className="saved-count">{savedAnnouncements.length}</span>}
              {option === "Unread" && <span className="saved-count">{unreadCount}</span>}
            </button>
            ))}
          </div>
          <label className="announcement-sort">
            <span>Sort</span>
            <select value={sort} onChange={(event) => setSort(event.target.value === "oldest" ? "oldest" : "newest")} aria-label="Sort announcements">
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
            </select>
          </label>
        </div>
      </section>
      {loading ? <div className="loading-inline"><span className="spinner" /> Loading announcements…</div> : (
        visibleAnnouncements.length ? (
          <div className="announcement-grid">
            {visibleAnnouncements.map((item) => (
              <AnnouncementCard
                key={item._id}
                item={item}
                isSaved={savedIds.includes(item._id)}
                isRead={readIds.includes(item._id)}
                saving={savingId === item._id}
                onToggleSave={toggleSaved}
                onToggleRead={toggleRead}
                onShare={shareAnnouncement}
              />
            ))}
          </div>
        ) : !error && (
          <div className="empty-state">
            <span className="empty-icon">{filter === "Saved" ? <Bookmark size={22} /> : <Bell size={22} />}</span>
            <h3>{announcements.length ? "No matching announcements" : "You’re all caught up"}</h3>
            <p>{announcements.length
              ? filter === "Saved" && !savedAnnouncements.length
                ? "Save updates with the bookmark button and they’ll be waiting here."
                : "Try another search or category to find what you’re looking for."
              : "When there’s news from campus, you’ll find it here."}</p>
          </div>
        )
      )}
    </div>
  );
}
