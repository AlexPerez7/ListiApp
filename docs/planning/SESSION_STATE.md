# Estado de sesión (checkpoint)

> Estado **declarado**, no autorización. Antes de actuar, contrástalo con `git status`, la rama y HEAD; si difieren, prevalece lo verificado. Instrucciones: [CLAUDE.md](../../CLAUDE.md).

**Actualizado:** 2026-12-22

## Repositorio

- Rama: `main`, sincronizada con `origin/main`.
- Último cambio publicado: release 1.11.0 (verificar HEAD con Git).
- Versión de la app: 1.11.0 (`package.json`).
- [mejoras.md](../../mejoras.md) (lista de propuestas con lo hecho ya marcado) está versionado desde el commit de documentación posterior a `fb3801a`.

## Entregable activo

Quedan las tandas 3 (13, 19, 15), 4 (12: listas compartidas por lista, con enlace) y 5 (11: pruebas de hooks y E2E). Publicadas la 1.10.1 y la 1.11.0. APK descartada: se sigue con la PWA.

## Último trabajo

- **1.9.0** — Privacidad: borrar compras del historial, eliminar la cuenta y corrección al borrar categorías usadas en compras finalizadas (migraciones `20261222173615` y `20261222181033`, aplicadas en producción). Probada a mano por el usuario antes de publicar.
- Detalle de cada versión en [CHANGELOG.md](../../CHANGELOG.md).

## Base de datos y herramientas

- Las migraciones `20261116160000` y `20261116170000` ya estaban aplicadas a mano en producción; se registraron en el historial con `migration repair`. Con `20261208120000` y `20261208130000`, el historial local y el remoto coinciden (verificado con `supabase migration list --remote`).
- Supabase CLI en `~/.local/bin/supabase` (3.7.0 en el equipo actual), con sesión iniciada y proyecto enlazado a **ListiApp** (`supabase/.temp/` está ignorado por Git). Hay que pasar `--remote`; las escrituras en producción piden `--yes` y la autorización del usuario en la conversación.

## Cambios pendientes

- Al borrar una compra no se borran las fotos de sus ítems (se borran al eliminar la cuenta).

## Decisiones

- **Aprobadas por el usuario:** las tandas 1 a 4 y sus dos versiones, con push a `main` y migraciones aplicadas en producción cada vez que lo autorizó.
- **Pendientes:**
  - Ajustar la autenticación en el panel de Supabase (longitud mínima 8, confirmación de correo).
  - Confirmar si se mantiene la separación README / CHANGELOG / MAINTENANCE o se vuelve a un único README.
  - El usuario pidió hacer los puntos abiertos de [mejoras.md](../../mejoras.md) por tandas, con OK antes de cada publicación.

## Pendientes menores de lo ya publicado

- Proteger `main` en GitHub para que exija el check de `ci.yml` (acción manual).
- Dependencias: actualizaciones menores, Dependabot, acciones de GitHub en Node 20 y revisar el `override` de `glob`.
- Validar las restricciones `not valid` de la migración `20261208120000` cuando se quiera (`validate constraint`) y revisar el Performance Advisor del panel.
- Comprobar a mano en la app publicada el 200 % de tamaño de letra, los anuncios con un lector de pantalla y la pantalla encendida.
- Las fotos del catálogo siguen con nombre fijo (`catalog/<id>.jpg`).

## Autorizaciones y restricciones vigentes

- Cada push a `main` despliega en producción: push solo con autorización explícita en la conversación.
- Migraciones en producción: solo con autorización explícita y antes de publicar el frontend.
- Sin atribución a Claude en commits.
- Las capturas siempre con datos de demostración; no usar `.env` ni datos reales.

## Revisiones y hallazgos

- No disponible.

## Bloqueos

- Ninguno conocido.

## Siguiente acción

- Preparar la tanda 3.
