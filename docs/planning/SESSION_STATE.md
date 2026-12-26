# Estado de sesión (checkpoint)

> Estado **declarado**, no autorización. Antes de actuar, contrástalo con `git status`, la rama y HEAD; si difieren, prevalece lo verificado. Instrucciones: [CLAUDE.md](../../CLAUDE.md).

**Actualizado:** 2026-12-26

## Repositorio

- Rama de trabajo: `claude/keen-cray-drl85y` (1.13.0, publicación autorizada: verificar `main` con Git).
- Último cambio publicado: verificar HEAD de `main` con Git.
- Lista de propuestas con lo hecho marcado: [mejoras.md](../../mejoras.md). Detalle por versión: [CHANGELOG.md](../../CHANGELOG.md).

## Entregable activo

El usuario pidió hacer todos los puntos abiertos de `mejoras.md`, por tandas y con su OK antes de cada publicación. Tanda 4 y widget terminados; publicación autorizada.

| Tanda | Puntos | Estado |
|---|---|---|
| 1. Mantenimiento | 3, 18, 28, 29 | Publicada en 1.10.1 |
| 2. Backend | 8, 9, 16, 17, 25 | Publicada en 1.11.0 (17: falta el panel) |
| 3. Producto | 13, 15, 19 | Publicada en 1.12.0 (15: solo parcial) |
| 4. Listas compartidas y app para Android | 12 | Publicación autorizada en 1.13.0 |
| 5. Pruebas | 11 | **Pendiente** |

Antes, en la misma sesión: 1.9.0 (borrar compras y cuenta) y 1.10.0 (modo sin conexión).

## Lo que sigue

### Tanda 4: listas compartidas (12) y app para Android

- Decidido por el usuario: solo el dueño finaliza la compra y queda en su historial; el widget es para Android.
- Diseño y límites conocidos: [MAINTENANCE.md](../MAINTENANCE.md#listas-compartidas).
- Probado con PostgreSQL y PostgREST reales y dos cuentas. Sin probar: Realtime entre dos dispositivos y la app con su widget en un teléfono real.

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
- APK (31): el usuario pidió la app para Android; es una TWA con widget (`android/`).

## Base de datos y herramientas

- Remoto al día hasta `20261226130000_widget_links.sql`. Las dos de 1.13.0 se aplicaron desde el SQL Editor: la CLI puede volver a ejecutarlas en el próximo `db push` (son idempotentes).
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

- Publicación de 1.13.0 autorizada el 26-12-2026 (web y APK; migraciones y secretos de firma listos). Falta `assetlinks.json` en `AlexPerez7.github.io` y probar en un teléfono. Después, tanda 5.
