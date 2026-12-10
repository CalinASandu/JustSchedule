import { useCallback, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getUserFacingErrorMessage } from "@/lib/user-facing-errors";
import { fetchConfirmedReservations, shiftMonths } from "./reservation-query";
import type { Reservation } from "./types";

/** Months fetched per on-demand request, so stepping back day by day stays cheap. */
const OLDER_CHUNK_MONTHS = 1;

export type ReservationHistory = {
  /** Page-loaded reservations plus any older ones fetched on demand. */
  reservations: Reservation[];
  /** Earliest reservation_date currently loaded (inclusive). */
  loadedFrom: string;
  error: string | null;
  /** Fetch reservations back to `dateKey` if it is before `loadedFrom`. */
  ensureLoadedFrom: (dateKey: string) => void;
};

/**
 * The school page loads only recent reservations. When a tab shows a date
 * before that window, this fetches the older months once and keeps them for
 * the rest of the visit (they survive `router.refresh()` because the state
 * lives in the client tab shell).
 */
export function useReservationHistory(
  schoolId: string,
  initialReservations: Reservation[],
  initialLoadedFrom: string,
): ReservationHistory {
  const [olderReservations, setOlderReservations] = useState<Reservation[]>([]);
  const [loadedFrom, setLoadedFrom] = useState(initialLoadedFrom);
  const [error, setError] = useState<string | null>(null);
  const loadedFromRef = useRef(initialLoadedFrom);
  const pendingRef = useRef(false);

  const ensureLoadedFrom = useCallback(
    async (dateKey: string) => {
      if (pendingRef.current || dateKey >= loadedFromRef.current) {
        return;
      }

      pendingRef.current = true;
      const beforeDate = loadedFromRef.current;
      const fromDate = shiftMonths(dateKey, -OLDER_CHUNK_MONTHS);
      const result = await fetchConfirmedReservations(createClient(), {
        schoolId,
        fromDate,
        beforeDate,
      });
      pendingRef.current = false;

      if (result.error || !result.data) {
        setError(getUserFacingErrorMessage("loadReservations", result.error));
        return;
      }

      const older = result.data;
      loadedFromRef.current = fromDate;
      setError(null);
      setLoadedFrom(fromDate);
      setOlderReservations((current) => [...older, ...current]);
    },
    [schoolId],
  );

  const reservations = useMemo(
    () =>
      olderReservations.length === 0
        ? initialReservations
        : [...olderReservations, ...initialReservations],
    [initialReservations, olderReservations],
  );

  return {
    reservations,
    loadedFrom,
    error,
    ensureLoadedFrom,
  };
}
