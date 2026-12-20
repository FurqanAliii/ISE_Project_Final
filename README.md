# University Student Portal

A web portal for attendance, marks and results, with separate areas for administrators, teachers and students. This is our final project for Introduction to Software Engineering.

It is written in plain HTML, CSS and JavaScript. There are no libraries and nothing to install.

![The portal in use: an administrator adds a student, a teacher marks attendance and enters marks, and the student sees the result](docs/images/demo.gif)

**[Watch the full walkthrough](docs/demo/Student_Portal_Demo_2x.mp4)** (1 minute 41 seconds, at 2x speed, no sound)

## Run it

1. On this page, choose **Code > Download ZIP**, then unzip it.
2. Open `index.html` in your browser.

The portal starts with sample data. Everything you change is saved in that browser only. It is tested in Chrome, and should also work in recent versions of Edge, Firefox and Safari.

### Sample accounts

| Role | Email | Password |
|---|---|---|
| Administrator | admin@university.edu | admin123 |
| Teacher | sarah.johnson@university.edu | teacher123 |
| Student | david.wilson@student.edu | student123 |

The sign-in pages can fill these in for you. The other sample teachers also use `teacher123`, and the other students use `student123`.

## Features

| Administrator | Teacher |
|---|---|
| ![Administrator dashboard with totals, shortcuts and a list of what needs attention](docs/images/admin-dashboard.png) | ![Entering midterm marks, with the percentage and grade beside each one](docs/images/enter-marks.png) |
| **Course reports** | **Student** |
| ![Course report with attendance, average grade, pass rate and one student at risk](docs/images/reports.png) | ![Student dashboard with attendance, average grade, CGPA and latest marks](docs/images/student-dashboard.png) |

**Administrator**
- Add, edit, switch off and delete users
- Add, edit and delete courses, and choose which students are enrolled
- Set the minimum attendance, passing grade, semester and alerts
- Download a backup, restore it, or go back to the sample data
- See what needs attention and who changed what

**Teacher**
- Mark attendance for today or any earlier date, and reopen a saved class
- Add, edit and delete assessments
- Enter marks by hand or import them from a CSV file
- See averages, pass rate, grade distribution and students at risk, and export them

**Student**
- See attendance per course, and how many classes can be missed or are needed
- See marks, course grades and CGPA
- Print a transcript or save it as a PDF

**Everyone** gets notifications, a profile page and a way to change their password.

Every page also works on a phone:

![The administrator, teacher and student pages on three phones](docs/images/phones.jpg)

## How grades are worked out

1. Percentages are rounded to a whole number, then graded.
2. Work that is not graded yet is left out. It never counts as zero.
3. A course grade is weighted by each assessment's weightage.
4. CGPA is weighted by each course's credits.
5. Late counts as attended.

| Percentage | Grade | Points |
|---|---|---|
| 85 to 100 | A | 4.0 |
| 80 to 84 | B | 3.7 |
| 75 to 79 | B | 3.3 |
| 70 to 74 | B | 3.0 |
| 65 to 69 | C | 2.7 |
| 60 to 64 | C | 2.3 |
| 55 to 59 | C | 2.0 |
| 50 to 54 | D | 1.7 |
| 45 to 49 | D | 1.3 |
| Passing grade to 44 | D | 1.0 |
| Below the passing grade | F | 0.0 |

The passing grade is 40 unless an administrator changes it.

## Project structure

```
ISE_Project_Final/
├── index.html              Landing page and sign-in
├── pages/                  One HTML file per signed-in page (13)
├── css/
│   ├── main.css            Colours, type, landing and sign-in pages
│   ├── components.css      Buttons, cards, badges, tables, dialogs
│   ├── dashboard.css       Layout of the signed-in pages, and printing
│   ├── forms.css           Form fields and errors
│   └── responsive.css      Tablets and phones
├── data/mock-data.js       Sample data
├── js/
│   ├── storage.js          Loads and saves data (the only file that does)
│   ├── auth.js             Sign-in, passwords and page access
│   ├── validator.js        Input rules
│   ├── users.js            Accounts
│   ├── courses.js          Courses and enrolment
│   ├── attendance.js       Attendance
│   ├── assessments.js      Assessments and marks
│   ├── gradeCalculator.js  Grades, CGPA and course reports
│   ├── notifications.js    The bell
│   ├── layout.js           Sidebar and top bar
│   ├── ui.js               Messages, dialogs, forms and tables
│   ├── icons.js            Icons
│   ├── utils.js            Small helpers
│   ├── main.js             Landing page and sign-in
│   └── pages/              One script per signed-in page
├── tests/                  68 unit tests
└── docs/                   Requirements, design, test plan, diagrams, pictures and video
```

## Run the tests

Open `tests/tests.html` in a browser, or run `node tests/run.js`. The tests use their own storage and never touch your saved data.

## Documents

- [Requirements](docs/SRS.md), with the use case diagram
- [Design](docs/DESIGN.md), with the data model and sequence diagrams
- [Test plan](docs/TEST-PLAN.md) and results
- [All three in one PDF](docs/Project-Documentation.pdf)
- [What changed in version 2.0](CHANGELOG.md)

## Known limits

This is a prototype without a server.

- **It is not secure enough for real student records.** Passwords are hashed and pages check the user's role, but anyone who can open the browser's developer tools can change the saved data.
- Data stays in one browser. Two people on two computers do not see each other's changes.
- Notifications appear inside the portal only. Nothing is emailed.

The next version would move `storage.js` and the checks in `auth.js` to a server with a database. The other files could stay mostly as they are.
