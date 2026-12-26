<div align="center">

<img src="public/pwa-192x192.png" alt="Logo de ListiApp" width="96" height="96">

# ListiApp

**Listas de compras simples, rápidas y siempre a mano.**

Una app web instalable (PWA) que funciona sin conexión, sincroniza entre tus dispositivos<br>
y te ayuda a controlar cuánto gastas en cada compra.

[![Deploy](https://github.com/AlexPerez7/ListiApp/actions/workflows/deploy.yml/badge.svg)](https://github.com/AlexPerez7/ListiApp/actions/workflows/deploy.yml)
![Versión](https://img.shields.io/github/package-json/v/AlexPerez7/ListiApp?label=versi%C3%B3n&color=4CAF93)
![PWA](https://img.shields.io/badge/PWA-instalable-5A0FC8?logo=pwa&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Auth%20%C2%B7%20DB%20%C2%B7%20Realtime-3FCF8E?logo=supabase&logoColor=white)

### [🛒 Abrir ListiApp](https://alexperez7.github.io/ListiApp/)

<img src="docs/screenshots/hero.png" alt="Pantallas de ListiApp: inicio con listas, detalle de una lista con presupuesto y modo oscuro" width="860">

</div>

---

## ✨ Qué ofrece

| | |
| --- | --- |
| 📝 **Listas y plantillas** | Crea, duplica, comparte como texto y guarda listas como plantillas para reutilizarlas. |
| 👨‍👩‍👧 **Compartidas** | Invita a tu familia con un enlace: todos agregan y marcan ítems de la misma lista, en tiempo real. |
| 📌 **Widget para Android** | Una lista siempre a la vista en la pantalla de inicio (incluido en la app para Android). |
| ⚡ **Carga rápida** | Sugerencias de tus compras frecuentes y del catálogo, categoría recordada por producto y sin duplicados. |
| 💰 **Precios y presupuesto** | Cantidades con unidades (kg, g, litros, ml), precio por unidad o total, subtotales automáticos y aviso si te pasas del presupuesto. |
| 🧾 **Historial de compras** | «Finalizar compra» guarda una copia inmutable con precios y moneda; «Repetir compra» la convierte en una lista nueva. Puedes eliminar las que no quieras conservar. |
| 🗂️ **Por pasillo** | Categorías que agrupan los ítems y se ordenan arrastrando, según tu recorrido por el súper. |
| 📊 **Gastos** | Total por mes y por categoría, y el último precio que pagaste al agregar un producto. |
| 🎨 **Dibujos automáticos** | Más de 200 dibujos de alimentos, ropa, hogar, tecnología, farmacia y más: cada ítem recibe el suyo según su nombre (o usa tu propia foto). |
| 📶 **Sin conexión** | Todo se guarda en el dispositivo; los cambios hechos offline se envían solos al reconectar, sin perder nada. |
| 🔄 **Sincronizada** | Tus listas al día en todos tus dispositivos, en tiempo real. |
| 🌗 **Claro y oscuro** | Tema automático, claro u oscuro, y elección de moneda. |
| 💾 **Tus datos son tuyos** | Exporta e importa un respaldo completo en JSON, fotos incluidas. Si quieres irte, puedes eliminar tu cuenta y todos sus datos desde Ajustes. |

## 📱 Capturas

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/home.png" alt="Inicio con las listas y su avance" width="240"><br><sub><b>Tus listas</b>, con su avance</sub></td>
    <td align="center"><img src="docs/screenshots/list.png" alt="Detalle de una lista con totales y presupuesto" width="240"><br><sub><b>Totales y presupuesto</b> en vivo</sub></td>
    <td align="center"><img src="docs/screenshots/add-item.png" alt="Panel para agregar ítems con sugerencias" width="240"><br><sub><b>Agregar ítems</b> con sugerencias</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/history.png" alt="Historial de compras finalizadas" width="240"><br><sub><b>Historial</b> de compras</sub></td>
    <td align="center"><img src="docs/screenshots/products.png" alt="Catálogo de productos con dibujos" width="240"><br><sub><b>Catálogo</b> de productos</sub></td>
    <td align="center"><img src="docs/screenshots/categories.png" alt="Categorías ordenables por pasillo" width="240"><br><sub><b>Categorías</b> por pasillo</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/list-dark.png" alt="Detalle de una lista en modo oscuro" width="240"><br><sub><b>Modo oscuro</b></sub></td>
    <td align="center"><img src="docs/screenshots/settings.png" alt="Ajustes: tema, moneda y respaldos" width="240"><br><sub><b>Ajustes</b> y respaldos</sub></td>
    <td align="center"><img src="docs/screenshots/login.png" alt="Pantalla de acceso con correo o Google" width="240"><br><sub><b>Acceso</b> con correo o Google</sub></td>
  </tr>
</table>

<sub>Capturas tomadas con datos de demostración.</sub>

## 📲 Instalar en tu teléfono

1. Abre **[alexperez7.github.io/ListiApp](https://alexperez7.github.io/ListiApp/)** en el navegador del teléfono.
2. Crea una cuenta con tu correo o entra con Google.
3. Agrégala a la pantalla de inicio:
   - **Android:** en Ajustes → *App y widget para Android*, descarga e instala la app. También sirve Chrome: menú ⋮ → *Instalar aplicación* (sin widget).
   - **iPhone (Safari):** botón Compartir → *Agregar a inicio*.

Se abre a pantalla completa como una app nativa. Cuando hay una versión nueva aparece un aviso y se aplica solo al tocar «Actualizar».

## 🧰 Tecnologías

- **Frontend:** [React 19](https://react.dev), [TypeScript](https://www.typescriptlang.org) y [Vite](https://vite.dev), con CSS Modules y un sistema de diseño propio en claro y oscuro.
- **PWA:** [vite-plugin-pwa](https://vite-pwa-org.netlify.app) / Workbox, con caché completa para uso offline y actualizaciones a pedido.
- **Backend:** [Supabase](https://supabase.com): Auth (correo y Google), PostgreSQL con RLS, Realtime y Storage para fotos.
- **Arrastrar y ordenar:** [dnd-kit](https://dndkit.com).
- **Calidad:** [Vitest](https://vitest.dev) (incluye pruebas de migraciones sobre PostgreSQL embebido con PGlite), [Playwright](https://playwright.dev) y [oxlint](https://oxc.rs).
- **Despliegue:** GitHub Actions → GitHub Pages.

## 🚀 Ejecutar tu propia instancia

### Requisitos

- [Node.js](https://nodejs.org) 22 (la versión que usa el workflow de despliegue).
- Un proyecto de [Supabase](https://supabase.com) (el plan gratuito alcanza) y la [CLI de Supabase](https://supabase.com/docs/guides/cli).

### 1. Clonar e instalar

```bash
git clone https://github.com/AlexPerez7/ListiApp.git
cd ListiApp
npm install
```

### 2. Configurar Supabase

Copia `.env.example` a `.env` y completa los datos de tu proyecto (*Project Settings → API*):

```bash
VITE_SUPABASE_URL=https://<tu-proyecto>.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_...
```

> [!WARNING]
> Usa solo la clave **publishable** (`sb_publishable_…`) o la antigua **anon**, nunca una `secret` ni `service_role`: todo lo que empieza por `VITE_` termina en el código público. La app se niega a compilar con una clave administrativa.

Crea el esquema de base de datos aplicando las migraciones de `supabase/migrations/`:

```bash
supabase link --project-ref <ref-del-proyecto>
supabase db push
```

### 3. Levantar en local

```bash
npm run dev
```

| Comando           | Qué hace                                        |
| ----------------- | ----------------------------------------------- |
| `npm run dev`     | Servidor de desarrollo con recarga en caliente  |
| `npm run build`   | Verifica tipos y genera el build de producción  |
| `npm run preview` | Sirve el build de producción                    |
| `npm run lint`    | Analiza el código con oxlint                    |
| `npm test`        | Ejecuta las pruebas (Vitest)                    |
| `npm run test:e2e` | Pruebas en navegador (Playwright)              |

### 4. Publicar en GitHub Pages

El workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) ejecuta lint, pruebas y build en cada push a `main` y publica `dist/`. Configuración necesaria, una sola vez:

1. **Pages:** *Settings → Pages → Source:* **GitHub Actions**.
2. **Secretos:** *Settings → Secrets and variables → Actions*, crea `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
3. **Supabase:** *Authentication → URL Configuration*. Usa la URL de tu sitio (por ejemplo `https://<usuario>.github.io/ListiApp/`) como *Site URL* y agrégala en *Redirect URLs*.

La ruta base la define la variable `BASE_PATH` del workflow (`/ListiApp/`); con un dominio propio se cambia a `/`.

> [!IMPORTANT]
> Algunas versiones requieren aplicar una migración antes de publicar el frontend. Revisa el [CHANGELOG](CHANGELOG.md) al actualizar.

## 🏗️ Cómo funciona

ListiApp es **local primero**: cada colección abre al instante desde la copia guardada en el dispositivo, luego se actualiza desde Supabase y escucha cambios en tiempo real. Cada edición se aplica de inmediato en pantalla y entra en una **cola persistente** (`src/lib/outbox.ts`) que la envía en orden; si no hay red, espera y reintenta, y si el servidor la rechaza la guarda para que la revises en lugar de perderla.

```
src/
├── App.tsx            # Sesión y carga bajo demanda
├── Workspace.tsx      # Datos de la cuenta y navegación entre pantallas
├── components/        # Pantallas (Home, ListDetail, History, Products…) y piezas compartidas
├── hooks/             # useSyncedCollection, useRoute, useShoppingLists…
└── lib/               # Cola offline, respaldos, precios, búsqueda, catálogo
supabase/migrations/   # Esquema de base de datos
android/               # App para Android: la web a pantalla completa y el widget
```

Más detalles de arquitectura, respaldos, catálogo y mantenimiento en la **[guía técnica](docs/MAINTENANCE.md)**.

## 📚 Documentación

- [Guía técnica y de mantenimiento](docs/MAINTENANCE.md)
- [Historial de versiones y notas de despliegue](CHANGELOG.md)

## 📄 Licencia

[MIT](LICENSE).
