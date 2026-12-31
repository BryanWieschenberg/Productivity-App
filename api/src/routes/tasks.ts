import { Router } from "express";
import type {
    Task,
    TaskCollapse,
    TaskCreate,
    TaskMove,
    TaskUpdate,
} from "../../../shared/types.d.ts";
import { db } from "../db.ts";

type TaskRow = Omit<Task, "collapsed" | "completed"> & { collapsed: number; completed: number };

const selectTree = db.prepare<[], TaskRow>(`
    SELECT * FROM tasks
    WHERE completed = 0
    ORDER BY parent_id, sort_order
`);

const selectTask = db.prepare<[number], TaskRow>(`
    SELECT * FROM tasks
    WHERE id = ?
`);

const selectSiblingIds = db
    .prepare<[number | null, number], number>(`
        SELECT id FROM tasks
        WHERE parent_id IS ? AND id != ? AND completed = 0
        ORDER BY sort_order
    `)
    .pluck();

const selectReachable = db.prepare<[number | null, number | null]>(`
    WITH RECURSIVE reachable(id) AS (
        SELECT ?
        UNION
        SELECT t.id FROM tasks t JOIN reachable r ON t.parent_id = r.id
        UNION
        SELECT t.link_to_id FROM tasks t JOIN reachable r ON t.id = r.id
    )
    SELECT 1 FROM reachable WHERE id = ?
`);

const insertTask = db.prepare<TaskCreate & { now: string }, TaskRow>(`
    INSERT INTO (name, notes, color, parent_id, link_to_id, sort_order, created_at, updated_at)
    VALUES(
        @name, @notes, @color, @parent_id, @link_to_id,
        (SELECT COALESCE(MAX(sort_order), -1) + 1 FROM tasks WHERE parent_id IS @parent_id),
        @now, @now
    )
    RETURNING *
`);

const updateTask = db.prepare<[TaskRow & { now: string }], TaskRow>(`
    UPDATE tasks SET name = @name, notes = @notes, color = @color, updated_at = @now
    WHERE id = @id
    RETURNING *
`);

const updateCollapsed = db.prepare<[number, number]>(`
    UPDATE tasks SET collapsed = ? WHERE id = ?
`);
const updatePosition = db.prepare<[number, number, number]>(`
    "UPDATE tasks SET parent_id = ?, sort_order = ? WHERE id = ?
`);
const deleteTask = db.prepare<[number]>(`
    DELETE FROM tasks WHERE id = ?
`);

const toTask = (row: TaskRow): Task => ({
    ...row,
    collapsed: row.collapsed === 1,
    completed: row.completed === 1,
});

const isReachable = (fromId: number | null, toId: number | null) =>
    selectReachable.get(fromId, toId) !== undefined;

export const tasksRouter = Router();
