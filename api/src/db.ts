import { mkdirSync } from "node:fs";
import { join } from "node:path";
import Database from "better-sqlite3";

const dbDir = join(import.meta.dirname, "../db");
mkdirSync(dbDir, { recursive: true });

export const db = new Database(join(dbDir, "productivity_app.db"));

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
    CREATE TABLE IF NOT EXISTS tasks(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        notes TEXT,
        color TEXT,
        parent_id INTEGER REFERENCES tasks(id) ON DELETE CASCADE,
        link_to_id INTEGER REFERENCES tasks(id) ON DELETE CASCADE,
        sort_order INTEGER,
        collapsed INTEGER NOT NULL DEFAULT 0 CHECK(collapsed IN (0, 1)),
        completed INTEGER NOT NULL DEFAULT 0 CHECK(completed IN (0, 1)),
        pre_archive_path TEXT,
        created_at TEXT NOT NULL CHECK(created_at LIKE '%Z'),
        updated_at TEXT NOT NULL CHECK(updated_at LIKE '%Z'),

        CHECK(id != 1 OR (parent_id IS NULL AND link_to_id IS NULL AND completed = 0)),
        CHECK((name IS NULL) = (link_to_id IS NOT NULL)),
        CHECK(parent_id != id),
        CHECK(link_to_id != id)
    );

    CREATE TABLE IF NOT EXISTS deadlines(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
        due TEXT NOT NULL CHECK(due IS strftime('%Y-%m-%dT%H:%M', due)),
        timezone TEXT NOT NULL,
        rrule TEXT,
        exdates TEXT NOT NULL DEFAULT '[]' CHECK(json_type(exdates) = 'array'),
        moves TEXT NOT NULL DEFAULT '{}' CHECK(json_type(moves) = 'object'),
        reminder_mins TEXT NOT NULL DEFAULT '[]' CHECK(json_type(reminder_mins) = 'array'),
        reminded_last TEXT NOT NULL CHECK(reminded_last LIKE '%Z')
    );

    CREATE TABLE IF NOT EXISTS completions(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
        occurrence TEXT CHECK(occurrence IS strftime('%Y-%m-%dT%H:%M', occurrence)),
        completed_at TEXT NOT NULL CHECK(completed_at LIKE '%Z'),

        UNIQUE(task_id, occurrence)
    );

    CREATE TABLE IF NOT EXISTS events(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
        name TEXT,
        notes TEXT,
        color TEXT,
        start TEXT NOT NULL CHECK(start IS strftime('%Y-%m-%dT%H:%M', start)),
        duration_mins INTEGER NOT NULL CHECK(duration_mins > 0),
        timezone TEXT NOT NULL,
        rrule TEXT,
        exdates TEXT NOT NULL DEFAULT '[]' CHECK(json_type(exdates) = 'array'),
        overrides TEXT NOT NULL DEFAULT '{}' CHECK(json_type(overrides) = 'object'),
        reminder_mins TEXT NOT NULL DEFAULT '[]' CHECK(json_type(reminder_mins) = 'array'),
        reminded_last TEXT NOT NULL CHECK(reminded_last LIKE '%Z'),
        created_at TEXT NOT NULL CHECK(created_at LIKE '%Z'),
        updated_at TEXT NOT NULL CHECK(updated_at LIKE '%Z')
    );

    CREATE TABLE IF NOT EXISTS settings(
        id INTEGER PRIMARY KEY CHECK(id = 1),
        locked_password TEXT,
        timezone TEXT NOT NULL DEFAULT 'America/New_York',
        week_start INTEGER NOT NULL DEFAULT 0 CHECK(week_start BETWEEN 0 AND 6),
        clock_hrs INTEGER NOT NULL DEFAULT 12 CHECK(clock_hrs IN (12, 24)),
        date_fmt TEXT NOT NULL DEFAULT 'MDY' CHECK(date_fmt IN ('MDY', 'DMY', 'YMD')),
        default_event_mins INTEGER NOT NULL DEFAULT 60 CHECK(default_event_mins > 0),
        default_task_reminder_mins TEXT NOT NULL DEFAULT '[1440]' CHECK(json_type(default_task_reminder_mins) = 'array'),
        default_event_reminder_mins TEXT NOT NULL DEFAULT '[30]' CHECK(json_type(default_event_reminder_mins) = 'array'),
        backup_destination TEXT NOT NULL DEFAULT 'Backups/Productivity_App',
        backup_retention_days INTEGER NOT NULL DEFAULT 90 CHECK(backup_retention_days > 0)
    );

    CREATE TABLE IF NOT EXISTS sessions(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        token TEXT NOT NULL UNIQUE,
        user_agent TEXT NOT NULL,
        created_at TEXT NOT NULL CHECK(created_at LIKE '%Z'),
        expires_at TEXT NOT NULL CHECK(expires_at LIKE '%Z'),

        CHECK(expires_at > created_at)
    );

    CREATE INDEX IF NOT EXISTS idx_tasks_link_to ON tasks(link_to_id);
    CREATE INDEX IF NOT EXISTS idx_tasks_parent_order ON tasks(parent_id, sort_order);
    CREATE INDEX IF NOT EXISTS idx_deadlines_task ON deadlines(task_id);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_completions_non_recurring ON completions(task_id) WHERE occurrence IS NULL;
    CREATE INDEX IF NOT EXISTS idx_completions_completed_at ON completions(completed_at);
    CREATE INDEX IF NOT EXISTS idx_events_task ON events(task_id);

    INSERT OR IGNORE INTO settings(id) VALUES(1);

    INSERT OR IGNORE INTO tasks(id, name, notes, sort_order, created_at, updated_at)
    VALUES(
        1,
        'Inbox',
        'This is where new tasks appear!',
        0,
        strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
        strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    );
`);
