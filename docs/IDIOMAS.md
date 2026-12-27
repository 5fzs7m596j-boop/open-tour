# Idiomas y aportaciones

## Cómo funciona

El español es la base. Cada idioma es un archivo de datos, sin tocar código:

- `content/i18n/xx.json`: botones y avisos. El idioma aparece en la web cuando tiene al menos el 90 %.
- `content/pilots/{ciudad}/i18n/xx.json`: los textos de esa ciudad.

Lo que falta se ve en español. Una ciudad solo tiene páginas propias para buscadores en un idioma cuando está traducida entera, para no publicar páginas a medias.

Cada traducción guarda la huella del texto español del que sale. Si el español cambia, esa frase vuelve al español hasta que alguien la repase. Así nadie lee un dato viejo. `python3 scripts/idiomas.py` dice cómo va cada idioma, y con `-v` qué falta.

Los idiomas que se escriben de derecha a izquierda se detectan solos.

Las traducciones que hay las ha hecho una IA y no las ha revisado ningún nativo.

## Añadir un idioma

Desde la web, en `/traducir/`: se escribe el idioma, sea cual sea, y se traduce lo que se quiera. El borrador se queda en el navegador. Al enviarlo va al buzón o, si no hay, se descarga un archivo que se integra así:

```sh
python3 scripts/aportaciones.py integrar traduccion-segovia-pl.json
```

## Historias de la gente

Cualquiera, en cualquier idioma y sin cuenta, puede añadir una historia o una corrección. Nada se publica hasta que una persona lo acepta en `/moderar/`. Se muestra en el idioma en que se escribió.

```
persona o agente ──> buzón ──> revisión en /moderar/ ──> visible en la aplicación
                                        └──> aportaciones.py ──> repositorio ──> páginas para buscadores
```

Cada cierto tiempo, trae lo aceptado al repositorio:

```sh
OT_MODERAR=clave python3 scripts/aportaciones.py traer https://tu-dominio
python3 scripts/verify.py
```

## Al revisar

- Que sea verdad o se pueda comprobar, y que no copie a nadie.
- Sin datos de otras personas, insultos ni publicidad.
- Un texto que no entiendes no se acepta hasta que alguien lo lea.
- Si alguien pide retirar lo suyo, se retira. En `/moderar/` desaparece de la aplicación. Si ya está en el repositorio, bórralo también de `gente.json`.

El límite es de 15 envíos por conexión y día. La dirección IP no se guarda: se guarda un día una huella que no permite recuperarla sin la clave. El límite es aproximado. Si llega spam en serio, añade Turnstile de Cloudflare a `functions/api/aportar.js`.
