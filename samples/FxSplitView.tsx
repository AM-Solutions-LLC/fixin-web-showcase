// Excerpt from fixin Web's private source, shown for illustration. Trimmed in places.
// © 2026 AM Solutions, LLC. All rights reserved; see LICENSE in the repository root.

/**
 * Master-detail. The workbench's defining layout.
 *
 * A list on the left that stays put, and the thing you are working on beside
 * it — the reason the browser is worth opening for a repair that the phone
 * already captured. Each pane scrolls on its own, so reading step 9 of a
 * worksheet does not scroll the list of worksheets out from under you.
 *
 * Below the breakpoint the two panes become one: the list, until something is
 * selected, then the detail with a way back. That is the same information
 * hierarchy, not a different screen — which is why `selected` drives it rather
 * than a separate mobile route.
 */
export function FxSplitView({
  list,
  detail,
  selected,
  onBack,
  backLabel = "Back to list",
}: {
  list: React.ReactNode;
  detail: React.ReactNode;
  /** Whether the detail pane has something in it. Drives the narrow layout. */
  selected: boolean;
  onBack?: () => void;
  backLabel?: string;
}) {
  return (
    <div className="flex min-h-0 flex-1 gap-5 pb-5">
      <div
        className={cn(
          "min-h-0 shrink-0 overflow-y-auto overscroll-contain",
          // On narrow windows the list is the whole screen until you pick
          // something, then it steps out of the way entirely.
          selected ? "hidden lg:block" : "w-full lg:w-[var(--fx-list-pane)]",
          selected && "lg:w-[var(--fx-list-pane)]",
        )}
      >
        {list}
      </div>

      <div
        className={cn(
          "min-h-0 flex-1 overflow-y-auto overscroll-contain",
          selected ? "block" : "hidden lg:block",
        )}
      >
        {selected && onBack && (
          <button
            type="button"
            onClick={onBack}
            className="fx-transition mb-3 text-[13px] font-semibold hover:opacity-80 lg:hidden"
            style={{ color: "var(--fx-blue)" }}
          >
            ← {backLabel}
          </button>
        )}
        {detail}
      </div>
    </div>
  );
}
