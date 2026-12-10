"""Garita oeste y parqueadero San José como en las fotos 25, 28 y 29. Va después de bajada_parqueo.py.

- La garita es una caseta chica sobre una isla entre dos carriles: el de entrada (sur, y −9,1..−5,1)
  y el de salida (norte, y −2,8..1,9). Cada carril tiene su pluma roja y blanca y su control de tickets.
- El portón corredizo está abierto; hay pilares a los lados, un paso cebra y flechas en los carriles.
- Parqueadero (plataforma de bajada_parqueo.py): asfalto, puestos amarillos junto al aula de madera,
  línea de pare y autos; árboles sobre el talud y seto junto a la reja en la calle trasera.
Uso: blender -b PUCESD_mapa3d.blend --python garita_parqueo.py -- [salida.blend salida.glb]
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from utilidades import *

if OBJ.get("Autos_Parqueo"):
    print("La garita ya está rehecha; usar el respaldo para rehacerla."); sys.exit(0)
material("M_Asfalto")

def cara(m, pts, mat, quiero=(0, 0, 1)):
    p = [Vector(q) for q in pts]
    n = sum(((p[i] - p[0]).cross(p[i + 1] - p[0]) for i in range(1, len(p) - 1)), Vector())
    m.cara(pts if n.dot(Vector(quiero)) >= 0 else pts[::-1], m.mi(mat))

def piso(x, y=0.0):
    """Altura de las marcas pintadas: el carril viejo (x < −271,2) está 2,5 cm más alto que la calzada."""
    return suelo(x, y) + (0.082 if x < -271.2 else 0.057)

def marca(m, poli, mat, base=piso):
    cara(m, [(x, y, base(x, y)) for x, y in poli], mat)

def flecha(m, x0, y, largo, s):
    """Flecha blanca en el piso: s = +1 apunta al este, −1 al oeste."""
    x1 = x0 + s * largo
    for k in range(4):                                  # el tallo en tramos, para que siga la rampa
        a, b = x0 + s * largo * k / 4, x0 + s * largo * (k + 1) / 4
        marca(m, [(a, y - 0.12), (b, y - 0.12), (b, y + 0.12), (a, y + 0.12)], "M_LineaBlanca")
    marca(m, [(x1, y - 0.45), (x1 + s * 1.0, y), (x1, y + 0.45)], "M_LineaBlanca")

# ---------------------------------------------------------------- 1. garita: caseta sobre la isla entre carriles
ISLA = (-277.2, -274.4, -5.1, -2.8)
z_isla = zb(-275.8) + 0.07 + 0.18                       # 18 cm sobre el carril
CASETA = (-276.5, -275.0, -4.65, -3.25)
z_c = z_isla

isla = Malla(["M_Acera", "M_BordilloAmarillo"])
x0, x1, y0, y1 = ISLA
isla.caja(x0, x1, y0, y1, z_isla - 0.45, z_isla, "M_Acera")
reemplazar_malla("INGRESO_PARQ_isla_salida", isla.malla("INGRESO_PARQ_isla_salida"))

g = OBJ["GARITA_PARQUEADERO"]                           # el origen va a la base de la caseta (crece desde el piso)
cx, cy = (CASETA[0] + CASETA[1]) / 2, (CASETA[2] + CASETA[3]) / 2
g.matrix_world = Matrix.Translation((cx, cy, z_c)); bpy.context.view_layer.update()
cuerpo = Malla(["M_Alero"])
cuerpo.caja(CASETA[0], CASETA[1], CASETA[2], CASETA[3], z_c, z_c + 2.45, "M_Alero")
reemplazar_malla("GARITA_PARQUEADERO", cuerpo.malla("GARITA_PARQUEADERO"))
techo = Malla(["M_MetalOscuro"])
techo.caja(CASETA[0] - 0.25, CASETA[1] + 0.25, CASETA[2] - 0.25, CASETA[3] + 0.25, z_c + 2.45, z_c + 2.6, "M_MetalOscuro")
reemplazar_malla("GARITA_PARQUEADERO_techo", techo.malla("GARITA_PARQUEADERO_techo"))
vid = Malla(["M_Ventanas"])
a, b, c_, d = CASETA
for (xa, ya), (xb, yb), n in (((a, c_), (b, c_), (0, -1)), ((b, c_), (b, d), (1, 0)), ((b, d), (a, d), (0, 1)), ((a, d), (a, c_), (-1, 0))):
    du = Vector((xb - xa, yb - ya)).normalized() * 0.12
    pa = Vector((xa, ya)) + du + Vector(n) * 0.01; pb = Vector((xb, yb)) - du + Vector(n) * 0.01
    cara(vid, [(pa.x, pa.y, z_c + 1.0), (pb.x, pb.y, z_c + 1.0), (pb.x, pb.y, z_c + 2.25), (pa.x, pa.y, z_c + 2.25)], "M_Ventanas", (n[0], n[1], 0))
reemplazar_malla("GARITA_PARQUEADERO_ventanas", vid.malla("GARITA_PARQUEADERO_ventanas"))

# ---------------------------------------------------------------- 2. plumas, controles y flechas (hijos de INGRESO_PARQ_carril)
PLUMAS = {"entrada": ((-276.85, -4.9), -8.8), "salida": ((-274.75, -3.0), 1.6)}   # poste y punta de la pluma
if not OBJ.get("INGRESO_PARQ_pluma_entrada_base"):
    nuevo_objeto("INGRESO_PARQ_pluma_entrada_base", bpy.data.meshes.new("INGRESO_PARQ_pluma_entrada_base"),
                 OBJ["INGRESO_PARQ_pluma_salida_base"].users_collection[0].name, "INGRESO_PARQ_carril")
for lado, ((px, py), punta) in PLUMAS.items():
    base = Malla(["M_Torniquete", "M_MetalOscuro"])
    base.caja(px - 0.17, px + 0.17, py - 0.17, py + 0.17, z_isla, z_isla + 1.0, "M_Torniquete")
    reemplazar_malla("INGRESO_PARQ_pluma_%s_base" % lado, base.malla("INGRESO_PARQ_pluma_%s_base" % lado))
    rojo, blanco = Malla(["M_Hidrante"]), Malla(["M_LineaBlanca"])
    n = 5; s = 1 if punta > py else -1; z = z_isla + 0.9
    for k in range(n):
        ya, yb = py + s * (0.17 + (abs(punta - py) - 0.17) * k / n), py + s * (0.17 + (abs(punta - py) - 0.17) * (k + 1) / n)
        (rojo if k % 2 == 0 else blanco).viga((px, ya, z), (px, yb, z), 0.08, 0.1, "M_Hidrante" if k % 2 == 0 else "M_LineaBlanca")
    reemplazar_malla("INGRESO_PARQ_pluma_%s_rojo" % lado, rojo.malla("INGRESO_PARQ_pluma_%s_rojo" % lado))
    reemplazar_malla("INGRESO_PARQ_pluma_%s_blanco" % lado, blanco.malla("INGRESO_PARQ_pluma_%s_blanco" % lado))
for nombre, (qx, qy) in (("INGRESO_PARQ_control_entrada", (-275.6, -4.9)), ("INGRESO_PARQ_control_salida", (-276.2, -3.0))):
    ctl = Malla(["M_Torniquete", "M_MetalOscuro"])
    ctl.caja(qx - 0.22, qx + 0.22, qy - 0.17, qy + 0.17, z_isla, z_isla + 1.25, "M_Torniquete")
    ctl.caja(qx - 0.18, qx + 0.18, qy - 0.19, qy + 0.19, z_isla + 0.75, z_isla + 1.1, "M_MetalOscuro")
    reemplazar_malla(nombre, ctl.malla(nombre))
for nombre, (x0, y, s) in (("INGRESO_PARQ_flecha_entrada", (-270.6, -7.1, 1)), ("INGRESO_PARQ_flecha_salida", (-266.8, 0.9, -1))):
    fl = Malla(["M_LineaBlanca"]); flecha(fl, x0, y, 2.2, s)
    reemplazar_malla(nombre, fl.malla(nombre))

# ---------------------------------------------------------------- 3. portón abierto, pilares y paso cebra
porton = Malla(["M_Reja", "M_Acero"])
for py in (-9.35, 2.15):
    porton.caja(-277.85, -277.35, py - 0.25, py + 0.25, -0.45, 2.3, "M_Acero")
for xr, ya, yb in ((-278.05, -9.6, -15.2), (-277.75, 2.4, 8.05)):            # hoja corrida al sur y tramo fijo al norte
    for quiero in ((1, 0, 0), (-1, 0, 0)):
        cara(porton, [(xr, ya, 0.05), (xr, yb, 0.05), (xr, yb, 2.1), (xr, ya, 2.1)], "M_Reja", quiero)
nuevo_objeto("REJA_Porton_Garita", porton.malla("REJA_Porton_Garita"), OBJ["REJA_Oeste_2"].users_collection[0].name)

cebra = Malla(["M_LineaBlanca"])
for k in range(11):
    y = -8.6 + k * 1.0
    marca(cebra, [(-273.9, y - 0.25), (-272.1, y - 0.25), (-272.1, y + 0.25), (-273.9, y + 0.25)], "M_LineaBlanca")
nuevo_objeto("Calle_PasoCebra_Garita", cebra.malla("Calle_PasoCebra_Garita"), "Terreno")

# ---------------------------------------------------------------- 4. parqueadero: asfalto, puestos, bordillos amarillos, muro bajo
pq = OBJ["Parqueadero_SanJose"]
pq.data.materials[0] = material("M_Asfalto")
PUESTOS_AULA = [-6.0 - 2.6 * k for k in range(9)]                           # líneas, x −252,6..−247,6
pu = Malla(["M_BordilloAmarillo"])
alto = lambda x, y: Z_PARQ + 0.075
for y in PUESTOS_AULA:
    marca(pu, [(-252.6, y - 0.06), (-247.6, y - 0.06), (-247.6, y + 0.06), (-252.6, y + 0.06)], "M_BordilloAmarillo", alto)
nuevo_objeto("Parqueadero_SanJose_puestos", pu.malla("Parqueadero_SanJose_puestos"), "Terreno", "Parqueadero_SanJose")

am = Malla(["M_BordilloAmarillo", "M_Acero", "M_LineaBlanca"])
for (x0, y0), (x1, y1) in (((-276.0, -9.65), (-270.9, -9.65)),):        # línea de pare de la calle trasera
    cara(am, [(x0, y0 - 0.15, suelo(x0, y0 - 0.15) + 0.06), (x1, y0 - 0.15, suelo(x1, y0 - 0.15) + 0.06), (x1, y0 + 0.15, suelo(x1, y0 + 0.15) + 0.06), (x0, y0 + 0.15, suelo(x0, y0 + 0.15) + 0.06)], "M_LineaBlanca")
nuevo_objeto("Bordillos_Amarillos_Parqueo", am.malla("Bordillos_Amarillos_Parqueo"), "Terreno")

# ---------------------------------------------------------------- 5. árboles del talud, autos y seto
for k, (x, y) in enumerate(((-269.6, -12.8), (-269.6, -19.4), (-269.4, -25.8)), 1):   # sobre el talud (foto 30)
    ar = bpy.data.objects.new("Arbol_Parqueo_%d" % k, OBJ["Arbol_001"].data)
    OBJ["Arbol_003"].users_collection[0].objects.link(ar)
    ar.location = (x, y, suelo(x, y) + 0.3); ar.scale = (0.85, 0.85, 0.85); ar.rotation_euler = (0, 0, 1.3 * k)

autos = Malla(["M_Edificio", "M_Acero", "M_GrisPUCE", "M_Alero", "M_Ventanas", "M_MetalOscuro"])
COLORES = ["M_Edificio", "M_Acero", "M_GrisPUCE", "M_Edificio", "M_Alero", "M_Acero", "M_Edificio"]
def auto(cx, cy, mat, hacia):
    """Auto bajo y simple sobre la plataforma, de trompa hacia 'hacia' (+1 este, −1 oeste)."""
    z0 = Z_PARQ + 0.06
    autos.caja(cx - 1.8, cx + 1.8, cy - 0.8, cy + 0.8, z0, z0 + 0.3, "M_MetalOscuro")
    autos.caja(cx - 2.05, cx + 2.05, cy - 0.88, cy + 0.88, z0 + 0.3, z0 + 0.9, mat)
    c = cx - hacia * 0.25
    autos.caja(c - 1.1, c + 1.1, cy - 0.78, cy + 0.78, z0 + 0.9, z0 + 1.4, "M_Ventanas")
for k, y in enumerate((-12.4, -17.6, -23.2)):                               # junto al talud, de trompa al talud
    auto(-265.9, y, COLORES[k], -1)
for k, y in enumerate((-7.3, -12.5, -17.7, -25.5)):                         # junto al aula, de trompa al muro
    auto(-250.1, y, COLORES[3 + k], 1)

seto = Malla(["M_Arbol"])                                                   # seto junto a la reja (foto 30)
ys = [-10.3, -14.0, -18.0, -22.0, -25.0, -28.0, -31.0, -34.0, -35.8]
for ya, yb in zip(ys, ys[1:]):
    za, zb2 = suelo(-276.0, ya), suelo(-276.0, yb)
    cara(seto, [(-276.4, ya, za + 1.5), (-276.4, yb, zb2 + 1.5), (-275.6, yb, zb2 + 1.5), (-275.6, ya, za + 1.5)], "M_Arbol")
    cara(seto, [(-275.6, ya, za), (-275.6, yb, zb2), (-275.6, yb, zb2 + 1.5), (-275.6, ya, za + 1.5)], "M_Arbol", (1, 0, 0))
y0, z0 = ys[0], suelo(-276.0, ys[0])
cara(seto, [(-276.4, y0, z0), (-275.6, y0, z0), (-275.6, y0, z0 + 1.5), (-276.4, y0, z0 + 1.5)], "M_Arbol", (0, 1, 0))
nuevo_objeto("Seto_Calle_Trasera", seto.malla("Seto_Calle_Trasera"), "Terreno")
fl = Malla(["M_LineaBlanca"])                                               # flecha hacia el sur en la calle trasera
for poli in ([(-273.6, -10.6), (-273.4, -10.6), (-273.4, -12.4), (-273.6, -12.4)], [(-273.95, -12.4), (-273.05, -12.4), (-273.5, -13.4)]):
    cara(fl, [(x, y, suelo(x, y) + 0.06) for x, y in poli], "M_LineaBlanca")
nuevo_objeto("Calle_Trasera_Flecha", fl.malla("Calle_Trasera_Flecha"), "Terreno")
nuevo_objeto("Autos_Parqueo", autos.malla("Autos_Parqueo"), "Terreno")

for n in ("GARITA_PARQUEADERO", "REJA_Porton_Garita", "Calle_PasoCebra_Garita", "Seto_Calle_Trasera",
          "Parqueadero_SanJose_puestos", "Bordillos_Amarillos_Parqueo", "Autos_Parqueo"):
    print("  %-28s %d triángulos" % (n, triangulos(n)))
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
exportar(argv[0], argv[1:]) if argv else exportar()
