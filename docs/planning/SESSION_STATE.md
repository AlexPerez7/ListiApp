# Estado de sesión (checkpoint)

> Estado **declarado**, no autorización. Antes de actuar, contrástalo con `git status`, la rama y HEAD; si difieren, prevalece lo verificado. Instrucciones: [CLAUDE.md](../../CLAUDE.md).

**Actualizado:** 2026-12-22

## Repositorio

- Rama: `main`, sincronizada con `origin/main`.
- Último cambio publicado: release 1.12.0 (verificar HEAD con Git). Versión en `package.json`: 1.12.0.
- Lista de propuestas con lo hecho marcado: [mejoras.md](../../mejoras.md). Detalle por versión: [CHANGELOG.md](../../CHANGELOG.md).

## Entregable activo

El usuario pidió hacer todos los puntos abiertos de `mejoras.md`, por tandas y con su OK antes de cada publicación. Sesión pausada tras la tanda 3; no hay trabajo sin confirmar.

| Tanda | Puntos | Estado |
|---|---|---|
| 1. Mantenimiento | 3, 18, 28, 29 | Publicada en 1.10.1 |
| 2. Backend | 8, 9, 16, 17, 25 | Publicada en 1.11.0 (17: falta el panel) |
| 3. Producto | 13, 15, 19 | Publicada en 1.12.0 (15: solo parcial) |
| 4. Listas compartidas | 12 | **Pendiente** |
| 5. Pruebas | 11 | **Pendiente** |

Antes, en la misma sesión: 1.9.0 (borrar compras y cuenta) y 1.10.0 (modo sin conexión).

## Lo que sigue

### Tanda 4: listas compartidas (12)

- **Decidido:** se comparte una lista concreta mediante un enlace de invitación; quien entra puede ver y editar sus ítems.
- Sin diseñar. Conviene un ADR corto antes de escribir código. Puntos a resolver: tabla de miembros e invitaciones (caducidad, revocación), RLS de `lists`/`items`, Realtime de ítems, fotos (carpeta por usuario), categorías y catálogo (son de cada persona), «Finalizar compra» (¿quién la guarda?), borrado de cuenta del dueño, y que la cola trate como rechazo la pérdida de acceso.
- Requiere migraciones: aplicarlas antes de publicar y solo con autorización.

### Tanda 5: pruebas (11)

- Pruebas de `useShoppingLists`, `useCategories` y `useProductCatalog`; conviene sacar el mapeo de filas a `src/lib/`.
- E2E con Playwright: crear lista, agregar, marcar, finalizar y el caso sin conexión. En esta sesión se probó la app en Edge con `playwright-core` e interceptando un Supabase falso (sirve de base).

## Acciones manuales del usuario

- Panel de Supabase → Authentication: longitud mínima 8, confirmación de correo y, si el plan lo permite, contraseñas filtradas. No usar `supabase config push`.
- En el teléfono: probar la app sin conexión (modo avión), los accesos directos y «Compartir → ListiApp» (puede requerir reinstalar la PWA).
- Comprobar que con la CSP (1.10.1) se ven las fotos y sincroniza.
- Proteger `main` en GitHub para que exija el check de `ci.yml`.

## Pendientes menores

- Al borrar una compra no se borran las fotos de sus ítems (se borran al eliminar la cuenta).
- La primera carga sigue pesando unos 469 kB (15): solo se repartió en fragmentos.
- Saltos mayores sin evaluar: TypeScript 7, PGlite 0.6, `@types/node` 26.
- Validar las restricciones `not valid` de la migración `20261208120000` y revisar el Performance Advisor.
- Comprobar a mano el 200 % de tamaño de letra, los anuncios con lector de pantalla y la pantalla encendida.
- Las fotos del catálogo siguen con nombre fijo (`catalog/<id>.jpg`).
- Confirmar si se mantiene la separación README / CHANGELOG / MAINTENANCE.
- APK (31): descartada, se sigue con la PWA.

## Base de datos y herramientas

- Migraciones locales y remotas al día hasta `20261222200301_user_prefs_and_error_log.sql`.
- Supabase CLI 3.7.0 en `~/.local/bin/supabase`, proyecto **ListiApp** enlazado. Usar `--remote`; las escrituras piden `--yes`. `supabase migration new` se queda esperando stdin: añadir `</dev/null`.
- En Supabase, `http://localhost:5173/**` está en las Redirect URLs para probar en local.
- `npm run dev` usa la base de producción.
- Push como `AlexPerez7`: este repositorio usa Git Credential Manager (configuración local), porque el global usa `gh` con otra cuenta.

## Autorizaciones y restricciones vigentes

- Cada push a `main` despliega en producción: push solo con autorización explícita en la conversación.
- Migraciones en producción: solo con autorización explícita y antes de publicar el frontend.
- Sin atribución a Claude en commits.
- Las capturas siempre con datos de demostración; no usar `.env` ni datos reales.

## Bloqueos

- Ninguno conocido.

## Siguiente acción

- Esperar al usuario y retomar por la tanda 4 (diseño primero).
