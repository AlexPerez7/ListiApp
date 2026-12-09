# Estado de sesión (checkpoint)

> Estado **declarado**, no autorización. Antes de actuar, contrástalo con `git status`, la rama y HEAD; si difieren, prevalece lo verificado. Instrucciones: [CLAUDE.md](../../CLAUDE.md).

**Actualizado:** 2026-12-08

## Repositorio

- Rama: `main`, sincronizada con `origin/main`. Árbol limpio.
- HEAD observado al escribir: `da8ea81`, más el commit que añade este archivo.
- Versión de la app: 1.6.2 (`package.json`).

## Entregable activo

Ninguno. Lo último fue una tanda de documentación, ya completada y publicada.

## Último trabajo (2026-12-08)

- `64a0987`: README reescrito para el público, con capturas en `docs/screenshots/`. Las notas por versión pasaron a [CHANGELOG.md](../../CHANGELOG.md) y el detalle técnico a [docs/MAINTENANCE.md](../MAINTENANCE.md).
- `da8ea81`: se añadió [CLAUDE.md](../../CLAUDE.md) con las instrucciones para agentes.
- Este checkpoint.
- Antes de esto: `306f939` (fix: cerrar el panel de agregar y ordenar sugerencias por palabra completa).

## Cambios pendientes

- Ninguno sin confirmar.

## Decisiones

- **Aprobadas por el usuario:** el README nuevo con capturas de demostración, sin pie de página; el `CLAUDE.md`; este checkpoint. Todo con push a `main`.
- **Pendientes:**
  - Añadir un archivo `LICENSE`. El repo no tiene ninguno.
  - Confirmar si se quiere mantener la separación README / CHANGELOG / MAINTENANCE o volver a un único README.

## Autorizaciones y restricciones vigentes

- Cada push a `main` despliega en producción: push solo con autorización explícita en la conversación.
- Sin atribución a Claude en commits.
- Las capturas siempre con datos de demostración; no usar `.env` ni datos reales.

## Revisiones y hallazgos

- No disponible.

## Bloqueos

- Ninguno conocido.

## Siguiente acción

- Esperar instrucciones del usuario.
