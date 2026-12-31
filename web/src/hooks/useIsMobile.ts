import { useSyncExternalStore } from "react";

const MOBILE_THRESHOLD_PX = 768;

const query = window.matchMedia(`(width < ${MOBILE_THRESHOLD_PX}px)`);

const subscribe = (onChange: () => void) => {
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
};

export const useIsMobile = () => useSyncExternalStore(subscribe, () => query.matches);
