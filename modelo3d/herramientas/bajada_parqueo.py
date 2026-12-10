"""Calle que baja de la vía interna al parqueadero San José y a la garita oeste (fotos 21-25).

- La calle (callejón al sur del Loyola) baja desde la vía interna hasta −0,8 m frente al parqueadero y sube
  hacia la garita y el portón (foto 38).
- Los autos entran desde el carril de la garita por una rampa que sube al este hasta la plataforma
  (foto 40); su costado norte es el muro amarillo que crece desde la garita. Alturas en utilidades.py: zb, zl, suelo, Z_PARQ.
- El parqueadero San José es una plataforma más alta que la calle. Al frente, un muro amarillo junto a la
  calle; junto al aula queda casi al ras y una rampa corta sube a la plataforma.
  Al oeste un talud de tierra baja a la calle trasera, que corre junto a la reja hacia el parqueadero oeste.
- Muros de contención de hormigón a los dos lados, con bordillo amarillo al pie.
- Norte: jardinera elevada de césped con arbustos, canal de hormigón y plaza de baldosa hasta el Loyola.
- Sur: muro con esquina redondeada hacia el pasillo de las aulas de madera.
- Calzada de adoquín con línea central amarilla, flechas, línea de pare y paso cebra en la boca.
Se corta el suelo (Plaza_Academica, Terreno_Relieve, Fondo) donde la calle queda por debajo.
Uso: blender -b PUCESD_mapa3d.blend --python bajada_parqueo.py -- [salida.blend salida.glb]
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from utilidades import *

if OBJ.get("Calle_Bajada_Parqueo"):
    print("La bajada ya está aplicada; usar el respaldo para rehacerla."); sys.exit(0)

# zb(x), zl(y), suelo(x, y), Z_PARQ y S vienen de utilidades.py

# zona baja: calle, parqueadero, carril de la garita y la esquina redondeada
A = (-271.2, -227.2, -3.7, 4.5)
RECTS = [A, (-276.5, -247.3, -29.6, -3.7), (-280.5, -271.2, -9.1, 1.9),   # calle, parqueadero, carriles de la garita
         (-276.5, -270.5, -36.0, -29.6), (-247.3, -245.3, -5.7, -3.7)]        # calle trasera hasta el parqueadero oeste
CENTRO_ESQ, R_ESQ = Vector((-245.3, -5.7)), 2.0

def en_rects(x, y, m=0.0):
    return any(x0 - m <= x <= x1 + m and y0 - m <= y <= y1 + m for x0, x1, y0, y1 in RECTS)

def dentro(x, y, m=0.0):
    """Zona baja real (sin el cuarto de círculo de la esquina)."""
    if (Vector((x, y)) - CENTRO_ESQ).length < R_ESQ - m and x > -247.3 and y < -3.7:
        return False
    return en_rects(x, y, m)

# ---------------------------------------------------------------- utilidades de malla en coordenadas de mundo
def leer(ob):
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.transform(ob.matrix_world); return bm

def escribir(ob, bm):
    bm.transform(ob.matrix_world.inverted()); bm.to_mesh(ob.data); ob.data.update(); bm.free()

def piezas(bm):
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
        res.append(comp)
    return res

XS_CORTE = [-280.5, -276.9, -276.5, -271.2, -270.5, -247.3, -245.3, -227.2]
YS_CORTE = [-36.0, -29.6, -9.1, -5.7, -3.7, 1.9, 4.5]

def cortar(bm, caras=None, margen=-0.01):
    """Corta las caras que tocan la zona por sus bordes y borra las de adentro."""
    caja = lambda f: (min(v.co.x for v in f.verts), max(v.co.x for v in f.verts),
                      min(v.co.y for v in f.verts), max(v.co.y for v in f.verts))
    toca = lambda f: (lambda b: b[1] > -280.6 and b[0] < -227.1 and b[3] > -36.1 and b[2] < 8.1)(caja(f))
    for co, no in [((x, 0, 0), (1, 0, 0)) for x in XS_CORTE] + [((0, y, 0), (0, 1, 0)) for y in YS_CORTE]:
        fs = [f for f in bm.faces if toca(f) and (caras is None or f in caras)]
        if not fs:
            continue
        geom = list({e for f in fs for e in f.edges} | {v for f in fs for v in f.verts}) + fs
        res = bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-4, plane_co=co, plane_no=no)
        if caras is not None:
            caras |= {g for g in res["geom"] if isinstance(g, bmesh.types.BMFace)}
            caras |= {f for f in bm.faces if any(v in res["geom_cut"] for v in f.verts)}
    borrar = [f for f in bm.faces if (caras is None or f in caras)
              and en_rects(*(lambda c: (c.x, c.y))(f.calc_center_median()), margen)]
    bmesh.ops.delete(bm, geom=borrar, context="FACES")

def deformar(ob, cortes_x=(), altura=None):
    bm = leer(ob)
    for x in cortes_x:
        bmesh.ops.bisect_plane(bm, geom=list(bm.faces) + list(bm.edges) + list(bm.verts), dist=1e-4,
                               plane_co=(x, 0, 0), plane_no=(1, 0, 0))
    for v in bm.verts:
        v.co.z += suelo(v.co.x, v.co.y) if altura is None else altura
    escribir(ob, bm)

def bajar(ob):
    bb = [ob.matrix_world @ Vector(c) for c in ob.bound_box]
    dz = suelo(sum(p.x for p in bb) / 8, sum(p.y for p in bb) / 8)
    ob.matrix_world = Matrix.Translation((0, 0, dz)) @ ob.matrix_world
    return dz

# ---------------------------------------------------------------- 1. abrir el suelo y bajar lo que queda adentro
for n in ("Plaza_Academica", "Terreno_Relieve", "Fondo", "Acera_Exterior_Oeste"):
    ob = OBJ[n]; bm = leer(ob); antes = len(bm.faces)
    cortar(bm, None, 0.01 if n == "Acera_Exterior_Oeste" else -0.01)
    if n == "Fondo":
        bmesh.ops.dissolve_limit(bm, angle_limit=0.01, verts=list(bm.verts), edges=list(bm.edges))
    print("  corte %-16s %d -> %d caras" % (n, antes, len(bm.faces)))
    escribir(ob, bm)

CORTES_RAMPA = [-279.0, -277.5, -275.0, -273.5, -272.0]
deformar(OBJ["INGRESO_PARQ_carril"], CORTES_RAMPA + [-276.5])
ob = OBJ["INGRESO_PARQ_carril"]; bm = leer(ob)                   # el carril viejo solo queda dentro de la zona
for y in (-9.1, -3.7, 1.9):
    bmesh.ops.bisect_plane(bm, geom=list(bm.faces) + list(bm.edges) + list(bm.verts), dist=1e-4, plane_co=(0, y, 0), plane_no=(0, 1, 0))
bmesh.ops.delete(bm, geom=[f for f in bm.faces if not dentro(*f.calc_center_median().xy)], context="FACES")
escribir(ob, bm)
for h in OBJ["INGRESO_PARQ_carril"].children:
    bajar(h)
for ob in [OBJ["Parqueadero_SanJose"]] + list(OBJ["Parqueadero_SanJose"].children):
    deformar(ob, (), Z_PARQ)
ob = OBJ["Parqueadero_SanJose"]; bm = leer(ob)                  # el piso del parqueadero termina donde empieza la rampa
bmesh.ops.bisect_plane(bm, geom=list(bm.faces) + list(bm.edges) + list(bm.verts), dist=1e-4, plane_co=(0, -6.2, 0), plane_no=(0, 1, 0))
bmesh.ops.bisect_plane(bm, geom=list(bm.faces) + list(bm.edges) + list(bm.verts), dist=1e-4, plane_co=(-265.6, 0, 0), plane_no=(1, 0, 0))
bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().y > -6.2 or f.calc_center_median().x < -265.6
                           or f.normal.z < 0.5], context="FACES")   # sin costados: los cubren el muro y el piso
escribir(ob, bm)

franja_norte = lambda xs, ys: min(xs) > -281 and max(xs) < -229.6 and min(ys) > 4.0 and max(ys) < 11.15
ob = OBJ["Bordillos_Senderos"]; bm = leer(ob); borrar, largos = [], set()
for comp in piezas(bm):
    xs, ys = [a.co.x for a in comp], [a.co.y for a in comp]
    cx, cy = sum(xs) / len(xs), sum(ys) / len(ys)
    if all(dentro(a.co.x, a.co.y, 0.05) for a in comp):      # bordillos viejos del plano: se rehacen aparte
        borrar += comp
    elif franja_norte(xs, ys) or any(en_rects(a.co.x, a.co.y, 0.3) for a in comp):
        if max(max(xs) - min(xs), max(ys) - min(ys)) > 20:
            largos |= {f for a in comp for f in a.link_faces}
        else:
            borrar += comp
bmesh.ops.delete(bm, geom=list(set(borrar)), context="VERTS")
cortar(bm, {f for f in largos if f.is_valid})
escribir(ob, bm)

ob = OBJ["Jardineras_Flores"]; bm = leer(ob)
quitar = [a for comp in piezas(bm) if max(a.co.x for a in comp) < -228
          and -6 < min(a.co.y for a in comp) and max(a.co.y for a in comp) < 7 for a in comp]
bmesh.ops.delete(bm, geom=quitar, context="VERTS"); escribir(ob, bm)

hechos = {"Plaza_Academica", "Terreno_Relieve", "Fondo", "Lote_Campus", "Bordillos_Senderos", "Jardineras_Flores",
          "Parqueadero_SanJose", "INGRESO_PARQ_carril", "Arbol_001", "Arbol_002"}
for o in list(OBJ):
    if o.parent or o.name in hechos or o.type != "MESH":
        continue
    bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
    xs, ys = [p.x for p in bb], [p.y for p in bb]
    if max(max(xs) - min(xs), max(ys) - min(ys)) < 15 and dentro((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2):
        print("  bajado %s %.2f m" % (o.name, bajar(o)))

# ---------------------------------------------------------------- 2. calzada, marcas y muros
def cara(m, pts, mat, quiero=(0, 0, 1)):
    p = [Vector(q) for q in pts]
    n = sum(((p[i] - p[0]).cross(p[i + 1] - p[0]) for i in range(1, len(p) - 1)), Vector())
    m.cara(pts if n.dot(Vector(quiero)) >= 0 else pts[::-1], m.mi(mat))

XS = [-280.5, -279.5, -278.5, -277.5, -277.0, -274.5, -272.5, -271.2, -270.5, -269.8, -268.5, -266.5, -265.7, -247.3, -245.3] + [-271.0 + 2.0 * k for k in range(20)] + [-229.8, -227.2]
YS = [-6.2, -5.9, -5.6, -5.3, -5.0, -4.7, -36.0, -34.0, -32.0, -30.0, -29.6, -28.0, -26.0, -24.0, -22.0, -19.0, -16.0,
      -14.0, -12.0, -10.6, -9.1]
f = lambda x: zb(x) + 0.045                       # superficie de la calzada
calle = Malla(["M_Calle", "M_LineaBlanca", "M_BordilloAmarillo", "M_Asfalto", "M_Terreno", "M_Acera"])
calle_f = lambda x, y: zb(x)
talud_f = lambda x, y: suelo(x, y if x <= -270.5 else min(y, -9.1001))   # borde norte: del talud, no de la rampa
trasera_f = lambda x, y: suelo(x, y)
rampa_f = lambda x, y: suelo(x, y)
PISOS = [(A, calle_f, "M_Calle"), ((-280.5, -271.2, -9.1, 1.9), calle_f, "M_Calle"),
         ((-276.5, -271.2, -9.1, -3.7), calle_f, "M_Calle"), ((-271.2, -265.7, -4.5, -3.7), calle_f, "M_Calle"),
         ((-265.7, -247.3, -4.5, -3.7), calle_f, "M_Calle"),
         ((-271.2, -265.7, -9.1, -4.5), rampa_f, "M_Calle"),                       # rampa de ingreso (foto 40)
         ((-247.3, -245.3, -5.7, -3.7), rampa_f, "M_Calle"),
         ((-265.7, -247.3, -6.2, -4.5), rampa_f, "M_Asfalto"),                     # rampa del frente (foto 36)
         ((-268.5, -247.3, -29.6, -9.1), lambda x, y: Z_PARQ, "M_Asfalto"),          # plataforma del parqueadero
         ((-265.7, -247.3, -9.1, -6.2), lambda x, y: Z_PARQ, "M_Asfalto"),
         ((-270.5, -268.5, -29.6, -9.1), talud_f, "M_Terreno"),                    # talud con árboles
         ((-276.5, -270.5, -16.0, -9.1), trasera_f, "M_Calle"),                    # calle trasera: adoquín
         ((-276.5, -270.5, -36.0, -16.0), trasera_f, "M_Acera")]                   # y luego lastre
for (x0, x1, y0, y1), fn, mat in PISOS:
    cols = sorted({x0, x1} | {x for x in XS + [-252.0, -251.0, -249.0, -248.0, -246.3] if x0 < x < x1}) if fn in (calle_f, rampa_f) else \
        [x0, -274.5, -272.5, -271.2, -271.0, x1] if fn is trasera_f else [x0, x1]
    filas = sorted({y0, y1} | {y for y in YS if y0 < y < y1}) if fn in (talud_f, rampa_f, trasera_f) or x1 <= -270.5 and y1 <= -9.1 else [y0, y1]
    for a, b in zip(cols, cols[1:]):
        for c, d in zip(filas, filas[1:]):
            cara(calle, [(a, c, fn(a, c) + 0.045), (b, c, fn(b, c) + 0.045), (b, d, fn(b, d) + 0.045), (a, d, fn(a, d) + 0.045)], mat)

def marca(poli, mat, alto=0.012):
    cara(calle, [(x, y, f(x) + alto) for x, y in poli], mat)

def tira(xa, xb, y0, y1, mat):
    cols = sorted({xa, xb} | {x for x in XS if xa < x < xb})
    for a, b in zip(cols, cols[1:]):
        marca([(a, y0), (b, y0), (b, y1), (a, y1)], mat)

tira(-262.0, -233.0, 0.33, 0.47, "M_BordilloAmarillo")          # línea central
marca([(-262.3, -3.5), (-262.0, -3.5), (-262.0, 4.3), (-262.3, 4.3)], "M_BordilloAmarillo")  # línea de pare
tira(-251.0, -247.6, -3.5, 0.2, "M_BordilloAmarillo")           # zona peatonal pintada (foto 25)
for k in range(8):                                               # paso cebra en la boca
    y = -3.2 + k * 1.0
    marca([(-230.4, y - 0.25), (-227.6, y - 0.25), (-227.6, y + 0.25), (-230.4, y + 0.25)], "M_LineaBlanca")
for x0, y, s in ((-238.0, 2.4, -1), (-241.0, -1.6, 1)):          # flechas: oeste por el norte, este por el sur
    tira(min(x0, x0 + s * 2.0), max(x0, x0 + s * 2.0), y - 0.1, y + 0.1, "M_LineaBlanca")
    p = x0 + s * 2.0
    marca([(p, y - 0.4), (p + s * 0.9, y), (p, y + 0.4)], "M_LineaBlanca")

muro = Malla(["M_Acero", "M_BordilloAmarillo", "M_Plaza"])
def muros(pts, tope, amarillo=False, ancho=0.25):
    """Muro de contención por el borde de la zona: cara hacia la calle, remate y bordillo amarillo al pie."""
    for p, q in zip(pts, pts[1:]):
        p, q = Vector(p), Vector(q)
        d = (q - p).normalized(); n = Vector((d.y, -d.x))
        if dentro(*((p + q) / 2 + n * 0.3)):
            n = -n                                     # n apunta hacia afuera de la zona
        pie = lambda r: suelo(*(p.lerp(q, min(max(r, 0.002), 0.998)) - n * 0.1))
        var = max(pie(t / 8) for t in range(9)) - min(pie(t / 8) for t in range(9))
        k = max(1, math.ceil((q - p).length / 2.0)) if var > 0.02 else 1
        for i in range(k):
            a, b = p.lerp(q, i / k), p.lerp(q, (i + 1) / k)
            za, zb_ = pie(i / k), pie((i + 1) / k)
            ao, bo = a + n * ancho, b + n * ancho
            adentro = (-n.x, -n.y, 0)
            cara(muro, [(a.x, a.y, za - 0.05), (b.x, b.y, zb_ - 0.05), (b.x, b.y, tope), (a.x, a.y, tope)], "M_Acero", adentro)
            cara(muro, [(a.x, a.y, tope), (b.x, b.y, tope), (bo.x, bo.y, tope), (ao.x, ao.y, tope)], "M_Acero")
            if tope > 0.05:
                cara(muro, [(ao.x, ao.y, tope), (bo.x, bo.y, tope), (bo.x, bo.y, 0.0), (ao.x, ao.y, 0.0)], "M_Acero", (n.x, n.y, 0))
            if amarillo:
                ai, bi = a - n * 0.15, b - n * 0.15
                cara(muro, [(ai.x, ai.y, za + 0.15), (bi.x, bi.y, zb_ + 0.15), (b.x, b.y, zb_ + 0.15), (a.x, a.y, za + 0.15)], "M_BordilloAmarillo")
                cara(muro, [(ai.x, ai.y, za), (bi.x, bi.y, zb_), (bi.x, bi.y, zb_ + 0.15), (ai.x, ai.y, za + 0.15)], "M_BordilloAmarillo", adentro)

arco = [CENTRO_ESQ + Vector((math.cos(a), math.sin(a))) * R_ESQ for a in (math.pi, 0.875 * math.pi, 0.75 * math.pi, 0.625 * math.pi, 0.5 * math.pi)]
muros([(-229.8, 4.5), (-232.0, 4.5)], 0.15, True)
muros([(-232.0, 4.5), (-271.2, 4.5)], 0.40, True)
muros([(-271.2, 4.5), (-271.2, 1.9), (-276.9, 1.9)], 0.15, True)
muros([(-276.9, 1.9), (-280.5, 1.9)], -0.4)                         # costados de la rampa en la vereda exterior
muros([(-280.5, -9.1), (-276.9, -9.1)], -0.4)
muros([(-276.9, -9.1), (-276.5, -9.1), (-276.5, -36.0)], 0.15)      # junto a la reja
muros([(-270.5, -31.6), (-270.5, -29.6), (-247.3, -29.6)], 0.15)    # al sur, el talud baja al parqueadero oeste
muros([(-247.3, -29.6)] + [tuple(p) for p in arco] + [(-229.8, -3.7)], 0.30, True)
cara(muro, [tuple(CENTRO_ESQ) + (0.0,)] + [(p.x, p.y, 0.0) for p in arco], "M_Plaza")      # piso del pasillo en la esquina

# frente de la plataforma: bordillo amarillo junto a la calle que crece hacia la garita hasta ser un
# bloque (foto 36); detrás, la rampa de hormigón sube a la plataforma. Muro amarillo hacia la garita y el talud.
def frente(pts, quiero, adentro=None):
    for p, q in zip(pts, pts[1:]):
        p, q = Vector(p), Vector(q)
        k = max(1, math.ceil((q - p).length / 2.0))
        for i in range(k):
            a, b = p.lerp(q, i / k), p.lerp(q, (i + 1) / k)
            pa, pb = a + Vector(quiero[:2]) * 0.1, b + Vector(quiero[:2]) * 0.1
            za, zb_ = min(suelo(*pa), zb(pa.x)), min(suelo(*pb), zb(pb.x))     # el pie nunca por encima de la calle
            d = Vector(adentro) if adentro else -Vector(quiero[:2]) * 0.3        # punto de muestra adentro
            ta = max(za, suelo(*(a + d))) + 0.15                              # 15 cm sobre el suelo de adentro
            tb = max(zb_, suelo(*(b + d))) + 0.15
            cara(muro, [(a.x, a.y, za - 0.03), (b.x, b.y, zb_ - 0.03), (b.x, b.y, tb), (a.x, a.y, ta)], "M_BordilloAmarillo", quiero)
            ai, bi = a - Vector(quiero[:2]) * 0.25, b - Vector(quiero[:2]) * 0.25
            cara(muro, [(a.x, a.y, ta), (b.x, b.y, tb), (bi.x, bi.y, tb), (ai.x, ai.y, ta)], "M_BordilloAmarillo")
            fa, fb = suelo(*(ai + d * 0.1)) + 0.03, suelo(*(bi + d * 0.1)) + 0.03      # cara de adentro hasta el piso
            cara(muro, [(ai.x, ai.y, ta), (bi.x, bi.y, tb), (bi.x, bi.y, fb), (ai.x, ai.y, fa)], "M_BordilloAmarillo", (-quiero[0], -quiero[1], 0))
frente([(-270.5, -9.1), (-265.7, -9.1)], (0, 1, 0))
hb = lambda x: r_ingreso(x) if x < -265.7 else h_rampa(x)           # pie del lado de adentro
xs_b = sorted({-271.2, -247.3} | {x for x in XS + [-252.0, -251.0, -249.0, -248.0] if -271.2 < x < -247.3})
for a, b in zip(xs_b, xs_b[1:]):                                   # muro amarillo junto a la calle, x −271,2..−247,3
    ta, tb = hb(a) + 0.12, hb(b) + 0.12
    cara(muro, [(a, -4.5, zb(a) + 0.03), (b, -4.5, zb(b) + 0.03), (b, -4.5, tb), (a, -4.5, ta)], "M_BordilloAmarillo", (0, 1, 0))
    cara(muro, [(a, -4.5, ta), (b, -4.5, tb), (b, -4.7, tb), (a, -4.7, ta)], "M_BordilloAmarillo")
    cara(muro, [(a, -4.7, ta), (b, -4.7, tb), (b, -4.7, hb(b) + 0.03), (a, -4.7, hb(a) + 0.03)], "M_BordilloAmarillo", (0, -1, 0))
for x, s_ in ((-247.3, 1), (-271.2, -1)):                          # remates
    cara(muro, [(x, -4.5, zb(x) + 0.03), (x, -4.7, hb(x) + 0.03), (x, -4.7, hb(x) + 0.12), (x, -4.5, hb(x) + 0.12)],
         "M_BordilloAmarillo", (s_, 0, 0))

# ---------------------------------------------------------------- 3. jardinera elevada, canal y plaza de baldosa (fotos 23 y 24)
yN = lambda x: 6.9 + 2.9 * S((-258.0 - x) / 4.5)
XN = [-233.0, -258.0] + [-258.0 - 0.75 * k for k in range(1, 7)] + [-270.95]
borde_n = [(x, yN(x)) for x in XN]
c_fin, r_fin = Vector((-233.0, (4.75 + yN(-233.0)) / 2)), (yN(-233.0) - 4.75) / 2
punta = [tuple(c_fin + Vector((math.cos(a), math.sin(a))) * r_fin) for a in (-0.5 * math.pi, -0.25 * math.pi, 0, 0.25 * math.pi, 0.5 * math.pi)]
cama = [(-270.95, 4.75)] + punta[:-1] + borde_n                  # sentido antihorario
plaza_m = Malla(["M_AreaVerde", "M_Acero", "M_Terracota", "M_Arbol"])

def losa(m, poli, z0, z1, tapa, lado):
    if area(poli) < 0:
        poli = poli[::-1]
    cara(m, [(x, y, z1) for x, y in poli], tapa)
    for (xa, ya), (xb, yb) in zip(poli, poli[1:] + poli[:1]):
        cara(m, [(xa, ya, z0), (xb, yb, z0), (xb, yb, z1), (xa, ya, z1)], lado, (yb - ya, xa - xb, 0))

verde = Malla(["M_AreaVerde", "M_Acero"])
losa(verde, cama, 0.0, 0.35, "M_AreaVerde", "M_Acero")
for (xa, ya), (xb, yb) in zip(borde_n, borde_n[1:]):              # canal de hormigón
    cara(plaza_m, [(xa, ya, 0.025), (xb, yb, 0.025), (xb, yb + 0.6, 0.025), (xa, ya + 0.6, 0.025)], "M_Acero")
plaza = [(-229.8, 4.75), (-229.8, 11.95), (-234.0, 11.95), (-234.0, 12.9), (-256.6, 11.4), (-256.6, 10.9),
         (-277.0, 10.9), (-277.0, 8.25), (-270.95, 8.25)] + [(x, y + 0.6) for x, y in borde_n[::-1]] + [(-231.3, 4.75)]
losa(plaza_m, plaza, 0.0, 0.05, "M_Terracota", "M_Terracota")
for x, y, z in ((-236, 5.8, 0.35), (-241, 5.9, 0.35), (-249.5, 5.8, 0.35), (-253.5, 5.8, 0.35), (-257, 5.9, 0.35),
                (-232.6, -5.0, 0.28), (-236.8, -5.0, 0.28)):
    plaza_m.bola((x, y, z + 0.3), 0.6, 0.6, 0.45, "M_Arbol", seg=6, anillos=3)

def en_poli(x, y, poli):
    dentro_ = False
    for (xa, ya), (xb, yb) in zip(poli, poli[1:] + poli[:1]):
        if (ya > y) != (yb > y) and x < xa + (y - ya) * (xb - xa) / (yb - ya):
            dentro_ = not dentro_
    return dentro_
for n in ("Toma_Agua", "Poste_21"):                               # quedan sobre la jardinera
    o = OBJ[n]
    if en_poli(o.matrix_world.translation.x, o.matrix_world.translation.y, cama):
        o.location.z += 0.35

nuevo_objeto("Calle_Bajada_Parqueo", calle.malla("Calle_Bajada_Parqueo"), "Terreno")
nuevo_objeto("Muro_Bajada_Parqueo", muro.malla("Muro_Bajada_Parqueo"), "Terreno")
nuevo_objeto("Verde_Jardinera_Callejon", verde.malla("Verde_Jardinera_Callejon"), "Terreno")
nuevo_objeto("Acera_Plaza_Loyola_Sur", plaza_m.malla("Acera_Plaza_Loyola_Sur"), "Terreno")
for n in ("Calle_Bajada_Parqueo", "Muro_Bajada_Parqueo", "Verde_Jardinera_Callejon", "Acera_Plaza_Loyola_Sur"):
    print("  %-26s %d triángulos" % (n, triangulos(n)))
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
exportar(argv[0], argv[1:]) if argv else exportar()
