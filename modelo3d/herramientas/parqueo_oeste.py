"""Parqueadero oeste de ripio, al sur del San José y al oeste del aula sur (plano pág. 32, fotos 51-53).

- Hundido a Z_OESTE (−0,7): la calle trasera baja hasta él junto a la reja.
- Al norte, un muro con talud de césped hasta el borde del parqueadero San José.
- Al oeste, un muro de bloque alto con la parte baja gris azulada y marcas amarillas.
- Al sur y al este, un muro gris de 1,6 m sobre el ripio (unos 0,9 m sobre el suelo de afuera, fotos 56-57),
  con una franja de césped detrás hacia la U.E. San José; y el zócalo del aula sur.
- Dos filas de islas con árboles entre bordillos amarillos (las líneas dobles del plano).
- Autos, motos junto al aula, letreros «E» y una caseta en la esquina suroeste.
`Parqueadero_Oeste` conserva su nombre (lo usa lugares.ts); solo cambia su forma.
Uso: blender -b PUCESD_mapa3d.blend --python parqueo_oeste.py -- [salida.blend salida.glb]
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from utilidades import *

if OBJ.get("Muro_Parqueo_Oeste"):
    print("El parqueadero oeste ya está hecho; usar el respaldo para rehacerlo."); sys.exit(0)

Z = Z_OESTE
x_e = lambda y: -238.0 + (-41.0 - y) * 0.03        # borde este, junto a los bordillos de la vereda
OESTE = [(-275.15, -57.5), (-275.35, -52.9), (-275.65, -45.7), (-276.1, -37.0), (-276.5, -36.0)]
SUR = [(x_e(-72.0), -72.0), (-243.1, -66.5), (-248.0, -64.0), (-255.6, -63.2), (-262.7, -62.1),
       (-265.9, -64.0), (-270.3, -61.6), (-275.15, -57.5)]
AULA = [(-243.75, -39.04), (-241.7, -40.84), (x_e(-40.4), -40.41)]
LOTE = [(-276.5, -36.0), (-270.5, -36.0), (-270.5, -31.6), (-247.05, -31.6), (-247.05, -36.8), (-243.85, -36.8)] \
    + AULA + SUR + OESTE[1:-1]
if area(LOTE) < 0:
    LOTE = LOTE[::-1]
TALUD = [(-270.5, -31.6), (-247.05, -31.6), (-247.05, -29.85), (-270.5, -29.85)]

def cara(m, pts, mat, quiero=(0, 0, 1)):
    p = [Vector(q) for q in pts]
    n = sum(((p[i] - p[0]).cross(p[i + 1] - p[0]) for i in range(1, len(p) - 1)), Vector())
    m.cara(pts if n.dot(Vector(quiero)) >= 0 else pts[::-1], m.mi(mat))

def adentro(x, y, poli):
    r = False
    for (xa, ya), (xb, yb) in zip(poli, poli[1:] + poli[:1]):
        if (ya > y) != (yb > y) and x < xa + (y - ya) * (xb - xa) / (yb - ya):
            r = not r
    return r

# ---------------------------------------------------------------- 1. agujero en las capas de suelo
def agujerear(nombre, poli):
    ob = OBJ[nombre]; bm = bmesh.new(); bm.from_mesh(ob.data); bm.transform(ob.matrix_world)
    xs = [p[0] for p in poli]; ys = [p[1] for p in poli]
    cerca = lambda f: any(min(xs) - 0.5 < v.co.x < max(xs) + 0.5 and min(ys) - 0.5 < v.co.y < max(ys) + 0.5 for v in f.verts) \
        or (min(v.co.x for v in f.verts) < max(xs) and max(v.co.x for v in f.verts) > min(xs)
            and min(v.co.y for v in f.verts) < max(ys) and max(v.co.y for v in f.verts) > min(ys))
    for (xa, ya), (xb, yb) in zip(poli, poli[1:] + poli[:1]):
        caras = [f for f in bm.faces if cerca(f)]
        geom = list({v for f in caras for v in f.verts}) + list({e for f in caras for e in f.edges}) + caras
        bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-4, plane_co=(xa, ya, 0), plane_no=Vector((yb - ya, xa - xb, 0)).normalized())
    borrar = [f for f in bm.faces if adentro(*f.calc_center_median().xy, poli)]
    bmesh.ops.delete(bm, geom=borrar, context="FACES")
    bm.transform(ob.matrix_world.inverted()); bm.to_mesh(ob.data); ob.data.update(); bm.free()
    print("  %-18s %d caras quitadas" % (nombre, len(borrar)))

for n in ("Plaza_Academica", "Terreno_Relieve", "Fondo"):
    for poli in (LOTE, TALUD):
        agujerear(n, poli)

ob = OBJ["Bordillos_Senderos"]; bm = bmesh.new(); bm.from_mesh(ob.data); bm.transform(ob.matrix_world)
vistos, borrar = set(), []
for v in bm.verts:                                   # bordillos sueltos que quedaban dentro del ripio
    if v.index in vistos:
        continue
    pila, comp = [v], []
    while pila:
        a = pila.pop()
        if a.index in vistos:
            continue
        vistos.add(a.index); comp.append(a); pila.extend(e.other_vert(a) for e in a.link_edges)
    if sum(adentro(a.co.x, a.co.y, LOTE) for a in comp) > len(comp) / 2:
        borrar += comp
bmesh.ops.delete(bm, geom=borrar, context="VERTS")
bm.transform(ob.matrix_world.inverted()); bm.to_mesh(ob.data); ob.data.update(); bm.free()

# ---------------------------------------------------------------- 2. piso de ripio y talud
p = Malla(["M_Acero"])                              # ripio gris claro
cara(p, [(x, y, Z) for x, y in LOTE], "M_Acero")
reemplazar_malla("Parqueadero_Oeste", p.malla("Parqueadero_Oeste"))

v = Malla(["M_AreaVerde"])
cara(v, [(-270.25, -29.85, 0.0), (-247.05, -29.85, 0.0), (-247.05, -31.6, Z + 0.4), (-270.25, -31.6, Z + 0.4)], "M_AreaVerde")
for a, b in zip(SUR, SUR[1:]):                       # franja de césped sobre el muro sur
    d = (Vector(b) - Vector(a)).normalized(); n = Vector((d.y, -d.x)) * 1.6
    if adentro(*((Vector(a) + Vector(b)) / 2 + n.normalized() * 0.3), LOTE):
        n = -n
    a2, b2 = Vector(a) + n + d * 0.3, Vector(b) + n - d * 0.3
    cara(v, [(a[0], a[1], 0.04), (b[0], b[1], 0.04), (b2.x, b2.y, 0.04), (a2.x, a2.y, 0.04)], "M_AreaVerde")
nuevo_objeto("Verde_Talud_Parqueo_Oeste", v.malla("Verde_Talud_Parqueo_Oeste"), "Terreno")

# ---------------------------------------------------------------- 3. muros
mu = Malla(["M_Acero", "M_Alero", "M_Calle", "M_BordilloAmarillo"])
def muro(pts, tope, mat_bajo="M_Acero", mat_alto=None, ancho=0.25, marcas=False):
    """Muro por el borde del ripio: cara hacia el parqueadero, remate y cara de afuera hasta el suelo de afuera."""
    for a, b in zip(pts, pts[1:]):
        a, b = Vector(a), Vector(b); d = (b - a).normalized(); n = Vector((d.y, -d.x))
        if adentro(*((a + b) / 2 + n * 0.3), LOTE):
            n = -n                                   # n hacia afuera del ripio
        ao, bo = a + n * ancho, b + n * ancho
        hacia = (-n.x, -n.y, 0)
        corte = min(tope, Z + 1.0) if mat_alto else tope
        cara(mu, [(a.x, a.y, Z - 0.05), (b.x, b.y, Z - 0.05), (b.x, b.y, corte), (a.x, a.y, corte)], mat_bajo, hacia)
        if mat_alto and tope > corte:
            cara(mu, [(a.x, a.y, corte), (b.x, b.y, corte), (b.x, b.y, tope), (a.x, a.y, tope)], mat_alto, hacia)
        cara(mu, [(a.x, a.y, tope), (b.x, b.y, tope), (bo.x, bo.y, tope), (ao.x, ao.y, tope)], mat_alto or mat_bajo)
        if tope > 0.06:
            cara(mu, [(ao.x, ao.y, tope), (bo.x, bo.y, tope), (bo.x, bo.y, -0.05), (ao.x, ao.y, -0.05)], mat_alto or mat_bajo, (n.x, n.y, 0))
        if marcas:                                   # marcas amarillas de los puestos contra el muro (foto 53)
            L = (b - a).length
            for k in range(1, int(L / 2.6) + 1):
                c = a + d * (k * L / (int(L / 2.6) + 1)) - n * 0.01
                cara(mu, [(c.x - d.x * 0.05, c.y - d.y * 0.05, Z + 0.25), (c.x + d.x * 0.05, c.y + d.y * 0.05, Z + 0.25),
                          (c.x + d.x * 0.05, c.y + d.y * 0.05, Z + 0.8), (c.x - d.x * 0.05, c.y - d.y * 0.05, Z + 0.8)], "M_BordilloAmarillo", hacia)

muro([(-270.5, -31.6), (-247.05, -31.6)], Z + 0.4, ancho=0.2)                               # norte, bajo el talud
muro(OESTE[::-1], 1.6, "M_Calle", "M_Alero", marcas=True)                                   # oeste, de bloque
muro(SUR, Z + 1.6, "M_Alero", ancho=0.2)                                                              # sur, hacia la U.E. San José
muro([(x_e(-40.41), -40.41), (x_e(-72.0), -72.0)], Z + 1.6, "M_Alero", ancho=0.2)                      # este, junto a la vereda
muro(AULA, 0.0, "M_Alero", ancho=0.02)                                                     # zócalo del aula sur
cara(mu, [(-270.25, -29.85, 0.0), (-270.25, -31.6, Z + 0.4), (-270.25, -31.6, 0.0)], "M_Acero", (1, 0, 0))   # tapa del talud
x0, y0 = OESTE[-1]
cara(mu, [(x0, y0, Z - 0.05), (x0 - 0.25, y0, Z - 0.05), (x0 - 0.25, y0, 1.6), (x0, y0, 1.6)], "M_Alero", (0, 1, 0))
nuevo_objeto("Muro_Parqueo_Oeste", mu.malla("Muro_Parqueo_Oeste"), "Terreno")

# ---------------------------------------------------------------- 4. islas con árboles entre bordillos amarillos
il = Malla(["M_Terreno", "M_BordilloAmarillo"])
FILAS = [(-41.1, -268.5, -250.5), (-58.5, -268.0, -243.5)]
for yc, xa, xb in FILAS:
    cara(il, [(xa, yc - 0.75, Z + 0.03), (xb, yc - 0.75, Z + 0.03), (xb, yc + 0.75, Z + 0.03), (xa, yc + 0.75, Z + 0.03)], "M_Terreno")
    n = max(1, round((xb - xa) / 3.0))
    for s in (-1, 1):
        y = yc + s * 0.85
        for k in range(n):
            a = xa + k * (xb - xa) / n + 0.15; b = xa + (k + 1) * (xb - xa) / n - 0.15
            z1 = Z + 0.15
            cara(il, [(a, y - 0.09, z1), (b, y - 0.09, z1), (b, y + 0.09, z1), (a, y + 0.09, z1)], "M_BordilloAmarillo")
            for yy, q in ((y - 0.09, -1), (y + 0.09, 1)):
                cara(il, [(a, yy, Z), (b, yy, Z), (b, yy, z1), (a, yy, z1)], "M_BordilloAmarillo", (0, q, 0))
            for xx, q in ((a, -1), (b, 1)):
                cara(il, [(xx, y - 0.09, Z), (xx, y + 0.09, Z), (xx, y + 0.09, z1), (xx, y - 0.09, z1)], "M_BordilloAmarillo", (q, 0, 0))
nuevo_objeto("Parqueadero_Oeste_islas", il.malla("Parqueadero_Oeste_islas"), "Terreno", padre="Parqueadero_Oeste")

k = 0
for yc, xa, xb in FILAS:
    n = round((xb - xa) / 4.5)
    for i in range(n):
        x = xa + (i + 0.5) * (xb - xa) / n
        ar = bpy.data.objects.new("Arbol_Parqueo_Oeste_%d" % (k + 1), OBJ["Arbol_001"].data)
        OBJ["Arbol_003"].users_collection[0].objects.link(ar)
        ar.location = (x, yc, Z + 0.3); ar.scale = (0.7, 0.7, 0.85); ar.rotation_euler = (0, 0, 0.9 * k)
        k += 1

# ---------------------------------------------------------------- 5. autos, motos, letreros y caseta
au = Malla(["M_Edificio", "M_Acero", "M_GrisPUCE", "M_Alero", "M_Ventanas", "M_MetalOscuro"])
def caja_dir(m, c, u, largo, ancho, z0, z1, mat):
    u = Vector((u[0], u[1], 0)).normalized(); w = Vector((-u.y, u.x, 0))
    m.caja_ejes((c[0], c[1], (z0 + z1) / 2), u * largo / 2, w * ancho / 2, (0, 0, (z1 - z0) / 2), mat)
def auto(cx, cy, mat, u):
    z0 = Z + 0.06
    caja_dir(au, (cx, cy), u, 3.6, 1.6, z0, z0 + 0.3, "M_MetalOscuro")
    caja_dir(au, (cx, cy), u, 4.1, 1.76, z0 + 0.3, z0 + 0.9, mat)
    caja_dir(au, (cx - u[0] * 0.25, cy - u[1] * 0.25), u, 2.2, 1.56, z0 + 0.9, z0 + 1.4, "M_Ventanas")
COLORES = ["M_Edificio", "M_Acero", "M_GrisPUCE", "M_Edificio", "M_Alero", "M_Ventanas", "M_Edificio", "M_Acero"]
PUESTOS = [((x, -44.55), (0, 1)) for x in (-267.2, -264.5, -259.1, -256.4, -253.7)] \
    + [((x, -37.6), (0, -1)) for x in (-266.0, -260.6)] \
    + [((x, -55.25), (0, -1)) for x in (-265.0, -262.3, -256.9, -251.5, -248.8, -246.1)] \
    + [((-273.3, y), (-1, 0)) for y in (-47.5, -50.2)]
for i, (c, u) in enumerate(PUESTOS):
    auto(c[0], c[1], COLORES[i % len(COLORES)], u)
nuevo_objeto("Autos_Parqueo_Oeste", au.malla("Autos_Parqueo_Oeste"), "Terreno")

mo = Malla(["M_MetalOscuro", "M_GrisPUCE", "M_Edificio"])
for i, x in enumerate((-252.6, -251.6, -250.6, -249.6)):           # motos junto al muro norte, cerca del aula (foto 51)
    y = -32.75; z = Z + 0.02
    for dy in (-0.62, 0.62):
        mo.caja(x - 0.05, x + 0.05, y + dy - 0.3, y + dy + 0.3, z, z + 0.6, "M_MetalOscuro")
    mo.caja(x - 0.16, x + 0.16, y - 0.55, y + 0.5, z + 0.35, z + 0.75, "M_GrisPUCE" if i % 2 else "M_Edificio")
    mo.caja(x - 0.14, x + 0.14, y - 0.5, y + 0.1, z + 0.75, z + 0.88, "M_MetalOscuro")
    mo.caja(x - 0.35, x + 0.35, y + 0.6, y + 0.66, z + 1.0, z + 1.05, "M_MetalOscuro")
nuevo_objeto("Motos_Parqueo_Oeste", mo.malla("Motos_Parqueo_Oeste"), "Terreno")

se = Malla(["M_Acero", "M_Plaza", "M_FranjaVerde"])
for x, y in ((-268.95, -41.1), (-250.05, -41.1), (-268.45, -58.5)):      # letreros «E» de estacionamiento
    se.cilindro((x, y), 0.03, 0.03, Z, Z + 2.2, 4, "M_Acero")
    for s in (-1, 1):
        xf = x + s * 0.04
        cara(se, [(xf, y - 0.24, Z + 1.7), (xf, y + 0.24, Z + 1.7), (xf, y + 0.24, Z + 2.25), (xf, y - 0.24, Z + 2.25)], "M_FranjaVerde", (s, 0, 0))
        xb = x + s * 0.05
        cara(se, [(xb, y - 0.2, Z + 1.74), (xb, y + 0.2, Z + 1.74), (xb, y + 0.2, Z + 2.21), (xb, y - 0.2, Z + 2.21)], "M_Plaza", (s, 0, 0))
        xl = x + s * 0.06
        for y0, y1, z0, z1 in ((-0.1, -0.05, 1.82, 2.13), (-0.1, 0.1, 2.09, 2.13), (-0.1, 0.07, 1.955, 1.995), (-0.1, 0.1, 1.82, 1.86)):
            cara(se, [(xl, y + y0 * s, Z + z0), (xl, y + y1 * s, Z + z0), (xl, y + y1 * s, Z + z1), (xl, y + y0 * s, Z + z1)], "M_FranjaVerde", (s, 0, 0))
nuevo_objeto("Senales_Parqueo_Oeste", se.malla("Senales_Parqueo_Oeste"), "Terreno")

ca = Malla(["M_Alero", "M_Acero", "M_BordilloAmarillo", "M_MetalOscuro"])
X0, X1, Y0, Y1, H = -275.05, -271.8, -57.3, -54.6, Z + 2.4            # caseta abierta en la esquina suroeste (foto 53)
ca.caja(X0, X0 + 0.15, Y0, Y1, Z, H, "M_Alero")
ca.caja(X0, X1, Y0, Y0 + 0.15, Z, H, "M_Alero")
ca.caja(X0, X1, Y1 - 0.15, Y1, Z, H, "M_Alero")
ca.caja(X0 - 0.1, X1 + 0.3, Y0 - 0.1, Y1 + 0.1, H, H + 0.12, "M_Acero")
ca.caja(X1 - 0.15, X1, Y0 + 0.15, Y1 - 0.15, Z, Z + 0.9, "M_Alero")
for y in (-56.6, -55.4):
    ca.caja(X0 + 0.3, X0 + 1.3, y - 0.4, y + 0.4, Z, Z + 0.9, "M_BordilloAmarillo")
nuevo_objeto("Caseta_Parqueo_Oeste", ca.malla("Caseta_Parqueo_Oeste"), "Terreno")

for n in ("Parqueadero_Oeste", "Parqueadero_Oeste_islas", "Verde_Talud_Parqueo_Oeste", "Muro_Parqueo_Oeste",
          "Autos_Parqueo_Oeste", "Motos_Parqueo_Oeste", "Senales_Parqueo_Oeste", "Caseta_Parqueo_Oeste"):
    print("  %-28s %d triángulos" % (n, triangulos(n)))
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
exportar(argv[0], argv[1:]) if argv else exportar()
