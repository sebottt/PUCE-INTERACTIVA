# Modelado 3D — guía corta

Chat de **Modelado**: solo `.blend` / `.glb` y `modelo3d/herramientas/`. Nada de `frontend/`, `backend/` ni git. Al terminar, resumir para el chat de Programación: nombres nuevos, nombres cambiados, materiales nuevos.

## Reglas
- **No renombrar** sin dar la lista viejo → nuevo. El código depende de estos prefijos: `EDIF_ QUIOSCO_ PORTICO_ PORCHE_ ESCALERA_ CAFETERIA_ COWORKING CHOZAS CORREDOR_ GARITA`.
- **No tocar** `Arbol_001` ni `Arbol_002`: son las plantillas del bosque.
- **Peso:** el campus tiene unos 63 500 triángulos y 3,1 MB, y tiene que andar en celulares de gama media. Cada zona nueva suma como mucho unos 1 500 triángulos.
  - Sin UV ni texturas.
  - Letras planas (extrusión 0, `resolution_u = 1`).
  - Hojas como quads planos.
- **Colores:** solo la paleta PUCE (abajo).
- **Antes de cambiar algo grande:** proponer y esperar el sí del usuario.

## Archivos
| Qué | Dónde |
|---|---|
| Fuente del campus | `modelo3d/PUCESD_mapa3d.blend` |
| Campus exportado | `modelo3d/PUCESD_mapa3d.glb` y `frontend/public/modelos/PUCESD_mapa3d.glb` (siempre idénticos) |
| Personaje | `modelo3d/PUCESD_personaje.blend/.glb` y `frontend/public/modelos/PUCESD_personaje.glb` |
| Planos | `C:\Users\Sebastian\Downloads\Plan de Autoprotección 2026 (1).pdf`: pág. 32 campus, pág. 48 general 1:400, págs. 33–62 plantas |
| Fotos | Las pasa el usuario en el chat; mandan sobre el plano en lo visual |

## Cómo trabajar (headless; el addon MCP de Blender no conecta)
```bash
B="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"
PY="/c/Program Files/Blender Foundation/Blender 5.3/5.3/python/bin/python.exe"   # no hay Python del sistema
```
0. **Si el usuario tiene el `.blend` abierto en Blender**, al guardar pisa los cambios hechos por script. Después de aplicar, avisarle que haga File → Revert sin guardar, y comprobar que los objetos nuevos siguen en el `.blend`.
1. **Respaldo:** copiar el `.blend` al scratchpad antes de escribir encima.
2. **Script nuevo** en `herramientas/` (ejemplos en `historial/`). Plantilla:
   ```python
   import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
   from utilidades import *
   m = Malla(["M_Alero", "M_Acero"]); m.caja(x0, x1, y0, y1, z0, z1, "M_Alero")
   nuevo_objeto("Nombre_Claro", m.malla("Nombre_Claro"), "Equipamiento")
   exportar()   # guarda el .blend y los dos .glb, e imprime los triángulos
   ```
   Para probar sin pisar nada: `exportar(ruta_blend_tmp, [ruta_glb_tmp])`.
3. **Correrlo:** `"$B" -b ../PUCESD_mapa3d.blend --python mi_script.py 2>&1 | grep "TRIANG\|Error\|Traceback\|LISTO"`. Filtrar la salida, porque es muy larga.
4. **Mirar** con renders chicos, no con el `.blend`:
   - `vistas.py -- <lente> <ancho> <alto> <out.png> cx cy cz tx ty tz [<out2.png> ...]`: perspectiva Workbench desde un punto de cámara hacia un objetivo. Para comparar con una foto se pone la cámara a 1,5 m, lente 15–30.
   - `vista_cenital.py -- <out.png> xmin xmax ymin ymax <res>`: vista desde arriba con los nombres de los objetos.
   - Para varias vistas, unirlas en una sola imagen con PyMuPDF y leer solo esa.
5. **Comprobar:** los dos `.glb` iguales (`md5sum`), los nombres viejos presentes y el total de triángulos.

**PDF de planos:** PyMuPDF se instala con `"$PY" -m pip install --target <dir> pymupdf` y se carga con `sys.path.insert(0, dir)`. Herramientas:
- `recortar_plano.py <pylib> <pdf> <pág> x0 y0 x1 y1 <dpi> <out.png>` (coordenadas en pt);
- `superponer_plano.py`: dibuja contornos del modelo sobre la pág. 32. Usa la salida de `contornos.py`.

**Buscar algo en el plano:** usar `page.get_text("words")`, que es más barato que mirar imágenes.

## Coordenadas
- Blender: Z arriba, X este, Y norte, en metros. El glTF sale con Y arriba.
- Pág. 32 → modelo: `X = (x_pt − 556.5) / 1.47`, `Y = −(y_pt − 337.5) / 1.47`.
- La pág. 48 está girada unos 4° y no tiene una transformación fija; se ubica comparando bordillos.
- **Escala sin verificar:**
  - Las escalas impresas del PDF están mal. La pág. 32 dice 1:100 pero está cerca de 1:1930; la pág. 48 dice 1:400, y sus cotas (p. ej. «10.06» de ancho de un lote donde cabe una cancha de básquet) no son metros reales.
  - El factor 1,47 pt/m no tiene origen documentado. Con él, la cancha múltiple del plano mide 12,7 × 25 m; si es reglamentaria (15 × 28), el modelo está entre un 10 y un 15 % chico en planta.
  - Los niveles escritos («N+3.76», págs. 47 y 62) sí son reales: pisos de unos 3,8–4,2 m.
  - Para confirmarlo hace falta una medida real (Google Maps o cinta).

**Puntos de referencia del modelo**

| Lugar | Posición |
|---|---|
| Pórtico de ingreso | x −277.5..−275.4, y 31..41 |
| Calle norte | y ≈ 38–41 |
| Ignacio de Loyola (ala este del EDIF_02) | x −257,4..−233, y 12..34; fachada este frente a la vía |
| Esquina «PUCE» (bloque en L) | (−214, 28) |
| EDIF_05 (Centro Médico / Biblioteca) | x ≈ −210..−190 |
| Aula Magna | ≈ (−172, 15) |

**Bordillos:** `Bordillos_Senderos` está hecho de piezas sueltas. `componentes()` las devuelve filtradas por su caja, y sirve para ubicar bloques y aceras exactas o para pintarlas con `copiar_pintado()`.

## Vía interna (`via_interna.py`)
- **Corredor:** vereda oeste x −229,8..−227,2 · bordillo · calzada x −227..−221 (6 m) · bordillo amarillo · vereda este x −220,8..−219,1 · canal de hormigón · talud desde x −218,3.
- **Rectas:** calzada y veredas van rectas de y −77,5 a 38,5. No reintroducir los bordillos trazados del plano, que eran torcidos.
- **Calzada libre:** no lleva árboles ni maceteros.
- **Bancas:** las bancas curvas de listones (`Bancas_Curvas`, generadas por `bancas.py`) van sobre las veredas: 3 al oeste y 2 al este, ubicadas según los símbolos «S» de la pág. 32. Otras 5 están en la plaza de las Chozas.

## Bajada al parqueadero San José (`bajada_parqueo.py`, ya aplicado)
- **Bajada (foto 38):** el callejón al sur del Loyola (y −3,7..4,5) baja desde la vía interna (0 en x −231).
  - Está a −0,15 junto al aula (x −247).
  - Su punto más bajo es −0,8 frente al parqueadero (x −263).
  - Sube a −0,55 frente a la garita (x −271) y a −0,42 en el portón (x −280,5). Es `zb(x)`.
- **Parqueadero San José:** es una plataforma a −0,1 (`Z_PARQ`), unos 45 cm sobre el carril de la garita. Ocupa x −268,5..−247,3, y −29,6..−4,5.
  - **Entrada de autos (foto 40):** una rampa (`r_ingreso`, x −271,2..−265,7, y −9,1..−4,5) sale del carril de entrada de la garita y sube al este hasta la plataforma, donde está la flecha de entrada.
  - **Frente (y −4,5, x −271,2..−247,3):** un muro amarillo junto a la calle. Es bajo en la garita y crece con la rampa. Junto al aula queda casi al ras, y detrás una rampa corta (`h_rampa`) sube a la plataforma.
  - **Lado de la calle trasera:** un muro amarillo bajo en y −9,1 separa la rampa del talud.
  - Al oeste, un talud de tierra con árboles (x −270,5..−268,5) baja a la calle trasera.
  - No lleva conos ni los bordillos viejos del plano.
- **Calle trasera:** corre junto a la reja (x −276,5..−270,5) hacia el sur, hasta y −36. Arranca al nivel de la garita, baja a −1 m entre y −16 y −22 (`zl`, `z_trasera`) y sube a −0,7 (`Z_OESTE`), donde entra al ripio del parqueadero oeste.
  - Es de adoquín hasta y −16 y de lastre después.
  - El seto va junto a la reja (`Seto_Calle_Trasera`).
- **Normales:** `Malla.malla()` recalcula solo las caras unidas. Las caras sueltas de `cara()` quedan como se orientaron.
- **Altura del suelo:** está en `utilidades.py`. `zb(x)` da la de la calle, `z_trasera(x, y)` la de la calle trasera y `suelo(x, y)` la de toda la zona. Todo lo que se ponga ahí va a `suelo(x, y)`.
- **Suelo cortado:** se cortaron `Plaza_Academica`, `Terreno_Relieve`, `Fondo` y `Acera_Exterior_Oeste`.
- **Scripts, en orden:**
  1. `bajada_parqueo.py`: calzada, muros, jardinera elevada, canal y plaza de baldosa.
  2. `garita_parqueo.py`: la garita, las plumas y el portón abierto; en el parqueadero, los puestos amarillos junto al aula, la línea de pare, los árboles, los autos y el seto.
  3. `entrada_loyola_sur.py`: la puerta de vidrio con alero, las gradas, el macetero y los aleros de madera del ala de dos plantas.
  4. `aulas_madera.py`: el exterior de las aulas de madera (ver abajo).
  5. `techo_aulas.py`: las aulas de madera en sí (paredes, ventanas y techos).
  6. `parqueo_oeste.py`: el parqueadero oeste de ripio (ver abajo).
- **Rehacer:** ningún script se puede correr dos veces. Para rehacer, se parte del `.blend` anterior a la bajada y se corren los seis en orden.
- **Garita:** caseta de 1,5 × 1,4 m (`GARITA_PARQUEADERO`, con origen en su base) sobre la isla x −277,2..−274,4 y −5,1..−2,8. La entrada es el carril sur y la salida el norte.

## Aulas de madera (`aulas_madera.py` + `techo_aulas.py`, ya aplicado; fotos 41-50)
- **Edificios:** `EDIF_16` (norte) y `EDIF_08` (sur), al este del parqueadero San José. En el plano (pág. 32) figuran como «AULAS DE MADERA», con «PASILLO» al oeste y «RAMPA» al sur.
- **`Acera_Aulas_Madera`:**
  - El pasillo oeste, de baldosa clara a +0,45 m, 55 cm sobre el parqueadero, con un murete gris (x −247,05..fachada, y −5,7..−36,8). Termina en una rampa que baja hasta el ripio (y −45, a −0,68), del murete a la pared del aula y con baranda a los dos lados.
  - El piso del pasillo techado entre las aulas (x −244,3..−237,2, y −24,3..−20,1), que baja en pendiente de 0,45 a 0,05 hacia la vía.
  - El camino de baldosa roja hasta la vía (y −24..−20,4).
- **`Aulas_Madera_Corredores`:**
  - Techo de una agua sobre el pasillo oeste, de teja (`M_Teja`) con cielo de madera. Va de 3,25 m en la pared a 2,8 m, bajo el alero del aula.
  - Techo a dos aguas entre las aulas (3,05..3,8 m).
  - Pilares de madera oscura sobre bases grises.
  - Baranda de balaustres planos hacia el parqueadero.
  - 4 macetas con palmas junto al muro del parqueadero.
- **Se borraron** los bordillos viejos que quedaban debajo del pasillo oeste.
- **Las aulas (`techo_aulas.py`):**
  - **Paredes:** son de una planta. Se bajaron a 3,65 m y se pintaron de `M_MaderaOscura`.
  - **Ventanas:** `EDIF_xx_ventanas_1` pasó de franja a ventanas sueltas, con marco y repisa.
  - **Techos:** `EDIF_16_techo` y `EDIF_08_techo`, hijos de su edificio. Son de teja, con alero de 0,4 m a 3,55 m, cumbrera a 5,25 m y caballetes en limas y cumbrera.
    - EDIF_08 es a cuatro aguas.
    - EDIF_16 tiene al norte un tejado a dos aguas con frontones de celosía al oeste y al este (foto 50); al sur es a cuatro aguas.

## Parqueadero oeste de ripio (`parqueo_oeste.py`, ya aplicado; fotos 51-53)
- **Nivel:** está hundido a `Z_OESTE` = −0,7. Se recortaron `Plaza_Academica`, `Terreno_Relieve` y `Fondo` dentro del lote y del talud norte.
- **Planta:**
  - Oeste: la reja (x ≈ −276..−275).
  - Norte: y −31,6, con un talud de césped hasta el muro del San José en y −29,85.
  - Este: el aula sur y x ≈ −238, junto a los bordillos de la vereda de la vía.
  - Sur: la línea irregular de la U.E. San José (y −57..−72).
- **`Parqueadero_Oeste`** conserva el nombre. Ahora es el polígono del ripio (`M_Acero`) y ya no se monta sobre `Verde_Academico_01`.
- **Hijo `Parqueadero_Oeste_islas`:** dos filas de islas de tierra con bordillos amarillos, en y −41,1 y −58,5 (las líneas dobles del plano). Encima van los árboles `Arbol_Parqueo_Oeste_1..9`, que son instancias de `Arbol_001`.
- **`Muro_Parqueo_Oeste`:**
  - Norte: muro bajo.
  - Oeste: muro de bloque hasta z 1,6, con la parte baja `M_Calle` y marcas amarillas.
  - Sur y este: muro gris (`M_Alero`) de 1,6 m sobre el ripio, que llega a z 0,9 (fotos 56-57).
  - Zócalo del aula sur.
- **Otros objetos:** `Verde_Talud_Parqueo_Oeste` (talud norte y franja de césped sobre el muro sur), `Autos_Parqueo_Oeste` (15), `Motos_Parqueo_Oeste` (4, junto al muro norte), `Senales_Parqueo_Oeste` (3 letreros «E») y `Caseta_Parqueo_Oeste` (esquina suroeste).
- **Renders:** con sombras de Workbench el ripio sale casi negro, porque esas sombras fallan con las mallas abiertas agujereadas. Para mirar esta zona, renderizar sin sombras.

## Relieve (ya aplicado: el .blend guarda la altura aplicada)
- **Plano:** la vía interna (x < −218,3), todo lo que está al oeste y la calle norte.
- **Bloque académico** (al este de la vía): sube 1,5 m (`H_TOTAL`; el script es incremental: subir `H_TOTAL` y volver a correrlo suma solo la diferencia).
  - Sobre la vía, por un talud de 6 m con césped y rampas de baldosa.
  - Hacia la calle norte baja en los últimos 7 m (y > 33).
  - Hacia el parqueadero baja entre x −104 y −92.
  - Al sur termina en `Muro_Contencion_Sur`.
- **Objetos nuevos en esa zona:** se apoyan en z = `h(x, y)`. Para eso, importar `h` desde `relieve_academico.py` copiando la función, porque ese script no se puede importar: aplica el relieve.

## Qué usa el frontend del modelo (solo leer, no editar)
- **`materiales.ts` (`MATERIALES_CAMPUS`):** recolorea por nombre de material. Un material que no figura ahí conserva el color del `.glb`.
- **`ModeloCampus.tsx` (`SOLO_RECIBEN_SOMBRA`):** trata como suelo, que no proyecta sombra, a todo lo que empieza con `Fondo Lote_Campus Terreno_Relieve Verde_ Plaza_ Calle_ Via_ Parqueadero_ Estacionamiento_ Acera_ Cancha_ Camino_ Bordillos_`. Las superficies caminables nuevas llevan uno de esos prefijos.
- **`crecimiento.ts`:** anima la entrada de los objetos de primer nivel con los prefijos protegidos. Los hijos crecen con su padre, así que el detalle de un edificio va como hijo (`EDIF_02_detalles`).
- **`oclusion.ts`:** oculta lo que tapa la vista si empieza con `EDIF_ QUIOSCO_ ESCALERA_ PORCHE_`.
- **`seleccion.ts` / `lugares.ts`:** buscan nombres exactos (`Parqueadero_Oeste`, `Cancha_Futbol`…) subiendo por los padres.

## Paleta y materiales
**Paleta:** `tinte(hex, f)` mezcla con blanco y `sombra(hex, f)` mezcla con negro.

| Nombre | Color | Nombre | Color | Nombre | Color |
|---|---|---|---|---|---|
| azul | #164284 | cian | #00a0dd | gris | #575756 |
| azulTexto | #0073a8 | azulOscuro | #0b4478 | verde | #00853c |
| turquesa | #009d88 | naranja | #e2630f | ambar | #eaa100 |
| rojizo | #db4f14 | magenta | #a32165 | | |

**Materiales creados por Modelado** (reusar antes de crear otros):

| Material | Color | Fórmula |
|---|---|---|
| `M_Terracota` | #ed9e6a | tinte(naranja, .62) |
| `M_BordilloAmarillo` | #eeb433 | tinte(ambar, .8) |
| `M_MetalOscuro` | #30302f | sombra(gris, .55) |
| `M_Acero` | #c4c4c4 | tinte(gris, .35) |
| `M_Alero` | #a3a3a2 | tinte(gris, .55) |
| `M_Letras` | #575756 | gris |
| `M_GrisPUCE` | #575756 | gris (portada Loyola) |
| `M_FranjaVerde` | #007666 | sombra(turquesa, .75) |
| `M_Teja` | #99370e | sombra(rojizo, .7) (techos de las aulas de madera) |
| `M_MaderaOscura` | #662c07 | sombra(naranja, .45) (paredes, pilares y barandas de las aulas de madera) |
| `M_Asfalto` | #6a6a69 | tinte(gris, .1) (parqueadero San José) |

También existen `M_AreaVerde`, `M_Bordillo` y `M_Arbol`.

**Exportación:** la hace `exportar()`: GLB, Y arriba, sin UV, normales y extras activados, sin cámaras, luces ni animaciones, sin Draco.

## Personaje (`PERSONAJE`)
- **Generador:** `herramientas/personaje.py`, que reconstruye todo el personaje.
- **Estilo:** maniquí low-poly facetado, chica sin cara, piel blanca, en una A-pose. Mide 1,75–1,8 m y tiene los pies en z = 0.
- **Mallas:** `Personaje_Cuerpo`, `Personaje_Pelo` y `Personaje_Ropa`.
- **Huesos:** Root, Hips, Spine, Chest, Neck, Head, y Shoulder/UpperArm/LowerArm/Hand/UpperLeg/LowerLeg/Foot con sufijo `_L`/`_R`.
- **Cámara:** el empty `CAMARA_1P` está en la cabeza.
- **Acciones en el sitio, en bucle, a 30 fps:**
  - `Reposo`: 2 s;
  - `Caminar`: 0,93 s, para unos 1,6 m/s;
  - `Correr`: 0,6 s, para unos 3,5 m/s.
- **A futuro:** un traje de oso o la mascota se haría como otra malla con el mismo esqueleto.
- **Exportación:** con `export_animation_mode="ACTIONS"`.

## Pendiente (preguntar antes de hacer)
- **Plano general:**
  - El grupo deportivo está corrido unos 2 m al sureste.
- **Modo a pie:**
  - Empties `ENTRADA_<EDIF>_<n>` con el extra `edificio`.
  - Extras `caminable`/`suelo` en las superficies caminables.
  - Ventanas sueltas en el resto de edificios.
- **Mallas pesadas para simplificar:**
  - `Bordillos_Senderos`: 13,6 k triángulos;
  - `Terreno_Relieve`: 13,4 k;
  - `Cancha_Lineas`: 7,9 k.
- **Dudas abiertas sobre la pág. 48:**
  - ¿Hay un techo sobre el Atrio?
  - ¿Qué es la U al este del EDIF_10?
  - ¿El panel izquierdo es de este campus?
- **Supuestos a confirmar en el ingreso:** las alturas del EDIF_02 (7 m y 3,9 m) y el corte en x −257,4.
