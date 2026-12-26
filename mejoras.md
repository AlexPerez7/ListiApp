# Mejoras propuestas — ListiApp

> Análisis del 2026-12-08 sobre `main` (`9b76466`, versión 1.6.2). Actualizado el 2026-12-26 (versión 1.16.1): la columna Estado de la tabla manda sobre los textos de cada sección, que conservan el análisis original. Detalle por versión en el [CHANGELOG](CHANGELOG.md).
> Estado verificado el 2026-12-08: `npm run lint` sin avisos, **97/97 pruebas** en verde (21 archivos) y `npm run build` correcto (precache PWA de 125 entradas, 843 KiB).

Prioridad: **Alta** = riesgo real o ganancia grande con poco esfuerzo · **Media** = mejora clara · **Baja** = pulido u opcional.
Esfuerzo: S (horas) · M (1–2 días) · L (varios días).

## Resumen

| # | Mejora | Área | Prioridad | Esfuerzo | Estado |
|---|--------|------|-----------|----------|--------|
| 1 | Activar `strict` en TypeScript (ya compila sin errores) | Calidad | Alta | S | ✅ 1.7.0 |
| 2 | Ejecutar CI en ramas y PR, no solo en el push a `main` | CI/CD | Alta | S | ✅ 1.7.0 |
| 3 | `npm audit fix` (sin `--force`) y actualizar dependencias menores | Dependencias | Alta | S | ✅ 1.10.1 |
| 4 | Reordenar ítems con una sola petición en vez de N | Rendimiento/sync | Alta | S–M | ✅ 1.7.0 |
| 5 | Caché local y cola en IndexedDB en vez de `localStorage` | Offline | Alta | L | ✅ 1.10.0 |
| 6 | Sesión caducada: pedir volver a entrar en vez de reintentar sin fin | Sync/UX | Alta | S | ✅ 1.7.0 |
| 7 | Eliminar cuenta y datos desde Ajustes | Privacidad/legal | Alta | M | ✅ 1.9.0 |
| 8 | ~~Versionar el bucket de Storage~~ (ya lo está; queda solo evaluar la privacidad) | Backend | Baja | M | Evaluado: se mantiene público (ver MAINTENANCE) |
| 9 | Filtrar Realtime por usuario | Backend | Media | S | ✅ 1.11.0 |
| 10 | Compactar la cola (fusionar cambios sobre la misma fila) | Sync | Media | M | ✅ 1.7.0 |
| 11 | Pruebas de los hooks de datos y E2E con Playwright | Pruebas | Media | M–L | ✅ Hooks y cuatro E2E |
| 12 | Listas compartidas (familia/pareja) | Producto | Media | L | ✅ 1.13.0 |
| 13 | Estadísticas de gasto e historial de precios | Producto | Media | M | ✅ 1.12.0 |
| 14 | Borrar compras del historial | Producto | Media | S–M | ✅ 1.9.0 |
| 15 | Reducir el bundle inicial (417 kB) | Rendimiento | Baja | M | Parcial 1.12.0: repartido en fragmentos |
| 16 | Registro de errores en producción | Observabilidad | Baja | S–M | ✅ 1.11.0 |
| 17 | Endurecer la autenticación en Supabase | Seguridad | Baja | S | App hecha (1.11.0); falta el panel |
| 18 | Añadir `LICENSE` (pendiente en el checkpoint) | Repo | Baja | S | ✅ 1.10.1 (MIT) |
| 19 | Funciones PWA: accesos directos, Web Share Target | Producto | Baja | M | ✅ 1.12.0 |
| 20 | Límites de longitud en el servidor para nombres y textos | Backend/seguridad | Alta | S | ✅ 1.7.0 |
| 21 | Foto de ítem con nombre único por subida (las copias comparten archivo) | Sync/datos | Media | S | ✅ 1.7.0 |
| 22 | RLS con `(select auth.uid())` para que Postgres no la reevalúe en cada fila | Backend/rendimiento | Media | S | ✅ 1.7.0 |
| 23 | Historial cargado completo en cada lectura | Rendimiento/offline | Media | M | ✅ 1.10.0 |
| 24 | Precios ambiguos («1.490» en USD) | UX/datos | Media | S | ✅ 1.8.0 |
| 25 | Sincronizar las preferencias entre dispositivos | Producto | Baja | M | ✅ 1.11.0 |
| 26 | Tamaños de letra en `rem` | Accesibilidad | Media | S–M | ✅ 1.8.0 |
| 27 | Anuncios de drag & drop en español | Accesibilidad | Media | S | ✅ 1.8.0 |
| 28 | Content Security Policy | Seguridad | Baja | S | ✅ 1.10.1 |
| 29 | Moneda por defecto y lista de monedas duplicada en TS y SQL | Mantenibilidad | Baja | S | ✅ 1.10.1 (con prueba) |
| 30 | Pantalla encendida durante la compra (Wake Lock) | Producto | Baja | S | ✅ 1.8.0 |
| 31 | App Android en formato APK | Producto | Baja | M | ✅ 1.13.0: TWA con widget |

---

## 1. Calidad del código

### 1.1 Activar `strict` en TypeScript — Alta, S
> ✅ **Hecho en 1.7.0** (`strict` activado, 0 errores). Pendiente solo `noUncheckedIndexedAccess`.
`tsconfig.app.json` no tiene `"strict": true`. Al probar `tsc -p tsconfig.app.json --noEmit --strict` sale **0 errores**, así que se puede activar ya y evitar que se cuelen `any` implícitos o nulos sin revisar. También se puede añadir `noUncheckedIndexedAccess` (habrá que ver cuántos errores aparecen).

### 1.2 Más reglas de oxlint — Media, S
`.oxlintrc.json` solo tiene `rules-of-hooks` y `only-export-components`. Conviene añadir `react-hooks/exhaustive-deps`, `jsx-a11y` (refuerza la regla de los `aria-label`) y `no-floating-promises`/`no-misused-promises` si oxlint ya las ofrece. En el código hay muchos `void promise` a propósito; la regla obligaría a hacerlo siempre de forma explícita.

### 1.3 Archivos grandes — Baja, M
- `src/components/ListDetail.tsx` (596 líneas) junta lista, agrupado, drag & drop, panel de ítem y presupuesto: se puede dividir en subcomponentes.
- `src/hooks/useShoppingLists.ts` (546): el mapeo de filas (`mapItem`, `itemToRow`, `applyItemChange`…) es lógica pura que podría vivir en `src/lib/` con pruebas unitarias, como piden las convenciones del proyecto.
- `src/Workspace.tsx` (428): exportar e importar respaldos (`handleExport`/`handleImport`) se pueden sacar a un hook `useBackup`.
- ✅ `src/lib/productIcons.tsx`: reemplazado en 1.16.0 por dibujos definidos como datos (`groceryDrawings.ts` y `productDrawings.ts`).

### 1.4 Mensajes técnicos al usuario — Baja, S
`uploadItemImage` lanza `"<mensaje> [status] (path: userId/itemId.jpg)"`; si ese texto llega a un toast, muestra el ID del usuario y jerga técnica. Mejor un mensaje amable y dejar el detalle en `console.error`.

## 2. Sincronización y modo sin conexión

### 2.1 Reordenar con una sola petición — Alta, S–M
> ✅ **Hecho en 1.7.0**: RPC `reorder_items` y `reorder_categories` (migración `20261208130000`, aplicada en producción).
`reorderItems` encola **un `update` por ítem**, y la cola los envía uno por uno. Reordenar un grupo de 30 ítems son 30 viajes al servidor, y mientras tanto la cola sigue pendiente, lo que bloquea las relecturas y Realtime. Opciones:
- Un `upsert` en lote con `{id, list_id, position, …}`. Ojo: el upsert de PostgREST exige las columnas `not null`.
- Una RPC `reorder_items(p_list_id, p_ids uuid[])`, como migración nueva con pruebas en PGlite. Es la opción más limpia.
`reorderCategories` hace lo mismo (`src/hooks/useCategories.ts`).

### 2.2 Caché y cola en IndexedDB — Alta, L
La caché (`src/lib/cache.ts`) y la cola (`src/lib/outbox.ts`) usan `localStorage`, que suele tener unos 5 MB por origen y es síncrono. El historial (`purchase_history`, con `items` en JSON) crece sin límite y se guarda completo en caché. Con el tiempo, `writeCache` fallará **en silencio** y la app perderá el arranque sin conexión. La cola sí avisa con `storageIssue`, pero comparte el mismo espacio.
Propuesta: pasar la caché a IndexedDB (con `idb-keyval` o directo), pedir `navigator.storage.persist()` y mostrar en Ajustes el espacio usado. Como paso intermedio: paginar o recortar el historial en caché (p. ej. las últimas 100 compras) y avisar cuando `writeCache` falle.

### 2.3 Sesión caducada — Alta, S
> ✅ **Hecho en 1.7.0**: renueva la sesión ante un 401 y, si no se puede, avisa con «Volver a entrar» conservando la cola.
`flush()` trata el 401 como fallo temporal y reintenta para siempre con backoff (máx. 30 s). Si el refresh token ya no sirve (contraseña cambiada, sesión revocada), la persona solo ve «No se pudo validar tu sesión» y nada se sincroniza. Propuesta: tras un 401, intentar `supabase.auth.refreshSession()`; si falla, ofrecer «Vuelve a iniciar sesión», conservando la cola (el cierre de sesión ya la preserva por usuario).

### 2.4 Compactar la cola — Media, M
> ✅ **Hecho en 1.7.0**, de forma conservadora: solo se fusiona con la última entrada de la cola.
Marcar y desmarcar un ítem varias veces, o editarlo seguido, encola cada cambio. Se pueden fusionar `update` consecutivos sobre el mismo `table + id` que **aún no se enviaron** (nunca el que está en vuelo) y anular un `upsert` seguido de un `delete` de la misma fila. Se necesitan pruebas en `outbox.test.ts` que confirmen que el orden final se respeta.

### 2.5 Sin Background Sync — Baja, M
Los cambios solo se envían con la app abierta (eventos `online` y `visibilitychange`). Hoy no hay forma de cubrir esto en todos los navegadores (Safari no tiene Background Sync), pero en Android/Chrome se podría registrar un `sync` en el service worker. Antes hay que evaluar si compensa la complejidad.

## 3. Backend (Supabase)

### 3.1 Privacidad del bucket de Storage — Baja, M
> **Corregido en la segunda pasada:** el bucket `item-images` y sus políticas **sí** están versionados en `20260820200000_baseline.sql` (público, límite de 5 MB, solo JPEG, carpeta = `auth.uid()`). No hace falta ninguna migración nueva.

Lo que queda es la privacidad: al ser un bucket público, cualquiera con la URL ve la foto, y la URL lleva el `userId`. Para fotos de productos es aceptable. Si se quiere más privacidad, se puede pasar a bucket privado con `createSignedUrl`, pero choca con la caché offline y hay que pensarlo antes.

### 3.2 Realtime sin filtro — Media, S
`useSyncedCollection` se suscribe con `{ table }`, sin `filter`. RLS evita que lleguen datos ajenos, pero el servidor evalúa cada cambio de todos los usuarios. Conviene añadir `filter: 'user_id=eq.<id>'` en las tablas que tienen `user_id` (`items` no lo tiene: se filtra por RLS o se añade la columna). Además, el nombre del canal (`sync-lists`) podría incluir el `userId`, para evitar choques al cambiar de cuenta.

### 3.3 Monedas repetidas en SQL — Baja, S
La lista `('CLP','ARS',…)` se repite en varias restricciones y en `finish_purchase`. Una función `is_supported_currency(text)` o un dominio `currency_code` simplificaría añadir monedas, sin tocar migraciones ya publicadas.

### 3.4 Autenticación — Baja, S
En `supabase/config.toml` (entorno local) aparecen `minimum_password_length = 6` y `enable_confirmations = false`. Hay que revisar en el panel de producción la longitud mínima (8 o más), la protección contra contraseñas filtradas, la confirmación de correo y las URL de redirección permitidas.

## 4. Pruebas

### 4.1 Cobertura de hooks — Media, M
Las 21 pruebas cubren bien `src/lib/` y la migración del historial. Faltan pruebas de `useShoppingLists`, `useCategories` y `useProductCatalog`: mapeo, `applyListChange`/`applyItemChange` y las operaciones optimistas. Sacar esa lógica a `src/lib/` (ver 1.3) facilita probarla.

### 4.2 E2E con Playwright — Media, L
No hay pruebas de punta a punta. Un conjunto mínimo: crear lista → agregar ítem → marcar → finalizar compra, más un caso sin conexión (`context.setOffline(true)`) que confirme que los cambios sobreviven a una recarga. Se puede correr contra `supabase start` en CI.

### 4.3 Medir cobertura — Baja, S
Añadir `vitest --coverage` (v8) para ver qué falta, sin imponer un umbral al principio.

## 5. CI/CD y dependencias

### 5.1 CI en ramas y PR — Alta, S
> ✅ **Hecho en 1.7.0** (`.github/workflows/ci.yml`). Pendiente en GitHub: proteger `main` para que exija el check.
`.github/workflows/deploy.yml` solo corre en `push` a `main`: un error se descubre **cuando ya se está desplegando**. Propuesta: un workflow `ci.yml` con `pull_request` y `push` a otras ramas que ejecute `lint`, `test` y `build` (con claves de relleno públicas), y proteger `main` para que exija ese check.

### 5.2 Dependencias — Alta, S
> **Parcial (1.7.0):** hecho `npm audit fix` (0 vulnerabilidades). Pendiente: actualizaciones menores, saltos de versión mayor, Dependabot y revisar el `override` de `glob`.
- `npm audit`: 2 vulnerabilidades (minimatch baja, terser moderada), que se arreglan con `npm audit fix` **sin `--force`**. Después hay que revisar si el `override` de `glob` sigue haciendo falta.
- Actualizaciones dentro del rango: supabase-js 2.112→2.120, react 19.2→19.3, vite 8.3→8.4, oxlint 1.79→1.97, vitest 5.1.2, sharp, @types/*.
- Saltos de versión mayor para evaluar aparte: TypeScript 7 (compilador nativo), PGlite 0.6, @types/node 26 (o alinearlo con Node 22 del CI).
- Añadir **Dependabot** o Renovate para las dependencias y las GitHub Actions (`actions/checkout@v4`, `setup-node@v4`, `upload-pages-artifact@v3`…).

### 5.3 Migraciones en el despliegue — Media, M
La regla de aplicar la migración antes del frontend depende de la memoria de quien despliega. Opciones: un paso de CI que compare `supabase migration list` con producción y falle si hay migraciones sin aplicar, o un check manual en una plantilla de PR o release.

### 5.4 Fijar Node — Baja, S
> ✅ **Hecho en 1.7.0** (`engines` y `.nvmrc`).
Añadir `"engines": { "node": ">=22" }` y `.nvmrc` para que el entorno local coincida con el CI.

## 6. Rendimiento

### 6.1 Bundle inicial — Baja, M
`index-*.js` pesa **417 kB (120 kB gzip)**, sobre todo React y `@supabase/supabase-js` completo (auth, realtime, storage, functions). Propuestas:
- Analizarlo con `rollup-plugin-visualizer` antes de decidir.
- Revisar si `Auth` y la pantalla de login pueden arrancar sin cargar realtime y storage.
- Al ser una PWA precacheada, el impacto real se nota sobre todo en la primera visita.

### 6.2 Renderizado de listas largas — Baja, M
`Workspace` recalcula `buildItemMemory(lists)` con cada cambio de cualquier lista, y cada interacción vuelve a renderizar `ListDetail` con callbacks nuevos. Si aparecen listas grandes, conviene medir con React Profiler; `React.memo` en las filas y callbacks estables ayudarían. No es urgente sin una métrica que lo justifique.

## 7. Producto y UX

### 7.1 Listas compartidas — Media, L
Es la función más pedida en apps de compras y hoy todo es por usuario (`user_id = auth.uid()`). Requiere una tabla `list_members`, cambiar RLS de `lists`/`items`, invitar por enlace o correo y resolver conflictos (la cola ya es optimista, y Realtime ayuda). Es un cambio grande que conviene diseñar con un ADR antes de empezar.

### 7.2 Estadísticas e historial de precios — Media, M
El historial ya guarda precios por producto y moneda. Con eso se puede:
- mostrar el gasto por mes y por categoría, separado por moneda (nunca convertir);
- mostrar el último precio pagado o el precio medio de un producto al agregarlo (sugerir `unitPrice`);
- comparar con el presupuesto en el tiempo.

### 7.3 Borrar compras del historial — Media, S–M
`purchase_history` revoca `delete` a `authenticated`: no hay forma de borrar una compra por error o de prueba. La inmutabilidad protege el **contenido**; permitir el borrado completo (política `delete using (user_id = auth.uid())`, con confirmación en la UI y paso por la cola) no la rompe.

### 7.4 Eliminar la cuenta — Alta, M
Ajustes no ofrece eliminar la cuenta ni todos los datos. Es una práctica esperada y además lo exigen la Ley 21.719 de Chile (protección de datos, en vigor desde diciembre de 2026) y las tiendas de apps si algún día se empaqueta. Requiere una Edge Function o RPC `security definer` que borre las filas, las fotos de Storage y el usuario de `auth.users`. Las claves administrativas solo en el servidor (regla crítica 1).

### 7.5 Funciones PWA — Baja, M
- `shortcuts` en el manifiesto («Nueva lista», «Última lista»).
- ~~Compartir una lista como texto con `navigator.share`~~: **ya existe** (`handleShare` en `ListDetail.tsx`, con copia al portapapeles como alternativa).
- `share_target` para recibir texto pegado y convertirlo en ítems, una por línea.
- `screenshots` y `id` en el manifiesto, para mejorar el diálogo de instalación en Android.

### 7.7 App en formato APK — Baja, M (en evaluación)
Dos caminos, sin reescribir la app:
- **TWA** (con Bubblewrap o PWABuilder): el APK abre la PWA publicada usando Chrome. Las actualizaciones siguen llegando con cada despliegue y el inicio con Google funciona igual. Para ocultar la barra del navegador hay que publicar `/.well-known/assetlinks.json` en la raíz del dominio (repositorio `AlexPerez7.github.io`). Es el camino más corto.
- **Capacitor**: empaqueta la app dentro del APK y da acceso a funciones nativas. Exige adaptar el inicio con Google (no funciona dentro de un WebView) y publicar un APK por cada versión.

Antes de decidir: si es solo para instalar a mano o para Google Play. Play exige cuenta de desarrollador, política de privacidad y una forma de pedir la eliminación de la cuenta también desde la web (se apoya en 7.4). La clave de firma debe guardarse fuera del repositorio.

### 7.6 Otras ideas — Baja
- Agregar varios ítems de una vez pegando texto con una línea por ítem.
- Ordenar las categorías según el recorrido habitual del supermercado (ya se pueden reordenar; falta recordarlo por tienda).
- Entrada por voz (Web Speech API) donde esté disponible.

## 8. Accesibilidad

- Revisar con axe o Lighthouse las pantallas principales: contraste de los colores de `src/index.css` en claro y oscuro, tamaño táctil mínimo de 44 px y orden del foco en los `BottomSheet`.
- Drag & drop: `KeyboardSensor` **ya está** configurado (en `ListDetail` y `Categories`). Lo que falta son los anuncios para lectores de pantalla en español (`accessibility.announcements` y `screenReaderInstructions`): sin ellos, `@dnd-kit` lee sus textos por defecto en inglés. Ver 11.6.
- `prefers-reduced-motion`: **ya se respeta** en `src/index.css`.

## 9. Observabilidad

- Hoy los errores solo van a `console.error` (16 llamadas) y `ErrorBoundary` no informa nada. Se puede añadir un registro ligero: Sentry con plan gratuito, o una tabla `client_errors` con inserción limitada por RLS. Sin datos personales en los eventos.
- Capturar `unhandledrejection` y `error` globales.
- El workflow `supabase-keepalive` evita que se pause el proyecto gratuito, pero no alerta si la app falla. Se puede añadir una comprobación del sitio publicado (HTTP 200 del `index.html`).

## 10. Repositorio y documentación

- **`LICENSE`**: pendiente según el [checkpoint](docs/planning/SESSION_STATE.md); el repo es público y sin licencia queda «todos los derechos reservados».
- Pendiente del checkpoint: decidir si se mantiene la separación README / CHANGELOG / MAINTENANCE. Con los tamaños actuales (163/52/48 líneas) la separación es razonable.
- `supabase/schema.sql` es solo historial: un aviso al inicio del archivo, si no lo tiene ya, evitaría que alguien lo aplique.
- Plantillas `.github/pull_request_template.md` con checklist (lint/test/build, migración aplicada, versión subida, CHANGELOG).

## 11. Segunda pasada (2026-12-08)

Revisé el esquema SQL completo, las políticas RLS, los hooks de historial y rutas, las preferencias, el formato de precios, las actualizaciones de la PWA, los componentes principales y los respaldos. Además de las correcciones marcadas arriba (3.1, 7.5 y 8), encontré lo siguiente.

### 11.1 Límites de longitud en el servidor — Alta, S
> ✅ **Hecho en 1.7.0** (migración `20261208120000`, aplicada en producción). Las restricciones son `not valid`: queda validarlas más adelante con `validate constraint`.
Los formularios limitan los textos con `maxLength` (80 para listas y productos, 120 para ítems, 60 para categorías), pero en la base de datos **solo `purchase_history.name` tiene límite**. `lists.name`, `items.name`, `items.quantity`, `items.image_url`, `categories.name/icon` y `product_catalog.name` aceptan textos de cualquier tamaño. Un cliente modificado, o un respaldo editado a mano, podría guardar megabytes en un nombre, y eso afecta a la caché local, a Realtime y al historial (que copia los nombres).
Propuesta: una migración nueva con `check (length(name) between 1 and N)` añadida como `not valid`, para no romper filas existentes (después se valida con `validate constraint`), más sus pruebas en PGlite. Los límites del servidor deben ser iguales o más holgados que los de la UI.

### 11.2 Fotos compartidas entre copias de una lista — Media, S
> ✅ **Hecho en 1.7.0** para las fotos de ítems (nombre único por subida). Las fotos del catálogo (`catalog/<id>.jpg`) siguen con nombre fijo.
La foto de un ítem se sube a `${userId}/${itemId}.jpg` con `upsert: true`. Al duplicar una lista, usar una plantilla o repetir una compra, los ítems nuevos reciben un `id` nuevo pero **conservan la misma `imageUrl`**, que apunta al archivo del ítem original. Si después se cambia la foto del ítem original, el archivo se sobrescribe y la copia también cambia. Además, la CDN puede servir la versión anterior durante un tiempo, porque el parámetro `?v=` de la copia no cambia.
`deleteItemImage` ya comprueba las referencias antes de borrar, así que no se pierden fotos, pero el comportamiento sorprende. Propuesta: usar un nombre único por subida (`${userId}/${itemId}-${uuid}.jpg`) y mantener la limpieza por referencias que ya existe. Hay que probarlo con `imageCleanup.test.ts`.

### 11.3 RLS con `auth.uid()` evaluado en cada fila — Media, S
> ✅ **Hecho en 1.7.0** (misma migración que 11.1). Pendiente: revisar el Performance Advisor del panel.
Las políticas de la migración base (`lists`, `items`, `categories`) usan `auth.uid() = user_id` directamente. Supabase recomienda `(select auth.uid())`, para que Postgres lo calcule una sola vez por consulta y no en cada fila (su Performance Advisor lo marca como `auth_rls_initplan`). La política de `items` además hace un `exists` sobre `lists` por cada fila.
Propuesta: una migración que haga `drop policy` y `create policy` con `(select auth.uid())`, sin tocar la migración base. Antes de cambiar nada, conviene revisar el Advisor del panel de Supabase, que lista estos casos y otros como índices faltantes o duplicados.

### 11.4 Historial cargado completo — Media, M
`fetchPurchaseHistory` lee **todas** las compras, con su JSON `items`, en cada relectura (al volver a la app, al recuperar la conexión o tras un error de la cola) y las guarda completas en `localStorage`. Con el tiempo esto crece de forma lineal en datos, tiempo de lectura y espacio (relacionado con 2.2).
Propuesta: paginar el historial en la UI («Ver más»), leer al principio solo las columnas del resumen (sin `items`) y cargar los productos de una compra al abrirla. La exportación de respaldos seguiría leyendo todo.

### 11.5 Precios ambiguos — Media, S
> ✅ **Hecho en 1.8.0**: aviso con la lectura alternativa junto al campo y `parsePrice` rechaza «-» y letras.
`parsePrice` interpreta «1.490» o «12,500» como miles cuando hay exactamente tres dígitos tras el único separador, también en monedas con decimales (USD o EUR). Quien escribe «1.490» queriendo decir 1,49 USD guarda 1490 sin enterarse, y en un presupuesto eso se nota mucho. Además, el signo «-» se descarta sin aviso.
Propuesta: mostrar junto al campo el importe interpretado («= US$ 1.490,00») antes de guardar, o pedir confirmación cuando el caso sea ambiguo. Hay que cubrirlo en `format.test.ts`.

### 11.6 Anuncios de drag & drop en español — Media, S
> ✅ **Hecho en 1.8.0** (sin probar con un lector de pantalla real).
Ver la sección 8: hay que añadir `accessibility={{ announcements, screenReaderInstructions }}` en los `DndContext` de `ListDetail` y `Categories`, con textos como «Tomaste Leche. Posición 2 de 8.».

### 11.7 Tamaños de letra en píxeles — Media, S–M
> ✅ **Hecho en 1.8.0** (70 declaraciones a `rem`). Sin cambio visual con el tamaño predeterminado; falta revisar a mano el 200 %.
Toda la tipografía usa `px` (11–27 px; por ejemplo, la barra de pestañas usa 11 px). Si la persona sube el tamaño de letra en el navegador, el texto no crece. Pasar a `rem` respeta esa preferencia; hay que revisar después que la barra de pestañas y las tarjetas sigan viéndose bien al 200 %.

### 11.8 Preferencias solo en el dispositivo — Baja, M
El tema y la moneda por defecto se guardan en `localStorage` (`src/lib/prefs.ts`). En un dispositivo nuevo hay que volver a configurarlos, y la moneda por defecto se deduce de la región del navegador: con un idioma sin región, como `es`, queda en CLP. Propuesta: guardar las preferencias en la cuenta (`user_metadata` o una tabla `user_prefs`), manteniendo la copia local como valor inicial sin conexión.

### 11.9 Content Security Policy — Baja, S
`index.html` no declara CSP. La app no usa `innerHTML` y React escapa los textos, pero una política (meta `http-equiv`, porque GitHub Pages no permite cabeceras) limitaría `connect-src` al dominio de Supabase y `img-src` a `self`, `data:`, `blob:` y Storage. El script en línea del tema necesitaría un hash. Hay que probarla con el inicio de sesión con Google y con el service worker.

### 11.10 Monedas definidas en dos sitios — Baja, S
La lista de monedas está en `src/lib/currencies.ts` y repetida en varias restricciones SQL (ver 3.3), y `REGION_CURRENCY` en `prefs.ts` es un tercer mapa. Una prueba que compare la lista de TypeScript con las restricciones de las migraciones (PGlite ya está disponible) evitaría que se desalineen al añadir una moneda.

### 11.11 Pantalla encendida mientras compras — Baja, S
> ✅ **Hecho en 1.8.0**: opción en el menú de la lista; no se recuerda entre sesiones.
Durante la compra, el teléfono se bloquea entre un producto y otro. `navigator.wakeLock.request('screen')`, con un interruptor en la lista y soltándolo al salir o al ocultar la app, es una mejora pequeña y muy notoria en el supermercado. Funciona en Chrome/Android y en Safari 16.4 o posterior.

### 11.12 Otros detalles menores
- Ninguna lista abierta por URL valida el formato UUID: `#/lista/<cualquier-cosa>` lleva a «lista no encontrada» y luego cierra. Funciona, pero se puede validar antes.
- `importPurchases` pone `total` desde el respaldo, aunque el trigger lo recalcula. El valor enviado es ignorado y podría omitirse para dejar claro que lo calcula el servidor.
- `installUpdate` recarga a los 4 s aunque el service worker no haya tomado el control. Es intencional, pero convendría mostrar «Actualizando…» mientras tanto.

---

### Orden sugerido

1. ✅ Tanda rápida, sin cambios visibles: 1.1, 5.1, 5.2 (parcial) y 5.4.
2. ✅ Integridad del servidor: 11.1 y 11.3, juntas en una sola migración, con pruebas en PGlite.
3. ✅ Robustez de la sincronización: 2.1, 2.3, 2.4 y 11.2, con sus pruebas.
4. ✅ UX y accesibilidad rápidas: 11.5, 11.6, 11.7 y 11.11.
5. ✅ Privacidad: 7.4 y 7.3.
6. ✅ Offline a largo plazo: 2.2 junto con 11.4.
7. ✅ Producto: 7.2 y después 7.1.
