"""Bancas curvas de listones (foto 20) en lugar de las piezas rosadas, y nada plantado en la calzada.

Las piezas curvas en «S» del plano (pág. 32) son bancas. Se rehacen siguiendo su curva:
- las de la vía interna van sobre las veredas (3 al oeste, 2 al este), con la curva más cerrada;
- las de la plaza de las Chozas se quedan donde están.
Además: fuera los maceteros del centro de la calzada y los árboles que caían sobre la calle o la vereda.
Uso: blender -b PUCESD_mapa3d.blend --python bancas.py -- [salida.blend salida.glb]
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from utilidades import *

X_VEREDA_O, Z_VEREDA_O = -229.5, 0.15    # bancas de la vereda oeste: al borde del césped
X_VEREDA_E, Z_VEREDA_E = -219.45, 0.12   # bancas de la vereda este: junto al canal
CENTRO_CHOZAS = Vector((-176.0, -34.0))

def es_banca(nombre, xs, ys):
    """Piezas curvas (no las franjas rectas largas del callejón al sur del Loyola)."""
    if nombre.startswith("Jardinera_curva"):
        return True
    return not (max(xs) < -228.0 and min(ys) > -6.0 and max(ys) < 7.0)

# ---------------------------------------------------------------- 1. leer las curvas y quitar las piezas rosadas
def piezas(nombre):
    ob = OBJ[nombre]; mw = ob.matrix_world
    bm = bmesh.new(); bm.from_mesh(ob.data)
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
    return ob, bm, res

def eje(puntos):
    """Línea media de una franja curva: eje principal y desvío medio por tramos."""
    c = sum(puntos, Vector((0, 0))) / len(puntos)
    sxx = sum((p.x - c.x) ** 2 for p in puntos); syy = sum((p.y - c.y) ** 2 for p in puntos)
    sxy = sum((p.x - c.x) * (p.y - c.y) for p in puntos)
    ang = 0.5 * math.atan2(2 * sxy, sxx - syy)
    u = Vector((math.cos(ang), math.sin(ang))); v = Vector((-u.y, u.x))
    ts = [(p - c).dot(u) for p in puntos]
    t0, t1 = min(ts), max(ts)
    n = max(4, round((t1 - t0) / 0.7))
    linea = []
    for k in range(n + 1):
        t = t0 + (t1 - t0) * k / n
        cerca = [(p - c).dot(v) for p, tt in zip(puntos, ts) if abs(tt - t) <= (t1 - t0) / n]
        s = sum(cerca) / len(cerca) if cerca else 0.0
        linea.append((t, s))
    linea = [linea[0]] + [(t, (linea[i - 1][1] + s + linea[i + 1][1]) / 3) for i, (t, s) in enumerate(linea[1:-1], 1)] + [linea[-1]]
    return c, u, v, linea

curvas = []
for nombre in [o.name for o in OBJ if o.name.startswith(("Jardinera_curva", "Jardineras_Flores"))]:
    ob, bm, comps = piezas(nombre)
    mw = ob.matrix_world
    borrar = []
    for comp in comps:
        ws = [mw @ a.co for a in comp]
        xs, ys = [w.x for w in ws], [w.y for w in ws]
        if not es_banca(nombre, xs, ys):
            continue
        zmin = min(w.z for w in ws)
        arriba = [Vector((w.x, w.y)) for w in ws if w.z > zmin + 0.2]
        curvas.append((eje(arriba), zmin))
        borrar.extend(comp)
    bmesh.ops.delete(bm, geom=borrar, context="VERTS")
    if len(bm.verts):
        bm.to_mesh(ob.data); ob.data.update(); bm.free()
    else:
        bm.free(); bpy.data.objects.remove(ob, do_unlink=True)
print("bancas encontradas:", len(curvas))

# ---------------------------------------------------------------- 2. modelar cada banca
m = Malla(["M_Madera", "M_MetalOscuro"])

def banca(puntos, z0, lado):
    """Banca de 0,45 m de fondo sobre la polilínea 2D 'puntos'; respaldo hacia 'lado' (+1/-1) en el tramo central."""
    largo = sum((b - a).length for a, b in zip(puntos, puntos[1:]))
    normales = []
    for i in range(len(puntos)):
        a, b = puntos[max(0, i - 1)], puntos[min(len(puntos) - 1, i + 1)]
        d = (b - a).normalized(); normales.append(Vector((-d.y, d.x)))
    zs0, zs1, mitad = z0 + 0.40, z0 + 0.46, 0.225
    bordes = [(p - n * mitad, p + n * mitad) for p, n in zip(puntos, normales)]
    for (a0, a1), (b0, b1) in zip(bordes, bordes[1:]):                     # asiento: tapa y cantos
        m.cara([(a0.x, a0.y, zs1), (b0.x, b0.y, zs1), (b1.x, b1.y, zs1), (a1.x, a1.y, zs1)], 0)
        m.cara([(a0.x, a0.y, zs0), (b0.x, b0.y, zs0), (b0.x, b0.y, zs1), (a0.x, a0.y, zs1)], 0)
        m.cara([(b1.x, b1.y, zs0), (a1.x, a1.y, zs0), (a1.x, a1.y, zs1), (b1.x, b1.y, zs1)], 0)
    for a0, a1 in (bordes[0], bordes[-1]):
        m.cara([(a0.x, a0.y, zs0), (a1.x, a1.y, zs0), (a1.x, a1.y, zs1), (a0.x, a0.y, zs1)], 0)
    acum, recorrido = [0.0], 0.0                                           # respaldo en el tercio central
    for a, b in zip(puntos, puntos[1:]):
        recorrido += (b - a).length; acum.append(recorrido)
    for i in range(len(puntos) - 1):
        if largo * 0.33 <= acum[i] and acum[i + 1] <= largo * 0.67:
            a = puntos[i] + normales[i] * mitad * lado; b = puntos[i + 1] + normales[i + 1] * mitad * lado
            ia = a + normales[i] * 0.08 * lado; ib = b + normales[i + 1] * 0.08 * lado
            m.cara([(a.x, a.y, zs1), (b.x, b.y, zs1), (ib.x, ib.y, z0 + 0.85), (ia.x, ia.y, z0 + 0.85)], 0)
    patas = max(2, round(largo / 1.8))                                     # patas de metal
    for k in range(patas):
        objetivo = largo * (k + 0.5) / patas
        i = max(j for j in range(len(acum)) if acum[j] <= objetivo)
        i = min(i, len(puntos) - 2)
        f = (objetivo - acum[i]) / max(1e-6, acum[i + 1] - acum[i])
        p = puntos[i].lerp(puntos[i + 1], f); n = normales[i]; d = Vector((n.y, -n.x))
        m.caja_ejes((p.x, p.y, (z0 + zs0) / 2), Vector((d.x, d.y, 0)) * 0.03, Vector((n.x, n.y, 0)) * 0.17,
                    Vector((0, 0, (zs0 - z0) / 2)), "M_MetalOscuro")
    return largo

for (c, u, v, linea), zmin in curvas:
    en_via = -233.0 < c.x < -214.0 and c.y > -60.0
    if en_via:
        # a la vereda: eje paralelo a la calle, curva más cerrada para no tapar el paso
        oeste = c.x < -224.0
        ancho = max(abs(s) for t, s in linea) or 1.0
        amp = (0.45 if oeste else 0.3) / ancho
        signo = 1 if u.y >= 0 else -1
        puntos = [Vector((X_VEREDA_O if oeste else X_VEREDA_E, c.y)) + Vector((0, 1)) * (t * signo) +
                  Vector((1, 0)) * (s * amp * signo) for t, s in linea]
        lado = 1 if oeste else -1                       # respaldo hacia el césped / talud
        largo = banca(puntos, Z_VEREDA_O if oeste else Z_VEREDA_E, lado * signo)
    else:
        puntos = [c + u * t + v * s for t, s in linea]
        lado = 1 if (c + v - CENTRO_CHOZAS).length > (c - v - CENTRO_CHOZAS).length else -1
        largo = banca(puntos, zmin, lado)
    print("  banca en %.1f, %.1f: %.1f m" % (c.x, c.y, largo))
nuevo_objeto("Bancas_Curvas", m.malla("Bancas_Curvas"), "Equipamiento")

# ---------------------------------------------------------------- 3. nada plantado en la calzada ni en la vereda
pv = OBJ["Postes_Luz_Via"]                                  # maceteros con ciprés del centro de la calle
bm = bmesh.new(); bm.from_mesh(pv.data); bm.transform(pv.matrix_world)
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
    cx = sum(a.co.x for a in comp) / len(comp)
    if -226.5 < cx < -221.5 and max(a.co.z for a in comp) < 2.5:
        borrar.extend(comp)
bmesh.ops.delete(bm, geom=borrar, context="VERTS")
bm.transform(pv.matrix_world.inverted()); bm.to_mesh(pv.data); bm.free()

for o in OBJ:                                               # árboles sobre la calzada o la vereda oeste
    if not o.name.startswith("Arbol_") or o.name in ("Arbol_001", "Arbol_002"):
        continue
    x, y = o.matrix_world.translation.x, o.matrix_world.translation.y
    bb = [o.matrix_world @ Vector(k) for k in o.bound_box]
    cx = sum(p.x for p in bb) / 8; cy = sum(p.y for p in bb) / 8
    if -229.9 < cx < -220.8 and -78 < cy < 38:
        o.location.x += -230.8 - cx
        print("  árbol al césped:", o.name, "y=%.1f" % cy)
for n in ("Arbol_032", "Arbol_037"):                        # caían sobre la calle norte, junto a otra fila igual
    if OBJ.get(n):
        bpy.data.objects.remove(OBJ[n], do_unlink=True); print("  árbol quitado:", n)

print("Bancas_Curvas:", triangulos("Bancas_Curvas"), "triángulos")
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
exportar(argv[0], argv[1:]) if argv else exportar()
