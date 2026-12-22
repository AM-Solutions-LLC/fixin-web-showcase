// Excerpt from fixin Web's private source, shown for illustration. Trimmed in places.
// © 2026 AM Solutions, LLC. All rights reserved; see LICENSE in the repository root.

function jumpTo(id: string) {
  const target = document.getElementById(id);
  if (!target) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
}

/**
 * Which section the reader is in.
 *
 * Keyed on the joined ids rather than the array, because a page rebuilds its
 * section list on every render and an array identity would re-subscribe the
 * listeners each time. IntersectionObserver is the usual tool here and is the
 * wrong one: it answers "is this visible", and with three short sections on
 * screen at once that question has three answers. Position against a single
 * reading line has exactly one.
 */
function useActiveSection(key: string): [string | null, (id: string) => void] {
  const [active, setActive] = useState<string | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const query = window.matchMedia(INDEX_BREAKPOINT);
    const sync = () => setShown(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const ids = key.split("|").filter(Boolean);
    if (!shown || ids.length === 0) return;

    let frame = 0;

    const read = () => {
      frame = 0;
      const line = topbarHeight() + 24;

      let current = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }

      // A short final section never crosses the line, so the bottom of the
      // document counts as being in it. Without this the index goes dead
      // exactly where the destructive section is.
      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 4;
      if (atBottom) current = ids[ids.length - 1];

      setActive(current);
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };

    read();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);

    // Every section on these pages is full of disclosures, and opening one
    // moves every section below it without producing a scroll event.
    const observer = new ResizeObserver(schedule);
    observer.observe(document.body);

    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      observer.disconnect();
    };
  }, [key, shown]);

  return [active, setActive];
}
