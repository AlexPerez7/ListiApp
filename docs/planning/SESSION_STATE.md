# Estado de sesión (checkpoint)

> Estado **declarado**, no autorización. Antes de actuar, contrástalo con `git status`, la rama y HEAD; si difieren, prevalece lo verificado. Instrucciones: [CLAUDE.md](../../CLAUDE.md).

**Actualizado:** 2026-12-26

## Repositorio

- Publicado en `main` y en producción: web 1.16.0 y APK 1.0.5 (release `android-v1.0.5`), incluida la tanda 5 de pruebas. Verificar HEAD con Git.
- Rama de trabajo: `claude/keen-cray-drl85y`. Sale de `main` y solo le agrega esta actualización de la documentación, sin fusionar: fusionarla vuelve a desplegar la web.
- Lista de propuestas con lo hecho marcado: [mejoras.md](../../mejoras.md). Detalle por versión: [CHANGELOG.md](../../CHANGELOG.md).

## Entregable activo

El usuario pidió hacer todos los puntos abiertos de `mejoras.md`, por tandas y con su OK antes de cada publicación. La tanda 5 está en `main`; el usuario confirmó que el APK 1.0.1 abre a pantalla completa.

| Tanda | Puntos | Estado |
|---|---|---|
| 1. Mantenimiento | 3, 18, 28, 29 | Publicada en 1.10.1 |
| 2. Backend | 8, 9, 16, 17, 25 | Publicada en 1.11.0 (17: falta el panel) |
| 3. Producto | 13, 15, 19 | Publicada en 1.12.0 (15: solo parcial) |
| 4. Listas compartidas y app para Android | 12 | Publicada en 1.13.0; falta probarla en teléfonos |
| 5. Pruebas | 11 | Fusionada en `main` |

Antes, en la misma sesión: 1.9.0 (borrar compras y cuenta) y 1.10.0 (modo sin conexión).

## Lo que sigue

### Tanda 4: listas compartidas (12) y app para Android

- Decidido por el usuario: solo el dueño finaliza la compra y queda en su historial; el widget es para Android.
- Diseño y límites conocidos: [MAINTENANCE.md](../MAINTENANCE.md#listas-compartidas).
- Compartir se probó con PostgreSQL y PostgREST locales y dos cuentas.
- El APK 1.0.0 se cerraba al abrirse en el teléfono del usuario. Corregido en 1.0.1: faltaba declarar `ManageDataLauncherActivity`. Se reprodujo y verificó en un emulador de Android 14; el usuario aún no confirma que abra en su teléfono.
- `assetlinks.json` publicado en `AlexPerez7.github.io` (carpeta `public/.well-known/`); el servicio Digital Asset Links de Google responde `linked: true`.
- **Sin probar en teléfonos reales:** pantalla completa sin barra del navegador, widget en la pantalla de inicio, invitación abierta en la app y Realtime entre dos dispositivos.

### Web 1.14.0 y APK 1.0.2: aviso de APK nuevo (publicado)

- El usuario decidió seguir con la TWA. La notificación «Se está ejecutando en Chrome» es normal.
- El APK 1.0.2 no se probó en un teléfono ni en un emulador antes de publicar: falta la confirmación del usuario.

## Acciones manuales del usuario

- Actualizar al APK 1.0.2 desde el aviso de la app y confirmar que abre. Probar el widget, una invitación y Realtime entre dos dispositivos. Si todo funciona, instalarlo en el teléfono de su mamá (Android), con la cuenta de ella, y enviarle la invitación.
- Confirmar que tiene respaldados `listiapp.jks` y su contraseña: sin ellos no se puede actualizar la app instalada.
- Confirmar en Supabase que `list_members` está en la publicación `supabase_realtime` (la columna `tiempo_real` de la consulta de comprobación; las otras cuatro salieron en `true`).
- Cerrar como falso positivo la alerta de GitGuardian del PR #49 (identificador inventado de una prueba).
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

- Web 1.15.0 publicada: 129 dibujos con contorno (estilo elegido por el usuario) y reconocimiento por nombre. Sin migración ni APK. Los nombres que fallen se agregan en `productDrawings.ts` o `productGuess.ts`.
- Web 1.16.1 en la rama, sin publicar: la sugerencia idéntica a lo escrito («Pan») ya aparece, y tocarla agrega el producto. Pedir el OK para publicar.
- Web 1.16.0 publicada: los 76 íconos del catálogo base también son dibujos (el usuario no quiere mezclar).
- Aviso de la APK 1.0.5: falta que el usuario diga si ya la instaló y si al reabrir desaparece.
- APK 1.0.5 publicado: redibuja el widget al actualizar (con la 1.0.4 quedó en la plantilla inicial).
- Con la 1.0.5 confirmar en el teléfono que el widget sigue funcionando y que el aviso desaparece solo tras instalar.
- Confirmado por el usuario: widget vinculado, su mamá ya tiene la app y la lista compartida funciona. Se mantiene la TWA.
