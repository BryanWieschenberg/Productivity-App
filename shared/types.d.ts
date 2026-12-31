export type Task = {
    id: number;
    name: string | null;
    notes: string | null;
    color: string | null;
    parent_id: number | null;
    link_to_id: number | null;
    sort_order: number | null;
    collapsed: boolean;
    completed: boolean;
    pre_archive_path: string | null;
    created_at: string;
    updated_at: string;
};

export type TaskCreate = Pick<Task, "name" | "notes" | "color" | "parent_id" | "link_to_id">;
export type TaskUpdate = Partial<Pick<Task, "name" | "notes" | "color">>;
export type TaskCollapse = Pick<Task, "collapsed">;
export type TaskMove = { parent_id: number | null; insertion_index: number };
