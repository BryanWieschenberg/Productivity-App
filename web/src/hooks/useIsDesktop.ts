import { useSyncExternalStore } from "react";

const DESKTOP_THRESHOLD_PX = 768;

const query = window.matchMedia(`(width >= ${DESKTOP_THRESHOLD_PX}px)`);

const subscribe = (onChange: () => void) => {
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
};

export const useIsDesktop = () => useSyncExternalStore(subscribe, () => query.matches);
