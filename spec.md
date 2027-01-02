# Productivity App Spec

## Stack

### General

- `TypeScript` (app-wide language)
- `rrule` (parse recurrence rules)
- `Fly.io` (deployment)

### Frontend

- `React`
- `Tailwind CSS`
- `dnd kit`
- `Tiptap` (rich text for Notes)

### Backend

- `Express.js`
- `SQLite`
- `Resend` (email reminders, max 100 emails/day)
- `rclone` (Google Drive backups)

## Todos

Desktop refers to landscape/high width pixel count viewports, common w/ desktop screens. Mobile refers to portrait/low width pixel count viewports, common w/ mobile screens. To be considered mobile, `CSS pixels < 768`

- [x] Database schema at [Models](#models) & [db.ts](api/src/db.ts)
- [ ] Desktop split-screen view w/ left & right calendar, mobile separate tree/calendar views w/ a view toggle at BR corner w/ some margin (so it doesn't interfere w/ scrolling)
- [ ] Hamburger pages
    - [ ] Today (shows tasks you're working on today via today's calendar, and tasks due today)
    - [ ] Focus (shows only the current task you're working on via the current event)
    - [ ] Archive (shows completed tasks, sorted by date descending, paginated)
        - [ ] "Show path?" btn, showing or hiding ancestors from each task
        - [ ] "Restore" btn next to each completed task, w/ an option to restore full path, or put in Inbox
        - [ ] "Delete" btn, which permanently deletes that task from the DB
    - [ ] Settings
        - [ ] Backend settings CRUD + auth middleware
        - [ ] `.ics` import/export
        - [ ] Log out on all devices
- [ ] Tree view
    - [ ] Backend task CRUD + auth middleware
        - [ ] Be sure to check for parent-child & symlink cycles
    - [ ] Always-id-1 undeletable inbox root task, which is where new tasks appear
    - [ ] Navbar (Sort, Filter, (Hamburger))
        - [x] Sorts/filters per-device in LocalStorage? Yes
        - [ ] Sort menu
            - [ ] Manual
            - [ ] Due date, soonest first no-deadlines ALWAYS last (asc/desc)
            - [ ] Name A-Z (asc/desc)
            - [ ] Recently updated (asc/desc)
        - [ ] Filter menu
            - [ ] Hide no-deadlines
            - [ ] Overdue
            - [ ] Due today
            - [ ] Upcoming (deadlines of ..7 days)
        - [ ] Task search
        - [ ] Tree layout
    - [ ] Create new task button in task edit dialog, and at bottom of tree to create new root tasks
- [ ] Calendar view
    - [x] Learn `rrule` notation
    - [ ] Backend event CRUD + auth middleware
    - [ ] Navbar (Today, < >, MM ’YY + day dropdown, (Hamburger))
    - [ ] Calendar layout
    - [ ] Learn how to handle overlapping events in the UI
    - [ ] Handle overlapping events in the UI
    - [ ] Show task due dates as horizontal lines on the calendar, which can be changed like events
    - [ ] For deadline horizontal lines, you can choose to move it like any other event, and clicking them opens a preview showing all tasks at that exact deadline, w/ "Complete" / "Skip", just like the Dialog options. They're always layered above events
    - [ ] Changing an occurrence: "This occurrence", "This and following occurrences", "This and following occurrences (override exceptions)", "All occurrences", "All occurrences (override exceptions)"
    - [ ] Opacity decreased when an event's start + duration has passed
    - [ ] Horizontal line showing current time
- [ ] Dragging function in [Dragging](#dragging)
- [ ] Dialog
    - [ ] Make intuitive design for it, in focus automatically
    - [ ] Task "Add Child" btn, "Complete" / "Skip" (completes or skips task occurrences, archives if non-recurring or last occurrence), Save btn, Delete btn, Cancel btn (or Esc)
        - [ ] Completing a parent ONLY completes all children if it's the final deadline occurrence
    - [ ] Desktop it's a middle card, mobile it covers whole screen, w/ keyboard moving out of the way when any non-keyboard touch occurs
    - [ ] Desktop Lclick to bring up preview (Name, Notes, Color, task "Add Child") of task/event, Rclick to open editor, mobile only supports tap to open editor
    - [ ] Name, Notes, Color, Timezone (deadline, event), Reminders (add many), Date (deadline/event start), Duration (event), RRULE (deadline/event)
        - [ ] Notes are rich text stored as secure HTML
        - [ ] Color presets: neutral (default), red, orange, amber, yellow, lime, green, emerald, teal, cyan, sky, blue, indigo, violet, purple, fuchsia, pink, rose
        - [ ] Reminder presets: Minutes/Hours/Days/Weeks
        - [ ] Deadline presets: Tonight, Tomorrow, 2d, 3d, 4d, 5d, 6d
        - [ ] Duration presets: 15m, 30m, 1h, 1h30m, 2h, 2h30m, 3h, 4h
        - [ ] RRULE presets: `Weekdays`, below [Recurrence](#recurrence) table
- [ ] Email reminders, which get sent late if downtime occurs & the actual time is missed
- [ ] Daily backups 3:30 @ `settings.timezone`, >90 days deleted, being mindful of writes still in WAL
- [ ] Hovering over a task highlights its visible events, and hovering over an event highlights its task
- [ ] Auth
    - [ ] 1 password, hashed & stored in a Fly secret, not in the database
    - [ ] Rate limit: 2 attempts/hr/ip, being mindful of Fly's proxy
    - [ ] On success, generate & store a new token, and email a "New Login" alert per device. Pass the session token to each API call. The session lasts for 7 days, updated on each re-login
        - [ ] Have a "kill switch" in Settings & a link for it in the email since if it's a device you don't recognize, someone has the password. The email link would contain a kill token Fly secret, requiring no login, which deletes all `sessions` rows & saves the current password's hash's hash to `settings.locked_password`, refusing login while that matches the current password's hash. It's done like this to cover the gap between hitting the kill switch & changing the Fly secret
            - [ ] Opening the kill link must show a confirm button first so email scanners can't trigger it
        - [ ] Unlock by changing the password secret on Fly & using that on logins now
- [ ] Fly deployments
    - [ ] Add secrets: `sender_email`, `receiver_email`, `password_hash`, `kill_token`
    - [ ] Disable auto-stop to keep the machine running continuously
    - [ ] Use persistent DB volume, or deployment wipes the DB

### Recurrence

- Recurrence applies to task deadlines (`deadlines.due`) & events as a whole. It's built by creating a sentence, starting w/ a day/week/month/year entry, then adding additional entries on top. Entries 1-9 are all repeatable:

| Entry   | Group   | UI format                               | Output                                            | Works with                |
| ------- | ------- | --------------------------------------- | ------------------------------------------------- | ------------------------- |
| D/W/M/Y | Repeat  | Every `[N]` `[days,weeks,months,years]` | `FREQ={DAILY,WEEKLY,MONTHLY,YEARLY};INTERVAL={N}` | -                         |
| 1       | In      | `[mth]`                                 | `BYMONTH={...mth}`                                | Y                         |
| 2       | On      | `[wkd]`                                 | `BYDAY={...wkd}`                                  | W, Y+9                    |
| 3       | On      | the `[+-Nth]` `[wkd]`                   | `BYDAY={Nth}{wkd}`                                | M, Y+1                    |
| 4       | On      | day `[+-N]`                             | `BYMONTHDAY={N}`                                  | M, Y+1                    |
| 5       | On      | the `[+-Nth]` `[wkd]`                   | `BYDAY={...wkd};BYSETPOS={Nth}`                   | M, Y+1 (`len(mth) == 1`)  |
| 6       | Only if | day of month is `[A]` to `[B]`          | `BYMONTHDAY={A..B}`                               | D, M, Y+1                 |
| 7       | Only if | weekday is `[wkd]`                      | `BYDAY={...wkd}`                                  | D, M+4, M+6, Y+1+4, Y+1+6 |
| 8       | Only if | month is `[mth]`                        | `BYMONTH={...mth}`                                | D, W, M                   |
| 9       | Only if | week number is `[N]`                    | `BYWEEKNO={N}`                                    | Y+2                       |
| 10      | Ends    | never                                   | none                                              | -                         |
| 11      | Ends    | after `[10]` times                      | `COUNT=10`                                        | -                         |
| 12      | Ends    | on `[%Y%m%d]`, all-day                  | `UNTIL={%Y%m%d}T235959`                           | -                         |

### Dragging

Mobile long-press (0.5s) starts a drag, so a normal swipe still scrolls:

- [ ] D&D a task to move it & its children to the desired location
    - [ ] Vertical pos picks the gap (between 2 visible rows, or above first/below last)
    - [ ] Horizontal movement picks the depth (starts at task's current depth, and every full `indent` length moved L/R from where the drag started changes it by 1, limited to what the gap allows (MIN: depth of row below or 0 at bottom, MAX: 1 below above row (its child) or 0 at top))
    - [ ] Preview: a 1-row copy w/ an accent outline & child count (e.g. "+2") at the chosen gap & depth, w/ other rows shifting to make room
        - [ ] Indent guides appear while dragging, w/ the new parent & its guide in the accent color
        - [ ] Hidden when it's a noop, w/ the original shown at full opacity
        - [ ] Hidden when outside the tree
    - [ ] Outside the tree, the preview returns to the original position
- [ ] Desktop D&D tasks into calendar to create events, mobile D&D a task to the view toggle for 1 second to let a task-associated event be made on the calendar
- [ ] Mobile D&D a task to an X (cancel) at BL corner w/ some margin (so it doesn't interfere w/ scrolling) to cancel a D&D action, only appears when currently dragging
- [ ] Hovering over a collapsed parent task for 0.5s while dragging expands it
- [ ] Mobile drag a task to the far reaches of any side scrolls to that side, drag an event U/D does same
- [ ] D&D on the calendar to create an event w/ that start + duration
- [ ] D&D an event to change its start time, keeping its duration
- [ ] D&D the bottom of an event to change its duration
- [ ] D&D a deadline label to move that deadline occurrence's date
- [ ] All calendar drags snap to 15-min intervals & show drop indicators during dragging, indicating start + duration
- [ ] Holding an event at the calendar's L/R edge goes to the prev/next week
- [ ] Mobile dragging L->R goes to prev week, L<-R goes to next week
- [ ] Can only D&D reorder tasks when sort mode is `Manual`

## Models

- Local wall clock datetime + `timezone` (`%Y-%m-%dT%H:%M`) for planned times since zones like `America/New_York` automatically account for DST shifts, something that can't be expressed w/ an absolute timestamp. Use UTC timestamps (`%Y-%m-%dT%H:%M:%S.000Z`) for things that have already happened
- There's also a `theme` setting, but it's per-device using LocalStorage so nothing's persistently stored

### `tasks`

| Column             | Type                    | Description                                                                                            |
| ------------------ | ----------------------- | ------------------------------------------------------------------------------------------------------ |
| `id`               | `INTEGER = Auto`        | PK, `tasks.id = 1` is always the Inbox                                                                 |
| `name`             | `TEXT?`                 | Task name, `NULL` if `link_to_id != NULL`                                                              |
| `notes`            | `TEXT?`                 | Rich text                                                                                              |
| `color`            | `TEXT?`                 | Display color w/ leading `#` stripped, `NULL` uses the default                                         |
| `parent_id`        | `INTEGER?` (`tasks.id`) | Task this one sits under, `NULL` = root. Deleting the parent cascade-deletes this task                 |
| `link_to_id`       | `INTEGER?` (`tasks.id`) | Task this one's a symlink to. Deleting that task cascade-deletes this one                              |
| `sort_order`       | `INTEGER?`              | Downward-ascending position among sibling tasks, not global position                                   |
| `collapsed`        | `INTEGER = 0` (bool)    | Whether its children are hidden in the tree                                                            |
| `completed`        | `INTEGER = 0` (bool)    | Whether all of a task's occurrences are completed                                                      |
| `pre_archive_path` | `TEXT?`                 | Where the task lived before archival, in format: `parents.join("/")` (copied & escaped), `NULL` = root |
| `created_at`       | `TEXT` (UTC timestamp)  | When the task was created                                                                              |
| `updated_at`       | `TEXT` (UTC timestamp)  | When the task was last changed                                                                         |

### `deadlines`

| Column          | Type                        | Description                                                                    |
| --------------- | --------------------------- | ------------------------------------------------------------------------------ |
| `id`            | `INTEGER = Auto`            | PK                                                                             |
| `task_id`       | `INTEGER` (`tasks.id`)      | Task this deadline belongs to. Deleting the task cascade-deletes its deadlines |
| `due`           | `TEXT` (local datetime)     | Deadline. For a recurring deadline, the first occurrence                       |
| `timezone`      | `TEXT` (IANA zone)          | Timezone the deadline's scheduled in                                           |
| `rrule`         | `TEXT?` (RRULE)             | Repeat rule, used to create multiple task occurrences                          |
| `exdates`       | `TEXT = '[]'` (JSON array)  | Skipped occurrences, by original date                                          |
| `moves`         | `TEXT = '{}'` (JSON object) | Moved occurrences of format: `{"original_date":"new_date",...}`                |
| `reminder_mins` | `TEXT = '[]'` (JSON array)  | Time before the deadline to send each reminder, such as `[1440,60]`            |
| `reminded_last` | `TEXT` (UTC timestamp)      | All reminders up to this time are handled, to avoid duplicate sends            |

### `completions`

| Column         | Type                     | Description                                                                |
| -------------- | ------------------------ | -------------------------------------------------------------------------- |
| `id`           | `INTEGER = Auto`         | PK                                                                         |
| `task_id`      | `INTEGER` (`tasks.id`)   | Task that was completed. Deleting the task cascade-deletes its completions |
| `occurrence`   | `TEXT?` (local datetime) | Original time of the due date that was completed, `NULL` if non-recurring  |
| `completed_at` | `TEXT` (UTC timestamp)   | When it was checked off                                                    |

### `events`

| Column          | Type                        | Description                                                                   |
| --------------- | --------------------------- | ----------------------------------------------------------------------------- |
| `id`            | `INTEGER = Auto`            | PK                                                                            |
| `task_id`       | `INTEGER` (`tasks.id`)      | Task this event's associated w/. Deleting the task cascade-deletes its events |
| `name`          | `TEXT?`                     | Event name, `NULL` to use the task's name                                     |
| `notes`         | `TEXT?`                     | Rich text                                                                     |
| `color`         | `TEXT?`                     | Display color w/ leading `#` stripped, `NULL` uses the default                |
| `start`         | `TEXT` (local datetime)     | Start time. For a recurring event, the first occurrence                       |
| `duration_mins` | `INTEGER`                   | Length of the event                                                           |
| `timezone`      | `TEXT` (IANA zone)          | Timezone the event's scheduled in                                             |
| `rrule`         | `TEXT?` (RRULE)             | Repeat rule, used to create multiple event occurrences                        |
| `exdates`       | `TEXT = '[]'` (JSON array)  | Skipped occurrences, by original start                                        |
| `overrides`     | `TEXT = '{}'` (JSON object) | Changed occurrences of format: `{"original start":{changed_fields}}`          |
| `reminder_mins` | `TEXT = '[]'` (JSON array)  | Time before the start to send each reminder, such as `[1440,60]`              |
| `reminded_last` | `TEXT` (UTC timestamp)      | All reminders up to this time are handled, to avoid duplicate sends           |
| `created_at`    | `TEXT` (UTC timestamp)      | When the event was created                                                    |
| `updated_at`    | `TEXT` (UTC timestamp)      | When the event was last changed                                               |

### `settings`

| Column                        | Type                                    | Description                                                                              |
| ----------------------------- | --------------------------------------- | ---------------------------------------------------------------------------------------- |
| `id`                          | `INTEGER`                               | PK, always `1`                                                                           |
| `locked_password`             | `TEXT?` (SHA256 hex)                    | Password's hash's hash, updated via kill switch, login is refused while matching current |
| `timezone`                    | `TEXT = 'America/New_York'` (IANA zone) | Timezone for deadlines & events                                                          |
| `week_start`                  | `INTEGER = 0`                           | First day of the week, `0-6` is Sunday-Saturday                                          |
| `clock_hrs`                   | `INTEGER = 12`                          | `12` or `24` hour clock, only affects the UI                                             |
| `date_fmt`                    | `TEXT = 'MDY'`                          | `MDY` (12/31/2026), `DMY` (31/12/2026), or `YMD` (2026-12-31), only affects the UI       |
| `default_event_mins`          | `INTEGER = 60`                          | Length of new events                                                                     |
| `default_task_reminder_mins`  | `TEXT = '[1440]'` (JSON array)          | Time before a deadline to remind, for new tasks                                          |
| `default_event_reminder_mins` | `TEXT = '[30]'` (JSON array)            | Time before the start to remind, for new events                                          |
| `backup_destination`          | `TEXT = 'Backups/Productivity_App'`     | Google Drive backup path                                                                 |
| `backup_retention_days`       | `INTEGER = 90`                          | How long before backups are deleted                                                      |

### `sessions`

| Column       | Type                   | Description                                                                 |
| ------------ | ---------------------- | --------------------------------------------------------------------------- |
| `id`         | `INTEGER = Auto`       | PK                                                                          |
| `token`      | `TEXT` (SHA256 hex)    | Hash of the session token, unique. The raw token is only held by the client |
| `user_agent` | `TEXT`                 | Browser/device that logged in, shown in the "New Login" alert               |
| `created_at` | `TEXT` (UTC timestamp) | When the login happened                                                     |
| `expires_at` | `TEXT` (UTC timestamp) | When the session stops working, 7 days after `created_at`                   |

## Milestones

For each, get the bare implementation working first. Only then, fix any edge cases or bugs.

- [ ] **Tree** (No complete/skip/restore yet)
    - [x] Backend CRUD
    - [x] Desktop split-screen draggable divider / Mobile view toggle
    - [x] Tree UI
    - [ ] Frontend CRUD
    - [ ] Header
    - [ ] Basic dialog
- [ ] **Calendar**
    - [ ] One-off events
    - [ ] One-off deadlines
    - [ ] Expanded dialog b/c of events
- [ ] **Recurrence**
    - [ ] Rule expansion rules
    - [ ] "This/Following/All" edits
- [ ] **Background Jobs**
    - [ ] Task reminders
    - [ ] Event reminders
    - [ ] Backups
- [ ] **Dragging**
    - [ ] Tree
    - [ ] Calendar
- [ ] **Auth & Deploy**
- [ ] **Everything Else**
- [ ] **General Polish**
