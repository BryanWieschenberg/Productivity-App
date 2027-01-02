import type {
    Task,
    TaskCollapse,
    TaskCreate,
    TaskMove,
    TaskUpdate,
} from "../../../shared/types.d.ts";

const request = async (method: string, path: string, body?: unknown) => {
    const res = await fetch(`/api${path}`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`${res.status} ${method} ${path} failed: ${await res.text()}`);
    if (res.status === 204) return undefined;
    return res.json();
};

export const getTasks = (): Promise<Task[]> => request("GET", "/tasks");

export const createTask = (task: TaskCreate): Promise<Task> => request("POST", "/tasks", task);

export const updateTask = (id: number, updates: TaskUpdate): Promise<Task> =>
    request("PATCH", `/tasks/${id}`, updates);

export const collapseTask = (id: number, body: TaskCollapse) =>
    request("PATCH", `/tasks/${id}/collapse`, body);

export const moveTask = (id: number, body: TaskMove) => request("PATCH", `/tasks/${id}/move`, body);

export const deleteTask = (id: number) => request("DELETE", `/tasks/${id}`);
