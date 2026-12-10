const PAGE_SIZE = 1000;

type PageResult<T, E> = {
  data: T[] | null;
  error: E | null;
};

/**
 * Loads every row of a PostgREST query by requesting it in `.range()` pages.
 * Supabase caps a single response at 1000 rows (the API `max_rows` setting)
 * without signalling truncation, so any unbounded list query must page.
 * The query must have a deterministic order (end with a unique column such as
 * `id`) so pages neither overlap nor skip rows.
 */
export async function fetchAllPages<T, E>(
  buildPage: (from: number, to: number) => PromiseLike<PageResult<T, E>>,
): Promise<PageResult<T, E>> {
  const rows: T[] = [];

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await buildPage(from, from + PAGE_SIZE - 1);

    if (error) {
      return { data: null, error };
    }

    const page = data ?? [];
    rows.push(...page);

    if (page.length < PAGE_SIZE) {
      return { data: rows, error: null };
    }
  }
}
