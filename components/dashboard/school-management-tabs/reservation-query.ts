import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchAllPages } from "@/lib/supabase/fetch-all-pages";
import type { Reservation, SchoolRole } from "./types";

/**
 * How far back the school dashboard loads reservations on first render.
 * Older dates are fetched on demand when someone browses to them.
 */
export const INITIAL_RESERVATION_HISTORY_MONTHS = 2;

const RESERVATION_COLUMNS =
  "id, user_id, slot_id, reservation_date, exam_name, exam_type, status, created_at, created_by, created_by_role, attendance_status, attendance_marked_by, attendance_marked_at";

type ReservationRow = {
  id: string;
  user_id: string;
  slot_id: string;
  reservation_date: string;
  exam_name: string;
  exam_type: "midterm" | "final";
  status: string;
  created_at: string;
  created_by: string;
  created_by_role: SchoolRole;
  attendance_status: "present" | "absent" | null;
  attendance_marked_by: string | null;
  attendance_marked_at: string | null;
};

function mapReservationRow(row: ReservationRow): Reservation {
  return {
    id: row.id,
    userId: row.user_id,
    slotId: row.slot_id,
    reservationDate: row.reservation_date,
    examName: row.exam_name,
    examType: row.exam_type,
    status: row.status,
    createdAt: row.created_at,
    createdBy: row.created_by,
    createdByRole: row.created_by_role,
    attendanceStatus: row.attendance_status ?? "present",
    attendanceMarkedBy: row.attendance_marked_by,
    attendanceMarkedAt: row.attendance_marked_at,
  };
}

/** Date key `months` calendar months before `dateKey` (YYYY-MM-DD). */
export function shiftMonths(dateKey: string, months: number) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 + months, day));

  return date.toISOString().slice(0, 10);
}

/**
 * Confirmed reservations of a school with `fromDate <= reservation_date`
 * (and `< beforeDate` when given). Pages through PostgREST's 1000-row cap.
 * Works with both the server and the browser Supabase client.
 */
export async function fetchConfirmedReservations(
  supabase: SupabaseClient,
  options: { schoolId: string; fromDate: string; beforeDate?: string },
) {
  const { data, error } = await fetchAllPages((from, to) => {
    let query = supabase
      .from("Reservations")
      .select(RESERVATION_COLUMNS)
      .eq("school_id", options.schoolId)
      .eq("status", "confirmed")
      .gte("reservation_date", options.fromDate);

    if (options.beforeDate) {
      query = query.lt("reservation_date", options.beforeDate);
    }

    return query
      .order("reservation_date", { ascending: true })
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .range(from, to)
      .returns<ReservationRow[]>();
  });

  return {
    data: data ? data.map(mapReservationRow) : null,
    error,
  };
}
