"""Vía interna (entre Loyola y la Biblioteca): calzada de ancho constante y veredas rectas a ambos lados.

Reemplaza los bordillos trazados del plano (torcidos, que angostaban la calle) por un corredor limpio:
vereda oeste | bordillo | calzada de 6 m | bordillo amarillo | vereda este con canal | talud.
Uso: blender -b PUCESD_mapa3d.blend --python via_interna.py -- [salida.blend salida.glb]
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from utilidades import *

# corredor (x crece hacia el este)
X_VO = -229.8                  # borde oeste de la vereda oeste
X_BO = -227.2                  # bordillo oeste (-227.2..-227.0)
X_C0, X_C1 = -227.0, -221.0    # calzada: 6 m, doble vía
X_BE = -220.8                  # bordillo este (-221.0..-220.8)
X_CANAL = -219.1               # canal de hormigón (-219.1..-218.6), luego el talud
Y_SUR, Y_NORTE = -77.5, 38.5
CALLEJON = (-3.7, 4.5)         # calle que sale hacia el oeste (sur del Loyola): sin vereda ni bordillo
Y_LOYOLA = 11.9                # desde aquí al norte, la vereda oeste es la del Loyola

def pieza_en_corredor(xs, ys):
    return min(xs) > -230.0 and max(xs) < -218.0 and min(ys) > -77.5 and max(ys) < 38.0

def borrar_piezas(nombre, filtro):
    ob = OBJ[nombre]
    bm = bmesh.new(); bm.from_mesh(ob.data)
    mw = ob.matrix_world
    vistos, borrar = set(), []
    for v in bm.verts:
        if v.index in vistos:
            continue
        pila, comp = [v], []
        while pila:
            a = pila.pop()
            if a.index in vistos:
                continue
            vistos.add(a.index); comp.append(a)
            pila.extend(e.other_vert(a) for e in a.link_edges)
        ws = [mw @ a.co for a in comp]
        if filtro([w.x for w in ws], [w.y for w in ws]):
            borrar.extend(comp)
    bmesh.ops.delete(bm, geom=borrar, context="VERTS")
    bm.to_mesh(ob.data); bm.free(); ob.data.update()
    return len(borrar)

def mover_piezas(nombre):
    """Bancas/jardineras que quedaron dentro del corredor: se corren al césped del lado que les toca."""
    ob = OBJ[nombre]
    bm = bmesh.new(); bm.from_mesh(ob.data); mw = ob.matrix_world; inv = mw.inverted()
    vistos, n = set(), 0
    for v in bm.verts:
        if v.index in vistos:
            continue
        pila, comp = [v], []
        while pila:
            a = pila.pop()
            if a.index in vistos:
                continue
            vistos.add(a.index); comp.append(a)
            pila.extend(e.other_vert(a) for e in a.link_edges)
        xs = [(mw @ a.co).x for a in comp]; ys = [(mw @ a.co).y for a in comp]
        if max(xs) < X_VO + 0.1 or min(xs) > X_CANAL + 0.5 or max(ys) < Y_SUR or min(ys) > Y_NORTE:
            continue
        dx = (X_VO - 0.2 - max(xs)) if (min(xs) + max(xs)) / 2 < (X_C0 + X_C1) / 2 else (-218.2 - min(xs))
        for a in comp:
            w = mw @ a.co; w.x += dx; a.co = inv @ w
        n += 1
    bm.to_mesh(ob.data); bm.free(); ob.data.update()
    return n

def recortar_x(nombre, x_lim, hacia_oeste=True, nuevo=None):
    """Lleva los vértices del objeto que cruzan x_lim hasta x_lim (o los estira hasta ahí con 'nuevo')."""
    ob = OBJ[nombre]; mw = ob.matrix_world; inv = mw.inverted()
    for v in ob.data.vertices:
        w = mw @ v.co
        if (hacia_oeste and w.x > x_lim) or (not hacia_oeste and w.x < x_lim):
            w.x = x_lim
            v.co = inv @ w
        elif nuevo is not None and hacia_oeste and w.x > nuevo:
            w.x = x_lim
            v.co = inv @ w
    ob.data.update()

# ---------------------------------------------------------------- 1. limpiar lo torcido
print("bordillos viejos quitados (vértices):", borrar_piezas("Bordillos_Senderos", pieza_en_corredor))
borrar_piezas("Bordillos_Amarillos_PUCE", lambda xs, ys: max(xs) < -219.0)
if OBJ.get("Bordillos_Amarillos_Via"):
    bpy.data.objects.remove(OBJ["Bordillos_Amarillos_Via"], do_unlink=True)
for n in ("Jardineras_Flores", "Jardinera_curva_05"):
    print("bancas corridas en", n, ":", mover_piezas(n))
for n in ("Verde_Academico_01", "Verde_Academico_02", "Verde_Academico_10", "Parqueadero_Oeste"):
    recortar_x(n, X_VO)                                    # el césped y el parqueo no invaden la vereda
recortar_x("Acera_Loyola", X_BO, nuevo=-228.0)             # la vereda del Loyola llega hasta el bordillo
recortar_x("Acera_Ingreso_Terracota", X_BO, nuevo=-228.0)
recortar_x("Acera_Esquina_PUCE", X_BE, hacia_oeste=False)  # la plaza PUCE empieza en el bordillo este

# ---------------------------------------------------------------- 2. calzada, bordillos y veredas
via = OBJ["Via_Interna_Vertical"]
m = Malla([via.data.materials[0].name])
m.caja(X_C0, X_C1, -77.6, 40.6, 0.03, 0.06, via.data.materials[0].name)
reemplazar_malla("Via_Interna_Vertical", m.malla("Via_Interna_Vertical"))

m = Malla(["M_BordilloAmarillo", "M_Bordillo"])
m.caja(X_C1, X_BE, Y_SUR, Y_NORTE, 0.0, 0.17, "M_BordilloAmarillo")          # este: amarillo (fotos 11 y 15)
m.caja(X_BO, X_C0, CALLEJON[1], 34.0, 0.0, 0.17, "M_BordilloAmarillo")       # oeste, frente al Loyola
m.caja(X_BO, X_C0, Y_SUR, CALLEJON[0], 0.0, 0.17, "M_Bordillo")              # oeste, frente a los jardines
nuevo_objeto("Bordillos_Via_Interna", m.malla("Bordillos_Via_Interna"), "Senderos_Bordillos")

m = Malla(["M_Terracota", "M_Bordillo"])
for y0, y1 in ((Y_SUR, CALLEJON[0]), (CALLEJON[1], Y_LOYOLA + 0.3)):
    m.prisma([(X_VO, y0), (X_BO, y0), (X_BO, y1), (X_VO, y1)], 0.0, 0.15, "M_Terracota", "M_Bordillo")
nuevo_objeto("Acera_Via_Oeste", m.malla("Acera_Via_Oeste"), "Calles")

m = Malla(["M_Terracota", "M_Alero"])
m.prisma([(X_BE, Y_SUR), (X_CANAL, Y_SUR), (X_CANAL, 22.1), (X_BE, 22.1)], 0.0, 0.12, "M_Terracota")
m.prisma([(X_CANAL, Y_SUR), (-218.6, Y_SUR), (-218.6, 22.1), (X_CANAL, 22.1)], 0.0, 0.06, "M_Alero")
reemplazar_malla("Acera_Via_Biblioteca", m.malla("Acera_Via_Biblioteca"))

m = Malla(["M_Edificio"])                                  # paso cebra a todo el ancho de la calzada
for k in range(5):
    x = X_C0 + 0.6 + k * 1.05
    m.cara([(x, 14.6, 0.07), (x + 0.5, 14.6, 0.07), (x + 0.5, 16.9, 0.07), (x, 16.9, 0.07)], 0)
reemplazar_malla("Calle_PasoCebra_Loyola", m.malla("Calle_PasoCebra_Loyola"))

m = Malla(["M_MetalOscuro", "M_Edificio", "M_Madera", "M_Arbol"])  # postes cada 18 m en la vereda este
for y in (14.0, -4.0, -22.0, -40.0, -58.0):
    x = X_BE + 0.6
    m.cilindro((x, y), 0.11, 0.07, 0.12, 8.2, 6, "M_MetalOscuro")
    dd = Vector((-1, 0, 0)); top = Vector((x, y, 8.0)); fin = top + dd * 1.3 + Vector((0, 0, 0.25))
    m.viga(top, fin, 0.07, 0.07, "M_MetalOscuro")
    m.caja_ejes(fin + dd * 0.2 - Vector((0, 0, 0.05)), dd * 0.32, Vector((0, 0.13, 0)), Vector((0, 0, 0.06)), "M_MetalOscuro")
    m.caja_ejes(fin + dd * 0.2 - Vector((0, 0, 0.115)), dd * 0.26, Vector((0, 0.09, 0)), Vector((0, 0, 0.008)), "M_Edificio")
xc = (X_C0 + X_C1) / 2
for y in (-2.0, -11.0):                                    # maceteros con ciprés al centro de la calzada
    m.caja(xc - 0.5, xc + 0.5, y - 0.5, y + 0.5, 0.0, 0.55, "M_Madera")
    m.cilindro((xc, y), 0.42, 0.05, 0.55, 2.0, 6, "M_Arbol")
reemplazar_malla("Postes_Luz_Via", m.malla("Postes_Luz_Via"))

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
exportar(argv[0], argv[1:]) if argv else exportar()
