# Agentes

## Consultar

- **API de archivos**, sin clave: `api/v1/index.json`, `api/v1/{ciudad}.json`, `api/v1/{idioma}/{ciudad}.json` y `api/v1/openapi.json`.
- **Markdown**: cada página tiene su `index.md`. `llms-full.txt` lo reúne todo.
- **MCP por HTTP**: `https://tu-dominio/mcp`, solo en Cloudflare Pages desplegado desde el repositorio. Arrastrando un zip no se crea.

| Herramienta | Para qué |
|---|---|
| `listar_ciudades`, `ver_ciudad`, `ver_lugar`, `ver_paseo` | Leer |
| `buscar_lugares`, `cerca_de` | Encontrar por texto o por posición |
| `formato_propuesta` | Esquema y normas para proponer |

Las de lectura aceptan `idioma`. Si la ciudad no está en ese idioma, responden en español y lo indican en `language`.

## Crear

En una copia del repositorio, `.mcp.json` arranca el mismo servidor en local con tres herramientas más: `exportar_ciudad`, `validar_propuesta` e `integrar_propuesta`. Escriben en esa copia, no en la web.

```
agente ──> propuesta ──> validación ──> pull request ──> pruebas ──> persona ──> publicar
```

Quien no tenga copia puede abrir una incidencia con la plantilla «Proponer una ciudad». Rellena `repo` en `apps/walk/publico.json` para que la web y el MCP enlacen a ella. En Cloudflare, añade también la variable `OT_REPO`.

## Escribir por HTTP

Con el buzón activo hay una herramienta más, `enviar_aportacion`, y la dirección `POST /api/aportar`. Valen para historias y correcciones en cualquier idioma. Lo enviado espera a que una persona lo revise, igual que lo que llega desde la web. Un agente solo debe enviarlo si la persona a la que ayuda lo ha pedido y ha visto el texto.

Una ciudad nueva sigue yendo por pull request, con sus fuentes y sus pruebas.
