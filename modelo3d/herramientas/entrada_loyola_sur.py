"""Entrada sur del EDIF_02 (Ignacio de Loyola) frente a la bajada al parqueadero (foto 27).

- Puerta de vidrio en el extremo oeste del ala de una planta, junto al ala de dos plantas
  (reemplaza la primera ventana de esa ala).
- Alero de madera con cubierta translúcida sobre la puerta.
- Gradas de baldosa (dos escalones y descanso) a lo largo de la fachada y macetero gris de hormigón.
- Aleros de madera con canes en el ala de dos plantas (losa intermedia y techo).
Uso: blender -b PUCESD_mapa3d.blend --python entrada_loyola_sur.py -- [salida.blend salida.glb]
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from utilidades import *

if OBJ.get("EDIF_02_entrada_sur"):
    print("La entrada ya existe; usar el respaldo para rehacerla."); sys.exit(0)

def cara(m, pts, mat, quiero=(0, 0, 1)):
    p = [Vector(q) for q in pts]
    n = sum(((p[i] - p[0]).cross(p[i + 1] - p[0]) for i in range(1, len(p) - 1)), Vector())
    m.cara(pts if n.dot(Vector(quiero)) >= 0 else pts[::-1], m.mi(mat))

# fachada sur del ala de una planta: t a lo largo (hacia el este), n hacia afuera (sur)
P0, P1 = Vector((-257.46, 12.18)), Vector((-232.96, 13.1))
D = (P1 - P0).normalized()
N = Vector((D.y, -D.x))
def F(t, n, z):
    p = P0 + D * t + N * n
    return (p.x, p.y, z)

# ---------------------------------------------------------------- 1. quitar la primera ventana del ala de una planta
ob = OBJ["EDIF_02_ventanas_1"]
bm = bmesh.new(); bm.from_mesh(ob.data)
mw = ob.matrix_world
quitar = [f for f in bm.faces if ((mw @ f.calc_center_median()).xy - Vector((-254.17, 12.33))).length < 0.5]
bmesh.ops.delete(bm, geom=quitar, context="FACES"); bm.to_mesh(ob.data); ob.data.update(); bm.free()
print("  ventana quitada:", len(quitar), "cara(s)")

# ---------------------------------------------------------------- 2. puerta y alero (hijo del EDIF_02)
Z_DESC = 0.41                                            # descanso de las gradas
m = Malla(["M_Ventanas", "M_MetalOscuro", "M_Madera", "M_CubiertaTranslucida"])
T0, T1 = 1.0, 3.6
cara(m, [F(T0, 0.03, Z_DESC), F(T1, 0.03, Z_DESC), F(T1, 0.03, 2.75), F(T0, 0.03, 2.75)], "M_Ventanas", (N.x, N.y, 0))
for t in (T0, 2.3, T1):                                  # perfiles de la mampara
    m.viga(F(t, 0.05, Z_DESC), F(t, 0.05, 2.75), 0.07, 0.07, "M_MetalOscuro")
m.viga(F(T0, 0.05, 2.75), F(T1, 0.05, 2.75), 0.08, 0.08, "M_MetalOscuro")
A0, A1, VUELO, ZA = 0.3, 4.3, 2.0, 2.95                   # alero: de t A0 a A1, sale VUELO, cae 0,12 hacia afuera
za = lambda n: ZA - 0.12 * n / VUELO
cara(m, [F(A0, 0, za(0)), F(A1, 0, za(0)), F(A1, VUELO, za(VUELO)), F(A0, VUELO, za(VUELO))], "M_CubiertaTranslucida")
m.viga(F(A0, VUELO, za(VUELO) - 0.1), F(A1, VUELO, za(VUELO) - 0.1), 0.12, 0.22, "M_Madera")       # frente
for t in (A0, A0 + 1.0, A0 + 2.0, A0 + 3.0, A1):                                                   # vigas que salen del muro
    m.viga(F(t, 0.0, za(0) - 0.1), F(t, VUELO, za(VUELO) - 0.1), 0.1, 0.16, "M_Madera")
m.viga(F(A0, 0.05, za(0) - 0.1), F(A1, 0.05, za(0) - 0.1), 0.1, 0.16, "M_Madera")                  # viga contra el muro
nuevo_objeto("EDIF_02_entrada_sur", m.malla("EDIF_02_entrada_sur"), OBJ["EDIF_02"].users_collection[0].name, "EDIF_02")

# ---------------------------------------------------------------- 3. aleros de madera del ala de dos plantas
al = Malla(["M_Madera"])
for (e0, e1), (w0, w1), z0, z1, canes in (
        (((-277.7, 10.73), (-256.6, 11.47)), ((-276.88, 11.56), (-257.4, 12.24)), 6.65, 7.05, True),   # techo
        (((-277.5, 10.94), (-256.8, 11.66)), ((-276.88, 11.56), (-257.4, 12.24)), 3.35, 3.65, False)):  # losa intermedia
    e0, e1, w0, w1 = Vector(e0), Vector(e1), Vector(w0), Vector(w1)
    d = (e1 - e0).normalized(); n = Vector((d.y, -d.x))
    a, b = e0 + n * 0.01, e1 + n * 0.01
    cara(al, [(a.x, a.y, z0), (b.x, b.y, z0), (b.x, b.y, z1), (a.x, a.y, z1)], "M_Madera", (n.x, n.y, 0))   # frente
    cara(al, [(e0.x, e0.y, z0 - 0.005), (e1.x, e1.y, z0 - 0.005), (w1.x, w1.y, z0 - 0.005), (w0.x, w0.y, z0 - 0.005)], "M_Madera", (0, 0, -1))
    if canes:
        largo = (e1 - e0).length
        for k in range(1, int(largo / 1.5)):
            f = k * 1.5 / largo
            pe, pw = e0.lerp(e1, f), w0.lerp(w1, f)
            for s in (-1, 1):                                 # dos caras laterales y la de abajo: 6 triángulos
                q0, q1 = pe + d * s * 0.05, pw + d * s * 0.05
                cara(al, [(q0.x, q0.y, z0), (q1.x, q1.y, z0), (q1.x, q1.y, z0 - 0.15), (q0.x, q0.y, z0 - 0.15)], "M_Madera", (d.x * s, d.y * s, 0))
            a0, a1, b0, b1 = pe - d * 0.05, pe + d * 0.05, pw - d * 0.05, pw + d * 0.05
            cara(al, [(a0.x, a0.y, z0 - 0.15), (a1.x, a1.y, z0 - 0.15), (b1.x, b1.y, z0 - 0.15), (b0.x, b0.y, z0 - 0.15)], "M_Madera", (0, 0, -1))
nuevo_objeto("EDIF_02_aleros_madera", al.malla("EDIF_02_aleros_madera"), OBJ["EDIF_02"].users_collection[0].name, "EDIF_02")

# ---------------------------------------------------------------- 4. gradas de baldosa y macetero
gr = Malla(["M_Terracota", "M_Acero", "M_AreaVerde"])
def bloque(t0, t1, n0, n1, z1, tapa, lado, z0=0.0):
    pts = [(t0, n0), (t1, n0), (t1, n1), (t0, n1)]
    cara(gr, [F(t, n, z1) for t, n in pts], tapa)
    for (ta, na), (tb, nb) in zip(pts, pts[1:] + pts[:1]):
        dd = (P0 + D * tb + N * nb) - (P0 + D * ta + N * na)
        cara(gr, [F(ta, na, z0), F(tb, nb, z0), F(tb, nb, z1), F(ta, na, z1)], lado, (dd.y, -dd.x, 0))
bloque(-2.3, 6.0, -0.1, 1.6, Z_DESC, "M_Terracota", "M_Terracota")              # descanso frente a la puerta
bloque(-2.3, 6.0, 1.6, 2.0, 0.29, "M_Terracota", "M_Terracota")                 # segundo escalón
bloque(-2.3, 6.0, 2.0, 2.4, 0.17, "M_Terracota", "M_Terracota")                 # primer escalón
bloque(-4.5, -2.4, 0.15, 1.05, 0.95, "M_Acero", "M_Acero")                       # macetero de hormigón
cara(gr, [F(-4.4, 0.25, 0.96), F(-2.5, 0.25, 0.96), F(-2.5, 0.95, 0.96), F(-4.4, 0.95, 0.96)], "M_AreaVerde")
nuevo_objeto("Acera_Gradas_Loyola_Sur", gr.malla("Acera_Gradas_Loyola_Sur"), "Terreno")

for n in ("EDIF_02_entrada_sur", "EDIF_02_aleros_madera", "Acera_Gradas_Loyola_Sur"):
    print("  %-26s %d triángulos" % (n, triangulos(n)))
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
exportar(argv[0], argv[1:]) if argv else exportar()
