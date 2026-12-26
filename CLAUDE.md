# ListiApp — instrucciones para agentes

PWA de listas de compras (React 19 + TypeScript + Vite, backend Supabase), local primero y usable sin conexión. Público: [README](README.md) · Detalle técnico: [docs/MAINTENANCE.md](docs/MAINTENANCE.md) · Versiones: [CHANGELOG.md](CHANGELOG.md) · Checkpoint de sesión: [docs/planning/SESSION_STATE.md](docs/planning/SESSION_STATE.md). Es estado declarado, no autorización: verifica con Git.

## Comandos

```bash
npm run dev      # servidor de desarrollo
npm run lint     # oxlint
npm test         # Vitest (happy-dom; migraciones sobre PGlite)
npm run test:e2e # Playwright sobre la compilación, con un Supabase falso
npm run build    # tsc -b + vite build + scripts/check-public-build.mjs
```

Antes de dar un cambio por terminado: `npm run lint && npm test && npm run build`. CI ejecuta lo mismo y, además, las E2E.

## Despliegue

- **Cada push a `main` despliega en producción** (GitHub Pages, `.github/workflows/deploy.yml`, Node 22). Push solo con autorización explícita y con lint, pruebas y build en verde.
- Si una versión requiere migración, la migración se aplica en Supabase **antes** de publicar el frontend, y se anota en [CHANGELOG.md](CHANGELOG.md).
- La versión vive en `package.json` (`__APP_VERSION__`, visible en Ajustes). Súbela al publicar una versión con cambios para el usuario.

## Reglas críticas

1. **Claves de Supabase:** en `VITE_*` solo claves `sb_publishable_…` o `anon`. Nunca `secret`/`service_role` en el frontend; las administrativas van en `.env.admin.local` sin prefijo `VITE_`. No leas ni muestres el contenido de `.env`.
2. **Base de datos:** todo cambio de esquema es una migración nueva (`supabase migration new <nombre>`) en `supabase/migrations/`, idempotente y con RLS. No edites migraciones ya publicadas ni `supabase/schema.sql` (solo historial). Añade pruebas de migración en PGlite como `historyMigration.test.ts`.
3. **Compatibilidad con clientes antiguos:** las columnas nuevas son opcionales; no elimines columnas en uso (p. ej. `price` se mantiene como subtotal mediante trigger).
4. **Sin pérdida de datos offline:** toda escritura pasa por la cola `src/lib/outbox.ts` (optimista, ordenada, persistente). No escribas a Supabase saltándote la cola; no descartes cambios rechazados sin acción explícita del usuario; no borres la cola ni la caché local de otros usuarios. Excepción: conceder o quitar acceso a una lista (`src/lib/sharing.ts`).
5. **Respaldos:** el formato actual es 4 (`src/lib/backup.ts`). Un formato nuevo debe seguir importando los formatos 1–4; nunca reinterpretes precios totales como unitarios.
6. **Moneda:** nunca conviertas importes entre monedas; listas y compras guardan su propia moneda.
7. **Historial:** las compras finalizadas son inmutables (RPC `finish_purchase`).

## Mapa del código

- `src/App.tsx` sesión · `src/Workspace.tsx` datos y navegación · `src/components/` pantallas (CSS Modules por componente) · `src/hooks/` colecciones sincronizadas (`useSyncedCollection`) y rutas por hash (`useRoute`) · `src/lib/` lógica pura (cola, respaldos, precios, búsqueda, catálogo).
- Pruebas en `src/lib/__tests__/`. La lógica nueva va en `src/lib/` con pruebas unitarias.
- `android/`: app para Android (Java): la web publicada a pantalla completa (TWA) y el widget nativo, con su propio workflow. Los cambios de la web no requieren publicar otro APK.
- Detalle completo en [docs/MAINTENANCE.md](docs/MAINTENANCE.md#arquitectura).

## Catálogo de productos

- Catálogo base: `DEFAULT_PRODUCT_CATALOG` en `src/lib/productCatalog.ts` (nombres en español de Chile, con sinónimos).
- Dibujos: `src/lib/groceryDrawings.ts` (catálogo base) y `src/lib/productDrawings.ts` (el resto), con las palabras que los identifican. No borres ni renombres claves: están guardadas en las cuentas.
- Si un cambio afecta cuentas existentes, añade una migración de datos del catálogo, como las anteriores.

## Convenciones

- Interfaz, textos y comentarios de código en **español**, con tono cercano («tú»).
- Commits en inglés con Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`…), en imperativo.
- Sin atribución a Claude en commits ni PRs.
- Accesibilidad: botones de solo ícono con `aria-label`; diálogos con foco gestionado (`useDialogFocus`).
- Claro y oscuro: usa las variables de `src/index.css`, no colores sueltos.
- Lazy loading: las pantallas se cargan con `lazy()`; el build verifica que todas queden en la caché de la PWA.

## Mantenimiento

- `overrides` de `glob` para Workbox: revisa si sigue haciendo falta al actualizar Workbox. No uses `npm audit fix --force`.
- Los íconos PWA se regeneran con `node scripts/generate-icons.mjs`.
- Las capturas de `docs/screenshots/` deben usar datos de demostración, nunca datos reales.
