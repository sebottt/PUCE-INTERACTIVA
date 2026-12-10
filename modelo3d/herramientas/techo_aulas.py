"""Las aulas de madera (EDIF_16 al norte, EDIF_08 al sur) como en las fotos 41-50.

- Una planta: paredes de madera oscura (`M_MaderaOscura`) de 3,65 m, en lugar de la caja blanca de 4,75 m.
- Ventanas sueltas con marco y repisa de madera, en vez de la franja corrida (`EDIF_xx_ventanas_1`).
- Techos de teja (`EDIF_xx_techo`, hijos de su edificio):
  - EDIF_08: cuatro aguas con punta en los extremos.
  - EDIF_16: al norte un tejado a dos aguas con frontón de celosía hacia el parqueadero y la vía;
    al sur, cuatro aguas cuya cumbrera remata en la del frontón.
  - Caballetes sobre la cumbrera y las limas, alero de 0,4 m con cielo de madera.
Corre después de `aulas_madera.py`, que hace los pasillos con alturas que encajan bajo estos aleros.
Uso: blender -b PUCESD_mapa3d.blend --python techo_aulas.py -- [salida.blend salida.glb]
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from utilidades import *

if OBJ.get("EDIF_16_techo"):
    print("Las aulas de madera ya tienen techo; usar el respaldo para rehacerlo."); sys.exit(0)
material("M_Teja", "#99370e")
material("M_MaderaOscura", "#662c07")

Z_MURO, ALERO, SUBIDA, G = 3.65, 0.4, 1.7, 0.12
Z_AL = Z_MURO - 0.1                                  # alero, por encima del techo del pasillo (3,25)
Z_CUM = Z_AL + SUBIDA
FRONTON = 6.5                                         # largo del tramo norte del EDIF_16 con tejado a dos aguas

def cara(m, pts, mat, quiero=(0, 0, 1)):
    p = [Vector(q) for q in pts]
    n = sum(((p[i] - p[0]).cross(p[i + 1] - p[0]) for i in range(1, len(p) - 1)), Vector())
    m.cara(pts if n.dot(Vector(quiero)) >= 0 else pts[::-1], m.mi(mat))

def planta(ob):
    """Polígono de la cara de arriba del edificio (en planta), antihorario."""
    M = ob.matrix_world
    f = max(ob.data.polygons, key=lambda p: ((M.to_3x3() @ p.normal).z > 0.9, (M @ p.center).z))
    poli = [((M @ ob.data.vertices[i].co).x, (M @ ob.data.vertices[i].co).y) for i in f.vertices]
    return poli if area(poli) > 0 else poli[::-1]

def agrandar(poli, d):
    """Desplaza hacia afuera cada lado de un polígono convexo antihorario."""
    lineas = []
    for (xa, ya), (xb, yb) in zip(poli, poli[1:] + poli[:1]):
        L = math.hypot(xb - xa, yb - ya); nx, ny = (yb - ya) / L, (xa - xb) / L
        lineas.append(((xa + nx * d, ya + ny * d), (xb - xa, yb - ya)))
    out = []
    for (p1, d1), (p2, d2) in zip(lineas[-1:] + lineas[:-1], lineas):
        den = d1[0] * d2[1] - d1[1] * d2[0]
        t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / den
        out.append((p1[0] + d1[0] * t, p1[1] + d1[1] * t))
    return out

class Marco:
    """Ejes del edificio: s a lo largo (hacia el norte), t de través (hacia el este)."""
    def __init__(self, poli):
        cx = sum(x for x, _ in poli) / len(poli); cy = sum(y for _, y in poli) / len(poli)
        a, b = max(zip(poli, poli[1:] + poli[:1]), key=lambda l: math.dist(*l))     # lado más largo
        e = (Vector(b) - Vector(a)).normalized()
        self.e = e if e.y > 0 else -e
        self.n = Vector((self.e.y, -self.e.x))
        self.c = Vector((cx, cy))
    def st(self, p):
        d = Vector(p) - self.c
        return d.dot(self.e), d.dot(self.n)
    def xy(self, s, t):
        p = self.c + self.e * s + self.n * t
        return p.x, p.y

def recortar(poli, marco, s_max):
    """Parte del polígono con s <= s_max."""
    out = []
    for a, b in zip(poli, poli[1:] + poli[:1]):
        sa, sb = marco.st(a)[0], marco.st(b)[0]
        if sa <= s_max:
            out.append(a)
        if (sa - s_max) * (sb - s_max) < 0:
            k = (s_max - sa) / (sb - sa)
            out.append((a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k))
    return out

def cuatro_aguas(m, alero, marco, s_tope=None):
    """Techo de limas sobre un alero convexo; con s_tope, el lado norte queda abierto bajo un frontón."""
    s = [marco.st(p)[0] for p in alero]; t = [marco.st(p)[1] for p in alero]
    w, tc = (max(t) - min(t)) / 2, (max(t) + min(t)) / 2
    norte = s_tope if s_tope is not None else max(s) - w
    R = [(*marco.xy(min(s) + w, tc), Z_CUM), (*marco.xy(norte, tc), Z_CUM)]
    lado = [1 if si > (min(s) + norte) / 2 else 0 for si in s]
    for i in range(len(alero)):
        j = (i + 1) % len(alero)
        a, b = (*alero[i], Z_AL), (*alero[j], Z_AL)
        if lado[i] == lado[j]:
            cara(m, [a, b, R[lado[i]]], "M_Teja")
        else:
            cara(m, [a, b, R[lado[j]]], "M_Teja"); cara(m, [a, R[lado[j]], R[lado[i]]], "M_Teja")
        (xa, ya), (xb, yb) = alero[i], alero[j]
        cara(m, [(xa, ya, Z_AL - G), (xb, yb, Z_AL - G), (xb, yb, Z_AL), (xa, ya, Z_AL)], "M_MaderaOscura", (yb - ya, xa - xb, 0))
        if s_tope is None or s[i] < s_tope - 0.01:      # caballete de la lima
            m.viga((alero[i][0], alero[i][1], Z_AL + 0.04), (R[lado[i]][0], R[lado[i]][1], Z_CUM + 0.04), 0.14, 0.08, "M_Teja")
    cara(m, [(x, y, Z_AL - G) for x, y in alero], "M_Madera", (0, 0, -1))    # cielo del alero
    m.viga((R[0][0], R[0][1], Z_CUM + 0.04), (R[1][0], R[1][1], Z_CUM + 0.04), 0.18, 0.1, "M_Teja")

def frontones(m, marco, s0, s1, t0, t1):
    """Tejado a dos aguas, cumbrera de oeste a este entre s0 y s1 (alero incluido), cerrado como caja
    con frontones de celosía en las puntas y cielo plano."""
    sc = (s0 + s1) / 2
    P = lambda s, t, z: (*marco.xy(s, t), z)
    ta, tb = t0 - ALERO, t1 + ALERO
    for se in (s0, s1):
        cara(m, [P(se, ta, Z_AL), P(se, tb, Z_AL), P(sc, tb, Z_CUM), P(sc, ta, Z_CUM)], "M_Teja")
        cara(m, [P(se, ta, Z_AL - G), P(se, tb, Z_AL - G), P(se, tb, Z_AL), P(se, ta, Z_AL)], "M_MaderaOscura", (*(marco.e * (se - sc)), 0))
    cara(m, [P(s0, ta, Z_AL - G), P(s0, tb, Z_AL - G), P(s1, tb, Z_AL - G), P(s1, ta, Z_AL - G)], "M_Madera", (0, 0, -1))
    m.viga(P(sc, ta, Z_CUM + 0.04), P(sc, tb, Z_CUM + 0.04), 0.18, 0.1, "M_Teja")
    for te, sg in ((ta, -1), (tb, 1)):
        q = (*(marco.n * sg), 0)
        for se in (s0, s1):                              # canto de la teja en la punta
            cara(m, [P(se, te, Z_AL - G), P(se, te, Z_AL), P(sc, te, Z_CUM), P(sc, te, Z_CUM - G)], "M_MaderaOscura", q)
        tf = te - sg * 0.1                               # frontón, un poco metido bajo la teja
        cara(m, [P(s0, tf, Z_AL - G), P(s1, tf, Z_AL - G), P(sc, tf, Z_CUM - G)], "M_MaderaOscura", q)
        tl = tf + sg * 0.03
        h = (s1 - s0) / 2
        z_pie, z_top = Z_AL - G, Z_CUM - G
        for k in range(-9, 10):                          # celosía: listones verticales
            sl = sc + k * h / 10
            zt = z_pie + (z_top - z_pie) * (1 - abs(sl - sc) / h) - 0.08
            if zt - z_pie < 0.15:
                continue
            cara(m, [P(sl - 0.03, tl, z_pie + 0.06), P(sl + 0.03, tl, z_pie + 0.06), P(sl + 0.03, tl, zt), P(sl - 0.03, tl, zt)], "M_Madera", q)
        for k in range(1, 4):                            # y travesaños
            z = z_pie + k * (z_top - z_pie) / 4
            hh = h * (1 - (z - z_pie) / (z_top - z_pie)) - 0.1
            tt = tl + sg * 0.01
            cara(m, [P(sc - hh, tt, z - 0.03), P(sc + hh, tt, z - 0.03), P(sc + hh, tt, z + 0.03), P(sc - hh, tt, z + 0.03)], "M_Madera", q)

def paredes(nombre):
    """Baja la caja del edificio a una planta y la pinta de madera."""
    ob = OBJ[nombre]
    for v in ob.data.vertices:
        if (ob.matrix_world @ v.co).z > 0.1:
            w = ob.matrix_world @ v.co; w.z = Z_MURO; v.co = ob.matrix_world.inverted() @ w
    ob.data.materials[0] = bpy.data.materials["M_MaderaOscura"]
    ob.data.update()

def ventanas(nombre, poli):
    """Ventanas sueltas con marco y repisa en los lados largos."""
    m = Malla(["M_Ventanas", "M_Madera"])
    z0, z1, ANCHO = 1.35, 2.55, 1.3
    for (xa, ya), (xb, yb) in zip(poli, poli[1:] + poli[:1]):
        L = math.hypot(xb - xa, yb - ya)
        if L < 6:
            continue
        ux, uy = (xb - xa) / L, (yb - ya) / L; nx, ny = uy, -ux
        k = int((L - 1.5) / 2.5)
        for i in range(k):
            c = L / 2 + (i - (k - 1) / 2) * 2.5
            for dz, ex, off, mat in ((0.0, 0.0, 0.05, "M_Ventanas"), (0.08, 0.08, 0.03, "M_Madera")):
                p = [(xa + ux * (c + a) + nx * off, ya + uy * (c + a) + ny * off, z) for a, z in
                     ((-ANCHO / 2 - ex, z0 - dz), (ANCHO / 2 + ex, z0 - dz), (ANCHO / 2 + ex, z1 + dz), (-ANCHO / 2 - ex, z1 + dz))]
                cara(m, p, mat, (nx, ny, 0))
            m.caja_ejes((xa + ux * c + nx * 0.1, ya + uy * c + ny * 0.1, z0 - 0.16), (ux * 0.75, uy * 0.75, 0),
                        (nx * 0.1, ny * 0.1, 0), (0, 0, 0.08), "M_Madera")                      # repisa / jardinera
    reemplazar_malla(nombre + "_ventanas_1", m.malla(nombre + "_ventanas_1"))

for nombre in ("EDIF_16", "EDIF_08"):
    poli = planta(OBJ[nombre])
    paredes(nombre)
    ventanas(nombre, poli)
    marco = Marco(poli)
    alero = agrandar(poli, ALERO)
    m = Malla(["M_Teja", "M_Madera", "M_MaderaOscura"])
    if nombre == "EDIF_16":
        ss = [marco.st(p)[0] for p in poli]; ts = [marco.st(p)[1] for p in poli]
        s_norte = max(ss) + ALERO
        s_cum = s_norte - FRONTON / 2 - ALERO / 2
        frontones(m, marco, 2 * s_cum - s_norte, s_norte, min(ts), max(ts))
        cuatro_aguas(m, recortar(alero, marco, s_cum), marco, s_tope=s_cum)
    else:
        cuatro_aguas(m, alero, marco)
    nuevo_objeto(nombre + "_techo", m.malla(nombre + "_techo"), OBJ[nombre].users_collection[0].name, padre=nombre)
    print("  %s: techo %d, ventanas %d triángulos" % (nombre, triangulos(nombre + "_techo"), triangulos(nombre + "_ventanas_1")))

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
exportar(argv[0], argv[1:]) if argv else exportar()
