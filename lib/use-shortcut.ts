import { useEffect, useEffectEvent } from "react";

const TYPING = "input, textarea, select, [contenteditable=true], [role=dialog]";

/** A single-key shortcut that stays out of the way while someone is typing or in a dialog. */
export function useShortcut(key: string, action: () => void) {
  const run = useEffectEvent(action);
  useEffect(() => {
    const listen = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== key || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as Element;
      // A checkbox or radio takes no text, so the shortcut still applies there.
      if (target.closest(TYPING) && !target.matches("[type=checkbox], [type=radio]")) return;
      event.preventDefault();
      run();
    };
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, [key]);
}
