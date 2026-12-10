"""Utilidades para editar el campus con Blender sin interfaz. Ver modelo3d/CLAUDE.md.

En un script nuevo:
    import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from utilidades import *
    ...construir con Malla, nuevo_objeto, reemplazar_malla...
    exportar()          # guarda el .blend y los dos .glb (rutas del proyecto por defecto)
Coordenadas de Blender: X hacia el este, Y hacia el norte, Z hacia arriba (metros).
"""
import bpy, bmesh, math, os, sys, shutil
from mathutils import Vector, Matrix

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
    "M_GrisPUCE": "#575756",          # gris PUCE: portada del Ignacio de Loyola
    "M_FranjaVerde": "#007666",       # sombra(turquesa, 0.75): franjas de la Biblioteca
    "M_Asfalto": "#6a6a69",           # tinte(gris, 0.1): asfalto del parqueadero San José
    "M_Cono": "#e2630f",              # naranja: conos de tránsito
}
for n, h in NUEVOS.items():
    material(n, h)

# ---------------------------------------------------------------- bajada al parqueadero San José (bajada_parqueo.py)
S = lambda t: (lambda u: u * u * (3 - 2 * u))(min(1.0, max(0.0, t)))
Z_PARQ = -0.1   # plataforma del parqueadero San José: unos 45 cm sobre el carril de la garita

def zb(x):
    """Calle y carriles: 0 en la vía interna, −0,15 junto al aula (x −247), lo más bajo −0,8 frente al
    parqueadero (x −263), −0,55 frente a la garita (x −271) y −0,42 en el portón (x −280,5, calle Santa Cruz)."""
    if x >= -231.0:
        return 0.0
    if x >= -247.0:
        return -0.15 * S((-231.0 - x) / 16.0)
    if x >= -263.0:
        return -0.15 - 0.65 * S((-247.0 - x) / 16.0)
    if x >= -271.0:
        return -0.8 + 0.25 * S((-263.0 - x) / 8.0)
    return -0.55 + 0.13 * S((-271.0 - x) / 9.5)

def r_ingreso(x):
    """Rampa de ingreso al parqueadero (x −271,2..−265,7, y −9,1..−4,5): sube del carril de la garita
    hacia el este hasta la plataforma (foto 40, flecha de entrada)."""
    z0 = zb(-271.2)
    return z0 + (Z_PARQ - z0) * S((x + 271.2) / 5.5)

Z_OESTE = -0.7  # parqueadero oeste de ripio: hundido, con muros alrededor (fotos 51-53)

def zl(y):
    """Perfil de la calle trasera junto a la reja: −0,5 frente a la garita, baja a −1 entre y −16 y −22
    y sube a Z_OESTE en y −36, donde entra al parqueadero oeste."""
    if y >= -16.0:
        return -0.5 - 0.5 * S((-9.1 - y) / 6.9)
    if y >= -22.0:
        return -1.0
    return -1.0 + (Z_OESTE + 1.0) * S((-22.0 - y) / 14.0)

def z_trasera(x, y):
    """Calle trasera: arranca al nivel de la calle de la garita (y −9,1) y en 3 m sigue el perfil zl."""
    return zl(y) + (zb(x) + 0.5) * (1 - S((-9.1 - y) / 3.0))

def suelo(x, y):
    """Altura del suelo en toda la zona baja: calle trasera, talud, plataforma del parqueadero y calle."""
    if y < -9.1 and x <= -270.5:
        return z_trasera(x, y)
    if y < -9.1 and x < -268.5:
        return z_trasera(-270.5, y) + (Z_PARQ - z_trasera(-270.5, y)) * (x + 270.5) / 2.0
    if (y < -9.1 and x <= -247.3) or (y < -6.2 and -265.7 <= x <= -245.3):
        return Z_PARQ
    if -265.7 <= x <= -245.3 and y < -4.5:                  # rampa del frente (y −4,7..−6,2), detrás del bordillo
        return h_rampa(x) + (Z_PARQ - h_rampa(x)) * S((-4.7 - y) / 1.5)
    if -271.2 <= x < -265.7 and -9.1 <= y < -4.5:            # rampa de ingreso desde la garita
        return r_ingreso(x)
    return zb(x)

def h_rampa(x):
    """Pie de la rampa del frente del parqueadero: al ras de la calle al este, 25 cm bajo la plataforma en el medio."""
    return max(zb(x), Z_PARQ - 0.25 * S((x + 265.7) / 2.0))     # al oeste se junta con la rampa de ingreso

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
        # solo las caras unidas (cajas, cilindros...): una cara suelta ya viene orientada y recalcularla la puede dar vuelta
        unidas = [f for f in self.bm.faces if any(len(e.link_faces) > 1 for e in f.edges)]
        if unidas:
            bmesh.ops.recalc_face_normals(self.bm, faces=unidas)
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


def componentes(nombre_obj, filtro):
    """Piezas sueltas (componentes conexas) de un objeto, en coordenadas de mundo.
    filtro(xs, ys) decide cuáles devolver. Útil con Bordillos_Senderos."""
    ob = OBJ[nombre_obj]
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.transform(ob.matrix_world)
    vistos, res = set(), []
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
        xs = [a.co.x for a in comp]; ys = [a.co.y for a in comp]
        if filtro(xs, ys):
            res.append(([a.co.copy() for a in comp], [[comp.index(a) for a in f.verts] for f in {f for a in comp for f in a.link_faces}]))
    bm.free()
    return res

def copiar_pintado(piezas, malla, mat, crecer=1.02):
    """Copia piezas (de componentes) apenas más grandes, para «pintar» un bordillo existente."""
    for verts, caras in piezas:
        c = sum(verts, Vector()) / len(verts)
        vs = [malla.bm.verts.new(Vector((c.x + (p.x - c.x) * crecer, c.y + (p.y - c.y) * crecer, p.z + 0.004))) for p in verts]
        for f in caras:
            malla.bm.faces.new([vs[i] for i in f]).material_index = malla.mi(mat)

def triangulos(nombre=None):
    obs = [OBJ[nombre]] if nombre else [o for o in OBJ if o.type == "MESH" and o.name != "Fondo"]
    return sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in obs)

RAIZ = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
BLEND = os.path.join(RAIZ, "modelo3d", "PUCESD_mapa3d.blend")
GLBS = [os.path.join(RAIZ, "modelo3d", "PUCESD_mapa3d.glb"), os.path.join(RAIZ, "frontend", "public", "modelos", "PUCESD_mapa3d.glb")]

def exportar(salida_blend=BLEND, glbs=GLBS):
    """Guarda el .blend y exporta el .glb con la configuración del proyecto (sin UV, con extras)."""
    print("TRIANGULOS", triangulos())
    bpy.ops.wm.save_as_mainfile(filepath=salida_blend, compress=True)
    opciones = dict(filepath=glbs[0], export_format="GLB", export_yup=True, export_apply=False,
                    export_texcoords=False, export_normals=True, export_extras=True,
                    export_cameras=False, export_lights=False, export_animations=False)
    props = bpy.ops.export_scene.gltf.get_rna_type().properties.keys()
    bpy.ops.export_scene.gltf(**{k: v for k, v in opciones.items() if k in props})
    for destino in glbs[1:]:
        shutil.copyfile(glbs[0], destino)
    print("LISTO", glbs)
