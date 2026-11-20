import { GraduationCap } from "lucide-react";
import type { ReactNode } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "./auth";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link className={`brand${compact ? " brand-compact" : ""}`} to="/">
      <span className="brand-mark"><GraduationCap size={21} strokeWidth={2.2} /></span>
      {!compact && <span>campus<span className="brand-light">hub</span></span>}
    </Link>
  );
}

export function Avatar({ name, small = false }: { name: string; small?: boolean }) {
  const initials = (name || "Student").split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  return <span className={`avatar${small ? " avatar-small" : ""}`}>{initials}</span>;
}

export function Protected({ admin = false, children }: { admin?: boolean; children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="screen-loading"><span className="spinner" /> Loading CampusHub…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (admin && user.role !== "admin") return <Navigate to="/dashboard" replace />;
  return children;
}
