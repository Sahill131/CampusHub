import { useEffect, useRef, useState } from "react";
import {
  BookOpen, CalendarDays, LayoutDashboard, LogOut, Menu, ShieldCheck, Sparkles, Users, X
} from "lucide-react";
import { Navigate, NavLink, Route, Routes, useLocation } from "react-router-dom";
import { useAuthenticatedUser } from "./auth";
import { Avatar, Brand } from "./components";
import { EASE_EDITORIAL, gsap, useEditorialMotion } from "./motion";
import AdminPanel from "./pages/AdminPanel";
import Dashboard from "./pages/Dashboard";
import CampusPage from "./pages/CampusPage";
import FacultyDashboard from "./pages/FacultyDashboard";
import Profile from "./pages/Profile";
import { errorMessage, request } from "./api";

function Sidebar() {
  const { user, signOut } = useAuthenticatedUser();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationError, setNotificationError] = useState("");
  useEffect(() => {
    request<{ notifications: Array<{ read: boolean }> }>("/campus/notifications")
      .then(({ notifications }) => {
        setUnreadCount(notifications.filter((item) => !item.read).length);
        setNotificationError("");
      })
      .catch((err: unknown) => setNotificationError(errorMessage(err)));
  }, [location.pathname, location.search]);
  useEffect(() => setOpen(false), [location.pathname]);

  return (
    <>
      <button className="mobile-menu" onClick={() => setOpen(!open)} aria-label="Toggle navigation menu" aria-expanded={open}>
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>
      {open && <button className="mobile-scrim" onClick={() => setOpen(false)} aria-label="Close navigation menu" />}
      <aside className={`sidebar${open ? " sidebar-open" : ""}`}>
        <Brand />
        <div className="side-label">MENU</div>
        <nav className="side-nav" aria-label="Primary">
          <NavLink to="/dashboard" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
            <LayoutDashboard size={18} /> <span>Overview</span>
          </NavLink>
          <NavLink to="/campus" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
            <BookOpen size={18} /> <span>Campus hub</span>{unreadCount > 0 && <span className="nav-count">{unreadCount}</span>}
          </NavLink>
          {user.role === "faculty" && (
            <NavLink to="/faculty" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
              <CalendarDays size={18} /> <span>Faculty dashboard</span>
            </NavLink>
          )}
          <NavLink to="/profile" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
            <Users size={18} /> <span>My profile</span>
          </NavLink>
          {user.role === "admin" && (
            <NavLink to="/admin" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
              <ShieldCheck size={18} /> <span>Admin panel</span>
            </NavLink>
          )}
        </nav>
        {notificationError && <div className="sidebar-notice" role="status">{notificationError}</div>}
        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <span className="help-icon"><Sparkles size={16} /></span>
            <strong>Campus life, simplified.</strong>
            <p>Everything you need to stay connected.</p>
          </div>
          <div className="sidebar-user">
            <Avatar name={user.name} small />
            <div className="sidebar-user-info"><strong>{user.name}</strong><span>{user.role === "admin" ? "Administrator" : user.role === "faculty" ? `Faculty · ${user.department}` : user.department}</span></div>
            <button className="icon-btn logout-btn" onClick={signOut} title="Sign out" aria-label="Sign out"><LogOut size={17} /></button>
          </div>
        </div>
      </aside>
    </>
  );
}

function Topbar() {
  const { user } = useAuthenticatedUser();
  const location = useLocation();
  const pageName = location.pathname.startsWith("/admin") ? "Admin panel"
    : location.pathname.startsWith("/profile") ? "My profile"
      : location.pathname.startsWith("/faculty") ? "Faculty dashboard"
        : location.pathname.startsWith("/campus") ? "Campus hub" : "Overview";
  return (
    <header className="topbar">
      <div className="breadcrumbs">Workspace <span>/</span> <strong>{pageName}</strong></div>
      <div className="topbar-right">
        <span className="today-label"><CalendarDays size={15} /> {new Date().toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</span>
        <span className="topbar-divider" />
        <div className="top-user">
          <Avatar name={user.name} small />
          <span>{user.name.split(" ")[0]}</span>
          <span className="top-user-role">{user.role === "admin" ? "Admin" : user.role === "faculty" ? "Faculty" : "Student"}</span>
        </div>
      </div>
    </header>
  );
}

export default function Workspace() {
  const { user } = useAuthenticatedUser();
  const location = useLocation();
  const shellRef = useRef<HTMLDivElement>(null);

  useEditorialMotion(() => {
    gsap.from(".sidebar .brand, .sidebar .side-label, .sidebar .nav-link, .sidebar-bottom", {
      x: -14,
      opacity: 0,
      duration: 0.55,
      stagger: 0.045,
      ease: EASE_EDITORIAL,
      clearProps: "transform,opacity"
    });
    gsap.from(".topbar", {
      y: -12,
      opacity: 0,
      duration: 0.5,
      ease: EASE_EDITORIAL,
      clearProps: "transform,opacity"
    });
  }, shellRef);

  useEditorialMotion(
    () => {
      gsap.from(".page-wrap", {
        y: 12,
        opacity: 0,
        duration: 0.45,
        ease: "power3.out",
        clearProps: "transform,opacity"
      });
    },
    shellRef,
    [location.pathname]
  );

  return (
    <div ref={shellRef} className="app-shell">
      <div className="scroll-progress" aria-hidden="true" />
      <a href="#main-content" className="skip-link visually-hidden">Skip to main content</a>
      <Sidebar />
      <main id="main-content" className="main-area" tabIndex={-1}>
        <Topbar />
        <div className="page-wrap">
          <Routes>
            <Route path="dashboard" element={user.role === "faculty" ? <FacultyDashboard /> : user.role === "admin" ? <AdminPanel /> : <Dashboard />} />
            <Route path="campus" element={<CampusPage />} />
            <Route path="faculty" element={user.role === "faculty" || user.role === "admin" ? <FacultyDashboard /> : <Navigate to="/dashboard" replace />} />
            <Route path="profile" element={<Profile />} />
            <Route
              path="admin"
              element={user.role === "admin" ? <AdminPanel /> : <Navigate to="/dashboard" replace />}
            />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </div>
        <footer className="footer-note">Made for campus life <span>·</span> CampusHub © {new Date().getFullYear()}</footer>
      </main>
    </div>
  );
}
