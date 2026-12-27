# Ciudades

## El camino corto

1. `python3 scripts/ciudad.py exportar munich > propuesta.json` para partir de un ejemplo real.
2. Cambia los datos. El formato está en `contracts/propuesta.schema.json`.
3. `validar` y, cuando no haya errores, `integrar`. La revisión sube sola.
4. `python3 scripts/verify.py` y pull request.

Una ciudad pide como mínimo dos lugares, dos relatos por lugar, un relato general con `placeIds` vacío y un paseo. Las que hay tienen ocho lugares, unos 25 relatos y tres paseos.

## Lo que más se equivoca

- **Posición.** Es la de la plaza o el monumento, no la de la puerta. En `position` va la fuente, su licencia y qué marca el punto. No uses coordenadas de Google: su licencia no lo permite.
- **`key` y nombres.** Forman la dirección de la página. Se eligen una vez.
- **`periodOrder`.** Lista los periodos en orden. Todos los que uses tienen que estar.
- **Horarios y precios.** Cambian. Van en `access`, cortos, con su fuente. Mejor «mira el horario del día» que una hora que caducará.

## Otros idiomas

La ciudad se escribe en español y se traduce después. Ver [IDIOMAS.md](IDIOMAS.md).

## Ilustración

`art: neutral` funciona sin dibujar nada. Para una propia, añade el SVG en `apps/walk/cover.mjs` y ejecuta `python3 scripts/portadas.py`.

## Comprobar en la calle

`python3 scripts/field.py` genera una hoja para el móvil en `field/index.html`. Al terminar se descarga y se aplica con `python3 scripts/field.py hoja.json --apply`. `python3 scripts/release.py` lista lo que queda por comprobar en cada paseo. Hoy está todo pendiente, y la web lo dice.
