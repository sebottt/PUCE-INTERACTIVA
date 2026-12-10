"""Construye el personaje low-poly (maniquí) con esqueleto y animaciones y lo exporta a glTF.

Uso: blender -b --factory-startup --python personaje.py -- <salida.blend> <salida.glb> [<otra_copia.glb>]
"""
import bpy, math, sys, shutil
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index("--") + 1:]
SALIDA_BLEND, SALIDA_GLB = argv[0], argv[1]
COPIAS = argv[2:]

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.fps = 30

# ---------------------------------------------------------------- materiales
def srgb_a_lineal(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1.0]

COLORES = {
    "M_Piel": "#f3d9c9",      # piel blanca
    "M_Pelo": "#2e2e2d",      # variante oscura de #575756
    "M_Sueter": "#164284",    # azul PUCE
    "M_Acento": "#00a0dd",    # cian PUCE (cuello y puños)
    "M_Pantalon": "#9b9b9a",  # variante clara de #575756
    "M_Botas": "#3a3a39",     # variante oscura de #575756
    "M_BotaCana": "#575756",  # gris PUCE
}
MAT = {}
for nombre, hexa in COLORES.items():
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs[0].default_value = srgb_a_lineal(hexa)
    for nombre_in, valor in (("Roughness", 0.9), ("Metallic", 0.0)):
        if nombre_in in bsdf.inputs:
            bsdf.inputs[nombre_in].default_value = valor
    m.diffuse_color = srgb_a_lineal(hexa)
    MAT[nombre] = m

# ---------------------------------------------------------------- utilidades
def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))

def suave(t):
    t = clamp(t)
    return t * t * (3 - 2 * t)

def mezcla(b1, b2, t):
    t = suave(t)
    return {b1: 1 - t, b2: t}

class Malla:
    def __init__(self, nombre, materiales):
        self.nombre, self.materiales = nombre, materiales
        self.v, self.w, self.f = [], [], []

    def vert(self, p, peso):
        self.v.append(Vector(p))
        self.w.append(peso)
        return len(self.v) - 1

def marco(eje, pista):
    d = eje.normalized()
    v = (pista - d * pista.dot(d)).normalized()
    return v.cross(d), v  # u x v = d

def loft(m, mat, anillos, peso, n=8, eje=Vector((0, 0, 1)), pista=Vector((0, 1, 0)),
         tapa0=True, tapa1=True, giro=True):
    """anillos: (centro, rx, ry[, inclinación]). tapa0/tapa1: True, False o un punto (punta)."""
    eje = Vector(eje).normalized()
    u, v = marco(eje, Vector(pista))
    filas = []
    for i, an in enumerate(anillos):
        c, rx, ry = Vector(an[0]), an[1], an[2]
        incl = an[3] if len(an) > 3 else 0.0
        fase = (math.pi / n) * (i % 2) if giro else 0.0
        fila = []
        for j in range(n):
            a = 2 * math.pi * j / n + fase
            p = c + u * (rx * math.cos(a)) + v * (ry * math.sin(a)) + eje * (incl * math.sin(a))
            fila.append(m.vert(p, peso(p)))
        filas.append(fila)
    for i in range(len(filas) - 1):
        A, B = filas[i], filas[i + 1]
        for j in range(n):
            k = (j + 1) % n
            m.f.append(([A[j], A[k], B[k], B[j]], mat))
    for tapa, fila, idx, inv in ((tapa0, filas[0], 0, True), (tapa1, filas[-1], -1, False)):
        if tapa is False:
            continue
        c = Vector(anillos[idx][0]) if tapa is True else Vector(tapa)
        ci = m.vert(c, peso(c))
        for j in range(n):
            k = (j + 1) % n
            m.f.append(([ci, fila[k], fila[j]] if inv else [ci, fila[j], fila[k]], mat))

def piramide(m, mat, base, punta, peso):
    """Triángulos de la punta a cada arista de la base, orientados hacia afuera."""
    ids = [m.vert(p, peso(p)) for p in base]
    t = m.vert(punta, peso(punta))
    cb = sum((Vector(p) for p in base), Vector()) / len(base)
    for j in range(len(ids)):
        a, b = ids[j], ids[(j + 1) % len(ids)]
        pa, pb, pt = m.v[a], m.v[b], m.v[t]
        nrm = (pb - pa).cross(pt - pa)
        cara = [a, b, t] if nrm.dot((pa + pb + pt) / 3 - cb) > 0 else [b, a, t]
        m.f.append((cara, mat))

LADOS = ((1, "_L"), (-1, "_R"))
CUERPO = Malla("Personaje_Cuerpo", ["M_Piel"])
PELO = Malla("Personaje_Pelo", ["M_Pelo"])
ROPA = Malla("Personaje_Ropa", ["M_Sueter", "M_Acento", "M_Pantalon", "M_Botas", "M_BotaCana"])

def fijo(hueso):
    return lambda p: {hueso: 1.0}

# ---------------------------------------------------------------- piernas y botas
CADERA_Z, RODILLA_Z, TOBILLO_Z = 0.84, 0.46, 0.09
for s, sf in LADOS:
    def peso_pierna(p, sf=sf):
        z = p.z
        if z < 0.42:
            return {"LowerLeg" + sf: 1}
        if z < 0.52:
            return mezcla("LowerLeg" + sf, "UpperLeg" + sf, (z - 0.42) / 0.10)
        if z < 0.80:
            return {"UpperLeg" + sf: 1}
        t = clamp((z - 0.80) / 0.1) * 0.5
        return {"UpperLeg" + sf: 1 - t, "Hips": t}
    anillos = []
    for z, rx, ry in ((0.34, .047, .051), (0.46, .050, .054), (0.60, .060, .064), (0.74, .070, .073), (0.88, .078, .080)):
        x = s * (0.085 + 0.007 * (z - 0.34) / 0.54)
        anillos.append(((x, 0, z), rx, ry))
    loft(ROPA, 2, anillos, peso_pierna)

    def peso_cana(p, sf=sf):
        if p.z < 0.06:
            return {"Foot" + sf: 1}
        if p.z < 0.15:
            return mezcla("Foot" + sf, "LowerLeg" + sf, (p.z - 0.06) / 0.09)
        return {"LowerLeg" + sf: 1}
    x = s * 0.085
    loft(ROPA, 3, [((x, 0.005, 0.03), .055, .058), ((x, 0, 0.12), .056, .060), ((x, 0, 0.22), .057, .061),
                   ((x, 0, 0.29), .058, .062)], peso_cana)
    loft(ROPA, 4, [((x, 0, 0.27), .060, .064), ((x, 0, 0.29), .075, .079), ((x, 0, 0.42), .077, .081),
                   ((x, 0, 0.425), .050, .054)], fijo("LowerLeg" + sf), tapa1=(x, 0, 0.40))
    # pie: a lo largo de -Y, suela plana en z=0
    loft(ROPA, 3, [((x, 0.06, 0.05), .050, .050), ((x, 0.0, 0.05), .056, .050),
                   ((x, -0.085, 0.042), .056, .042), ((x, -0.15, 0.03), .046, .030)],
         fijo("Foot" + sf), eje=Vector((0, -1, 0)), pista=Vector((0, 0, 1)), giro=False,
         tapa1=(x, -0.178, 0.026))

# ---------------------------------------------------------------- suéter
def peso_torso(p):
    z, ax = p.z, abs(p.x)
    lado = "_L" if p.x > 0 else "_R"
    if z < 0.86:
        k = suave((0.86 - z) / 0.28) * 0.55 * clamp(ax / 0.12)
        return {"Hips": 1 - k, "UpperLeg" + lado: k}
    if z < 1.06:
        return mezcla("Hips", "Spine", (z - 0.86) / 0.20)
    if z < 1.20:
        return mezcla("Spine", "Chest", (z - 1.06) / 0.14)
    t = clamp((ax - 0.11) / 0.06) * 0.5 if z > 1.22 else 0.0
    return {"Chest": 1 - t, "Shoulder" + lado: t} if t > 0 else {"Chest": 1}

loft(ROPA, 0, [((0, 0, 0.58), .205, .155), ((0, 0, 0.62), .215, .162), ((0, 0, 0.72), .205, .152),
               ((0, 0, 0.86), .185, .136), ((0, 0, 1.00), .165, .121), ((0, 0, 1.12), .170, .121),
               ((0, 0, 1.24), .175, .121), ((0, 0, 1.31), .150, .110), ((0, 0, 1.355), .090, .080)],
     peso_torso, n=10, tapa0=(0, 0, 0.70))
loft(ROPA, 1, [((0, 0, 1.30), .096, .088), ((0, 0, 1.36), .089, .082), ((0, 0, 1.425), .093, .086),
               ((0, 0, 1.435), .052, .050), ((0, 0, 1.40), .050, .048)],
     lambda p: mezcla("Chest", "Neck", (p.z - 1.30) / 0.13 * 0.6), n=10)

# ---------------------------------------------------------------- brazos y manos (pose A)
ANG_BRAZO = math.radians(40)
HOMBRO = {s: Vector((s * 0.165, 0, 1.268)) for s, _ in LADOS}
DIR_BRAZO = {s: Vector((s * math.sin(ANG_BRAZO), 0, -math.cos(ANG_BRAZO))) for s, _ in LADOS}
L_BRAZO, L_ANTEBRAZO, L_MANO = 0.27, 0.23, 0.17
for s, sf in LADOS:
    S, d = HOMBRO[s], DIR_BRAZO[s]

    def peso_brazo(p, S=S, d=d, sf=sf):
        t = (p - S).dot(d)
        if t < 0.0:
            return {"Chest": 0.4, "Shoulder" + sf: 0.6}
        if t < 0.06:
            return mezcla("Shoulder" + sf, "UpperArm" + sf, t / 0.06)
        if t < 0.24:
            return {"UpperArm" + sf: 1}
        if t < 0.31:
            return mezcla("UpperArm" + sf, "LowerArm" + sf, (t - 0.24) / 0.07)
        if t < 0.49:
            return {"LowerArm" + sf: 1}
        return mezcla("LowerArm" + sf, "Hand" + sf, (t - 0.49) / 0.05)

    def P(t):
        return S + d * t
    loft(ROPA, 0, [(P(-0.03), .060, .064), (P(0.03), .064, .066), (P(0.14), .056, .058),
                   (P(0.27), .050, .052), (P(0.40), .047, .050), (P(0.44), .046, .048)],
         peso_brazo, eje=d)
    loft(ROPA, 1, [(P(0.42), .064, .066), (P(0.43), .068, .070), (P(0.535), .068, .070),
                   (P(0.54), .034, .034)], peso_brazo, eje=d, tapa1=P(0.50))
    loft(CUERPO, 0, [(P(0.50), .026, .030), (P(0.56), .030, .045), (P(0.62), .026, .040),
                     (P(0.67), .018, .026)], peso_brazo, n=6, eje=d, tapa1=P(0.725))

# ---------------------------------------------------------------- cuello, cabeza, orejas, nariz
loft(CUERPO, 0, [((0, 0, 1.33), .045, .045), ((0, 0, 1.42), .044, .044), ((0, -0.005, 1.50), .047, .047)],
     lambda p: mezcla("Neck", "Head", (p.z - 1.42) / 0.08), n=8)
loft(CUERPO, 0, [((0, -0.035, 1.455), .050, .045), ((0, -0.015, 1.49), .095, .095), ((0, 0, 1.55), .122, .120),
                 ((0, 0.005, 1.62), .130, .128), ((0, 0.01, 1.69), .122, .120), ((0, 0.01, 1.745), .090, .088)],
     fijo("Head"), tapa0=(0, -0.03, 1.445), tapa1=(0, 0.01, 1.775))
piramide(CUERPO, 0, [(-0.016, -0.112, 1.565), (0.016, -0.112, 1.565), (0, -0.112, 1.615)],
         (0, -0.150, 1.572), fijo("Head"))
for s, sf in LADOS:
    loft(CUERPO, 0, [((s * 0.115, 0.01, 1.60), .022, .035), ((s * 0.135, 0.012, 1.60), .030, .045),
                     ((s * 0.152, 0.015, 1.60), .020, .035)], fijo("Head"), n=6,
         eje=Vector((s, 0, 0)), pista=Vector((0, 0, 1)), tapa1=(s * 0.16, 0.015, 1.60))

# ---------------------------------------------------------------- pelo
loft(PELO, 0, [((0, 0.012, 1.635), .118, .118, -0.07), ((0, 0.012, 1.63), .142, .142, -0.07),
               ((0, 0.012, 1.69), .138, .138, -0.07), ((0, 0.01, 1.74), .124, .122, -0.02),
               ((0, 0.01, 1.78), .085, .083, -0.005)], fijo("Head"), n=10, tapa0=False, tapa1=(0, 0.01, 1.805))
for s, sf in LADOS:
    loft(PELO, 0, [((s * 0.125, 0.03, 1.64), .035, .050), ((s * 0.137, 0.04, 1.54), .040, .055),
                   ((s * 0.130, 0.05, 1.45), .035, .045)], fijo("Head"), n=6,
         eje=Vector((0, 0, -1)), tapa1=(s * 0.12, 0.05, 1.38))
loft(PELO, 0, [((0, 0.085, 1.62), .110, .060), ((0, 0.100, 1.52), .120, .055), ((0, 0.095, 1.44), .100, .045)],
     fijo("Head"), n=8, eje=Vector((0, 0, -1)), tapa1=(0, 0.085, 1.39))

# ---------------------------------------------------------------- esqueleto
arm_data = bpy.data.armatures.new("Esqueleto")
arm = bpy.data.objects.new("PERSONAJE", arm_data)
sc.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm
arm.select_set(True)
bpy.ops.object.mode_set(mode="EDIT")
eb = arm_data.edit_bones

def hueso(nombre, cabeza, cola, padre=None, conectado=False):
    b = eb.new(nombre)
    b.head, b.tail, b.roll = Vector(cabeza), Vector(cola), 0.0
    if padre:
        b.parent = eb[padre]
        b.use_connect = conectado
    return b

hueso("Root", (0, 0, 0), (0, 0.15, 0))
hueso("Hips", (0, 0, CADERA_Z), (0, 0, 0.96), "Root")
hueso("Spine", (0, 0, 0.96), (0, 0, 1.12), "Hips", True)
hueso("Chest", (0, 0, 1.12), (0, 0, 1.32), "Spine", True)
hueso("Neck", (0, 0, 1.36), (0, 0, 1.47), "Chest")
hueso("Head", (0, 0, 1.47), (0, 0, 1.75), "Neck", True)
for s, sf in LADOS:
    S, d = HOMBRO[s], DIR_BRAZO[s]
    hueso("Shoulder" + sf, (s * 0.04, 0, 1.30), S, "Chest")
    hueso("UpperArm" + sf, S, S + d * L_BRAZO, "Shoulder" + sf, True)
    hueso("LowerArm" + sf, S + d * L_BRAZO, S + d * (L_BRAZO + L_ANTEBRAZO), "UpperArm" + sf, True)
    hueso("Hand" + sf, S + d * (L_BRAZO + L_ANTEBRAZO), S + d * (L_BRAZO + L_ANTEBRAZO + L_MANO), "LowerArm" + sf, True)
    hueso("UpperLeg" + sf, (s * 0.09, 0, CADERA_Z), (s * 0.087, 0, RODILLA_Z), "Hips")
    hueso("LowerLeg" + sf, (s * 0.087, 0, RODILLA_Z), (s * 0.085, 0, TOBILLO_Z), "UpperLeg" + sf, True)
    hueso("Foot" + sf, (s * 0.085, 0, TOBILLO_Z), (s * 0.085, -0.15, 0.03), "LowerLeg" + sf, True)
eb["Root"].use_deform = False
bpy.ops.object.mode_set(mode="OBJECT")

# ---------------------------------------------------------------- crear mallas con pesos
for malla in (CUERPO, PELO, ROPA):
    me = bpy.data.meshes.new(malla.nombre)
    me.from_pydata([tuple(v) for v in malla.v], [], [f for f, _ in malla.f])
    for nombre in malla.materiales:
        me.materials.append(MAT[nombre])
    for poly, (_, mi) in zip(me.polygons, malla.f):
        poly.material_index = mi
        poly.use_smooth = False
    me.validate()
    ob = bpy.data.objects.new(malla.nombre, me)
    sc.collection.objects.link(ob)
    ob.parent = arm
    mod = ob.modifiers.new("Armature", "ARMATURE")
    mod.object = arm
    grupos = {}
    for i, peso in enumerate(malla.w):
        total = sum(peso.values())
        for b, w in peso.items():
            if w <= 0:
                continue
            if b not in grupos:
                grupos[b] = ob.vertex_groups.new(name=b)
            grupos[b].add([i], w / total, "REPLACE")
    print(malla.nombre, "caras", len(me.polygons), "tris", sum(len(p.vertices) - 2 for p in me.polygons))

# punto de vista para primera persona, pegado a la cabeza
ojos = bpy.data.objects.new("CAMARA_1P", None)
sc.collection.objects.link(ojos)
ojos.parent, ojos.parent_type, ojos.parent_bone = arm, "BONE", "Head"
bpy.context.view_layer.update()
ojos.matrix_world = Matrix.Translation((0, -0.13, 1.60))
ojos.empty_display_size = 0.05

# ---------------------------------------------------------------- animaciones
pbones = arm.pose.bones
REPOSO = {b.name: b.bone.matrix_local.to_3x3() for b in pbones}

def rot(*giros):
    R = Matrix.Identity(3)
    for eje, grados in giros:  # se aplican de derecha a izquierda: el último va primero
        R = R @ Matrix.Rotation(math.radians(grados), 3, eje)
    return R

def clave(f, giros, cadera=Vector((0, 0, 0)), previas={}):
    for pb in pbones:
        B = REPOSO[pb.name]
        R = giros.get(pb.name, Matrix.Identity(3))
        q = (B.inverted() @ R @ B).to_quaternion()
        if pb.name in previas and q.dot(previas[pb.name]) < 0:
            q.negate()
        previas[pb.name] = q
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = q
        pb.keyframe_insert("rotation_quaternion", frame=f, group=pb.name)
    hp = pbones["Hips"]
    hp.location = REPOSO["Hips"].inverted() @ cadera
    hp.keyframe_insert("location", frame=f, group="Hips")

def brazos_abajo(angulo):
    return {"_L": ("Y", angulo), "_R": ("Y", -angulo)}

def accion(nombre, cuadros, pose_en):
    arm.animation_data_create()
    act = bpy.data.actions.new(nombre)
    act.use_fake_user = True
    arm.animation_data.action = act
    previas = {}
    for f in range(cuadros + 1):
        giros, cadera = pose_en(2 * math.pi * f / cuadros)
        clave(f, giros, cadera, previas)
    act.use_frame_range = True
    act.frame_start, act.frame_end = 0, cuadros
    act.use_cyclic = True
    return act

def ciclo_marcha(fase, muslo, rodilla_vuelo, rodilla_apoyo, sesgo, rebote, brazo, codo, bajar, inclinar, giro_cad):
    g = {}
    s = math.sin(fase)
    for lado, signo in (("_L", 1), ("_R", -1)):
        sl = s * signo
        cl = math.cos(fase) * signo
        th = -muslo * sl - sesgo                      # negativo = pierna adelante
        vuelo = max(0.0, cl) ** 1.5                   # fase de vuelo: la pierna pasa adelante
        kn = rodilla_apoyo + rodilla_vuelo * vuelo
        pie = -(th + kn) * 0.6 + (12 * max(0.0, -sl) * (1 - vuelo))
        g["UpperLeg" + lado] = rot(("X", th))
        g["LowerLeg" + lado] = rot(("X", kn))
        g["Foot" + lado] = rot(("X", pie))
        eje_b, ang_b = brazos_abajo(bajar)[lado]
        g["UpperArm" + lado] = rot(("X", brazo * sl), (eje_b, ang_b))
        g["LowerArm" + lado] = rot(("X", -codo - 0.4 * codo * max(0.0, -sl)))
    g["Hips"] = rot(("Z", giro_cad * s), ("Y", 2.5 * s))
    g["Spine"] = rot(("X", -inclinar * 0.5), ("Z", -giro_cad * 0.6 * s))
    g["Chest"] = rot(("X", -inclinar * 0.5), ("Z", -giro_cad * 0.6 * s))
    g["Neck"] = rot(("X", inclinar * 0.6))
    g["Head"] = rot(("Z", giro_cad * 0.2 * s))
    return g, Vector((0, 0, rebote * math.cos(2 * fase) - rebote))

def reposo(fase):
    g = {}
    for lado in ("_L", "_R"):
        eje_b, ang_b = brazos_abajo(31 + 1.5 * math.sin(fase))[lado]
        g["UpperArm" + lado] = rot(("X", 2), (eje_b, ang_b))
        g["LowerArm" + lado] = rot(("X", -8))
    g["Chest"] = rot(("X", 1.5 * math.sin(fase)))
    g["Hips"] = rot(("Y", 1.0 * math.sin(fase)))
    g["Head"] = rot(("Z", 2.0 * math.sin(fase)), ("X", -1.0 * math.sin(fase)))
    return g, Vector((0, 0, 0.004 * math.sin(fase) - 0.004))

ACC_CAMINAR = accion("Caminar", 28, lambda f: ciclo_marcha(f, muslo=28, rodilla_vuelo=42, rodilla_apoyo=6, sesgo=0,
                                                           rebote=0.018, brazo=22, codo=14, bajar=30, inclinar=3, giro_cad=5))
ACC_CORRER = accion("Correr", 18, lambda f: ciclo_marcha(f, muslo=40, rodilla_vuelo=80, rodilla_apoyo=18, sesgo=8,
                                                         rebote=0.045, brazo=38, codo=75, bajar=28, inclinar=10, giro_cad=8))
ACC_REPOSO = accion("Reposo", 60, reposo)
arm.animation_data.action = ACC_REPOSO
sc.frame_start, sc.frame_end = 0, 60

# ---------------------------------------------------------------- guardar y exportar
bpy.ops.wm.save_as_mainfile(filepath=SALIDA_BLEND, compress=True)
opciones = dict(filepath=SALIDA_GLB, export_format="GLB", export_yup=True, export_apply=False,
                export_skins=True, export_morph=False, export_animations=True,
                export_animation_mode="ACTIONS", export_cameras=False, export_lights=False)
props = bpy.ops.export_scene.gltf.get_rna_type().properties.keys()
bpy.ops.export_scene.gltf(**{k: v for k, v in opciones.items() if k in props})
for destino in COPIAS:
    shutil.copyfile(SALIDA_GLB, destino)
print("LISTO", SALIDA_GLB)
