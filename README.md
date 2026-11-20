# CampusHub

A college mini-project built with MongoDB, Express, React, and Node.js. CampusHub gives students a shared home for campus announcements and profile details, with a protected admin workspace for managing student access and publishing updates.

## Features

- Student registration and sign-in with hashed passwords and signed sessions.
- Student profiles with editable course and year-of-study details.
- Campus, academic, and events announcements visible to signed-in users.
- Search and category filters for announcements, with per-student saved updates that persist across sessions.
- Per-student read/unread tracking, unread counts, and a one-click mark-all-read action.
- Sort announcements by newest or oldest, and share an update through the device share menu or clipboard.
- Admin dashboard with community stats, department counts, student search, and account suspension/restoration.
- Admin announcement publishing and deletion.
- Responsive interface for desktop and mobile.
- Public registration always creates a student account. Admin access is provisioned separately.

## Project layout
text
frontend ->     React application and Vite configuration
backend ->    Express API, MongoDB models, routes, and admin seeding script
.env.example  Local environment configuration template
