# Marca

**Idea.** La placa de calle. Dice dónde estás y calla lo demás. Nosotros contamos lo demás.
**Lema.** La letra pequeña de la ciudad.
**Símbolo.** Una puerta abierta dentro de una placa. El punto eres tú. El mismo punto marca tu posición en el mapa.

| Color | Valor | Uso |
|---|---|---|
| Esmalte | `#1D4E9E` | Placas, botones, enlaces, ruta y tu posición |
| Tinta | `#17211E` | Texto y controles activos |
| Cal | `#FFFFFF` | Fondo |
| Granito | `#E9ECEB` | Superficies y mapa |
| Granate | `#9B2C4A` | Solo leyendas |
| Verde | `#1E6B52` | Solo «para mirar» |

**Letra.** Barlow Condensed 600 en placas y títulos. Barlow 400 y 600 en el resto. Licencia OFL, incluida en `vendor/fonts`.

## Reglas

- La placa es solo para nombres de sitios: ciudades y paradas. Nunca para botones, avisos o adornos.
- Una leyenda va siempre en granate y con la palabra. El color no basta por sí solo.
- El color vivo lo ponen las ilustraciones. La interfaz se queda en esmalte, tinta y cal.
- Nada de mayúsculas espaciadas, degradados ni sombras decorativas.

## Voz

Como quien enseña su ciudad a un amigo. Primero dónde mirar, después por qué. «Mira la boca del caballo. Está cerrada, y hay un motivo.»
Si algo es leyenda, se dice. Si no se sabe, también.

## Dónde se cambia

| Qué | Dónde |
|---|---|
| Nombre y lema | `apps/site/marca.json` y después `python3 scripts/portadas.py` |
| Símbolo | `apps/site/simbolo.svg`, y la copia de la cabecera en `apps/walk/shell.html` |
| Estilos | `apps/walk/marca.css` y la constante `CSS` de `scripts/pages.py` |
