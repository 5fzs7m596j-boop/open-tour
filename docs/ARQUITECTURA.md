# Arquitectura

Es una web estática, sin cuentas. Lo único que guarda datos es el buzón de aportaciones, que es opcional y vive en un espacio KV de Cloudflare.

```
content/pilots ──> scripts/build.py ──> publico/
                                         index.html      la aplicación y el índice de ciudades
                                         ciudades/       textos de cada ciudad, con huella en el nombre
                                         en/, fr/...     lo mismo en cada idioma
                                         madrid/...      páginas para buscadores, en HTML y Markdown
                                         api/v1/         JSON y OpenAPI
                                         llms.txt, sitemap.xml, robots.txt
functions/mcp.js  ──> /mcp en Cloudflare Pages, lee api/v1
functions/api/    ──> buzón de aportaciones y revisión
```

| Carpeta | Qué hay |
|---|---|
| `packages/core` | Lógica pura: catálogo, visitas, geometría de rutas |
| `packages/maps` | Mapa con Leaflet |
| `packages/agent` | Servidor MCP y buzón |
| `apps/walk` | Aplicación |
| `contracts` | Esquemas. Mandan sobre la documentación |
| `fixtures` | Ciudades ficticias para las pruebas |

`scripts/build.py` sin `--public` crea en `demo/` el laboratorio, con cuentas simuladas. No se publica.

## Decisiones

- **Un archivo por ciudad.** La portada lleva solo el índice. Con 200 ciudades pesa menos de 0,5 MB sin comprimir y compila en segundos (`tests/escala.py`).
- **Integridad.** El índice guarda la huella de cada archivo y el navegador la comprueba.
- **Sin dependencias en el navegador** salvo Leaflet, que va dentro. La política de seguridad autoriza cada script por su huella.
- **La ubicación no sale del móvil** hasta que la persona pide una ruta y lo acepta.
- **Las direcciones no se pierden.** `content/urls.json` las recuerda y la compilación falla si una desaparece.

## Qué cambiar al crecer

| Cuando | Qué |
|---|---|
| Haya tráfico constante o ingresos | Las calles y las rutas vienen de servidores comunitarios de OpenStreetMap, con límites y sin garantía. Contrata un proveedor o aloja los tuyos. Se cambian en `packages/maps/geo.mjs`, `apps/walk/nav.mjs` y la política de `apps/walk/shell.html` |
| Haya más de unas 30 ilustraciones | Sácalas de `cover.mjs` a archivos sueltos |
| Haya más de unas 500 ciudades | Divide el índice por país y el sitemap a partir de 50.000 direcciones |
| Lleguen cientos de aportaciones al mes | El buzón guarda las publicadas de cada ciudad en un solo registro. Pásalas a una base de datos y reparte la revisión |
| Se quieran cuentas o guardar datos | Es otro proyecto: servidor, seguridad y protección de datos |
