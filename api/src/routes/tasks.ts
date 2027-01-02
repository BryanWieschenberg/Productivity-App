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

const selectTask = db.prepare<[number], TaskRow>(`SELECT * FROM tasks WHERE id = ?`);

const selectReachable = db.prepare<{ from_id: number | null; to_id: number | null }>(`
    WITH RECURSIVE reachable(id) AS (
        SELECT @from_id
        UNION
        SELECT t.id FROM tasks t JOIN reachable r ON t.parent_id = r.id
        UNION
        SELECT t.link_to_id FROM tasks t JOIN reachable r ON t.id = r.id
    )
    SELECT 1 FROM reachable WHERE id = @to_id
`);

const insertTask = db.prepare<TaskCreate & { now: string }, TaskRow>(`
    INSERT INTO tasks(
        name, notes, color, parent_id, link_to_id, sort_order, created_at, updated_at
    ) VALUES(
        @name, @notes, @color, @parent_id, @link_to_id,
        (SELECT COALESCE(MAX(sort_order), -1) + 1 FROM tasks WHERE parent_id IS @parent_id),
        @now, @now
    )
    RETURNING *
`);

const updateTask = db.prepare<TaskRow & { now: string }, TaskRow>(`
    UPDATE tasks SET name = @name, notes = @notes, color = @color, updated_at = @now
    WHERE id = @id
    RETURNING *
`);

const updateCollapsed = db.prepare<{ id: number; collapsed: number }>(`
    UPDATE tasks SET collapsed = @collapsed WHERE id = @id
`);

const updatePosition = db.prepare<{
    id: number;
    parent_id: number | null;
    insertion_index: number;
}>(`
    UPDATE tasks SET parent_id = @parent_id, sort_order = @insertion_index WHERE id = @id
`);

const shiftSiblings = db.prepare<{ parent_id: number | null; insertion_index: number }>(`
    UPDATE tasks SET sort_order = sort_order + 1
    WHERE parent_id IS @parent_id AND sort_order >= @insertion_index
`);

const closeGap = db.prepare<[TaskRow]>(`
    UPDATE tasks SET sort_order = sort_order - 1
    WHERE parent_id IS @parent_id AND sort_order > @sort_order
`);

const reorderAll = db.prepare(`
    UPDATE tasks SET sort_order = reordered.new_order
    FROM (
        SELECT id, ROW_NUMBER() OVER (PARTITION BY parent_id ORDER BY sort_order) - 1 AS new_order
        FROM tasks WHERE completed = 0
    ) reordered
    WHERE tasks.id = reordered.id AND tasks.sort_order != reordered.new_order
`);

const deleteTask = db.prepare<[number]>(`DELETE FROM tasks WHERE id = ?`);

const toTask = (row: TaskRow): Task => ({
    ...row,
    collapsed: row.collapsed === 1,
    completed: row.completed === 1,
});

const hasCycle = (fromId: number | null, toId: number | null) =>
    selectReachable.get({ from_id: fromId, to_id: toId }) !== undefined;

const moveTask = db.transaction((id: number, { parent_id, insertion_index }: TaskMove) => {
    closeGap.run(selectTask.get(id) as TaskRow);
    shiftSiblings.run({ parent_id, insertion_index });
    updatePosition.run({ id, parent_id, insertion_index });
});

const removeTask = db.transaction((id: number) => {
    const { completed } = selectTask.get(id) as TaskRow;
    deleteTask.run(id);
    if (completed === 0) reorderAll.run();
});

export const tasksRouter = Router();

tasksRouter.get("/", (_req, res) => {
    res.json(selectTree.all().map(toTask));
});

tasksRouter.post("/", (req, res) => {
    const body: TaskCreate = req.body;
    if (body.link_to_id !== null) {
        const target = selectTask.get(body.link_to_id) as TaskRow;
        if (target.link_to_id !== null) {
            res.status(409).json({ error: "Can't link to a link" });
            return;
        } else if (hasCycle(body.link_to_id, body.parent_id)) {
            res.status(409).json({ error: "Link would create a cycle" });
            return;
        }
    }
    const row = insertTask.get({ ...body, now: new Date().toISOString() }) as TaskRow;
    res.status(201).json(toTask(row));
});

tasksRouter.patch("/:id", (req, res) => {
    const updated: TaskUpdate = req.body;
    const curr = selectTask.get(Number(req.params.id)) as TaskRow;
    const row = updateTask.get({ ...curr, ...updated, now: new Date().toISOString() }) as TaskRow;
    res.json(toTask(row));
});

tasksRouter.patch("/:id/collapse", (req, res) => {
    const { collapsed }: TaskCollapse = req.body;
    updateCollapsed.run({ id: Number(req.params.id), collapsed: Number(collapsed) });
    res.sendStatus(204);
});

tasksRouter.patch("/:id/move", (req, res) => {
    const id = Number(req.params.id);
    const body: TaskMove = req.body;
    if (hasCycle(id, body.parent_id)) {
        res.status(409).json({ error: "Move would create a cycle" });
        return;
    }
    moveTask(id, body);
    res.sendStatus(204);
});

tasksRouter.delete("/:id", (req, res) => {
    const id = Number(req.params.id);
    if (id === 1) {
        res.status(403).json({ error: "Inbox can't be deleted" });
        return;
    }
    removeTask(id);
    res.sendStatus(204);
});

// COMPLETE: Set sort_order = NULL for task subtree, then run reorderAll() for links
// RESTORE: Set sort_order = COALESCE(MAX(sort_order), -1) + 1 within new siblings. If pre_archive_path no longer exists in tree and "Restore full path?" = true, restore parents, else if false, put in Inbox, otherwise put in existing path
