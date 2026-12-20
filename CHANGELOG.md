# Changes

## Version 2.0

### Fixed: wrong or lost data
- Saving marks no longer gives zero to students who are not graded. A blank mark stays blank.
- Opening a past attendance date now shows what was saved. Students without a status are left alone, not marked absent.
- Students and teachers added by an administrator now work everywhere. There is one list of users instead of three.
- Deleting a course or student also deletes what belonged to it, so student pages no longer break.
- Attendance is the same on every page. Late counts as attended.
- A percentage gets the same letter everywhere.
- CGPA is weighted by credits, and course grades by weightage.
- Class averages and pass rates leave out students with no marks.
- The teacher dashboard counts each student once. It used to count a student again for every course.
- Dates no longer shift by a day because of the time zone.

### Fixed: settings, checks and display
- Minimum attendance, passing grade, site name and semester now take effect.
- Negative marks, marks above the maximum, duplicate emails and IDs, and weak passwords are refused.
- An administrator cannot delete or switch off their own account.
- Names such as O'Brien can be edited, and code typed into a field is shown as text.
- Signing in checks that the account matches the chosen role.
- The menu works on every page. Two links used to say "Coming soon".
- All pages fit on tablets and phones. The stylesheet for small screens was empty.
- 21 broken icons are complete again.
- The portal keeps its light design when the browser or viewer is in dark mode.
- Text and button colours have enough contrast, and every page works with a keyboard.

### Added
- Enrolment: choose which students are in a course
- Editing and deleting assessments, with a 100% limit on weightage per course
- CSV import and export for marks, and CSV export for reports and users
- Notifications, a profile page and password changes
- A printable transcript
- Advice on how many classes a student can miss or needs to attend
- Lists of marks to enter, students at risk and items that need attention
- Accounts that can be switched off without losing records
- Backup restore and an activity log
- 68 unit tests, requirements, design, diagrams and a test plan

### Changed
- Passwords are stored as salted PBKDF2 hashes. The session holds only the user's ID.
- The menu, icons, dialogs and grade rules are each written once. They used to be copied into every page.
- Page scripts moved out of the HTML into `js/pages/`.

### Removed
- `data/users.json` and `data/courses.json`, which nothing used
- About 40 functions that were never called
- The "System Health" box and "Pending Tasks: 3", which showed fixed text
- The email notification setting, because a portal without a server cannot send email

Data saved by version 1 is not carried over. Version 2 starts with the sample data.
