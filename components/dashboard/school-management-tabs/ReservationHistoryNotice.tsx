import { useEffect } from "react";
import { ErrorBanner } from "./shared";
import type { ReservationHistory } from "./useReservationHistory";

type ReservationHistoryNoticeProps = {
  history: ReservationHistory;
  /** Earliest date the tab is currently showing. */
  fromDate: string;
};

/**
 * Requests older reservations when a tab browses before the page-loaded
 * window, and reports the loading or error state inline.
 */
export function ReservationHistoryNotice({ history, fromDate }: ReservationHistoryNoticeProps) {
  const { ensureLoadedFrom, loadedFrom, error } = history;
  const needsOlder = fromDate < loadedFrom;

  // `loadedFrom` re-runs this after each finished fetch, in case the user
  // browsed even further back while a request was in flight.
  useEffect(() => {
    if (needsOlder) {
      ensureLoadedFrom(fromDate);
    }
  }, [ensureLoadedFrom, fromDate, loadedFrom, needsOlder]);

  if (!needsOlder) {
    return null;
  }

  if (error) {
    return <ErrorBanner message={error} />;
  }

  return (
    <p
      className="anim-fade-in mb-4 text-[0.8125rem] font-medium"
      style={{ color: "var(--text-secondary)" }}
      role="status"
    >
      Loading older reservations…
    </p>
  );
}
