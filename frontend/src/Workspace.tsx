import { useEffect, useState } from "react";
import {
  CalendarDays, ChevronDown, LayoutDashboard, LogOut, Menu, ShieldCheck, Sparkles, Users, X
} from "lucide-react";
import { Navigate, NavLink, Route, Routes, useLocation } from "react-router-dom";
import { useAuthenticatedUser } from "./auth";
import { Avatar, Brand } from "./components";
import AdminPanel from "./pages/AdminPanel";
import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";

function Sidebar() {
  const { user, signOut } = useAuthenticatedUser();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname]);

  return (
    <>
      <button className="mobile-menu" onClick={() => setOpen(!open)} aria-label="Toggle menu">
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>
      {open && <button className="mobile-scrim" onClick={() => setOpen(false)} aria-label="Close menu" />}
      <aside className={`sidebar${open ? " sidebar-open" : ""}`}>
        <Brand />
        <div className="side-label">MENU</div>
        <nav className="side-nav">
          <NavLink to="/dashboard" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
            <LayoutDashboard size={18} /> <span>Overview</span>
          </NavLink>
          <NavLink to="/profile" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
            <Users size={18} /> <span>My profile</span>
          </NavLink>
          {user.role === "admin" && (
            <NavLink to="/admin" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
              <ShieldCheck size={18} /> <span>Admin panel</span>
            </NavLink>
          )}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <span className="help-icon"><Sparkles size={16} /></span>
            <strong>Campus life, simplified.</strong>
            <p>Everything you need to stay connected.</p>
          </div>
          <div className="sidebar-user">
            <Avatar name={user.name} small />
            <div className="sidebar-user-info"><strong>{user.name}</strong><span>{user.role === "admin" ? "Administrator" : user.department}</span></div>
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
  const isAdmin = location.pathname.startsWith("/admin");
  return (
    <header className="topbar">
      <div className="breadcrumbs">Workspace <span>/</span> <strong>{isAdmin ? "Admin panel" : location.pathname.includes("profile") ? "My profile" : "Overview"}</strong></div>
      <div className="topbar-right">
        <span className="today-label"><CalendarDays size={15} /> {new Date().toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</span>
        <span className="topbar-divider" />
        <div className="top-user"><Avatar name={user.name} small /><span>{user.name.split(" ")[0]}</span><ChevronDown size={14} /></div>
      </div>
    </header>
  );
}

export default function Workspace() {
  const { user } = useAuthenticatedUser();
  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-area">
        <Topbar />
        <div className="page-wrap">
          <Routes>
            <Route path="dashboard" element={<Dashboard />} />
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
