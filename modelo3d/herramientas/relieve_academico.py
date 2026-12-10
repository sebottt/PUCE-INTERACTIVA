"""Relieve: todo el bloque académico al este de la vía interna sube progresivamente un nivel (fotos 15-17).

La vía interna y todo lo que está al oeste quedan planos. El suelo se deforma con una función suave h(x, y);
los edificios suben enteros (si su base cae casi pareja) o siguen el terreno (corredores largos en pendiente).
Uso: blender -b PUCESD_mapa3d.blend --python relieve_academico.py -- [salida.blend salida.glb]
"""
import sys, os, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from utilidades import *

H_TOTAL = 1.5                # desnivel del bloque académico sobre la vía (m)
YA = bpy.context.scene.get("relieve_academico", 0.0)   # lo que ya se aplicó antes en este .blend
H = H_TOTAL - YA             # lo que falta sumar (el script es incremental)
XA, W = -218.3, 6.0          # talud: arranca al pie del canal de la vía y llega arriba en W metros
YN, WN = 40.0, 7.0           # hacia la calle norte vuelve a bajar en WN metros
XE0, XE1 = -104.0, -92.0     # al este baja de nuevo hacia el parqueadero
Y_SUR = -78.1                # borde sur de la plaza: muro de contención

def S(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)

def h(x, y):
    return H * S((x - XA) / W) * S((YN - y) / WN) * S((XE1 - x) / (XE1 - XE0)) * S((y + 79.6) / 1.0)

SUELO = re.compile(r"^(Plaza_|Verde_|Acera_|Camino_|Bordillos_|Jardin|AreaVerde_|Parqueadero_|Calle_|Estacionamiento_|Cancha_)")
FIJOS = {"Arbol_001", "Arbol_002", "Fondo", "Lote_Campus", "Terreno_Relieve"}
# líneas de corte del suelo: incluyen los bordes de cada tramo, para que ninguna cara junte plano y pendiente
CORTES_X = [XA + W * k / 4 for k in range(5)] + [XE0 + (XE1 - XE0) * k / 3 for k in range(4)]
CORTES_Y = [YN - WN * k / 3 for k in range(4)] + [-79.6, -78.6]
forma = lambda x, y: h(x, y) / H          # 0..1
# los bordillos son delgados: con menos cortes basta (cada corte en una pieza cuesta ~8 triángulos)
CORTES_X_BORD = [XA, XA + W / 2, XA + W, XE0, XE1]
CORTES_Y_BORD = [YN - WN, YN]

def caja_mundo(o):
    bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
    return min(v.x for v in bb), max(v.x for v in bb), min(v.y for v in bb), max(v.y for v in bb)

def en_zona(o):
    x0, x1, y0, y1 = caja_mundo(o)
    return x1 > XA and x0 < XE1 and y0 < YN and y1 > -79.6

def deformar(o, cortar):
    """Lleva cada vértice (en mundo) a su altura base + H_TOTAL·forma. Si cortar, antes parte la malla en las
    líneas de la pendiente (sobre la geometría base, para que los vértices nuevos queden bien interpolados)."""
    bm = bmesh.new(); bm.from_mesh(o.data); bm.transform(o.matrix_world)
    for v in bm.verts:
        v.co.z -= YA * forma(v.co.x, v.co.y)
    if cortar:
        x0, x1, y0, y1 = caja_mundo(o)
        def en(xa, xb, ya, yb):   # solo las caras que tocan la zona que cambia de altura
            fs = [f for f in bm.faces if any(xa <= v.co.x <= xb and ya <= v.co.y <= yb for v in f.verts)]
            es = {e for f in fs for e in f.edges}; vs = {v for f in fs for v in f.verts}
            return list(vs) + list(es) + fs
        bordillo = o.name.startswith("Bordillos_")
        for cx in (CORTES_X_BORD if bordillo else CORTES_X):
            if x0 < cx < x1:
                bmesh.ops.bisect_plane(bm, geom=en(cx - 30, cx + 30, -80.0, YN + 1), plane_co=(cx, 0, 0), plane_no=(1, 0, 0))
        for cy in (CORTES_Y_BORD if bordillo else CORTES_Y):
            if y0 < cy < y1:
                bmesh.ops.bisect_plane(bm, geom=en(XA - 1, XE1 + 1, cy - 30, cy + 30), plane_co=(0, cy, 0), plane_no=(0, 1, 0))
    for v in bm.verts:
        v.co.z += H_TOTAL * forma(v.co.x, v.co.y)
    bm.transform(o.matrix_world.inverted())
    bm.to_mesh(o.data); bm.free(); o.data.update()

def familia(o):
    return [o] + [c for c in o.children_recursive if c.type == "MESH"]

def base(o):
    """Alturas h bajo los vértices de apoyo (los más bajos, hasta 0,4 m sobre el mínimo) del objeto y sus hijos."""
    ws = [m.matrix_world @ v.co for m in familia(o) if m.type == "MESH" for v in m.data.vertices]
    previo = lambda w: w.z - h(w.x, w.y) * YA / H          # altura sin el relieve ya aplicado
    z0 = min((previo(w) for w in ws), default=0.0)
    hs = [h(w.x, w.y) for w in ws if previo(w) < z0 + 0.4]
    return hs or [h(*o.matrix_world.translation.xy)]

if H < 0.01:
    raise SystemExit(f"El relieve ya tiene {YA} m en este .blend: no hay nada que sumar.")
bpy.context.scene["relieve_academico"] = H_TOTAL
PRIMERA_VEZ = YA == 0

# ---------------------------------------------------------------- 0. (solo la primera vez) Biblioteca relativa al suelo y talud
def preparar():
    cam = OBJ["Camino_Rampas_Biblioteca"]                     # zócalo y rampas: 15 cm sobre el terreno
    for v in cam.data.vertices:
        v.co.z *= 0.3
    v6 = OBJ["Verde_Academico_06"]                            # el césped ya no lleva su propia loma
    for v in v6.data.vertices:
        if (v6.matrix_world @ v.co).z > 0.1:
            v.co.z = (v6.matrix_world.inverted() @ Vector((0, 0, 0.2))).z
    det = OBJ["EDIF_05_detalles"]                             # puertas de vidrio: bajan hasta el zócalo
    iv = [m.name for m in det.data.materials].index("M_Ventanas")
    for p in det.data.polygons:
        if p.material_index == iv:
            for i in p.vertices:
                w = det.matrix_world @ det.data.vertices[i].co
                if abs(w.z - 0.5) < 0.02:
                    w.z = 0.12
                    det.data.vertices[i].co = det.matrix_world.inverted() @ w

    # talud de césped a lo largo de la vía, con rampas de baldosa donde los caminos suben al bloque
    X_TOPE = XA + W + 0.6
    m = Malla(["M_AreaVerde"])
    for y0, y1 in ((-62.7, -40.1), (-36.2, -23.6), (-18.2, 22.1)):
        m.prisma([(XA, y0), (X_TOPE, y0), (X_TOPE, y1), (XA, y1)], 0.0, 0.05, "M_AreaVerde")
    nuevo_objeto("Verde_Talud_Via", m.malla("Verde_Talud_Via"), "AreasVerdes")
    m = Malla(["M_Terracota"])
    for y0, y1 in ((-39.8, -36.5), (-23.3, -18.5)):
        m.prisma([(XA, y0), (X_TOPE + 1.0, y0), (X_TOPE + 1.0, y1), (XA, y1)], 0.0, 0.06, "M_Terracota")
    nuevo_objeto("Acera_Rampas_Talud", m.malla("Acera_Rampas_Talud"), "Calles")

if PRIMERA_VEZ:
    preparar()

# ---------------------------------------------------------------- 1. suelo y objetos
antes = triangulos()
suelo, rigidos, flexibles = [], [], []
for o in list(OBJ):
    if o.parent or o.name in FIJOS or o.type not in ("MESH", "EMPTY") or not en_zona(o):
        continue
    if o.type == "MESH" and SUELO.match(o.name):
        deformar(o, cortar=True); suelo.append(o.name)
        continue
    hs = base(o)
    if max(hs) < 0.01:
        continue
    if max(hs) - min(hs) < 0.15 or o.type == "EMPTY":
        o.location.z += min(hs); rigidos.append(o.name)
    else:
        for m in familia(o):
            deformar(m, cortar=False)
        flexibles.append(o.name)
print("suelo deformado:", len(suelo), "| suben enteros:", len(rigidos), "| siguen el terreno:", flexibles)

# ---------------------------------------------------------------- 2. muro de contención en el borde sur
xs = sorted(set([XA + W * k / 4 for k in range(5)] + [XE0 + (XE1 - XE0) * k / 3 for k in range(4)]))
m = Malla(["M_Alero"])
y0, y1 = Y_SUR - 0.25, Y_SUR + 0.02
for a, b in zip(xs, xs[1:]):
    ha, hb = h(a, Y_SUR) * H_TOTAL / H + 0.08, h(b, Y_SUR) * H_TOTAL / H + 0.08
    pa = [(a, y0, -0.6), (a, y1, -0.6), (a, y1, ha), (a, y0, ha)]
    pb = [(b, y0, -0.6), (b, y1, -0.6), (b, y1, hb), (b, y0, hb)]
    m.cara([pa[0], pb[0], pb[3], pa[3]], 0)    # cara sur
    m.cara([pa[3], pb[3], pb[2], pa[2]], 0)    # corona
    m.cara([pa[1], pa[2], pb[2], pb[1]], 0)    # cara norte (casi enterrada)
nuevo_objeto("Muro_Contencion_Sur", m.malla("Muro_Contencion_Sur"), "Terreno")

# bordillo de hormigón al pie del talud, a lo largo de la vía (marca dónde empieza a subir)
m = Malla(["M_Alero"])
m.caja(XA - 0.25, XA, -78.0, 22.1, 0.0, 0.22, "M_Alero")
nuevo_objeto("Bordillos_Talud_Via", m.malla("Bordillos_Talud_Via"), "Senderos_Bordillos")

print("triángulos agregados por los cortes y el muro:", triangulos() - antes)
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
exportar(argv[0], argv[1:]) if argv else exportar()
