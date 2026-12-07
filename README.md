# IApedia

Wiki retro de skills IA y repositorios: catálogo público de solo lectura y panel de administración para crear, editar y publicar entradas con galería de imágenes/videos.

## Stack

- Next.js 16 (App Router, Cache Components) + React 19 + TypeScript
- Tailwind CSS v4
- Prisma 6 + PostgreSQL
- Cloudinary (subida directa firmada desde el navegador)
- Auth admin con cookie httpOnly firmada (HMAC-SHA256) y `proxy.ts`

## Puesta en marcha

1. Copia las variables de entorno:

   ```bash
   cp .env.example .env.local
   ```

2. Rellena `ADMIN_PASSWORD`, `AUTH_SECRET` y las credenciales de Cloudinary.

3. Base de datos:

   - **Con Postgres propio / Render:** pon la cadena en `DATABASE_URL`.
   - **En local con Prisma Postgres embebido:**

     ```bash
     npx prisma dev --name iapedia --detach
     ```

     Usa la URL que imprime y añade `&pgbouncer=true` si aparece el error
     `prepared statement already exists`.

4. Aplica el esquema y carga datos de ejemplo:

   ```bash
   npm run db:migrate
   npm run db:seed
   ```

5. Arranca el servidor:

   ```bash
   npm run dev
   ```

## Rutas

- `/` — catálogo público (solo skills publicadas)
- `/skill/[slug]` — ficha con galería, secciones, Snyk y análisis del repo
- `/admin/login` — acceso con `ADMIN_PASSWORD`
- `/admin` — panel (skills, categorías, tags, plantillas)
- `POST /api/auth/login` · `POST /api/auth/logout` · `GET /api/auth/me`
- `/api/admin/*` — CRUD protegido por sesión
- `/api/admin/uploads/sign` — firma de subida a Cloudinary
- `/api/repo-analysis?url=...` — GitHub + OpenSSF Scorecard

## Notas

- Las imágenes admiten hasta 10 MB y los videos hasta 100 MB (límites de Cloudinary free).
- `GITHUB_TOKEN` es opcional: sube el límite del análisis de repos de 60 a 5000 req/h.
- El análisis de repos es heurístico y no garantiza ausencia de malware.

## Despliegue en producción

Arquitectura recomendada: **Vercel (frontend + API) + Postgres gestionado + Cloudinary**.
No hace falta un backend aparte: las rutas de `app/api` se ejecutan como funciones
serverless en Vercel.

Producción actual: <https://iapedia.vercel.app> (Vercel + Neon + Cloudinary). Vercel
fuerza HTTPS con un `308` desde `http://` y envía HSTS con `includeSubDomains; preload`.
Las skills en borrador y las URLs inexistentes devuelven un `404` real (el proxy
comprueba la publicación antes de renderizar).

1. **Git y GitHub**: `git init`, primer commit y sube el repo. `.env.local` está ignorado.
2. **Postgres** (obligatorio). Opciones:
   - **Neon** (recomendado para Vercel): usa la URL *pooled* en `DATABASE_URL` y la URL
     directa solo para migrar.
   - **Render Postgres**: el plan free caduca a los 30 días y no tiene backups; para
     producción usa el plan de pago.
   - **Supabase** o cualquier Postgres gestionado también sirve.
3. **Migraciones** (con la URL directa, no la pooled):
   ```bash
   DATABASE_URL="postgresql://...DIRECTA..." npm run db:deploy
   ```
   El seed es opcional: carga los datos de ejemplo con `npm run db:seed` en local o
   `npm run db:seed:prod` contra la base de `.env.production.local`.
4. **Vercel**: importa el repo. `postinstall` ejecuta `prisma generate` y el build es
   `next build`. Configura las variables de entorno para Production y Preview:
   `DATABASE_URL`, `ADMIN_PASSWORD`, `AUTH_SECRET`, `CLOUDINARY_CLOUD_NAME`,
   `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_FOLDER`,
   `NEXT_PUBLIC_APP_URL` y, opcionalmente, `GITHUB_TOKEN`, `MAX_IMAGE_MB`, `MAX_VIDEO_MB`.
5. **Cloudinary**: mantén el mismo cloud o crea uno de producción. Las subidas son
   firmadas desde el navegador, así que no pasan por Vercel ni consumen su límite de body.
6. **Verificación**: login, crear/editar/publicar/eliminar una skill, subir imagen y video,
   abrir Snyk y el análisis de repo, y comprobar que un borrador devuelve 404 en público.

> No uses la URL con `pgbouncer=true` para `prisma migrate deploy`; resérvala para la app
> cuando el proveedor use un pooler (Neon, Render, Supabase).

## Copias de seguridad

Los datos viven en dos sitios: **Postgres** (texto y metadatos) y **Cloudinary** (archivos).
Un backup completo necesita ambos. La app ya incluye exportación desde el panel y desde
la terminal.

### Desde el panel

En **Admin → Backup** (`/admin/backup`) puedes:

- **Descargar backup JSON**: todas las tablas (categorías, subcategorías, skills publicadas
  y borradores, tags, relaciones, media, secciones y plantillas) en un único archivo.
- **Descargar manifiesto de media (CSV)**: lista de archivos con su URL original y un enlace
  `fl_attachment` para forzar la descarga desde Cloudinary.
- Descargar cada archivo de la galería con el botón de la tabla.

La descarga del panel se envía en streaming para no chocar con el límite de 4,5 MB de las
funciones de Vercel. Para catálogos muy grandes, usa `npm run backup` en local.

### Desde la terminal

```bash
# JSON + manifiesto CSV en ./backups/<fecha>/
npm run backup

# además descarga las imágenes y videos originales de Cloudinary
npm run backup:media

# restaurar sobre una base vacía
npm run restore -- backups/iapedia-<fecha>/iapedia-backup-<fecha>.json

# reemplazar todo el contenido (destructivo, exige --yes)
npm run restore -- backups/iapedia-<fecha>/iapedia-backup-<fecha>.json --wipe --yes
```

Los scripts leen `DATABASE_URL` de `.env.local` (o del entorno) y guardan todo en
`./backups`, ignorado por Git. Tras restaurar, las URLs de Cloudinary se conservan: si
usas el mismo cloud y carpeta, las imágenes y videos siguen funcionando; si cambias de
cloud, hay que reescribir las URLs.

### Copias adicionales

- **Postgres**: `pg_dump "$DATABASE_URL" -Fc -f iapedia-$(date +%F).dump` y comprueba el
  archivo con `pg_restore --list`. En Render de pago también hay *logical backups* (7 días);
  el plan free no tiene backups.
- **Media**: en Cloudinary Console → Media Library → carpeta `iapedia` → Download
  (ZIP de hasta 1000 archivos / 100 MB). Para volúmenes mayores usa `cld sync` o
  `npm run backup:media`.
- **Código**: el repositorio de Git es el backup del código; no guardes secretos en él.
- Guarda las copias fuera del portátil (otro disco, S3, Google Drive…) y prueba una
  restauración de vez en cuando. Los backups de la base y de Cloudinary están enlazados
  por las URLs, así que guárdalos juntos.

