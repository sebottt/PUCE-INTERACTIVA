"""Letrero PUCE en su bloque (esquina noroeste del EDIF_05), según el plano pág. 48 y las fotos.

Uso: blender -b PUCESD_mapa3d.blend --python esquina_puce.py -- <salida.blend> <salida.glb> [copias.glb...]
Reutiliza las utilidades de ingreso.py (todo lo que está antes de la sección 1).
"""
import os, sys
_aqui = os.path.dirname(os.path.abspath(__file__))
_src = open(os.path.join(_aqui, "ingreso.py"), encoding="utf-8").read()
exec(_src.split("# ================================================================ 1.")[0])

# ---------------------------------------------------------------- bloque en «L» del letrero
# Contorno interior de los bordillos que ya dibujan el bloque en el modelo (y en la pág. 48).
BLOQUE = [(-215.6, 24.85), (-210.8, 29.85), (-210.85, 32.75), (-212.75, 32.7), (-212.5, 30.5), (-216.85, 26.05)]
NE, SO = Vector((-211.65, 30.18)), Vector((-216.2, 25.45))   # eje del tramo diagonal
d = (SO - NE).normalized()            # lectura: de noreste a suroeste
n = Vector((d.y, -d.x)) if Vector((d.y, -d.x)).x < 0 else Vector((-d.y, d.x))  # cara hacia el noroeste
der3, n3 = Vector((d.x, d.y, 0)), Vector((n.x, n.y, 0))
Z_MURO, Z_SETO = 0.5, 0.82

m = Malla(["M_Alero", "M_Arbol", "M_Acero"])
m.prisma(BLOQUE, 0.0, Z_MURO, "M_Alero")                          # muro bajo de hormigón
m.prisma(desplazar(BLOQUE, -0.12), Z_MURO, Z_SETO, "M_Arbol")     # seto recortado

# emblema: aro con cruz, y luego las letras, centrados en el tramo diagonal
prueba = Malla(["M_Acero"])
wp, hp = texto_a_malla("PUCE", 1.25, 0.05, Matrix(), prueba, "M_Acero"); prueba.bm.free()
R_EXT, R_INT, SEP = 0.58, 0.49, 0.3
largo = (SO - NE).length
total = 2 * R_EXT + SEP + wp
t0 = (largo - total) / 2
base = NE + d * t0
plano = Vector((base.x, base.y, 0)) - n3 * 0.15                 # un poco detrás del eje: el seto queda delante
zc = Z_SETO - 0.06 + R_EXT
centro = plano + der3 * R_EXT + Vector((0, 0, zc))
SEG = 18
for k in range(SEG):                                              # aro
    a0, a1 = 2 * math.pi * k / SEG, 2 * math.pi * (k + 1) / SEG
    pts = []
    for a, r in ((a0, R_EXT), (a1, R_EXT), (a1, R_INT), (a0, R_INT)):
        pts.append(centro + der3 * (r * math.cos(a)) + Vector((0, 0, r * math.sin(a))))
    ids = [m.bm.verts.new(p + n3 * s) for s in (0.03, -0.03) for p in pts]
    for idx in ((0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (2, 6, 7, 3)):
        m.bm.faces.new([ids[j] for j in idx]).material_index = m.mi("M_Acero")
m.caja_ejes(centro, der3 * 0.04, n3 * 0.03, Vector((0, 0, R_INT)), "M_Acero")                    # cruz vertical
m.caja_ejes(centro + Vector((0, 0, 0.12)), der3 * (R_INT * 0.8), n3 * 0.03, Vector((0, 0, 0.04)), "M_Acero")
m.caja_ejes(centro - Vector((0, 0, R_EXT + 0.06)), der3 * 0.06, n3 * 0.04, Vector((0, 0, 0.06)), "M_Acero")  # pie
texto_a_malla("PUCE", 1.25, 0.05, plano_texto(plano + der3 * (2 * R_EXT + SEP) + Vector((0, 0, Z_SETO - 0.06)), der3, n3),
              m, "M_Acero")
nuevo_objeto("Letras_PUCE", m.malla("Letras_PUCE"), "Equipamiento")

# ---------------------------------------------------------------- piso de la esquina: baldosa y césped
PLAZA = [(-221.35, 22.1), (-206.6, 22.1), (-206.6, 29.4), (-196.5, 30.1), (-196.5, 38.5),
         (-219.75, 37.3), (-222.25, 35.25), (-222.2, 34.6)]
m = Malla(["M_Terracota"])
m.prisma(PLAZA, 0.0, 0.03, "M_Terracota")
nuevo_objeto("Acera_Esquina_PUCE", m.malla("Acera_Esquina_PUCE"), "Calles")

CESPED = [(-209.95, 25.45), (-206.9, 25.5), (-207.0, 29.0), (-199.8, 29.8), (-196.5, 30.05),
          (-196.5, 31.6), (-209.95, 30.9)]
m = Malla(["M_AreaVerde", "M_Bordillo"])
m.prisma(CESPED, 0.0, 0.12, "M_AreaVerde", "M_Bordillo")
nuevo_objeto("Verde_PUCE", m.malla("Verde_PUCE"), "AreasVerdes")

# ---------------------------------------------------------------- bordillo amarillo de la esquina
bor = OBJ["Bordillos_Senderos"]
bmb = bmesh.new(); bmb.from_mesh(bor.data); bmb.transform(bor.matrix_world)
vistos, amarillo = set(), Malla(["M_BordilloAmarillo"])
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
    if not (-223 < min(xs) < -219 and min(ys) > 24 and max(ys) < 41.0 and (max(xs) - min(xs) > 2 or max(ys) - min(ys) > 2)):
        continue
    c = sum((a.co for a in comp), Vector()) / len(comp)
    nuevos = {}
    for a in comp:
        p = a.co.copy()
        largo_x, largo_y = max(xs) - min(xs), max(ys) - min(ys)
        fx = 1.004 if largo_x > largo_y else 1.08
        fy = 1.004 if largo_y >= largo_x else 1.08
        p.x = c.x + (p.x - c.x) * fx; p.y = c.y + (p.y - c.y) * fy; p.z += 0.004
        nuevos[a] = amarillo.bm.verts.new(p)
    for f in {f for a in comp for f in a.link_faces}:
        amarillo.bm.faces.new([nuevos[a] for a in f.verts]).material_index = 0
    print("bordillo amarillo", "x %.1f..%.1f y %.1f..%.1f" % (min(xs), max(xs), min(ys), max(ys)))
bmb.free()
nuevo_objeto("Bordillos_Amarillos_PUCE", amarillo.malla("Bordillos_Amarillos_PUCE"), "Senderos_Bordillos")

# ---------------------------------------------------------------- guardar y exportar
for nm in ("Letras_PUCE", "Acera_Esquina_PUCE", "Verde_PUCE", "Bordillos_Amarillos_PUCE"):
    print("  ", nm, sum(len(p.vertices) - 2 for p in OBJ[nm].data.polygons))
print("TRIANGULOS", sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in OBJ if o.type == "MESH" and o.name != "Fondo"))
bpy.ops.wm.save_as_mainfile(filepath=SALIDA_BLEND, compress=True)
opciones = dict(filepath=SALIDA_GLB, export_format="GLB", export_yup=True, export_apply=False,
                export_texcoords=False, export_normals=True, export_extras=True,
                export_cameras=False, export_lights=False, export_animations=False)
props = bpy.ops.export_scene.gltf.get_rna_type().properties.keys()
bpy.ops.export_scene.gltf(**{k: v for k, v in opciones.items() if k in props})
for destino in COPIAS:
    shutil.copyfile(SALIDA_GLB, destino)
print("LISTO", SALIDA_GLB)
