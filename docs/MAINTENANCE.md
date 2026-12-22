# Guía técnica y de mantenimiento

Detalles internos de ListiApp. Volver al [README](../README.md) · Notas por versión: [CHANGELOG.md](../CHANGELOG.md).

## Arquitectura

- `src/App.tsx`: control de sesión y carga bajo demanda de acceso, recuperación y espacio de trabajo.
- `src/Workspace.tsx`: datos y acciones de la cuenta, navegación y carga de cada pantalla cuando se abre. Los datos sincronizados permanecen montados al cambiar de pestaña.
- `src/components/`: pantallas (`Home`, `ListDetail`, `History`, `Categories`, `Products`, `Settings`, `Auth`) y piezas compartidas (`BottomSheet`, `Overlays`, `Pickers`).
- `src/hooks/useSyncedCollection.ts`: base de los datos sincronizados. Abre con la copia local, lee del servidor, escucha Realtime y vuelve a leer al reconectar.
- `src/lib/outbox.ts`: cola persistente de cambios. Cada cambio se aplica primero en pantalla y luego se envía en orden; si no hay red espera y reintenta, y si el servidor lo rechaza se avisa y se recargan los datos.
  Los errores temporales (`401`, `408`, `429` y `5xx`) conservan los cambios sin límite de intentos, con espera progresiva. Los rechazos permanentes se separan en Cambios por revisar, conservando su operación original sin bloquear otros envíos. Reintentar o descartar requiere confirmación. Cerrar sesión conserva la cola y la caché cuando hay cambios sin guardar, y se impide si falla su persistencia local. La caché de colecciones vive en IndexedDB (`src/lib/cache.ts`) y se carga en memoria antes de abrir el espacio de trabajo; la cola permanece en `localStorage` porque se guarda de forma síncrona. El historial se relee de forma incremental: se comparan los ID y solo se descargan las compras que faltan.
- `src/hooks/useRoute.ts`: navegación sobre el hash de la URL, para que el botón "atrás" del teléfono funcione dentro de la app.
- `src/index.css`: sistema de diseño (colores, tipografía, botones, campos) en claro y oscuro.

## Claves de Supabase

- El frontend usa una clave **publishable** (`sb_publishable_…`) o la antigua **anon**. Nunca una clave `secret` o `service_role`: Vite incluye en el bundle las variables `VITE_*` usadas en el frontend. La configuración rechaza claves administrativas al desarrollar o compilar.
- Las tareas administrativas locales deben usar un archivo separado, ignorado por Git, como `.env.admin.local`, con `SUPABASE_URL` y `SUPABASE_SECRET_KEY` (sin el prefijo `VITE_`). Ese archivo no lo carga la app. El comando de build también comprueba que los archivos públicos no contengan claves administrativas de Supabase.
- `supabase/schema.sql` se conserva solo como historial del esquema inicial; los cambios nuevos van siempre como migraciones (`supabase migration new <nombre>`).

## Respaldos

- Los nuevos archivos usan el formato 4 e incluyen historial y moneda de cada lista: listas con presupuestos, cantidades numéricas, unidades y precios unitarios, categorías ordenadas, catálogo personal, tema, moneda, fotos recordadas y copias de las imágenes subidas. Las imágenes predeterminadas pertenecen a la app y no se duplican en el archivo.
- La exportación requiere conexión y una cola sincronizada, sin cambios pendientes de revisión. Lee todos los datos por páginas; si una foto no puede descargarse, avisa y no genera un respaldo incompleto. El respaldo del servidor no reemplaza la copia local de los cambios que todavía no se guardaron.
- Se siguen aceptando respaldos de formatos 1 y 2. El formato 1 solo tenía listas y enlaces de fotos: no puede recuperar un archivo que ya no exista. Los precios sin `unitPrice` siguen siendo totales; nunca se multiplican al importar.
- La importación agrega listas y categorías/productos que falten, conserva los existentes con el mismo nombre y aplica tema/moneda del archivo. Sube copias nuevas de las fotos a la cuenta actual. Repetir una importación duplica las listas.
- Límite del archivo: 25 MB; cada foto embebida admite hasta aproximadamente 1 MB. Importar fotos requiere conexión.
- Los respaldos contienen datos personales y fotos: guárdalos como cualquier otro archivo privado.

## Catálogo y dependencias

- `DEFAULT_PRODUCT_CATALOG` define el catálogo base. Las cuentas existentes pueden incorporar productos faltantes desde Productos, sin sobrescribir elecciones personales ni modificar la base manualmente.
- Las coincidencias exactas tienen prioridad sobre los sinónimos conocidos (por ejemplo, banana/plátano y mantequilla/pasta de maní).
- La dependencia `glob` de Workbox usa una versión corregida mediante `overrides`. Al actualizar Workbox, revisar si el override sigue siendo necesario y comprobar que el build PWA incluya todos los recursos.
- Auditoría: sin alertas altas o moderadas. Persisten alertas bajas asociadas a `deepmerge` en la cadena de compilación de Workbox; no hay una versión parcheada compatible publicada. Revisar con `npm audit` antes de cada actualización; evitar `npm audit fix --force` sin evaluar sus cambios.

## Íconos PWA

Los íconos en `public/` se generan a partir de `scripts/icon-source.svg` y `scripts/icon-maskable-source.svg`:

```bash
node scripts/generate-icons.mjs
```

## Capturas del README

Las imágenes de [`docs/screenshots/`](screenshots/) se tomaron del servidor de desarrollo con datos de demostración ficticios (sin conexión a ningún proyecto de Supabase real), en un viewport de 390 × 844.

## Cuenta, errores y fotos

- **Preferencias:** `user_prefs` guarda tema y moneda; los cambios pasan por la cola (`src/lib/prefsSync.ts`).
- **Errores:** `client_errors` es la excepción a la regla de la cola: es telemetría, no datos de la persona, y si no se puede enviar se descarta. Consulta: `select created_at, version, message, stack from client_errors order by created_at desc limit 50`.
- **Realtime:** en las tablas con `user_id` se filtran altas y cambios; los borrados no admiten filtro y `items` no tiene `user_id` (lo limita RLS).
- **Fotos:** el bucket `item-images` es público a propósito. Las rutas llevan identificadores aleatorios y un bucket privado con URL firmadas rompería las URL guardadas y el uso sin conexión. Quien tenga el enlace exacto puede ver la foto.
- **Autenticación (panel de Supabase, no en el repositorio):** longitud mínima 8, confirmación de correo activada y, si el plan lo permite, protección contra contraseñas filtradas. No uses `supabase config push`: `config.toml` es la configuración local.
