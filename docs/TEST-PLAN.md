# Test Plan

University Student Portal, version 2.0

## 1. Approach

- **Unit tests** check the rules: grades, attendance, accounts, enrolment and validation. They run by themselves.
- **Browser checks** go through each task the way a user would, on a desktop, tablet and phone width.

## 2. Unit tests

Open `tests/tests.html`, or run `node tests/run.js`. Each test starts with fresh sample data in its own storage.

| Requirement | Tests |
|---|---|
| FR-01 Sign in | 6 |
| FR-02 Access control | 3 |
| FR-03 Change password | 3 |
| FR-04 Users | 10 |
| FR-05 Courses | 5 |
| FR-06 Enrolment | 2 |
| FR-07 Settings | 4 |
| FR-08 Backup | 5 |
| FR-09 Mark attendance | 4 |
| FR-10 Assessments | 4 |
| FR-11 Enter marks | 5 |
| FR-12 Reports | 4 |
| FR-13 Student attendance | 3 |
| FR-14 Results | 4 |
| FR-16 Notifications | 3 |
| FR-17 Activity log | 1 |
| NFR Security | 2 |
| **Total** | **68** |

Result: 68 of 68 passed on 20 December 2026.

## 3. Browser checks

To repeat these, first use System Settings > Reset to sample data.

| ID | Requirement | Steps | Expected result | Result |
|---|---|---|---|---|
| BC-01 | FR-01 | Choose Student, then sign in with the administrator's account | Refused, with a message to choose the other role | Pass |
| BC-02 | FR-02 | Signed in as a student, open `pages/user-management.html` | The student dashboard opens instead | Pass |
| BC-03 | FR-02 | Log out, then open `pages/teacher-dashboard.html` | The sign-in page opens | Pass |
| BC-04 | FR-03 | Change the password, log out and sign in with the new one | The new password works | Pass |
| BC-05 | FR-04 | Add a student with an email that is already used and the password `x` | Both fields show an error and nothing is saved | Pass |
| BC-06 | FR-04 | Add a student named Sara O'Brien, then edit her | The form opens with her details | Pass |
| BC-07 | FR-04, NFR-01 | Add a user whose first name is `<img src=x onerror=alert(1)>` | The name is shown as text and nothing runs | Pass |
| BC-08 | FR-06 | Enrol a new student in CS101, then sign in as that student | CS101 is on their dashboard and transcript | Pass |
| BC-09 | FR-05 | Delete CS101, then open every student page as David | The message lists what is deleted, and every page opens | Pass |
| BC-10 | FR-07 | Set the minimum attendance to 95, then sign in as David | His attendance is shown as below the minimum | Pass |
| BC-11 | FR-08 | Download a backup, reset the data, then restore the backup | The earlier data is back | Pass |
| BC-12 | FR-08 | Restore a file that is not a backup | Refused with a message | Pass |
| BC-13 | FR-09 | Open CS101 for 3 September 2024 | Two students are already marked present | Pass |
| BC-14 | FR-09 | On that date, mark only Olivia as late and save | The other two stay present | Pass |
| BC-15 | FR-10 | Add an assessment worth 50% to CS101 | Refused, because only 10% is left | Pass |
| BC-16 | FR-11 | Open the CS101 midterm and enter only Emma's mark | Olivia stays "Not graded" | Pass |
| BC-17 | FR-11 | Enter -5 as a mark | The field turns red and the mark is not saved | Pass |
| BC-18 | FR-11 | Import a CSV with one valid mark and one above the maximum | The valid mark is filled in and the other is reported | Pass |
| BC-19 | FR-11 | Type a mark, then choose another assessment | A message asks before the mark is lost | Pass |
| BC-20 | FR-12 | Export the CS101 report | A CSV file downloads with every student | Pass |
| BC-21 | FR-15 | Print the transcript | One page, without the menu | Pass |
| BC-22 | FR-16 | Open the bell as a student | Alerts are listed and the count clears | Pass |
| BC-23 | NFR-02 | Open every page at 360, 820 and 1280 pixels wide | Nothing runs off the side | Pass |
| BC-24 | NFR-03 | On the landing page, use only Tab and Enter to sign in | It works without a mouse | Pass |
| BC-25 | NFR-03 | Run the axe accessibility checker on every page and dialog | No problems found | Pass |
| BC-26 | FR-08, FR-01 | Delete all records, log out and choose Student | The sample account is no longer offered | Pass |

Checked in Chrome on 20 December 2026.

## 4. Not tested

- Firefox, Safari and real phones. The phone checks used a phone-sized window in Chrome.
- Large amounts of data. The sample data has 9 users and 5 courses.
- Screen readers.
