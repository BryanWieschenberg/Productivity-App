import { type PointerEvent, useEffect, useState } from "react";
import { LuCalendar, LuListTree } from "react-icons/lu";
import Calendar from "./components/Calendar";
import Tree from "./components/Tree";
import { useIsDesktop } from "./hooks/useIsDesktop";
import { clamp } from "./lib/helpers";

export default function App() {
  const [desTreePct, setDesTreePct] = useState<number>(() =>
    Number(localStorage.getItem("desTreePct") ?? 40),
  );
  const [isMobCalendar, setIsMobCalendar] = useState<boolean>(
    () => localStorage.getItem("isMobCalendar") === "true",
  );
  const isDesktop = useIsDesktop();

  const resizeDesTree = (e: PointerEvent) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const treePct = (e.clientX / window.innerWidth) * 100;
    setDesTreePct(clamp(treePct, 20, 80));
  };

  useEffect(() => {
    localStorage.setItem("desTreePct", String(desTreePct));
    localStorage.setItem("isMobCalendar", String(isMobCalendar));
  }, [desTreePct, isMobCalendar]);

  return (
    <main className="flex h-dvh">
      <section
        className={isMobCalendar ? "mob:hidden" : ""}
        style={{ width: isDesktop ? `${desTreePct}%` : "100%" }}
      >
        <Tree />
      </section>

      <div className="flex w-1 flex-col mob:hidden">
        <div className="view-header" />
        <div
          className="flex-1 cursor-col-resize bg-bd duration-200 hover:bg-ac mob:hidden"
          onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerMove={resizeDesTree}
        />
      </div>

      <section className={`${isMobCalendar ? "" : "mob:hidden"} flex-1`}>
        <Calendar />
      </section>

      <button
        type="button"
        className="fixed right-6 bottom-6 rounded-full bg-ac p-4 text-ac-fg hover:bg-ac-hover des:hidden"
        onClick={() => setIsMobCalendar(() => !isMobCalendar)}
      >
        {isMobCalendar ? <LuListTree size={24} /> : <LuCalendar size={24} />}
      </button>
    </main>
  );
}
