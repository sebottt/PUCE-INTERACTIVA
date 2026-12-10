"""Exterior de las dos aulas de madera (EDIF_16 al norte, EDIF_08 al sur) junto al parqueadero San José.

Plano pág. 32: «AULAS DE MADERA» con «PASILLO» al oeste y «RAMPA» al sur; fotos 41-47.
- Pasillo oeste techado (x −247,05..fachada): piso de baldosa clara 55 cm sobre el parqueadero (foto 50,
  murete gris), techo de una agua con teja roja y cielo de madera, metido bajo el alero del aula; pilares
  de madera oscura sobre bases grises y baranda de balaustres hacia el parqueadero. Al sur, una rampa.
- Pasillo techado a dos aguas entre las dos aulas, con pilares; su piso baja en pendiente hacia la vía y
  sigue como camino de baldosa roja entre el césped.
- Macetas blancas con palmas junto al muro del parqueadero.
Uso: blender -b PUCESD_mapa3d.blend --python aulas_madera.py -- [salida.blend salida.glb]
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from utilidades import *

if OBJ.get("Aulas_Madera_Corredores"):
    print("Las aulas de madera ya están detalladas; usar el respaldo para rehacerlas."); sys.exit(0)
material("M_Teja", "#99370e")                     # sombra(rojizo, 0.7): teja de las aulas de madera
material("M_MaderaOscura", "#662c07")             # sombra(naranja, 0.45): paredes, pilares y barandas de madera

def cara(m, pts, mat, quiero=(0, 0, 1)):
    p = [Vector(q) for q in pts]
    n = sum(((p[i] - p[0]).cross(p[i + 1] - p[0]) for i in range(1, len(p) - 1)), Vector())
    m.cara(pts if n.dot(Vector(quiero)) >= 0 else pts[::-1], m.mi(mat))

Z_P = 0.45                                         # piso de los pasillos: 55 cm sobre el parqueadero
X_EXT = -247.05                                    # borde hacia el parqueadero (pegado a su muro)
X_POST = -246.85                                   # línea de pilares y baranda
Y_RAMPA, Y_FIN = -36.8, -45.0                      # la rampa baja al sur hasta el ripio del parqueadero oeste
Z_FONDO = Z_OESTE - 0.05                           # los costados de pisos y rampa bajan hasta el ripio
PAS = (-244.3, -237.2, -24.3, -20.1)               # pasillo techado entre las aulas

def z_pas(x):
    """Piso del pasillo entre las aulas: baja en pendiente hacia la vía."""
    return Z_P + (0.05 - Z_P) * min(1.0, max(0.0, (x - PAS[0] - 0.5) / (PAS[1] - PAS[0] - 0.5)))

def z_piso(y):
    """Altura del pasillo oeste: plano y luego la rampa hacia el sur."""
    return Z_P if y >= Y_RAMPA else Z_P + (Z_OESTE + 0.02 - Z_P) * (Y_RAMPA - y) / (Y_RAMPA - Y_FIN)

# ---------------------------------------------------------------- 1. pisos (caminables)
piso = Malla(["M_Acera", "M_Alero", "M_Terracota"])
def losa(poli, z0, z1, tapa, lado):
    if area(poli) < 0:
        poli = poli[::-1]
    cara(piso, [(x, y, z1) for x, y in poli], tapa)
    for (xa, ya), (xb, yb) in zip(poli, poli[1:] + poli[:1]):
        cara(piso, [(xa, ya, z0), (xb, yb, z0), (xb, yb, z1), (xa, ya, z1)], lado, (yb - ya, xa - xb, 0))

# borde de adentro: 30 cm dentro de cada aula; entre las aulas queda libre (lo cubre el pasillo techado)
losa([(X_EXT, -5.7), (-245.10, -5.7), (-244.48, -17.57), (-243.96, -27.48), (-243.55, Y_RAMPA), (X_EXT, Y_RAMPA)],
     Z_FONDO, Z_P, "M_Acera", "M_Alero")
xs = [PAS[0], PAS[0] + 0.5] + [PAS[0] + 0.5 + k * (PAS[1] - PAS[0] - 0.5) / 4 for k in range(1, 5)]
for xa, xb in zip(xs, xs[1:]):                     # pasillo entre aulas en pendiente
    cara(piso, [(xa, PAS[2], z_pas(xa)), (xb, PAS[2], z_pas(xb)), (xb, PAS[3], z_pas(xb)), (xa, PAS[3], z_pas(xa))], "M_Acera")
    for y, s in ((PAS[2], -1), (PAS[3], 1)):
        cara(piso, [(xa, y, -0.05), (xb, y, -0.05), (xb, y, z_pas(xb)), (xa, y, z_pas(xa))], "M_Alero", (0, s, 0))
XR = -243.8                                        # rampa: del murete a la pared del aula
ys = [Y_RAMPA - k * (Y_RAMPA - Y_FIN) / 4 for k in range(5)]
for ya, yb in zip(ys, ys[1:]):
    cara(piso, [(X_EXT, ya, z_piso(ya)), (XR, ya, z_piso(ya)), (XR, yb, z_piso(yb)), (X_EXT, yb, z_piso(yb))], "M_Acera")
    for x, s in ((X_EXT, -1), (XR, 1)):
        cara(piso, [(x, ya, Z_FONDO), (x, yb, Z_FONDO), (x, yb, z_piso(yb)), (x, ya, z_piso(ya))], "M_Alero", (s, 0, 0))
cara(piso, [(X_EXT, Y_FIN, Z_FONDO), (XR, Y_FIN, Z_FONDO), (XR, Y_FIN, z_piso(Y_FIN)), (X_EXT, Y_FIN, z_piso(Y_FIN))], "M_Alero", (0, -1, 0))
losa([(PAS[1], -20.4), (-229.8, -20.4), (-229.8, -24.0), (PAS[1], -24.0)], -0.02, 0.03, "M_Terracota", "M_Terracota")
nuevo_objeto("Acera_Aulas_Madera", piso.malla("Acera_Aulas_Madera"), "Terreno")

# ---------------------------------------------------------------- 2. techos: una agua en el pasillo oeste, dos aguas entre las aulas
t = Malla(["M_Teja", "M_Madera", "M_MaderaOscura", "M_Alero", "M_Acero", "M_Arbol"])
Z_IN, Z_OUT, X_ALERO, G = 3.25, 2.8, -247.6, 0.1      # alto junto a la pared, en el alero; grosor
borde = [(-245.15, -4.5), (-244.48, -17.57), (-243.96, -27.48), (-243.45, -39.0)]
def z_techo(x, y):
    xi = next(xa + (xb - xa) * (y - ya) / (yb - ya) for (xa, ya), (xb, yb) in zip(borde, borde[1:]) if yb <= y <= ya) \
        if borde[-1][1] <= y <= borde[0][1] else borde[0][0]
    return Z_OUT + (Z_IN - Z_OUT) * (x - X_ALERO) / (xi - X_ALERO)
for (xa, ya), (xb, yb) in zip(borde, borde[1:]):
    cara(t, [(X_ALERO, ya, Z_OUT), (X_ALERO, yb, Z_OUT), (xb, yb, Z_IN), (xa, ya, Z_IN)], "M_Teja")
    cara(t, [(X_ALERO, ya, Z_OUT - G), (X_ALERO, yb, Z_OUT - G), (xb, yb, Z_IN - G), (xa, ya, Z_IN - G)], "M_Madera", (0, 0, -1))
    cara(t, [(X_ALERO, ya, Z_OUT - G - 0.12), (X_ALERO, yb, Z_OUT - G - 0.12), (X_ALERO, yb, Z_OUT), (X_ALERO, ya, Z_OUT)], "M_MaderaOscura", (-1, 0, 0))
for (xi, y), s in ((borde[0], 1), (borde[-1], -1)):                 # cabezas del techo
    cara(t, [(X_ALERO, y, Z_OUT - G - 0.12), (xi, y, Z_IN - G), (xi, y, Z_IN), (X_ALERO, y, Z_OUT)], "M_MaderaOscura", (0, s, 0))

x0, x1, y0, y1 = PAS[0] - 0.3, PAS[1], PAS[2] - 0.35, PAS[3] + 0.35
yc, Z_CUM, Z_AL = (y0 + y1) / 2, 3.8, 3.05
for ye, s in ((y1, 1), (y0, -1)):                                   # dos aguas, cumbrera este-oeste
    cara(t, [(x0, ye, Z_AL), (x1, ye, Z_AL), (x1, yc, Z_CUM), (x0, yc, Z_CUM)], "M_Teja")
    cara(t, [(x0, ye, Z_AL - G), (x1, ye, Z_AL - G), (x1, yc, Z_CUM - G), (x0, yc, Z_CUM - G)], "M_Madera", (0, 0, -1))
    cara(t, [(x0, ye, Z_AL - G - 0.12), (x1, ye, Z_AL - G - 0.12), (x1, ye, Z_AL), (x0, ye, Z_AL)], "M_MaderaOscura", (0, s, 0))
cara(t, [(x1, y0, Z_AL - G), (x1, y1, Z_AL - G), (x1, yc, Z_CUM - G)], "M_Madera", (1, 0, 0))            # frontón
cara(t, [(x1, y0, Z_AL - G), (x1, y0, Z_AL), (x1, yc, Z_CUM), (x1, yc, Z_CUM - G)], "M_Teja", (1, 0, 0))
cara(t, [(x1, y1, Z_AL - G), (x1, yc, Z_CUM - G), (x1, yc, Z_CUM), (x1, y1, Z_AL)], "M_Teja", (1, 0, 0))
t.viga((x0, yc, Z_CUM - G - 0.1), (x1, yc, Z_CUM - G - 0.1), 0.16, 0.2, "M_MaderaOscura")                     # viga cumbrera

# ---------------------------------------------------------------- 3. pilares de madera sobre bases grises
def pilar(x, y, z0, z1):
    t.caja(x - 0.14, x + 0.14, y - 0.14, y + 0.14, z0, z0 + 0.3, "M_Alero")
    t.caja(x - 0.08, x + 0.08, y - 0.08, y + 0.08, z0 + 0.3, z1, "M_MaderaOscura")
POSTES_O = [-6.0, -8.7, -11.4, -14.1, -16.8, -19.5, -24.9, -27.6, -30.3, -33.0, -35.7, -38.4]
for y in POSTES_O:
    pilar(X_POST, y, z_piso(y), z_techo(X_POST, y) - G)
for x, y in ((-244.45, -17.9), (-243.95, -27.2)):                    # borde de adentro, donde no hay aula
    pilar(x, y, Z_P, z_techo(x, y) - G)
for x in (PAS[0] + 0.3, (PAS[0] + PAS[1]) / 2, PAS[1] - 0.2):
    for y in (PAS[2] + 0.2, PAS[3] - 0.2):
        zt = Z_AL - G + (Z_CUM - Z_AL) * (abs(y - (y1 if y > yc else y0)) / (y1 - yc))
        pilar(x, y, z_pas(x), zt)

# ---------------------------------------------------------------- 4. baranda de balaustres hacia el parqueadero
TRAMOS = [(X_POST, -6.0, -19.5), (X_POST, -24.9, Y_FIN + 0.2), (XR - 0.1, -40.9, Y_FIN + 0.2)]   # la última, al este de la rampa
for xr, ya, yb in TRAMOS:
    puntos = [ya, yb] if yb > Y_RAMPA or ya <= Y_RAMPA else [ya, Y_RAMPA, yb]
    for a, b in zip(puntos, puntos[1:]):
        for h in (0.2, 0.95):                                       # pasamanos y zócalo de la baranda
            t.viga((xr, a, z_piso(a) + h), (xr, b, z_piso(b) + h), 0.07 if h < 0.5 else 0.1, 0.06, "M_MaderaOscura")
    n = int((ya - yb) / 0.45)
    for k in range(1, n):                                           # balaustres planos (el material es de dos caras)
        y = ya - k * (ya - yb) / n
        if any(abs(y - p) < 0.15 for p in POSTES_O):
            continue
        z = z_piso(y)
        cara(t, [(xr, y - 0.035, z + 0.2), (xr, y + 0.035, z + 0.2), (xr, y + 0.035, z + 0.92), (xr, y - 0.035, z + 0.92)],
             "M_MaderaOscura", (-1, 0, 0))

# ---------------------------------------------------------------- 5. macetas blancas con palmas junto al muro del parqueadero
for y in (-10.0, -15.1, -21.6, -28.2):
    x, z = -247.78, Z_PARQ
    t.caja(x - 0.23, x + 0.23, y - 0.23, y + 0.23, z, z + 0.45, "M_Acero")
    t.cilindro((x, y), 0.04, 0.03, z + 0.45, z + 1.5, 4, "M_Madera")
    t.bola((x, y, z + 1.6), 0.55, 0.55, 0.22, "M_Arbol", seg=6, anillos=2)

nuevo_objeto("Aulas_Madera_Corredores", t.malla("Aulas_Madera_Corredores"), "Terreno")

# ---------------------------------------------------------------- 6. bordillos viejos que quedan debajo del pasillo oeste
ob = OBJ["Bordillos_Senderos"]; bm = bmesh.new(); bm.from_mesh(ob.data); bm.transform(ob.matrix_world)
vistos, borrar = set(), []
for v in bm.verts:
    if v.index in vistos:
        continue
    pila, comp = [v], []
    while pila:
        a = pila.pop()
        if a.index in vistos:
            continue
        vistos.add(a.index); comp.append(a); pila.extend(e.other_vert(a) for e in a.link_edges)
    if all(-247.25 <= a.co.x <= -243.4 and -45.2 <= a.co.y <= -5.5 for a in comp):
        borrar += comp
bmesh.ops.delete(bm, geom=borrar, context="VERTS")
bm.transform(ob.matrix_world.inverted()); bm.to_mesh(ob.data); ob.data.update(); bm.free()
print("  bordillos borrados: %d vértices" % len(borrar))

for n in ("Acera_Aulas_Madera", "Aulas_Madera_Corredores"):
    print("  %-26s %d triángulos" % (n, triangulos(n)))
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
exportar(argv[0], argv[1:]) if argv else exportar()
