# Estado de sesión (checkpoint)

> Estado **declarado**, no autorización. Antes de actuar, contrástalo con `git status`, la rama y HEAD; si difieren, prevalece lo verificado. Instrucciones: [CLAUDE.md](../../CLAUDE.md).

**Actualizado:** 2026-12-26

## Repositorio

- Publicado en `main` y en producción: web 1.16.1 y APK 1.0.5 (release `android-v1.0.5`). Verificar HEAD con Git.
- Rama de trabajo: `claude/keen-cray-drl85y`. Sale de `main` y solo le agrega documentación y capturas, sin fusionar: fusionarla vuelve a desplegar la web, sin cambios visibles.
- Lista de propuestas con lo hecho marcado: [mejoras.md](../../mejoras.md). Detalle por versión: [CHANGELOG.md](../../CHANGELOG.md).

## Estado del proyecto

Las cinco tandas de `mejoras.md` están publicadas (1.10.1 a 1.13.0, más las pruebas). Después se publicó, el 2026-12-26:

| Versión | Qué incluye | Confirmado en el teléfono |
|---|---|---|
| APK 1.0.1 a 1.0.3 | Pantalla completa, widget y su diseño | Sí |
| Web 1.14.0 a 1.14.2 | Aviso de APK nuevo, que se puede cerrar, y consulta de la versión a Android | El aviso aparece; falta saber si se quita solo |
| APK 1.0.4 | Botón para cambiar de lista en el widget | Aparece; falta saber si cambia la lista |
| APK 1.0.5 | El widget se redibuja al actualizar la app | No |
| Web 1.15.0 y 1.16.0 | 229 dibujos (153 nuevos y 76 del catálogo base) elegidos por el nombre | Se ven; faltan nombres por afinar |
| Web 1.16.1 | Sugerencia del producto escrito («Pan») | No |

### Decisiones del usuario

- Se mantiene la TWA: la web se actualiza sola y solo se instala otro APK si cambia la parte nativa.
- Un solo estilo de imágenes: dibujos con contorno, con borde claro en modo oscuro. Sin búsqueda de fotos en internet (la API de Google cierra el 2027-01-01).
- Solo el dueño de una lista compartida finaliza la compra, y queda en su historial.

### Por confirmar

- **Aviso de APK:** tras instalar la 1.0.3 y la 1.0.4 siguió apareciendo hasta reabrir la app. En la última captura ofrecía la 1.0.5, pero no se sabe si ya estaba instalada. Si no se quita al volver a la app, `getInstalledRelatedApps` no responde en ese teléfono. Propuesto, sin respuesta: mostrar en Ajustes la versión instalada; alternativa: que avise el propio APK.
- **Widget:** la causa de que quedara en «Cargando…» tras la 1.0.4 es probable, no reproducida.
- **Listas compartidas:** el usuario confirmó que funcionan con su mamá, que ya tiene la app. Sin probar: la invitación abierta en la app y Realtime entre dos dispositivos.

## Acciones manuales del usuario

- Instalar la APK 1.0.5 y comprobar el aviso y el widget.
- Confirmar que tiene respaldados `listiapp.jks` y su contraseña: sin ellos no se puede actualizar la app instalada.
- Confirmar en Supabase que `list_members` está en la publicación `supabase_realtime` (la columna `tiempo_real` de la consulta de comprobación; las otras cuatro salieron en `true`).
- Cerrar como falso positivo la alerta de GitGuardian del PR #49 (identificador inventado de una prueba).
- Panel de Supabase → Authentication: longitud mínima 8, confirmación de correo y, si el plan lo permite, contraseñas filtradas. No usar `supabase config push`.
- En el teléfono: probar la app sin conexión (modo avión), los accesos directos y «Compartir → ListiApp».
- Comprobar que con la CSP (1.10.1) se ven las fotos subidas y sincroniza.
- Proteger `main` en GitHub para que exija el check de `ci.yml`.

## Pendientes menores

- Sugerencias: al escribir «pa», «Zapatillas» puede salir antes que «Pan de molde», porque inicio y mitad de palabra pesan igual.
- Al borrar una compra no se borran las fotos de sus ítems (se borran al eliminar la cuenta).
- La primera carga pesaba unos 469 kB en 1.12.0 (15): solo se repartió en fragmentos. Sin medir desde los dibujos.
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

- Preguntar por la APK 1.0.5 (aviso y widget) y por los productos sin dibujo o con uno equivocado. Los nombres se agregan en `words` de `groceryDrawings.ts` o `productDrawings.ts`.
