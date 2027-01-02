import { useEffect, useState } from "react";
import { LuChevronRight, LuLink } from "react-icons/lu";
import { useIsDesktop } from "@/hooks/useIsDesktop.ts";
import { collapseTask, createTask, deleteTask, getTasks, moveTask, updateTask } from "@/lib/api.ts";
import type { Task } from "../../../shared/types.d.ts";

const INDENT_PX = 24;

type Row = {
  key: string;
  task: Task;
  linkedTo: Task | null;
  depth: number;
  hasChildren: boolean;
};

const toRows = (
  tasks: Task[],
  parentId: number | null = null,
  depth: number = 0,
  path: string = "",
): Row[] =>
  tasks
    .filter((t) => t.parent_id === parentId)
    .flatMap((task) => {
      const target = task.link_to_id === null ? task : tasks.find((t) => t.id === task.link_to_id)!;
      const key = `${path}/${task.id}`;
      const hasChildren = tasks.some((t) => t.parent_id === target.id);
      const row = { key, task, linkedTo: task !== target ? target : null, depth, hasChildren };
      return task.collapsed ? [row] : [row, ...toRows(tasks, target.id, depth + 1, key)];
    });

export default function Tree() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const isDesktop = useIsDesktop();

  useEffect(() => {
    getTasks().then(setTasks);
  }, []);

  const toggleCollapsed = async (task: Task) => {
    await collapseTask(task.id, { collapsed: !task.collapsed });
    setTasks(await getTasks());
  };

  return (
    <div className="view">
      <header className="view-header"></header>

      <ul className="view-content p-2">
        {toRows(tasks).map(({ key, task, linkedTo, depth, hasChildren }) => (
          <li key={key} className="flex gap-1 text-fg" style={{ marginLeft: depth * INDENT_PX }}>
            <button
              type="button"
              className={`${hasChildren ? "" : "invisible"} text-mt hover:text-fg`}
              onClick={() => toggleCollapsed(task)}
            >
              <LuChevronRight
                size={isDesktop ? 16 : 24}
                className={`${task.collapsed ? "" : "rotate-90"} duration-200 ptr`}
              />
            </button>

            <span
              style={{ color: task.color === null ? undefined : `#${task.color}` }}
              className="truncate"
            >
              {linkedTo === null ? task.name : linkedTo.name}
            </span>

            <LuLink size={12} className={task.link_to_id !== null ? "" : "invisible"} />
          </li>
        ))}
      </ul>
    </div>
  );
}
