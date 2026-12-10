"use client";

import { useEffect, useRef, type ReactNode } from "react";

export default function PrivateSnapshot({ children }: { children: ReactNode }) {
  const content = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = content.current;
    function hideBeforeRestoring(event: PageTransitionEvent) {
      if (event.persisted && node) node.hidden = true;
    }
    function revalidate(event: PageTransitionEvent) {
      if (event.persisted) window.location.reload();
    }
    window.addEventListener("pagehide", hideBeforeRestoring);
    window.addEventListener("pageshow", revalidate);
    return () => {
      window.removeEventListener("pagehide", hideBeforeRestoring);
      window.removeEventListener("pageshow", revalidate);
    };
  }, []);
  return <div className="internal-layout" ref={content}>{children}</div>;
}
