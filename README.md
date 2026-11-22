# CampusHub

CampusHub is a college community application built with MongoDB, Express, React, and Node.js. Students, faculty, and administrators get role-appropriate dashboards and tools for campus updates and coursework.

## Features

- Student registration and sign-in with hashed passwords and signed sessions. Public registration always creates a student account.
- Admin-provisioned faculty accounts, with account suspension and restoration for students and faculty.
- Student dashboard with campus announcements, saved/read tracking, search, category filters, sorting, and campus activity summaries.
- Faculty dashboard for publishing announcements, events, assignments, attendance sessions, and learning resources.
- Event listings with date, location, search, and faculty/admin publishing.
- Assignments with due dates, student text/link submissions, and private submission review for the assignment's faculty owner or administrators.
- Attendance sessions with department-based class rosters and present/absent/late records.
- Notes and learning resources shared as validated HTTP/HTTPS links.
- Persistent in-app notifications for new announcements, events, assignments, and resources, with per-user read state.
- Admin analytics for students, faculty, announcements, events, assignments, resources, and attendance, plus department summaries.
- Role-based API authorization: only faculty and administrators can publish/manage campus materials; administrators provision faculty accounts.
- Responsive interface for desktop and mobile.

## Project layout

- `frontend/` - React application and Vite configuration.
- `backend/` - Express API, MongoDB models, routes, and admin seeding script.
- `.env.example` - Local environment configuration template.
