import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createDatabase } from './helpers/db'

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const owner = uid(1), member = uid(2), stranger = uid(3)
const list = uid(10), privateList = uid(11), item = uid(20), category = uid(30), memberCategory = uid(31)
let ctx: Awaited<ReturnType<typeof createDatabase>>

beforeAll(async () => {
  ctx = await createDatabase()
  await ctx.rerun('_shared_lists.sql')
  await ctx.rerun('_widget_links.sql')
}, 60000)
afterAll(async () => ctx.db.close())

beforeEach(async () => {
  await ctx.db.exec(`reset role; select set_config('request.jwt.claim.sub','',false);
    delete from lists; delete from auth.users;
    insert into auth.users values('${owner}'),('${member}'),('${stranger}');
    insert into categories(id,user_id,name) values('${category}','${owner}','Pan'),('${memberCategory}','${member}','Lácteos');
    insert into lists(id,user_id,name,currency) values('${list}','${owner}','Súper','CLP'),('${privateList}','${owner}','Regalos','CLP');
    insert into items(id,list_id,category_id,name,quantity,price) values('${item}','${list}','${category}','Pan','2',100),('${uid(21)}','${privateList}',null,'Sorpresa',null,null);`)
})

const rows = async <T = Record<string, unknown>>(sql: string, args: unknown[] = []) => (await ctx.db.query<T>(sql, args)).rows
async function invite() {
  await ctx.asUser(owner)
  return (await rows<{ token: string }>('select token from create_list_invite($1)', [list]))[0].token
}
async function share() {
  const token = await invite()
  await ctx.asUser(member)
  await ctx.db.query('select join_list($1,$2)', [token, ' Mamá '])
  return token
}

describe('listas compartidas en PostgreSQL con permisos de usuario', () => {
  it('no muestra nada sin invitación', async () => {
    await ctx.asUser(stranger)
    for (const table of ['lists', 'items', 'categories', 'list_members', 'list_invites']) {
      expect(await rows(`select * from ${table}`), table).toEqual([])
    }
    await expect(rows('select * from create_list_invite($1)', [list])).rejects.toThrow('No puedes compartir')
    await expect(rows('insert into list_members values($1,$2,$3)', [list, stranger, 'x'])).rejects.toThrow('permission denied')
    await expect(rows('insert into list_invites(list_id) values($1)', [list])).rejects.toThrow('permission denied')
  })

  it('el enlace se reutiliza, muestra el nombre y une una sola vez', async () => {
    const token = await share()
    expect(await rows('select name, joined from preview_list_invite($1)', [token])).toEqual([{ name: 'Súper', joined: true }])
    await ctx.db.query('select join_list($1,$2)', [token, 'Otra vez'])
    expect(await invite()).toBe(token)
    expect(await rows('select user_id, name from list_members')).toEqual([{ user_id: member, name: 'Mamá' }])
  })

  it('el dueño no se convierte en miembro de su propia lista', async () => {
    const token = await invite()
    await ctx.db.query('select join_list($1,$2)', [token, 'Yo'])
    expect(await rows('select * from list_members')).toEqual([])
  })

  it('un miembro ve solo la lista compartida y las categorías del dueño', async () => {
    await share()
    expect(await rows('select id from lists')).toEqual([{ id: list }])
    expect(await rows('select name from items')).toEqual([{ name: 'Pan' }])
    expect((await rows<{ id: string }>('select id from categories')).map((row) => row.id).sort()).toEqual([category, memberCategory])
    expect(await rows('select * from list_invites')).toEqual([])
  })

  it('un miembro edita ítems, pero no la lista ni otras listas', async () => {
    await share()
    await ctx.db.query('insert into items(id,list_id,name) values($1,$2,$3)', [uid(22), list, 'Leche'])
    await ctx.db.query('update items set done=true where id=$1', [item])
    await ctx.db.query('select reorder_items($1,$2)', [list, [uid(22), item]])
    await ctx.db.query('update lists set name=$1', ['Hackeada'])
    await ctx.db.query('delete from lists')
    await ctx.db.query('update categories set name=$1 where id=$2', ['Otra', category])
    await expect(rows('insert into items(list_id,name) values($1,$2)', [privateList, 'x'])).rejects.toThrow('row-level security')
    await expect(rows('update items set list_id=$1 where id=$2', [privateList, item])).rejects.toThrow('row-level security')
    await ctx.asUser(owner)
    expect(await rows('select name, done from items where list_id=$1 order by position', [list])).toEqual([{ name: 'Leche', done: false }, { name: 'Pan', done: true }])
    expect(await rows('select name from lists order by name')).toEqual([{ name: 'Regalos' }, { name: 'Súper' }])
    expect(await rows('select name from categories')).toEqual([{ name: 'Pan' }])
  })

  it('descarta la categoría de otra persona y conserva la del dueño', async () => {
    await share()
    await ctx.db.query('insert into items(id,list_id,name,category_id) values($1,$2,$3,$4),($5,$2,$6,$7)',
      [uid(22), list, 'Leche', memberCategory, uid(23), 'Marraqueta', category])
    expect(await rows('select name, category_id from items where id in ($1,$2) order by name', [uid(22), uid(23)]))
      .toEqual([{ name: 'Leche', category_id: null }, { name: 'Marraqueta', category_id: category }])
  })

  it('rechaza enlaces caducados o anulados', async () => {
    const token = await invite()
    await ctx.db.exec(`reset role; update list_invites set expires_at=now()-interval '1 second'`)
    await ctx.asUser(member)
    expect(await rows('select * from preview_list_invite($1)', [token])).toEqual([])
    await expect(rows('select join_list($1,$2)', [token, 'x'])).rejects.toThrow('caducó')
    const renewed = await invite()
    expect(renewed).not.toBe(token)
    await ctx.db.query('delete from list_invites where list_id=$1', [list])
    await ctx.asUser(member)
    await expect(rows('select join_list($1,$2)', [renewed, 'x'])).rejects.toThrow('caducó')
  })

  it('quitar a alguien le cierra el acceso y anula el enlace; salir no lo anula', async () => {
    const token = await share()
    await ctx.db.query('delete from list_members where list_id=$1 and user_id=$2', [list, member])
    expect(await rows('select id from lists')).toEqual([])
    await ctx.db.query('select join_list($1,$2)', [token, 'Mamá'])
    await ctx.asUser(owner)
    await ctx.db.query('delete from list_members where list_id=$1 and user_id=$2', [list, member])
    await ctx.asUser(member)
    expect(await rows('select id from items')).toEqual([])
    await expect(rows('select join_list($1,$2)', [token, 'x'])).rejects.toThrow('caducó')
  })

  it('un miembro no puede quitar a otro', async () => {
    const token = await share()
    await ctx.asUser(stranger)
    await ctx.db.query('select join_list($1,$2)', [token, 'Tía'])
    await ctx.db.query('delete from list_members')
    await ctx.asUser(owner)
    expect(await rows('select name from list_members')).toEqual([{ name: 'Mamá' }])
  })

  it('limita la lista a 20 personas', async () => {
    const token = await invite()
    await ctx.db.exec(`reset role; insert into auth.users select ('00000000-0000-4000-9000-'||lpad(n::text,12,'0'))::uuid from generate_series(1,20) n;
      insert into list_members(list_id,user_id,name) select '${list}',id,'x' from auth.users where id::text like '%-9000-%'`)
    await ctx.asUser(member)
    await expect(rows('select join_list($1,$2)', [token, 'x'])).rejects.toThrow('máximo')
  })

  it('solo el dueño finaliza: queda en su historial y la lista deja de estar compartida', async () => {
    await share()
    await ctx.db.query('update items set done=true where id=$1', [item])
    const expected = JSON.stringify({ name: 'Súper', currency: 'CLP', items: [{ id: item, name: 'Pan', quantity: '2', price: 100, done: true }] })
    await expect(rows('select finish_purchase($1,$2,$3,$4)', [list, uid(40), 'CLP', expected])).rejects.toThrow('No tienes acceso')
    await ctx.asUser(owner)
    await ctx.db.query('select finish_purchase($1,$2,$3,$4)', [list, uid(40), 'CLP', expected])
    expect(await rows('select * from list_members')).toEqual([])
    await ctx.asUser(member)
    expect(await rows('select id from lists')).toEqual([])
    expect(await rows('select id from purchase_history')).toEqual([])
    await expect(rows('insert into items(list_id,name) values($1,$2)', [list, 'Tarde'])).rejects.toThrow('finalizada')
  })

  it('eliminar una cuenta no afecta a la lista de la otra persona', async () => {
    await share()
    await ctx.db.query('select delete_account()')
    await ctx.asUser(owner)
    expect(await rows('select * from list_members')).toEqual([])
    expect(await rows('select id from lists')).toHaveLength(2)
    await ctx.db.query('select delete_account()')
    await ctx.db.exec('reset role')
    expect(await rows('select id from auth.users')).toEqual([{ id: stranger }])
  })

  it('las funciones exigen sesión', async () => {
    const token = await invite()
    await ctx.db.exec(`reset role; select set_config('request.jwt.claim.sub','',false); set role anon`)
    for (const sql of [`create_list_invite('${list}')`, `preview_list_invite('${token}')`, `join_list('${token}','x')`, 'my_shared_lists()', 'my_shared_owners()', 'create_widget_link()']) {
      await expect(rows(`select ${sql}`), sql).rejects.toThrow('permission denied')
    }
  })
})

describe('acceso del widget', () => {
  const widget = async (token: string) => {
    await ctx.db.exec(`reset role; select set_config('request.jwt.claim.sub','',false); set role anon`)
    return (await rows<{ lists: { id: string; name: string; total: number; done: number; items: unknown[] }[] | null }>('select widget_lists($1) as lists', [token]))[0]?.lists ?? null
  }
  const link = async (user: string) => {
    await ctx.asUser(user)
    return (await rows<{ token: string }>('select create_widget_link() as token'))[0].token
  }

  it('lee sin sesión solo las listas propias y compartidas, sin precios', async () => {
    await share()
    await ctx.db.query('insert into items(list_id,name,done) values($1,$2,true)', [list, 'Té'])
    const token = await link(member)
    expect(token).toHaveLength(64)
    expect(await widget(token)).toEqual([{ id: list, name: 'Súper', total: 2, done: 1, items: [{ name: 'Pan', quantity: '2' }] }])
    expect(await widget(await link(stranger))).toEqual([])
    expect(await widget('inventado')).toBeNull()
  })

  it('no permite leer las tablas y se puede anular', async () => {
    const token = await link(owner)
    expect(await widget(token)).toHaveLength(2)
    await expect(rows('select * from widget_links')).rejects.toThrow('permission denied')
    await ctx.asUser(owner)
    await expect(rows('select token_hash from widget_links')).rejects.toThrow('permission denied')
    await ctx.asUser(member)
    await ctx.db.query('delete from widget_links where user_id=$1', [owner])
    expect(await widget(token)).toHaveLength(2)
    await ctx.asUser(owner)
    await ctx.db.query('delete from widget_links where user_id=$1', [owner])
    expect(await widget(token)).toBeNull()
  })

  it('conserva los 5 dispositivos más recientes', async () => {
    const tokens: string[] = []
    for (let n = 0; n < 6; n++) tokens.push(await link(owner))
    expect(await widget(tokens[0])).toBeNull()
    expect(await widget(tokens[5])).toHaveLength(2)
  })
})
