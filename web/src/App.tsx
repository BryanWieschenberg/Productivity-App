import { type CSSProperties, type PointerEvent, useEffect, useState } from "react";
import { LuCalendar, LuListTree } from "react-icons/lu";
import { useIsMobile } from "./hooks/useIsMobile";
import { clamp } from "./lib/helpers";

export default function App() {
  const [showingCalendar, setShowingCalendar] = useState<boolean>(false);
  const [treeWidthPct, setTreeWidthPct] = useState<number>(40);
  const isMobile = useIsMobile();

  const resize = (e: PointerEvent) => {
    const widthPct = (e.clientX / window.innerWidth) * 100;
    setTreeWidthPct(clamp(widthPct, 20, 80));
  };

  return (
    <div>
      <section>Tree</section>
      <div>Draggable divider</div>
      <section>Calendar</section>
    </div>
  );
}
