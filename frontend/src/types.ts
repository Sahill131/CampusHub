export type UserRole = "student" | "faculty" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  department: string;
  year: string;
  role: UserRole;
  active: boolean;
  createdAt?: string;
}

export interface Announcement {
  _id: string;
  title: string;
  body: string;
  category: "Campus" | "Academic" | "Events";
  author?: { name: string } | null;
  createdAt: string;
}

export interface AnnouncementFeed {
  announcements: Announcement[];
  savedAnnouncementIds: string[];
}

export interface AdminSummary {
  totalStudents: number;
  activeStudents: number;
  totalFaculty: number;
  announcementCount: number;
  eventCount: number;
  assignmentCount: number;
  resourceCount: number;
  attendanceSessionCount: number;
  departments: Array<{ name: string; count: number }>;
}

export interface EventItem {
  _id: string;
  title: string;
  description: string;
  location: string;
  startsAt: string;
  createdBy?: { _id?: string; name: string } | null;
}

export interface AssignmentItem {
  _id: string;
  title: string;
  description: string;
  course: string;
  dueAt: string;
  createdBy?: { _id?: string; name: string } | null;
}

export interface AssignmentSubmission {
  _id: string;
  assignment: string;
  content: string;
  submittedAt: string;
  student?: { name: string; email: string; department: string };
}

export interface ResourceItem {
  _id: string;
  title: string;
  description: string;
  course: string;
  url: string;
  createdBy?: { _id?: string; name: string } | null;
}

export interface AttendanceItem {
  _id: string;
  title: string;
  course: string;
  heldAt: string;
  status?: "present" | "absent" | "late" | null;
  recordCount?: number;
  presentCount?: number;
  createdBy?: { _id?: string; name: string } | null;
}

export interface AttendanceRosterStudent {
  id: string;
  name: string;
  email: string;
  status: "present" | "absent" | "late" | "unmarked";
}

export interface CampusNotification {
  _id: string;
  title: string;
  body: string;
  kind: "announcement" | "event" | "assignment" | "resource";
  target: string;
  createdAt: string;
  read: boolean;
}

export interface FacultySummary {
  announcements: number;
  events: number;
  assignments: number;
  resources: number;
  attendanceSessions: number;
}

export interface RegistrationForm {
  name: string;
  email: string;
  password: string;
  department: string;
  year: string;
}

export interface AnnouncementDraft {
  title: string;
  body: string;
  category: Announcement["category"];
}
