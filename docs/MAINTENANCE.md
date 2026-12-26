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

## Pruebas

- `npm test`: lógica de `src/lib/`, migraciones (PGlite) y hooks de datos. Los hooks usan el Supabase en memoria de `src/lib/__tests__/helpers/fakeSupabase.ts`; si usan un método nuevo del cliente, hay que agregarlo ahí.
- `npm run test:e2e`: Playwright (`e2e/`) sobre la compilación real, con service worker y CSP, en `dist-e2e/`. `e2e/fakeSupabase.ts` responde a todas las peticiones: nunca toca la base real ni necesita `.env`. La primera vez: `npx playwright install chromium`.

## Claves de Supabase

- El frontend usa una clave **publishable** (`sb_publishable_…`) o la antigua **anon**. Nunca una clave `secret` o `service_role`: Vite incluye en el bundle las variables `VITE_*` usadas en el frontend. La configuración rechaza claves administrativas al desarrollar o compilar.
- Las tareas administrativas locales deben usar un archivo separado, ignorado por Git, como `.env.admin.local`, con `SUPABASE_URL` y `SUPABASE_SECRET_KEY` (sin el prefijo `VITE_`). Ese archivo no lo carga la app. El comando de build también comprueba que los archivos públicos no contengan claves administrativas de Supabase.
- `supabase/schema.sql` se conserva solo como historial del esquema inicial; los cambios nuevos van siempre como migraciones (`supabase migration new <nombre>`).

## Respaldos

- Los nuevos archivos usan el formato 4 e incluyen historial y moneda de cada lista: listas con presupuestos, cantidades numéricas, unidades y precios unitarios, categorías ordenadas, catálogo personal, tema, moneda, fotos recordadas y copias de las imágenes subidas. Las imágenes predeterminadas pertenecen a la app y no se duplican en el archivo.
- La exportación requiere conexión y una cola sincronizada, sin cambios pendientes de revisión. Lee todos los datos por páginas; si una foto no puede descargarse, avisa y no genera un respaldo incompleto. El respaldo del servidor no reemplaza la copia local de los cambios que todavía no se guardaron.
- Se siguen aceptando respaldos de los formatos 1 a 3. El formato 1 solo tenía listas y enlaces de fotos: no puede recuperar un archivo que ya no exista. Los precios sin `unitPrice` siguen siendo totales; nunca se multiplican al importar.
- La importación agrega listas y categorías/productos que falten, conserva los existentes con el mismo nombre y aplica tema/moneda del archivo. Sube copias nuevas de las fotos a la cuenta actual. Repetir una importación duplica las listas.
- Límite del archivo: 25 MB; cada foto embebida admite hasta aproximadamente 1 MB. Importar fotos requiere conexión.
- Los respaldos contienen datos personales y fotos: guárdalos como cualquier otro archivo privado.

## Catálogo y dependencias

- `DEFAULT_PRODUCT_CATALOG` define el catálogo base. Las cuentas existentes pueden incorporar productos faltantes desde Productos, sin sobrescribir elecciones personales ni modificar la base manualmente.
- Al agregar un ítem (`src/lib/itemSuggestions.ts`) se sugiere primero el producto escrito, luego los que contienen esa palabra y al final los parecidos. Tocar uno completa el nombre; si ya está completo, lo agrega. Lo pendiente en la lista no se sugiere.
- Las coincidencias exactas tienen prioridad sobre los sinónimos conocidos (por ejemplo, banana/plátano y mantequilla/pasta de maní).
- La dependencia `glob` de Workbox usa una versión corregida mediante `overrides`. Al actualizar Workbox, revisar si el override sigue siendo necesario y comprobar que el build PWA incluya todos los recursos.
- Auditoría: sin alertas altas o moderadas. Persisten alertas bajas asociadas a `deepmerge` en la cadena de compilación de Workbox; no hay una versión parcheada compatible publicada. Revisar con `npm audit` antes de cada actualización; evitar `npm audit fix --force` sin evaluar sus cambios.

## Dibujos de productos

`src/lib/groceryDrawings.ts` (catálogo base) y `src/lib/productDrawings.ts` (el resto) tienen los dibujos (formas en un cuadro de 48×48) y las palabras que los identifican; `src/lib/productGuess.ts` elige uno según el nombre al mostrar el ítem, sin guardar nada. Orden: foto propia, ícono elegido, catálogo, dibujo reconocido e inicial. Para otro sinónimo, agrégalo a `words`. En modo oscuro llevan un borde claro (`--icon-halo`).

## Íconos PWA

Los íconos en `public/` se generan a partir de `scripts/icon-source.svg` y `scripts/icon-maskable-source.svg`:

```bash
node scripts/generate-icons.mjs
```

## Capturas del README

Las imágenes de [`docs/screenshots/`](screenshots/) se toman con Playwright sobre la compilación y el Supabase falso de `e2e/fakeSupabase.ts`, con datos de demostración ficticios, en un viewport de 390 × 844 a escala 1,5. `hero.png` combina `home`, `list` y `list-dark`. Renuévalas si cambia el aspecto de esas pantallas.

## Cuenta, errores y fotos

- **Preferencias:** `user_prefs` guarda tema y moneda; los cambios pasan por la cola (`src/lib/prefsSync.ts`).
- **Errores:** `client_errors` es la excepción a la regla de la cola: es telemetría, no datos de la persona, y si no se puede enviar se descarta. Consulta: `select created_at, version, message, stack from client_errors order by created_at desc limit 50`.
- **Realtime:** en las tablas con `user_id` se filtran altas y cambios; los borrados no admiten filtro y `items` no tiene `user_id` (lo limita RLS).
- **Fotos:** el bucket `item-images` es público a propósito. Las rutas llevan identificadores aleatorios y un bucket privado con URL firmadas rompería las URL guardadas y el uso sin conexión. Quien tenga el enlace exacto puede ver la foto.
- **Autenticación (panel de Supabase, no en el repositorio):** longitud mínima 8, confirmación de correo activada y, si el plan lo permite, protección contra contraseñas filtradas. No uses `supabase config push`: `config.toml` es la configuración local.

## Listas compartidas

- **Tablas:** `list_members` (quién tiene acceso, con el nombre que cada persona eligió) y `list_invites` (un enlace por lista). Las altas solo pasan por `create_list_invite` y `join_list`; el cliente nunca inserta en esas tablas.
- **Permisos:** los miembros leen la lista y editan sus ítems; todo lo demás es del dueño. Lo impone RLS, la interfaz solo oculta los botones. Las políticas usan `my_shared_lists()` y `my_shared_owners()` (`security definer`) para no entrar en recursión.
- **Categorías:** los miembros pueden leer todas las categorías del dueño y la lista se agrupa con ellas (`sharedCategories`). Un trigger descarta la categoría de otra persona. Al copiar una lista ajena se asocian por nombre a las propias.
- **Excepción a la cola:** invitar, unirse y quitar a alguien (`src/lib/sharing.ts`) van directo al servidor, porque conceden o quitan acceso y necesitan respuesta. Editar ítems y salir de una lista sí pasan por la cola; si se pierde el acceso con cambios pendientes, quedan en «Cambios por revisar».
- **Realtime:** `lists` ya no se filtra por usuario, porque los cambios de una lista compartida llevan el id de su dueño; RLS limita lo que llega. Borrar una membresía es lo que avisa a cada dispositivo para quitar la lista.
- **Límites conocidos:** la foto que sube un invitado vive en su carpeta: si elimina su cuenta deja de verse, y si el dueño borra el ítem el archivo queda sin borrar. Los respaldos solo incluyen listas propias. «Deshacer» al eliminar una lista compartida la recupera sin los accesos.

## App para Android

`android/` contiene una Trusted Web Activity: abre la web publicada a pantalla completa con el navegador del teléfono, así que comparte su sesión, funciona sin conexión y recibe las versiones nuevas sin reinstalar. Solo hay que publicar otro APK si cambia algo dentro de `android/`. Incluye el widget, que una PWA no puede ofrecer.

- **Relación con el sitio:** Android exige `https://alexperez7.github.io/.well-known/assetlinks.json`, que vive en el repositorio `AlexPerez7.github.io` (`public/.well-known/`; se publica con Astro y GitHub Actions, así que no necesita `.nojekyll`). Sin él la app funciona, pero muestra la barra del navegador y los enlaces de invitación no se abren en ella. El workflow muestra el contenido exacto en su resumen.
- **Widget:** no inicia sesión. Ajustes → «Widget» crea un código con `create_widget_link` y lo entrega con un `intent://` dirigido a la app. El código solo sirve para `widget_lists` (nombres de listas e ítems pendientes, sin precios ni fotos), en la base se guarda su hash y se anula con «Desvincular». Máximo 5 por cuenta.
- **Actualización del widget:** cada 30 minutos (el mínimo de Android, que puede retrasarlo para ahorrar batería), al vincular, con su botón y al instalar una versión nueva; abrir la app también lo redibuja. Sin conexión muestra la última copia. El otro botón cambia la lista que muestra.
- **Aviso de APK nuevo:** la app abre la web con `?apk=<versionName>` y `src/lib/apkUpdate.ts` la compara con la última *release* `android-v*` de GitHub (como máximo cada 6 horas). Sin ese dato se asume 1.0.1. Si el navegador ofrece `getInstalledRelatedApps` (necesita `related_applications` en el manifiesto web y `asset_statements` en el APK), esa versión tiene prioridad y se vuelve a comprobar al regresar a la app (sin confirmar en un teléfono). Cerrar la franja o tocar «Descargar» la oculta para esa versión; Ajustes sigue ofreciendo la descarga.
- **Compilar:** JDK 17 o superior y el SDK de Android 36: `cd android && ./gradlew testDebugUnitTest lintDebug assembleRelease`.
- **Otra instancia:** cambia `alexperez7.github.io/ListiApp` en `strings.xml`, `shortcuts.xml` y `AndroidManifest.xml`, y las constantes de `src/lib/widgetLink.ts`.

### Publicar el APK

1. **Firma (una sola vez).** Android solo actualiza una app firmada con la misma clave. Guarda el archivo y la contraseña en un lugar seguro: si se pierden, hay que desinstalar y volver a instalar. No subas el `.jks` al repositorio.
   ```bash
   keytool -genkeypair -keystore listiapp.jks -alias listiapp -keyalg RSA -keysize 4096 -validity 10000
   base64 -w0 listiapp.jks
   ```
   En PowerShell, el segundo comando es `[Convert]::ToBase64String([IO.File]::ReadAllBytes("$PWD\listiapp.jks"))`.
2. En GitHub, crea los secretos `ANDROID_KEYSTORE_BASE64` (la salida anterior) y `ANDROID_KEYSTORE_PASSWORD` (la misma contraseña para el almacén y la clave).
3. En versiones posteriores, sube `versionCode` y `versionName` en `android/app/build.gradle`.
4. Ejecuta el workflow «App de Android» desde `main`. El botón de descarga usa la última *release* del repositorio: si algún día se publican otras, no las marques como *latest*. Si falla con un error 429 de Maven Central, espera un par de minutos y vuelve a ejecutar los trabajos fallidos.
5. `assetlinks.json` ya está publicado. Solo hay que cambiarlo, con el contenido del resumen, si cambia la clave de firma.

**Antes de publicar un APK, ábrelo en un teléfono o emulador.** Las pruebas usan Robolectric, que no detecta todos los errores de arranque: la 1.0.0 las pasó y se cerraba al abrirse. Sin aceleración por hardware, el emulador arranca con `ANDROID_I_WANT_MY_TCG=yes` y `-accel off` (tarda unos minutos); con la imagen `aosp_atd` las capturas salen en negro, pero `adb logcat -b crash` muestra los cierres.
