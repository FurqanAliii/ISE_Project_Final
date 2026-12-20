# Design

University Student Portal, version 2.0

## 1. Structure

The code is split into layers. A page never reads storage or works out a grade by itself. It asks the rules layer, so every page gives the same answer.

![Architecture](diagrams/architecture.png)

| Layer | Job |
|---|---|
| Interface | Shows data and collects input |
| Rules | Works out grades and attendance, and makes every change to the data |
| Checks | Decides who may do something and whether the input is valid |
| Data | Loads and saves. Only `storage.js` touches the browser's storage |

## 2. Data model

![Data model](diagrams/data-model.png)

The data also holds the settings, the activity log and which notifications each user has seen.

## 3. Main flows

### Sign in

![Sign in](diagrams/sequence-sign-in.png)

### Save marks

![Save marks](diagrams/sequence-save-marks.png)

### Mark attendance

![Mark attendance](diagrams/activity-attendance.png)

## 4. Decisions

| Decision | Reason |
|---|---|
| One list of users for all roles | Version 1 kept three lists that went out of step, so new students did not appear in class lists. |
| A missing mark is no record, not a zero | Version 1 saved zero for everyone who was not graded, which changed grades and averages. |
| Dropped students keep their records | An enrolment removed by mistake can be undone without losing marks. |
| The session stores only the user's ID | The role comes from the saved data, so editing the session cannot turn a student into an administrator. |
| Text goes through the `html` helper | It escapes every value, so a new page is safe without extra work. |
| Plain scripts, not modules | Browsers block modules in pages opened from a folder. |
| Dates are stored as YYYY-MM-DD | A class date is a day, not a moment, so it must not move with the time zone. |

## 5. Next version

A server with a database would replace `storage.js`. Sign-in, access checks and validation would run on the server as well, because checks in a browser can be bypassed. The pages and grade rules could stay mostly as they are.
