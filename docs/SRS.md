# Software Requirements Specification

University Student Portal, version 2.0

## 1. Introduction

### 1.1 Purpose
This document states what the portal must do. The design document explains how it does it, and the test plan shows how each requirement is checked.

### 1.2 Scope
The portal lets a university record attendance and marks, and lets students see their own. It is a browser-only prototype: there is no server, and data is kept in one browser.

### 1.3 Terms

| Term | Meaning |
|---|---|
| Assessment | A quiz, assignment, midterm or final exam in one course |
| Weightage | The share of the course grade an assessment is worth, in percent |
| CGPA | The average of course grade points, weighted by credits |
| At risk | Below the minimum attendance or the passing grade |
| Enrolment | The link between a student and a course |

## 2. Overall description

### 2.1 Users

| User | Needs |
|---|---|
| Administrator | Set up people, courses and rules |
| Teacher | Record attendance and marks quickly, and spot students who are struggling |
| Student | See attendance, marks and standing at any time |

### 2.2 Use cases

![Use case diagram](diagrams/use-cases.png)

### 2.3 Assumptions and limits
- Users have a recent version of Chrome, Edge, Firefox or Safari with JavaScript on.
- One teacher teaches each course.
- All users share one browser. Sharing data between computers is out of scope.

## 3. Functional requirements

| ID | Requirement |
|---|---|
| **FR-01 Sign in** | A user signs in with a role, email and password. The portal refuses a wrong email, password or role, and accounts that are switched off. |
| **FR-02 Access control** | Each page opens only for its role. Visitors who are not signed in go to the sign-in page. Teachers can change only courses they teach. |
| **FR-03 Change password** | A user can change their password after entering the current one. |
| **FR-04 Users** | An administrator can add, edit, switch off and delete users. Emails, student IDs and employee IDs are unique. Deleting a student deletes their records. Nobody can delete or switch off their own account. |
| **FR-05 Courses** | An administrator can add, edit and delete courses. A course appears once per semester. Deleting a course deletes its enrolments, assessments, marks and attendance. |
| **FR-06 Enrolment** | An administrator can enrol and drop students. A dropped student's records are kept and come back if they are enrolled again. |
| **FR-07 Settings** | An administrator can set the site name, semester, minimum attendance, passing grade and alerts. Changes apply to every page. |
| **FR-08 Backup** | An administrator can download all data, restore it, reset to sample data or delete all records. Files that would break the portal are refused. |
| **FR-09 Mark attendance** | A teacher can record present, late or absent for a past or present date, and reopen a saved class to change it. Students who are not marked are never assumed absent. |
| **FR-10 Assessments** | A teacher can add, edit and delete assessments. Weightage in a course cannot pass 100%. |
| **FR-11 Enter marks** | A teacher can type marks or import a CSV file. Marks must be between 0 and the maximum. A blank mark means "not graded". |
| **FR-12 Reports** | A teacher can see attendance, grades, pass rate, grade distribution and students at risk for each course, and export them. Students with no marks are left out of averages. |
| **FR-13 Student attendance** | A student can see attendance per course and per class, and how many classes they can miss or must attend. |
| **FR-14 Results** | A student can see marks, course grades, average and CGPA. |
| **FR-15 Transcript** | A student can print a transcript, save it as a PDF or download it as text. |
| **FR-16 Notifications** | Students see low attendance and new marks, teachers see missing marks, and administrators see courses or students that need attention. |
| **FR-17 Activity log** | An administrator can see the latest changes, who made them and when. |

## 4. Non-functional requirements

| ID | Requirement |
|---|---|
| **NFR-01 Security** | Passwords are stored only as salted hashes. Text from users is never run as code. |
| **NFR-02 Usability** | Every page works at widths from 360 pixels. Errors appear beside the field and say how to fix it. |
| **NFR-03 Accessibility** | Every control has a label and works by keyboard. Colour is never the only sign of meaning. |
| **NFR-04 Reliability** | Anything that deletes data asks first and says what will be lost. Damaged saved data does not stop the portal from opening. |
| **NFR-05 Maintainability** | Each rule is written once. Grade, attendance and account rules have unit tests. |
| **NFR-06 Portability** | The portal opens from a folder, with no installation. |
