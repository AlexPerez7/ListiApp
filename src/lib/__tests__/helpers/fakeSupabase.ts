/** Supabase en memoria, con lo justo que usan los hooks de datos y la cola. */
type Row = Record<string, unknown>
type Filter = (row: Row) => boolean

export function createFakeSupabase() {
  const tables = new Map<string, Row[]>()
  const writes: { table: string; action: string; values?: unknown }[] = []
  const rpcCalls: { fn: string; args: Row }[] = []
  const table = (name: string) => tables.get(name) ?? tables.set(name, []).get(name)!

  function from(name: string) {
    const filters: Filter[] = []
    let action: 'select' | 'insert' | 'upsert' | 'update' | 'delete' = 'select'
    let values: Row[] = []
    let slice: [number, number] | undefined
    const matches = (row: Row) => filters.every((filter) => filter(row))

    function run() {
      const rows = table(name)
      let data = rows.filter(matches)
      if (action === 'insert' || action === 'upsert') {
        data = values.map((value) => ({ id: crypto.randomUUID(), ...value }))
        for (const row of data) {
          const index = rows.findIndex((current) => current.id === row.id)
          if (index < 0) rows.push(row)
          else rows[index] = { ...rows[index], ...row }
        }
      } else if (action === 'update') {
        for (const row of data) Object.assign(row, values[0])
      } else if (action === 'delete') {
        tables.set(name, rows.filter((row) => !matches(row)))
      }
      if (action !== 'select') writes.push({ table: name, action, values })
      if (slice) data = data.slice(slice[0], slice[1] + 1)
      return { data: structuredClone(data), error: null, status: 200, count: data.length }
    }

    const write = (next: typeof action, input?: Row | Row[]) => {
      action = next
      values = input === undefined ? [] : [input].flat()
      return query
    }
    const query = {
      select: () => query,
      insert: (input: Row | Row[]) => write('insert', input),
      upsert: (input: Row | Row[]) => write('upsert', input),
      update: (input: Row) => write('update', input),
      delete: () => write('delete'),
      eq: (column: string, value: unknown) => { filters.push((row) => row[column] === value); return query },
      in: (column: string, list: unknown[]) => { filters.push((row) => list.includes(row[column])); return query },
      // Los filtros sobre tablas relacionadas («lists.archived_at») no se simulan.
      is: (column: string, value: unknown) => {
        if (!column.includes('.')) filters.push((row) => (row[column] ?? null) === value)
        return query
      },
      order: () => query,
      maybeSingle: async () => ({ ...run(), data: run().data[0] ?? null }),
      range: (start: number, end: number) => { slice = [start, end]; return query },
      then: <T>(resolve: (result: ReturnType<typeof run>) => T) => Promise.resolve(run()).then(resolve),
    }
    return query
  }

  const channel = () => {
    const self = { on: () => self, subscribe: () => self }
    return self
  }

  return {
    client: {
      from,
      channel,
      removeChannel: () => {},
      rpc: async (fn: string, args: Row) => { rpcCalls.push({ fn, args }); return { error: null, status: 200 } },
    },
    table,
    writes,
    rpcCalls,
    seed: (name: string, rows: Row[]) => { tables.set(name, structuredClone(rows)) },
    reset: () => { tables.clear(); writes.length = 0; rpcCalls.length = 0 },
  }
}
