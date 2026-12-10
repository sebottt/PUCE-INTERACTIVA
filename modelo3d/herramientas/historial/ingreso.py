"""Relieve y profundidad de la zona de ingreso del campus, según las fotos.

Uso: blender -b PUCESD_mapa3d.blend --python ingreso.py -- <salida.blend> <salida.glb> [copias.glb...]
Coordenadas de Blender: X hacia el este, Y hacia el norte, Z hacia arriba (metros).
"""
import bpy, bmesh, math, sys, shutil
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index("--") + 1:]
SALIDA_BLEND, SALIDA_GLB, COPIAS = argv[0], argv[1], argv[2:]
OBJ = bpy.data.objects

# ---------------------------------------------------------------- materiales
def lineal(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1.0]

def material(nombre, hexa=None, rugosidad=0.85):
    m = bpy.data.materials.get(nombre)
    if m is None:
        m = bpy.data.materials.new(nombre)
        m.use_nodes = True
        bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        bsdf.inputs[0].default_value = lineal(hexa)
        bsdf.inputs["Roughness"].default_value = rugosidad
        bsdf.inputs["Metallic"].default_value = 0.0
        m.diffuse_color = lineal(hexa)
        m.use_backface_culling = False
    return m

# Nuevos: colores de la paleta PUCE del código (tinte = mezcla con blanco, sombra = con negro)
NUEVOS = {
    "M_Terracota": "#ed9e6a",         # tinte(naranja, 0.62): aceras de baldosa
    "M_BordilloAmarillo": "#eeb433",  # tinte(ambar, 0.8): bordillo pintado
    "M_MetalOscuro": "#30302f",       # sombra(gris, 0.55): perfiles, postes, rejas
    "M_Acero": "#c4c4c4",             # tinte(gris, 0.35): torniquetes de acero
    "M_Alero": "#a3a3a2",             # tinte(gris, 0.55): aleros y losas grises
    "M_Letras": "#575756",            # gris PUCE: letreros en relieve
}
for n, h in NUEVOS.items():
    material(n, h)

# ---------------------------------------------------------------- utilidades de geometría
class Malla:
    """Acumula geometría en coordenadas de mundo, con un índice de material por cara."""
    def __init__(self, materiales):
        self.mats = list(materiales)
        self.bm = bmesh.new()

    def mi(self, nombre):
        return self.mats.index(nombre)

    def cara(self, pts, mi):
        vs = [self.bm.verts.new(p) for p in pts]
        f = self.bm.faces.new(vs)
        f.material_index = mi
        return f

    def caja_ejes(self, c, ax, ay, az, mat):
        """Caja orientada: centro y semiejes (vectores)."""
        c, ax, ay, az = Vector(c), Vector(ax), Vector(ay), Vector(az)
        p = [c + sx * ax + sy * ay + sz * az for sz in (-1, 1) for sy in (-1, 1) for sx in (-1, 1)]
        vs = [self.bm.verts.new(q) for q in p]
        for idx in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
            self.bm.faces.new([vs[i] for i in idx]).material_index = self.mi(mat)

    def caja(self, x0, x1, y0, y1, z0, z1, mat):
        self.caja_ejes(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
                       ((x1 - x0) / 2, 0, 0), (0, (y1 - y0) / 2, 0), (0, 0, (z1 - z0) / 2), mat)

    def viga(self, p1, p2, ancho, alto, mat):
        """Caja de sección ancho x alto entre dos puntos."""
        p1, p2 = Vector(p1), Vector(p2)
        d = p2 - p1
        u = d.cross(Vector((0, 0, 1)))
        if u.length < 1e-6:
            u = Vector((1, 0, 0))
        u.normalize()
        v = u.cross(d).normalized()
        self.caja_ejes((p1 + p2) / 2, d / 2, u * ancho / 2, v * alto / 2, mat)

    def prisma(self, poli, z0, z1, mat_tapa, mat_lado=None):
        """Extruye un polígono 2D (cualquier sentido) entre z0 y z1."""
        if area(poli) < 0:
            poli = poli[::-1]
        abajo = [self.bm.verts.new((x, y, z0)) for x, y in poli]
        arriba = [self.bm.verts.new((x, y, z1)) for x, y in poli]
        self.bm.faces.new(arriba).material_index = self.mi(mat_tapa)
        self.bm.faces.new(abajo[::-1]).material_index = self.mi(mat_tapa)
        ml = self.mi(mat_lado or mat_tapa)
        n = len(poli)
        for i in range(n):
            j = (i + 1) % n
            self.bm.faces.new([abajo[i], abajo[j], arriba[j], arriba[i]]).material_index = ml

    def cilindro(self, c, r0, r1, z0, z1, n, mat):
        cx, cy = c
        abajo = [self.bm.verts.new((cx + r0 * math.cos(2 * math.pi * k / n), cy + r0 * math.sin(2 * math.pi * k / n), z0)) for k in range(n)]
        arriba = [self.bm.verts.new((cx + r1 * math.cos(2 * math.pi * k / n), cy + r1 * math.sin(2 * math.pi * k / n), z1)) for k in range(n)]
        m = self.mi(mat)
        self.bm.faces.new(arriba).material_index = m
        self.bm.faces.new(abajo[::-1]).material_index = m
        for k in range(n):
            j = (k + 1) % n
            self.bm.faces.new([abajo[k], abajo[j], arriba[j], arriba[k]]).material_index = m

    def bola(self, c, rx, ry, rz, mat, seg=6, anillos=3):
        c = Vector(c)
        polo_s = self.bm.verts.new(c + Vector((0, 0, -rz)))
        polo_n = self.bm.verts.new(c + Vector((0, 0, rz)))
        filas = []
        for i in range(1, anillos):
            th = math.pi * i / anillos - math.pi / 2
            fase = (math.pi / seg) * (i % 2)
            filas.append([self.bm.verts.new(c + Vector((rx * math.cos(th) * math.cos(2 * math.pi * k / seg + fase),
                                                         ry * math.cos(th) * math.sin(2 * math.pi * k / seg + fase),
                                                         rz * math.sin(th)))) for k in range(seg)])
        m = self.mi(mat)
        for k in range(seg):
            j = (k + 1) % seg
            self.bm.faces.new([polo_s, filas[0][j], filas[0][k]]).material_index = m
            self.bm.faces.new([polo_n, filas[-1][k], filas[-1][j]]).material_index = m
        for a, b in zip(filas, filas[1:]):
            for k in range(seg):
                j = (k + 1) % seg
                self.bm.faces.new([a[k], a[j], b[j], b[k]]).material_index = m

    def malla(self, nombre):
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces[:])
        me = bpy.data.meshes.new(nombre)
        self.bm.to_mesh(me)
        self.bm.free()
        for n in self.mats:
            me.materials.append(bpy.data.materials[n])
        for p in me.polygons:
            p.use_smooth = False
        return me

def area(poli):
    return sum(poli[i][0] * poli[(i + 1) % len(poli)][1] - poli[(i + 1) % len(poli)][0] * poli[i][1] for i in range(len(poli))) / 2

def desplazar(poli, d):
    """Polígono desplazado hacia afuera d metros (inglete limitado)."""
    if area(poli) < 0:
        poli = poli[::-1]
    n = len(poli)
    res = []
    for i in range(n):
        a, b, c = Vector(poli[i - 1]), Vector(poli[i]), Vector(poli[(i + 1) % n])
        e1, e2 = (b - a).normalized(), (c - b).normalized()
        n1, n2 = Vector((e1.y, -e1.x)), Vector((e2.y, -e2.x))
        bis = n1 + n2
        if bis.length < 1e-6:
            bis = n1
        bis.normalize()
        coseno = max(0.35, bis.dot(n1))
        p = b + bis * (d / coseno)
        res.append((p.x, p.y))
    return res

def recortar(poli, xs, lado):
    """Sutherland-Hodgman contra x <= xs (lado=-1) o x >= xs (lado=1)."""
    dentro = (lambda p: p[0] <= xs) if lado < 0 else (lambda p: p[0] >= xs)
    res = []
    for i in range(len(poli)):
        a, b = poli[i - 1], poli[i]
        if dentro(b):
            if not dentro(a):
                t = (xs - a[0]) / (b[0] - a[0]); res.append((xs, a[1] + t * (b[1] - a[1])))
            res.append(b)
        elif dentro(a):
            t = (xs - a[0]) / (b[0] - a[0]); res.append((xs, a[1] + t * (b[1] - a[1])))
    return res

def coleccion_de(nombre):
    return bpy.data.collections[nombre]

def nuevo_objeto(nombre, me, coleccion, padre=None):
    viejo = OBJ.get(nombre)
    if viejo:
        bpy.data.objects.remove(viejo, do_unlink=True)
    ob = bpy.data.objects.new(nombre, me)
    coleccion_de(coleccion).objects.link(ob)
    if padre:
        ob.parent = OBJ[padre]
        ob.matrix_parent_inverse = OBJ[padre].matrix_world.inverted()
    return ob

def reemplazar_malla(nombre, me):
    """Cambia la geometría de un objeto existente sin tocar su nombre, padre ni hijos."""
    ob = OBJ[nombre]
    me.transform(ob.matrix_world.inverted())
    vieja = ob.data
    nombre_malla = vieja.name
    ob.data = me
    if vieja.users == 0:
        bpy.data.meshes.remove(vieja)
    me.name = nombre_malla
    return ob

def texto_a_malla(cuerpo, tam, extruir, matriz, malla, mat, alinear="LEFT"):
    """Agrega texto 3D a una Malla. Devuelve el ancho y alto del bloque (sin transformar)."""
    cu = bpy.data.curves.new("tmp", "FONT")
    cu.body, cu.size, cu.extrude, cu.resolution_u = cuerpo, tam, extruir, 1
    cu.align_x, cu.space_line = alinear, 0.95
    ob = bpy.data.objects.new("tmp", cu)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.update()
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    me = bpy.data.meshes.new_from_object(ev)
    xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]
    x0, y0 = min(xs), min(ys)
    ancho, alto = max(xs) - x0, max(ys) - y0
    tmp = bmesh.new(); tmp.from_mesh(me)
    bmesh.ops.dissolve_limit(tmp, angle_limit=math.radians(2), verts=tmp.verts[:], edges=tmp.edges[:])
    bmesh.ops.translate(tmp, vec=(-x0, -y0, 0), verts=tmp.verts[:])
    tmp.transform(matriz)
    m = malla.mi(mat)
    mapa = {v: malla.bm.verts.new(v.co) for v in tmp.verts}
    for f in tmp.faces:
        malla.bm.faces.new([mapa[v] for v in f.verts]).material_index = m
    tmp.free()
    bpy.data.objects.remove(ob); bpy.data.curves.remove(cu); bpy.data.meshes.remove(me)
    return ancho, alto

def plano_texto(origen, derecha, normal):
    """Matriz que lleva el plano XY del texto a un plano vertical: X -> derecha, Y -> arriba."""
    x = Vector(derecha).normalized(); z = Vector(normal).normalized(); y = z.cross(x)
    m = Matrix((x, y, z)).transposed().to_4x4()
    m.translation = Vector(origen)
    return m

# ================================================================ 1. Pórtico de ingreso
X_FRENTE, X_FONDO = -277.5, -275.4        # cara a la calle y cara interior de la viga
Y_SUR, Y_NORTE, Z_VIGA = 31.2, 40.95, (3.9, 5.2)
m = Malla(["M_Letrero"])
m.caja(X_FRENTE, X_FONDO, Y_SUR, Y_NORTE, *Z_VIGA, "M_Letrero")
m.caja(X_FRENTE + 0.12, X_FONDO - 0.12, Y_SUR + 0.12, Y_NORTE - 0.12, Z_VIGA[0] - 0.06, Z_VIGA[0], "M_Letrero")  # remate inferior
reemplazar_malla("PORTICO_INGRESO", m.malla("PORTICO_INGRESO"))

m = Malla(["M_Letrero"])
for yc in (31.85, 40.4):
    m.caja(-276.95, -275.95, yc - 0.5, yc + 0.5, 0.0, Z_VIGA[0], "M_Letrero")
    for z in (1.3, 2.6):  # juntas de paneles: una franja apenas saliente
        m.caja(-276.98, -275.92, yc - 0.53, yc + 0.53, z - 0.03, z + 0.03, "M_Letrero")
reemplazar_malla("PORTICO_INGRESO_postes", m.malla("PORTICO_INGRESO_postes"))

# Letrero en relieve sobre la cara que da a la calle (mirando al oeste)
letras = Malla(["M_Letras"])
normal, derecha = Vector((-1, 0, 0)), Vector((0, -1, 0))
x_letras = X_FRENTE - 0.03  # letras planas, separadas 3 cm de la viga
prueba = Malla(["M_Letras"])
wa, ha = texto_a_malla("Pontificia Universidad\nCatólica del Ecuador", 0.30, 0.0, Matrix(), prueba, "M_Letras")
wb, hb = texto_a_malla("SANTO\nDOMINGO", 0.46, 0.0, Matrix(), prueba, "M_Letras")
prueba.bm.free()
SEP = 0.32
total = wa + 2 * SEP + wb
y_ini = 36.0 + total / 2            # borde izquierdo (norte) del conjunto
zc = sum(Z_VIGA) / 2
texto_a_malla("Pontificia Universidad\nCatólica del Ecuador", 0.30, 0.0,
              plano_texto((x_letras, y_ini, zc - ha / 2), derecha, normal), letras, "M_Letras")
texto_a_malla("SANTO\nDOMINGO", 0.46, 0.0,
              plano_texto((x_letras, y_ini - wa - 2 * SEP, zc - hb / 2), derecha, normal), letras, "M_Letras")
nuevo_objeto("PORTICO_INGRESO_letras", letras.malla("PORTICO_INGRESO_letras"), "Edificios", "PORTICO_INGRESO")
m = Malla(["M_Letras"])
y_bar = y_ini - wa - SEP
m.caja(X_FRENTE - 0.03, X_FRENTE + 0.01, y_bar - 0.025, y_bar + 0.025, zc - 0.45, zc + 0.45, "M_Letras")
reemplazar_malla("PORTICO_INGRESO_franja", m.malla("PORTICO_INGRESO_franja"))

# ================================================================ 2. Marquesina de acceso y torniquetes
CX0, CX1, CY0, CY1 = -275.4, -271.9, 34.6, 39.0
m = Malla(["M_MetalOscuro"])
m.caja(CX0, CX1, CY0, CY1, 2.82, 2.95, "M_MetalOscuro")                       # cubierta
for x0, x1, y0, y1 in ((CX0, CX1, CY0, CY0 + 0.08), (CX0, CX1, CY1 - 0.08, CY1),
                       (CX0, CX0 + 0.08, CY0, CY1), (CX1 - 0.08, CX1, CY0, CY1)):
    m.caja(x0, x1, y0, y1, 2.62, 3.0, "M_MetalOscuro")                         # faldón
for x, y in ((CX0 + 0.1, CY0 + 0.1), (CX1 - 0.1, CY0 + 0.1), (CX1 - 0.1, CY1 - 0.1)):
    m.caja(x - 0.06, x + 0.06, y - 0.06, y + 0.06, 0.0, 2.62, "M_MetalOscuro")  # columnas
for y in (CY0 + 0.04,):                                                         # rejilla lateral sur
    for k in range(12):
        xx = CX0 + 0.2 + k * 0.28
        m.caja(xx - 0.02, xx + 0.02, y - 0.02, y + 0.02, 0.0, 2.62, "M_MetalOscuro")
reemplazar_malla("ACCESO_CARNET", m.malla("ACCESO_CARNET"))

m = Malla(["M_Acero", "M_CubiertaTranslucida"])
POSTES_T = [34.9, 35.85, 36.75, 37.7, 38.6]
for i, y in enumerate(POSTES_T):
    m.cilindro((-273.9, y), 0.13, 0.13, 0.0, 1.0, 8, "M_Acero")
    for s in (-1, 1):  # aletas de vidrio hacia cada carril
        vecino = POSTES_T[i + s] if 0 <= i + s < len(POSTES_T) else None
        if vecino is None:
            continue
        y0 = y + s * 0.13
        y1 = y + s * 0.13 + s * 0.3
        m.caja(-273.92, -273.88, min(y0, y1), max(y0, y1), 0.35, 0.95, "M_CubiertaTranslucida")
reemplazar_malla("ACCESO_CARNET_torniquetes", m.malla("ACCESO_CARNET_torniquetes"))

# isla amarilla bajo la garita
isla = []
cx0, cx1, cy0, cy1, rr = -275.65, -269.85, 38.72, 41.22, 1.1
for (ccx, ccy, a0) in ((cx1 - rr, cy0 + rr, -90), (cx1 - rr, cy1 - rr, 0), (cx0 + rr, cy1 - rr, 90), (cx0 + rr, cy0 + rr, 180)):
    for k in range(5):
        a = math.radians(a0 + 90 * k / 4)
        isla.append((ccx + rr * math.cos(a), ccy + rr * math.sin(a)))
m = Malla(["M_Bordillo", "M_BordilloAmarillo"])
m.prisma(isla, 0.0, 0.17, "M_Bordillo", "M_BordilloAmarillo")
nuevo_objeto("Bordillos_Isla_Garita", m.malla("Bordillos_Isla_Garita"), "Senderos_Bordillos")

# ================================================================ 3. Suelo: acera de baldosa y franja verde norte
ACERA = [(-272.5, 30.5), (-234.5, 30.5), (-234.5, 23.3), (-227.75, 23.3), (-227.75, 32.1), (-228.6, 34.5),
         (-230.0, 35.45), (-233.9, 36.2), (-270.0, 34.45), (-272.5, 34.45)]
m = Malla(["M_Terracota", "M_Bordillo"])
m.prisma(ACERA, 0.0, 0.15, "M_Terracota", "M_Bordillo")
nuevo_objeto("Acera_Ingreso_Terracota", m.malla("Acera_Ingreso_Terracota"), "Calles")

FRANJA = [(-274.0, 44.62), (-239.9, 46.32), (-211.2, 47.82), (-211.2, 49.18), (-240.0, 48.0), (-274.0, 46.33)]
m = Malla(["M_AreaVerde", "M_Bordillo"])
m.prisma(FRANJA, 0.0, 0.15, "M_AreaVerde", "M_Bordillo")
nuevo_objeto("Verde_Ingreso_Norte", m.malla("Verde_Ingreso_Norte"), "AreasVerdes")

def y_franja(x):
    """Centro de la franja verde a la altura x."""
    def lerp(p, q):
        t = (x - p[0]) / (q[0] - p[0]); return p[1] + t * (q[1] - p[1])
    sur = lerp(FRANJA[0], FRANJA[1]) if x < -239.9 else lerp(FRANJA[1], FRANJA[2])
    norte = lerp(FRANJA[5], FRANJA[4]) if x < -240.0 else lerp(FRANJA[4], FRANJA[3])
    return (sur + norte) / 2

# bordillo pintado de amarillo: copia apenas más grande de los bordillos existentes de la vía y de la isla
bor = OBJ["Bordillos_Senderos"]
bmb = bmesh.new(); bmb.from_mesh(bor.data); bmb.transform(bor.matrix_world)
vistos, amarillos = set(), Malla(["M_BordilloAmarillo"])
for v in bmb.verts:
    if v.index in vistos:
        continue
    pila, comp = [v], []
    while pila:
        a = pila.pop()
        if a.index in vistos:
            continue
        vistos.add(a.index); comp.append(a)
        pila.extend(e.other_vert(a) for e in a.link_edges)
    xs = [a.co.x for a in comp]; ys = [a.co.y for a in comp]
    via = min(xs) > -273 and max(xs) < -210 and min(ys) > 44.2 and max(ys) < 48.0 and max(xs) - min(xs) > 20
    isla_g = min(xs) > -274.7 and max(xs) < -269.6 and min(ys) > 37.7 and max(ys) < 44.7
    if not (via or isla_g):
        continue
    c = sum((a.co for a in comp), Vector()) / len(comp)
    nuevos = {}
    for a in comp:
        p = a.co.copy()
        p.x = c.x + (p.x - c.x) * 1.004; p.y = c.y + (p.y - c.y) * 1.08; p.z += 0.004
        nuevos[a] = amarillos.bm.verts.new(p)
    caras = {f for a in comp for f in a.link_faces}
    for f in caras:
        amarillos.bm.faces.new([nuevos[a] for a in f.verts]).material_index = 0
bmb.free()
nuevo_objeto("Bordillos_Amarillos_Ingreso", amarillos.malla("Bordillos_Amarillos_Ingreso"), "Senderos_Bordillos")

# ================================================================ 4. EDIF_02: dos plantas junto a la capilla, ala de una planta
ed = OBJ["EDIF_02"]
tapa = max(ed.data.polygons, key=lambda p: p.normal.z * p.area)
HUELLA = [tuple((ed.matrix_world @ ed.data.vertices[i].co).xy) for i in tapa.vertices]
X_CORTE = -257.4
DOS = recortar(HUELLA, X_CORTE, -1)   # bloque de dos plantas
UNA = recortar(HUELLA, X_CORTE, 1)    # ala de una planta
H2, H1 = 7.0, 3.9
m = Malla(["M_Edificio", "M_Alero"])
m.prisma(DOS, 0.0, H2, "M_Edificio")
m.prisma(UNA, 0.0, H1, "M_Edificio")
m.prisma(desplazar(DOS, 0.6), 3.35, 3.65, "M_Alero")      # losa del segundo piso
m.prisma(desplazar(DOS, 0.8), 6.65, 7.05, "M_Alero")      # alero de cubierta
m.prisma(desplazar(UNA, 0.7), 3.55, 3.95, "M_Alero")      # alero del ala
reemplazar_malla("EDIF_02", m.malla("EDIF_02"))

techo = OBJ["EDIF_02_techo"]
mw = techo.matrix_world.copy(); mw.translation.z -= 1.75; techo.matrix_world = mw

def exterior(poli):
    return poli if area(poli) > 0 else poli[::-1]

def ventanas(malla, poli, z0, z1, omitir_borde, puerta=None):
    poli = exterior(poli)
    for i in range(len(poli)):
        a, b = Vector(poli[i]), Vector(poli[(i + 1) % len(poli)])
        largo = (b - a).length
        if largo < 3.0 or omitir_borde(a, b):
            continue
        d = (b - a) / largo
        n = Vector((d.y, -d.x))
        ancho, paso = 1.4, 2.9
        k = int((largo - 2.0 - ancho) // paso) + 1
        if k <= 0:
            continue
        t0 = (largo - ((k - 1) * paso + ancho)) / 2 + ancho / 2
        for j in range(k):
            c = a + d * (t0 + j * paso)
            if puerta and puerta[0] <= c.x <= puerta[1] and n.y > 0.7:
                continue
            centro = Vector((c.x, c.y, (z0 + z1) / 2)) + Vector((n.x, n.y, 0)) * 0.02
            malla.caja_ejes(centro, Vector((d.x, d.y, 0)) * ancho / 2, Vector((n.x, n.y, 0)) * 0.04,
                            Vector((0, 0, (z1 - z0) / 2)), malla.mats[0])

es_corte = lambda a, b: abs(a.x - X_CORTE) < 0.01 and abs(b.x - X_CORTE) < 0.01
PUERTA = (-266.3, -263.3)
m = Malla(["M_Ventanas"])
ventanas(m, DOS, 1.0, 2.4, es_corte, PUERTA)
ventanas(m, UNA, 1.0, 2.4, es_corte)
reemplazar_malla("EDIF_02_ventanas_1", m.malla("EDIF_02_ventanas_1"))
m = Malla(["M_Ventanas"])
ventanas(m, DOS, 4.3, 5.7, lambda a, b: False)
reemplazar_malla("EDIF_02_ventanas_2", m.malla("EDIF_02_ventanas_2"))

# fachada norte del bloque de dos plantas: puerta, balcón y gabinete contra incendios
def en_fachada_norte(x):
    a, b = (-268.01, 29.92), (-241.95, 31.34)
    return a[1] + (x - a[0]) * (b[1] - a[1]) / (b[0] - a[0])
dn = (Vector((-241.95, 31.34)) - Vector((-268.01, 29.92))).normalized()
nn = Vector((-dn.y, dn.x))  # hacia el norte
def sobre_fachada(x, salida, z0, z1, ancho, fondo, malla, mat):
    base = Vector((x, en_fachada_norte(x)))
    c = base + nn * (salida)
    malla.caja_ejes((c.x, c.y, (z0 + z1) / 2), Vector((dn.x, dn.y, 0)) * ancho / 2,
                    Vector((nn.x, nn.y, 0)) * fondo / 2, Vector((0, 0, (z1 - z0) / 2)), mat)
m = Malla(["M_Madera", "M_Alero", "M_MetalOscuro", "M_Hidrante", "M_Ventanas"])
xp = sum(PUERTA) / 2
sobre_fachada(xp, 0.03, 0.0, 2.6, 2.0, 0.1, m, "M_Madera")              # puerta de madera
sobre_fachada(xp, 0.06, 1.3, 2.3, 1.2, 0.04, m, "M_Ventanas")          # vidrio de la puerta
sobre_fachada(xp, 0.07, 2.6, 2.75, 2.3, 0.16, m, "M_Alero")             # dintel
X_BAL = (-268.0, -262.4)
xb = sum(X_BAL) / 2
sobre_fachada(xb, 0.65, 3.35, 3.6, X_BAL[1] - X_BAL[0], 1.3, m, "M_Alero")  # losa del balcón
for t in (-1, 1):                                                         # barandas laterales
    xx = xb + t * (X_BAL[1] - X_BAL[0]) / 2 - t * 0.03
    sobre_fachada(xx, 0.65, 4.5, 4.55, 0.05, 1.3, m, "M_MetalOscuro")
sobre_fachada(xb, 1.27, 4.5, 4.55, X_BAL[1] - X_BAL[0], 0.05, m, "M_MetalOscuro")  # pasamanos
for k in range(9):                                                        # parantes
    xx = X_BAL[0] + 0.1 + k * (X_BAL[1] - X_BAL[0] - 0.2) / 8
    sobre_fachada(xx, 1.27, 3.6, 4.5, 0.04, 0.04, m, "M_MetalOscuro")
sobre_fachada(-249.0, 0.08, 1.0, 1.75, 0.6, 0.15, m, "M_Hidrante")        # gabinete contra incendios
nuevo_objeto("EDIF_02_detalles", m.malla("EDIF_02_detalles"), "Edificios", "EDIF_02")

# ================================================================ 5. Capilla: vigas de madera en la punta
cx, cy, zc_apex = -271.85, 26.56, 10.4
m = Malla(["M_Madera"])
for k in range(8):
    a = 2 * math.pi * k / 8 + 0.2
    d = Vector((math.cos(a), math.sin(a), 0))
    p1 = Vector((cx, cy, zc_apex - 0.9)) + d * 0.85
    p2 = Vector((cx, cy, zc_apex + 0.9)) - d * 0.55
    m.viga(p1, p2, 0.12, 0.12, "M_Madera")
nuevo_objeto("QUIOSCO_INGRESO_vigas", m.malla("QUIOSCO_INGRESO_vigas"), "Edificios", "QUIOSCO_INGRESO")

# ================================================================ 6. Mobiliario: maceteros, postes de luz, rejas, vegetación
m = Malla(["M_Madera", "M_MetalOscuro", "M_Tronco", "M_Arbol"])
for x in (-265.0, -255.0, -245.0, -235.0):
    y = 40.1
    m.caja(x - 0.45, x + 0.45, y - 0.45, y + 0.45, 0.0, 0.9, "M_Madera")
    for sx in (-1, 1):
        for sy in (-1, 1):
            m.caja(x + sx * 0.45 - 0.03, x + sx * 0.45 + 0.03, y + sy * 0.45 - 0.03, y + sy * 0.45 + 0.03, 0.0, 0.92, "M_MetalOscuro")
    m.cilindro((x, y), 0.05, 0.04, 0.9, 2.1, 5, "M_Tronco")
    m.bola((x, y, 2.55), 0.7, 0.7, 0.65, "M_Arbol", seg=6, anillos=3)
nuevo_objeto("Maceteros_Ingreso", m.malla("Maceteros_Ingreso"), "Equipamiento")

m = Malla(["M_MetalOscuro", "M_Edificio"])
for x, y, giro in ((-267.5, 34.1, 90), (-253.5, 34.85, 90), (-239.5, 35.6, 90), (-229.2, 31.0, 0), (-271.0, 45.4, -90)):
    m.cilindro((x, y), 0.11, 0.07, 0.15, 8.2, 6, "M_MetalOscuro")
    d = Vector((math.cos(math.radians(giro)), math.sin(math.radians(giro)), 0))
    top = Vector((x, y, 8.0))
    fin = top + d * 1.3 + Vector((0, 0, 0.25))
    m.viga(top, fin, 0.07, 0.07, "M_MetalOscuro")
    m.caja_ejes(fin + d * 0.2 - Vector((0, 0, 0.05)), d * 0.32, Vector((-d.y, d.x, 0)) * 0.13, Vector((0, 0, 0.06)), "M_MetalOscuro")
    m.caja_ejes(fin + d * 0.2 - Vector((0, 0, 0.115)), d * 0.26, Vector((-d.y, d.x, 0)) * 0.09, Vector((0, 0, 0.008)), "M_Edificio")
nuevo_objeto("Postes_Luz_Ingreso", m.malla("Postes_Luz_Ingreso"), "Equipamiento")

REJA = [(-278.94, 46.44), (-274.32, 46.44), (-251.71, 47.77), (-240.41, 48.29), (-229.11, 48.8), (-211.64, 49.32)]
m = Malla(["M_MetalOscuro"])
for a, b in zip(REJA, REJA[1:]):
    for z in (0.2, 2.05):
        m.viga((a[0], a[1], z), (b[0], b[1], z), 0.06, 0.07, "M_MetalOscuro")
nuevo_objeto("REJA_Norte_rieles", m.malla("REJA_Norte_rieles"), "Equipamiento", "REJA_Norte")

m = Malla(["M_Tronco", "M_Arbol"])
for i, x in enumerate((-268.5, -260.0, -251.5, -243.0, -234.0, -225.0, -216.0)):
    y = y_franja(x)
    m.cilindro((x, y), 0.17, 0.13, 0.15, 4.6, 6, "M_Tronco")
    giro = math.radians(15 + 23 * i)                       # cada palmera abre su abanico distinto
    plano = Vector((math.cos(giro), math.sin(giro), 0))
    perp = Vector((-plano.y, plano.x, 0))
    for k in range(9):                                     # palmera de abanico (ravenala)
        ang = math.radians(-64 + 16 * k)
        dirh = plano * math.sin(ang) + Vector((0, 0, math.cos(ang)))
        base = Vector((x, y, 4.5))
        punta = base + dirh * 2.4
        medio = base + dirh * 1.4
        w = perp * 0.03
        lado = plano * math.cos(ang) * 0.28 - Vector((0, 0, math.sin(ang) * 0.28))
        pts = [base, medio + lado, punta, medio - lado]
        m.cara(pts, 1)  # hoja plana: los materiales del modelo son de doble cara
nuevo_objeto("Palmeras_Ingreso", m.malla("Palmeras_Ingreso"), "Arboles")

m = Malla(["M_Arbol", "M_Flores"])
for i, x in enumerate([-272.3] + [-264.3 + 2.9 * k for k in range(16)]):
    if any(abs(x - p) < 1.2 for p in (-260.0, -251.5, -243.0, -234.0, -225.0)):
        continue
    y = y_franja(x)
    grande = i == 0
    m.bola((x, y, 0.15 + (0.75 if grande else 0.4)), 1.1 if grande else 0.6, 0.75 if grande else 0.5,
           0.9 if grande else 0.45, "M_Flores" if (grande or i % 2) else "M_Arbol", seg=6, anillos=3)
nuevo_objeto("Arbustos_Ingreso", m.malla("Arbustos_Ingreso"), "Arboles")

# ================================================================ 7. Letras PUCE frente al EDIF_05
n_letras = Vector((-0.35, 0.94, 0)).normalized()
der = Vector((-n_letras.y, n_letras.x, 0))  # derecha de quien mira las letras
m = Malla(["M_Letras", "M_Arbol"])
prueba = Malla(["M_Letras"])
wp, hp = texto_a_malla("PUCE", 1.2, 0.08, Matrix(), prueba, "M_Letras"); prueba.bm.free()
centro = Vector((-203.2, 31.7, 0.3))
texto_a_malla("PUCE", 1.2, 0.08, plano_texto(centro - der * wp / 2, der, n_letras), m, "M_Letras")
seto = centro + n_letras * 0.7
m.caja_ejes(seto + Vector((0, 0, 0.2)), der * (wp / 2 + 0.6), n_letras * 0.3, Vector((0, 0, 0.2)), "M_Arbol")
nuevo_objeto("Letras_PUCE", m.malla("Letras_PUCE"), "Equipamiento")

# ---------------------------------------------------------------- guardar y exportar
tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in OBJ if o.type == "MESH" and o.name != "Fondo")
print("TRIANGULOS", tris)
for n in ("PORTICO_INGRESO_letras", "Letras_PUCE", "EDIF_02", "EDIF_02_ventanas_1", "EDIF_02_ventanas_2",
          "Palmeras_Ingreso", "Arbustos_Ingreso", "Maceteros_Ingreso", "Postes_Luz_Ingreso", "ACCESO_CARNET",
          "ACCESO_CARNET_torniquetes", "Bordillos_Amarillos_Ingreso", "EDIF_02_detalles", "REJA_Norte_rieles"):
    print("  ", n, sum(len(p.vertices) - 2 for p in OBJ[n].data.polygons))
bpy.ops.wm.save_as_mainfile(filepath=SALIDA_BLEND, compress=True)
opciones = dict(filepath=SALIDA_GLB, export_format="GLB", export_yup=True, export_apply=False,
                export_texcoords=False, export_normals=True, export_extras=True,
                export_cameras=False, export_lights=False, export_animations=False)
props = bpy.ops.export_scene.gltf.get_rna_type().properties.keys()
bpy.ops.export_scene.gltf(**{k: v for k, v in opciones.items() if k in props})
for destino in COPIAS:
    shutil.copyfile(SALIDA_GLB, destino)
print("LISTO", SALIDA_GLB)
