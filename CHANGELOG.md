# Historial de versiones

Notas de publicación y de despliegue de cada versión. Volver al [README](README.md) · Guía técnica: [docs/MAINTENANCE.md](docs/MAINTENANCE.md).

## 1.16.1 — Sugerencias al agregar

Sin migraciones de Supabase.

- Al escribir el nombre completo de un producto («Pan»), aparece primero en las sugerencias; tócalo para agregarlo.

## 1.16.0 — Un solo estilo de imágenes

Sin migraciones de Supabase.

- Los 76 íconos del catálogo base también son dibujos: ya no se mezclan con fotos. Las fotos que subiste se mantienen.

## 1.15.0 — Dibujos para todo tipo de productos

Sin migraciones de Supabase.

- 129 dibujos nuevos: ropa, electrodomésticos, tecnología, hogar, aseo, herramientas, farmacia, mascotas, escolares y más alimentos.
- El dibujo se elige solo según el nombre, aunque tenga más palabras («pantalón negro talla 42»). Vale también para los ítems que ya tenías y funciona sin conexión.
- Al crear un producto se sugiere su ícono; puedes elegir otro.

## 1.14.2 — El aviso desaparece después de instalar

Sin migraciones de Supabase.

- APK 1.0.5: el widget ya no queda en «Cargando…» después de actualizar la app.
- La web le pregunta a Android qué versión de la app está instalada, así el aviso se quita aunque la pantalla no se haya vuelto a cargar.

## 1.14.1 — El aviso de app nueva se puede cerrar

Sin migraciones de Supabase.

- APK 1.0.4: el widget tiene un botón para cambiar de lista.
- Al tocar «Descargar» o cerrar la franja de app nueva para Android, no vuelve a aparecer para esa versión. La descarga sigue disponible en Ajustes.

## 1.14.0 — Aviso de app para Android nueva

Sin migraciones de Supabase. Publica primero la web y después el APK 1.0.2.

- La app para Android avisa cuando hay un APK más nuevo, en la franja de actualización y en Ajustes, con un botón para descargarlo.
- APK 1.0.2: informa su versión a la web. Los APK anteriores también reciben el aviso.
- APK 1.0.3: el widget y sus pantallas usan los colores, el logo y las tarjetas de la web, en claro y oscuro.

## 1.13.0 — Listas compartidas y app para Android

Las migraciones `supabase/migrations/20261226120000_shared_lists.sql` y `supabase/migrations/20261226130000_widget_links.sql` ya están aplicadas en producción (26-12-2026, desde el SQL Editor).

- Compartir una lista con un enlace de invitación (vence a los 7 días y se puede desactivar). Quien entra con su cuenta ve la lista y agrega, edita, marca y ordena sus ítems. Hasta 20 personas por lista.
- Solo quien creó la lista puede renombrarla, cambiar el presupuesto, eliminarla y finalizar la compra, que queda en su historial. Al finalizar, la lista desaparece para los demás.
- El dueño ve quién tiene acceso y puede quitar a alguien; eso también anula el enlace. Los invitados pueden salir de la lista.
- Las listas compartidas se agrupan con las categorías de quien las creó.
- App para Android (`android/`): ListiApp a pantalla completa, con los enlaces de invitación abiertos en la app y un widget que muestra una lista en la pantalla de inicio. Se descarga desde Ajustes y se publica con el workflow «App de Android».
- APK 1.0.1: corrige el cierre al abrir la app de la 1.0.0 (faltaba declarar una pantalla de la librería de la TWA).

## 1.12.0 — Gastos y atajos

Sin migraciones de Supabase.

- Historial → «Gastos»: total por mes y por categoría, cada moneda por separado, con las compras que superaron su presupuesto.
- Al agregar un producto se muestra el último precio pagado en esa moneda, con un botón para usarlo.
- La app instalada tiene accesos directos («Nueva lista», «Historial») y aparece en el menú «Compartir» de Android: cada línea del texto se convierte en un ítem.
- React y Supabase van en archivos aparte: las actualizaciones descargan mucho menos (la primera carga pesa lo mismo).

## 1.11.0 — Cuenta y observabilidad

La migración `supabase/migrations/20261222200301_user_prefs_and_error_log.sql` ya está aplicada en producción.

- El tema y la moneda se guardan en la cuenta y se comparten entre dispositivos.
- Los errores de la app se registran en la tabla `client_errors` (sin correos, identificadores ni tokens; máximo 50 por persona al día, 30 días). Se consultan desde el panel de Supabase.
- Las cuentas y contraseñas nuevas requieren 8 caracteres. Las existentes siguen entrando igual.
- Realtime solo pide los cambios de tu cuenta.

## 1.10.1 — Mantenimiento

Sin migraciones de Supabase.

- El sitio publicado declara una Content Security Policy (se genera al compilar; en desarrollo no se aplica).
- Dependencias actualizadas dentro de sus rangos (0 vulnerabilidades en `npm audit`), acciones de GitHub al día y Dependabot mensual.
- Licencia MIT.
- Una prueba impide que las monedas de la app y las de la base de datos se desalineen.

## 1.10.0 — Modo sin conexión

Sin migraciones de Supabase.

- La copia local de tus datos pasa de `localStorage` a IndexedDB, con mucho más espacio. La copia existente se migra sola al abrir la app. La cola de cambios pendientes sigue en `localStorage`.
- Si no se puede guardar la copia local, ahora se avisa en vez de fallar en silencio. La app pide además al navegador que no borre sus datos.
- Si una lectura falla con conexión, se reintenta sola (a los 2, 5 y 15 segundos) en vez de esperar a que recargues.
- El historial solo descarga las compras nuevas; las ya guardadas en el dispositivo no se vuelven a pedir.
- Si se vuelve a una versión anterior, la copia local se reconstruye desde el servidor al conectar; la cola no se ve afectada.

## 1.9.0 — Privacidad

Las dos migraciones de esta versión ya están aplicadas en producción (2026-12-22). La principal es `supabase/migrations/20261222173615_privacy_deletions.sql`. Es idempotente; las pruebas la ejecutan dos veces en PGlite sobre todas las migraciones.

- Corregido: no se podía borrar una categoría usada en una compra finalizada. Requiere `supabase/migrations/20261222181033_archived_items_category_delete.sql` (ya aplicada en producción).
- Desde el detalle de una compra del historial se puede eliminar. Se borra también la lista archivada que le dio origen. El contenido de las compras sigue siendo inmutable.
- Ajustes → «Eliminar cuenta» borra las fotos de Storage y luego, con la función `delete_account`, el usuario y todos sus datos. Pide escribir ELIMINAR y requiere conexión.

## 1.8.0 — Accesibilidad y compra

- Sin migraciones de Supabase.
- Los importes ambiguos como «1.490» en monedas con decimales (USD, EUR…) muestran junto al campo cómo se guardarán y la alternativa («1,49»). Un precio con «-» o letras ya se rechaza en el propio parser, en vez de descartar esos caracteres.
- Al arrastrar ítems y categorías, los lectores de pantalla anuncian en español el elemento y su posición, con instrucciones también en español.
- Todos los tamaños de letra pasaron de píxeles a `rem`: el texto sigue la preferencia de tamaño del navegador. Con el tamaño predeterminado no cambia nada.
- Nuevo en el menú de una lista: «Mantener la pantalla encendida» (Wake Lock) durante la compra, donde el navegador lo permita. Se suelta al salir de la lista y se vuelve a pedir al regresar a la app.

## 1.7.0 — Robustez de la sincronización

Las dos migraciones de esta versión ya están aplicadas en producción (2026-12-08).

- Migración `supabase/migrations/20261208120000_server_limits_and_rls_initplan.sql`: límites de longitud en el servidor para nombres, cantidades, URL de fotos e íconos (restricciones `not valid`, que no afectan a las filas existentes) y políticas RLS con `(select auth.uid())`. No cambia la interfaz ni exige subir la versión de la app. Aplícala en Supabase **antes** del próximo despliegue; es idempotente. Las pruebas la ejecutan dos veces en PGlite.
- Migración `supabase/migrations/20261208130000_reorder_rpcs.sql`: funciones `reorder_items` y `reorder_categories`. **Debe aplicarse antes de publicar el frontend**: el reordenado por arrastre ahora las llama en vez de enviar un cambio por fila. Es idempotente y respeta RLS (security invoker).
- Reordenar ítems o categorías envía una sola petición, y la cola fusiona cambios consecutivos sobre la misma fila (p. ej. marcar y desmarcar) sin tocar el que ya va en vuelo.
- Si el servidor responde 401, la app intenta renovar la sesión antes de reintentar. Si ya no se puede renovar, avisa «Tu sesión caducó» con el botón «Volver a entrar», que cierra solo la sesión local y conserva los cambios pendientes en el dispositivo.
- Cada foto de ítem se sube con un nombre único (`<ítem>-<uuid>.jpg`): las copias de una lista ya no cambian al reemplazar la foto del original. Las fotos antiguas siguen funcionando y la limpieza reconoce ambos nombres.

## 1.6 — Historial de compras

- «Finalizar compra» guarda una copia inmutable de productos, cantidades, precios, presupuesto, fecha y moneda. La lista deja de aparecer entre las activas; las plantillas se deben usar para crear una lista antes de finalizar.
- El total incluye solo productos marcados como comprados. Se conservan también los no comprados, identificados aparte. Si falta algún precio, se exige confirmar el total incompleto.
- «Repetir compra» crea una lista con los productos comprados y sus cantidades. Limpia los precios y el presupuesto para que puedas actualizarlos.
- Las listas nuevas toman la moneda de Ajustes al crearse. Las anteriores requieren confirmación explícita, sin conversiones de importes. Cambiar Ajustes no modifica listas ni compras existentes.
- El cierre se envía mediante `finish_purchase`: copia y archivo se guardan en una sola transacción, con ID idempotente y comprobación de cambios concurrentes. Sin conexión queda pendiente en el dispositivo. Si hubo un rechazo anterior, el cierre pasa a revisión y la lista activa se vuelve a cargar; revisa los cambios antes de reintentarlo.
- El historial conserva nombres e iconos del catálogo, sin enlazar fotos subidas que podrían eliminarse después. La vista de detalle muestra los datos de los productos.
- El respaldo JSON versión 4 incluye el historial y la moneda por lista. Continúa aceptando formatos 1, 2 y 3. Importar crea registros nuevos y recalcula los totales de cada compra.

Antes de publicar esta versión, ejecuta `supabase/migrations/20261116170000_purchase_history.sql` en Supabase. La migración agrega las columnas de moneda/archivo, la tabla con RLS y el RPC de cierre. Los registros anteriores no reciben moneda automáticamente. Las pruebas locales ejecutan la migración dos veces en PostgreSQL y comprueban permisos, conflictos, totales, inmutabilidad y reintentos.

## 1.5.0

- Los cambios rechazados quedan guardados por cuenta en el mismo dispositivo. Se revisan desde el aviso superior o Ajustes → Revisar cambios. Pueden reintentarse individualmente o todos juntos, en su orden original; los rechazos no vuelven a enviarse sin una acción explícita.
- Reintentar vuelve a enviar los valores originales y puede reemplazar ediciones posteriores del mismo dato: la app lo explica antes de confirmar. Descartar elimina únicamente la copia del cambio rechazado, sin borrar datos del servidor.
- Una edición por ID que ya no encuentra su registro se conserva como conflicto, en vez de anunciar un guardado exitoso. Las operaciones idempotentes en grupo y los borrados de registros ya ausentes siguen siendo válidos.
- Cerrar sesión con cambios sin guardar conserva su copia local y los recupera al entrar en la misma cuenta desde ese navegador. No aparecen en otras cuentas ni se transfieren a otro dispositivo. Si localStorage falla, se bloquea la salida y se pide mantener la app abierta hasta sincronizar. Borrar los datos del navegador elimina esas copias locales.
- La limpieza de fotos comprueba también las referencias del propio registro, del catálogo y de las fotos recordadas. Un cambio fallido no habilita el borrado de un archivo que el servidor todavía utiliza.
- No requiere migraciones de Supabase. Acepta las colas locales anteriores sin identificadores.
- Si hay rechazos por revisar, no degradar a versiones anteriores a 1.5.0: esas versiones podían descartar rechazos. Ante una regresión, conservar intacta la cola local y publicar una corrección; resolver los rechazos antes de considerar una reversión a un cliente antiguo.

## 1.4.0

- Acceso, recuperación, espacio de trabajo y pestañas se cargan bajo demanda mediante React Suspense. Las dependencias de arrastrar y ordenar ya no se ejecutan como parte del archivo principal de entrada.
- Todas las pantallas JS/CSS siguen incluidas en la caché de la PWA. El build comprueba que no falte ninguna antes de publicar. La descarga total de instalación puede ser similar: la mejora principal es reducir el código que se carga y ejecuta al abrir la app.
- El archivo principal pasó de aproximadamente 587 KB a 416 KB sin comprimir. No se requiere migración de Supabase.
- Las búsquedas de listas ignoran acentos, mayúsculas, espacios repetidos y orden de palabras. Productos, ítems y sugerencias también reconocen sinónimos conocidos y palabras interiores (por ejemplo, `mani` encuentra `Pasta de maní`).
- Las sugerencias conservan los acentos originales y evitan repetir sinónimos o recomendar un producto equivalente que ya esté pendiente.

## 1.3.0

Antes de publicar el frontend, aplicar `supabase/migrations/20261116160000_quantities_and_budgets.sql` con el CLI o en SQL Editor del proyecto. Agrega campos opcionales y un trigger que mantiene `price` como subtotal para compatibilidad con clientes antiguos. Es repetible y no recalcula los precios existentes.

- Al agregar un ítem se propone cantidad 1 y precio por unidad; el precio es opcional. También puede elegirse precio total. Por ejemplo, `0,5 kg × $3.990/kg = $1.995`.
- Al editar un ítem antiguo, la cantidad de texto y el precio total se conservan. Convertirlo a cantidad numérica o precio por unidad es una elección explícita.
- Definir o editar el presupuesto desde el menú de la lista o la tarjeta Presupuesto. Dejarlo vacío lo elimina; cero es un presupuesto válido. La moneda se guarda con el presupuesto. Si difiere de la moneda de Ajustes, no se comparan importes.
- El presupuesto y los campos nuevos se sincronizan con la misma cola offline que los ítems. Duplicar listas, usar plantillas y respaldar/restaurar conservan los valores.
- Los respaldos creados por 1.3 usaban formato 3. Desde 1.6 se exporta formato 4; se siguen aceptando las versiones anteriores.
- Las pruebas incluyen la migración sobre PostgreSQL embebido (PGlite), sin escribir datos de prueba en Supabase.

Para volver al frontend anterior basta revertir el commit y desplegar. Mantener las columnas nuevas: eliminarlas borraría los valores guardados y no es necesario para revertir el frontend.

## 1.2.0

Incluye protección de claves administrativas, reintentos persistentes de sincronización, respaldo portable de datos y fotos, lecturas completas por páginas, actualización del catálogo base desde la app y mejoras de accesibilidad. No requiere migraciones de base de datos.

Si falla el acceso a la cuenta, la lectura de listas o la sincronización tras publicar esta versión, revertir el commit de la versión y volver a desplegar mediante el workflow habitual. No borrar la cola local de los dispositivos: los cambios pendientes deben conservarse. Un respaldo de formato 2 debe restaurarse con la versión 1.2.0 o posterior para recuperar sus datos adicionales y fotos.
