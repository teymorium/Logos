# LOGOStik Academy

A five-subject learning workspace prototype integrated with the existing static LOGOStik site.

## Subjects
- Mathematics
- Physics
- Biology
- Chemistry
- Geology

## Current implementation
- Responsive RTL interface using the site's existing Vazirmatn font and brand assets.
- Shared subject/course/chapter/lesson structure.
- Student workspace with local enrollment, lesson completion, notes, quiz attempts and progress summary.
- Teacher-mode demo for creating courses, chapters and lessons.
- Admin-mode overview placeholder.
- Theme preference shared through the existing `logos-theme` localStorage key.
- All demo data is stored in the current browser using `logos-academy-v1`.

## Important limitations
This is a **front-end prototype**, not a production multi-user learning management system. Role selection is a demonstration only; it is not authentication or authorization. Browser storage is device-local and editable by the user. Quiz answers and scores are evaluated client-side and are not suitable for official grading. The video area is a clearly marked placeholder; no video is uploaded or streamed.

## Production services still required
A real deployment needs a backend API, database, identity provider, role-based access control, secure media/object storage, video delivery/transcoding, server-side quiz evaluation, backups, audit logs, and privacy/security policies. Do not store passwords, private student records, or authoritative grades in localStorage. Connect the UI through a versioned data adapter/API rather than treating browser storage as a shared database.

## Data model direction
Use stable IDs for users, teacher profiles, student profiles, subjects, courses, chapters, lessons, resources, exercises, questions, quiz attempts, enrollments, lesson progress, student questions, teacher answers and notifications. Keep subject-specific extensions modular while reusing the common course/lesson core.

## Local validation
Run `node --check products/academy/academy.js` and `node scripts/validate-academy.cjs`. No package manager or runtime dependencies are required.


## Central identity integration status
- The shared LOGOStik sign-in and onboarding entry point is `../../login/`.
- The role selector in this Academy prototype is still browser-local demonstration data. It is not connected to `user_roles` and must never be treated as authorization for publishing, grading, administration, or access to private student records.
- Academy course progress, notes, quiz outcomes, and teacher-created demo content remain in `localStorage` (`logos-academy-v1`) until a separate data/API migration is designed and reviewed.
- Do not merge this prototype state into a real account or database as trusted identity data.
