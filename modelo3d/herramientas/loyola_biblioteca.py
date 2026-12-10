"""Ignacio de Loyola (ala este del EDIF_02), Biblioteca (EDIF_05) y la vía entre ambos, según las fotos.

Uso: blender -b PUCESD_mapa3d.blend --python loyola_biblioteca.py -- [salida.blend salida.glb]
Sin argumentos guarda sobre el proyecto (los dos .glb).
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from utilidades import *

material("M_GrisPUCE", "#575756")      # gris PUCE: portada del Loyola
material("M_FranjaVerde", "#007666")   # sombra(turquesa, 0.75): franjas y marquesina de la Biblioteca

def tapa(nombre, z, mat="M_Edificio"):
    """Contorno (mundo) de la cara horizontal de un objeto a la altura z con ese material."""
    ob = OBJ[nombre]
    mi = [m.name for m in ob.data.materials].index(mat)
    for p in ob.data.polygons:
        pts = [ob.matrix_world @ ob.data.vertices[i].co for i in p.vertices]
        if p.material_index == mi and all(abs(q.z - z) < 0.02 for q in pts) and p.normal.z > 0.5:
            return [(q.x, q.y) for q in pts]
    raise ValueError(f"sin tapa {nombre} z={z}")

def ccw(poli):
    return poli if area(poli) > 0 else poli[::-1]

def lados(poli, minimo=3.0):
    """Lados del polígono (antihorario) con su dirección y normal exterior."""
    poli = ccw(poli)
    for i in range(len(poli)):
        a, b = Vector(poli[i]), Vector(poli[(i + 1) % len(poli)])
        if (b - a).length >= minimo:
            d = (b - a).normalized()
            yield a, b, d, Vector((d.y, -d.x))

def vidrio(m, c, d, n, ancho, z0, z1, mat="M_Ventanas", sal=0.03):
    """Cuadro plano (2 triángulos) sobre una fachada: centro c (2D), dirección d, normal n."""
    c = Vector(c) + n * sal
    p0, p1 = c - d * ancho / 2, c + d * ancho / 2
    m.cara([(p0.x, p0.y, z0), (p1.x, p1.y, z0), (p1.x, p1.y, z1), (p0.x, p0.y, z1)], m.mi(mat))

def fila(m, a, b, d, n, ancho, paso, z0, z1, saltar=lambda c: False):
    largo = (b - a).length
    k = int((largo - 1.6 - ancho) // paso) + 1
    if k <= 0:
        return
    t0 = (largo - ((k - 1) * paso + ancho)) / 2 + ancho / 2
    for j in range(k):
        c = a + d * (t0 + j * paso)
        if not saltar(c):
            vidrio(m, c, d, n, ancho, z0, z1)

def malla_de(nombre):
    """Malla con la geometría actual del objeto (en mundo), para agregarle piezas."""
    ob = OBJ[nombre]
    m = Malla([x.name for x in ob.data.materials])
    m.bm.from_mesh(ob.data); m.bm.transform(ob.matrix_world)
    return m

def rampa(m, a, b, ancho, za, zb, mat):
    """Rampa recta de a (altura za) a b (altura zb), con base en z=0."""
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized(); s = Vector((-d.y, d.x)) * ancho / 2
    base = [a - s, b - s, b + s, a + s]
    alto = [za, zb, zb, za]
    ab = [m.bm.verts.new((p.x, p.y, 0)) for p in base]
    ar = [m.bm.verts.new((p.x, p.y, h)) for p, h in zip(base, alto)]
    k = m.mi(mat)
    m.bm.faces.new(ar).material_index = k
    m.bm.faces.new(ab[::-1]).material_index = k
    for i in range(4):
        j = (i + 1) % 4
        m.bm.faces.new([ab[i], ab[j], ar[j], ar[i]]).material_index = k

# ================================================================ 1. Ignacio de Loyola (ala de una planta del EDIF_02)
X_CORTE, H2 = -257.4, 7.0
DOS, UNA = ccw(tapa("EDIF_02", H2)), ccw(tapa("EDIF_02", 3.9))
# fachada este (frente a la vía): el lado de UNA más al este; s = metros desde su extremo sur
FA, FB, dE, nE = max(lados(UNA, 10), key=lambda l: l[0].x + l[1].x)
if FA.y > FB.y:
    FA, FB, dE = FB, FA, -dE
LARGO_E = (FB - FA).length
en = lambda s, sal=0.0: FA + dE * s + nE * sal                 # punto 2D sobre la fachada este
C0, C1 = 4.0, 11.0                                          # tramo de la portada
Y_S = FA.y
Z_FAJA = 2.95
print("Loyola: fachada este", tuple(FA), tuple(FB))

m = Malla(["M_Edificio", "M_Alero"])
m.prisma(DOS, 0.0, H2, "M_Edificio")                       # bloque de dos plantas: igual que antes
m.prisma(desplazar(DOS, 0.6), 3.35, 3.65, "M_Alero")
m.prisma(desplazar(DOS, 0.8), 6.65, 7.05, "M_Alero")
m.prisma(UNA, 0.0, Z_FAJA, "M_Edificio")                   # muros blancos
m.prisma(desplazar(UNA, 0.06), Z_FAJA, 3.95, "M_Alero")    # faja de paneles grises (sin alero)
reemplazar_malla("EDIF_02", m.malla("EDIF_02"))

# ventanas: se conservan las del bloque de dos plantas y se rehacen las del Loyola
m = malla_de("EDIF_02_ventanas_1")
quitar = [f for f in m.bm.faces if min(v.co.x for v in f.verts) > X_CORTE - 0.01]
bmesh.ops.delete(m.bm, geom=quitar, context="FACES")
if "M_Plaza" not in m.mats:
    m.mats.append("M_Plaza")
for a, b, d, n in lados(UNA):
    if abs(a.x - X_CORTE) < 0.05 and abs(b.x - X_CORTE) < 0.05:
        continue
    if (a - FA).length < 0.05 and (b - FB).length < 0.05:    # fachada este: según la foto
        continue
    fila(m, a, b, d, n, 2.4, 3.6, 0.6, 2.6)
vidrio(m, en(C0 / 2), dE, nE, C0 - 1.2, 0.3, 2.6)                       # sur de la portada
vidrio(m, en((C0 + C1) / 2), dE, nE, C1 - C0 - 0.6, 0.05, 2.85)         # vidriera bajo la portada
vidrio(m, en(C1 + 2.0), dE, nE, 2.4, 0.4, 2.6)                          # ventanal con cortina
vidrio(m, en(C1 + 5.2), dE, nE, 2.8, 0.6, 2.6, "M_Plaza", 0.05)         # panel de misión y visión
vidrio(m, en(C1 + 7.6), dE, nE, 0.8, 1.4, 2.4)                          # ventanita
vidrio(m, en(C1 + 9.2), dE, nE, 1.2, 1.0, 2.4)                          # ventana cuadrada
reemplazar_malla("EDIF_02_ventanas_1", m.malla("EDIF_02_ventanas_1"))

m = Malla(["M_GrisPUCE", "M_Acero", "M_Edificio", "M_Terracota", "M_Ventanas"])
D3, N3 = Vector((dE.x, dE.y, 0)), Vector((nE.x, nE.y, 0))
def caja_f(s0, s1, sal0, sal1, z0, z1, mat):                              # caja alineada con la fachada este
    c = en((s0 + s1) / 2, (sal0 + sal1) / 2)
    m.caja_ejes((c.x, c.y, (z0 + z1) / 2), D3 * (s1 - s0) / 2, N3 * (sal1 - sal0) / 2, Vector((0, 0, (z1 - z0) / 2)), mat)
caja_f(C0, C1, -0.3, 2.6, Z_FAJA - 0.1, 4.25, "M_GrisPUCE")               # portada saliente
for s_col in (C0 + 0.35, C1 - 0.35):                                      # dos columnas
    caja_f(s_col - 0.2, s_col + 0.2, 2.0, 2.4, 0.0, Z_FAJA - 0.1, "M_GrisPUCE")
ancho, alto = texto_a_malla("IGNACIO DE LOYOLA", 0.42, 0.0, Matrix(), Malla(["M_Acero"]), "M_Acero")
texto_a_malla("IGNACIO DE LOYOLA", 0.42, 0.0,
              plano_texto(tuple(en((C0 + C1) / 2 - ancho / 2, 2.62)) + (3.55 - alto / 2,), D3, N3), m, "M_Acero")
for k in range(13):                                                       # juntas de la faja
    s_j = 0.8 + k * (LARGO_E - 1.6) / 12
    if not C0 - 0.2 < s_j < C1 + 0.2:
        vidrio(m, en(s_j), dE, nE, 0.03, Z_FAJA, 3.95, "M_GrisPUCE", 0.08)
xt, yt = tuple(en(LARGO_E - 6.0, -7.5))                                              # cuarto y tanque en la terraza
m.caja(xt - 1.6, xt + 1.6, yt - 1.4, yt + 1.4, 3.9, 5.2, "M_Edificio")
m.caja(xt - 1.8, xt + 1.8, yt - 1.6, yt + 1.6, 5.2, 5.35, "M_Terracota")
m.cilindro((xt + 0.6, yt), 0.55, 0.55, 5.35, 6.3, 8, "M_Ventanas")
nuevo_objeto("EDIF_02_loyola", m.malla("EDIF_02_loyola"), "Edificios", "EDIF_02")

m = Malla(["M_Terracota", "M_Bordillo"])                                   # vereda frente a la portada
m.prisma([(FA.x - 0.5, Y_S - 1.2), (-227.8, Y_S - 1.2), (-227.8, 23.3), (FA.x - 1.0, 23.3)], 0.0, 0.15, "M_Terracota", "M_Bordillo")
nuevo_objeto("Acera_Loyola", m.malla("Acera_Loyola"), "Calles")

# ================================================================ 2. Biblioteca (EDIF_05)
F = ccw(tapa("EDIF_05", 12.75))
H5 = 12.75
m = Malla(["M_Edificio", "M_FranjaVerde", "M_GrisPUCE"])
m.prisma(F, 0.0, H5, "M_Edificio")
m.prisma(desplazar(F, 0.7), 3.75, 3.95, "M_FranjaVerde")    # visera sobre la planta baja
m.prisma(desplazar(F, 0.3), 7.65, 7.85, "M_FranjaVerde")    # franja del segundo piso
m.prisma(desplazar(F, 0.9), 12.5, 12.8, "M_GrisPUCE")       # alero delgado de la cubierta
reemplazar_malla("EDIF_05", m.malla("EDIF_05"))

# entrada de la Biblioteca: fachada oeste, a la altura del rótulo del plano (y ≈ -6)
OESTE = next((a, b, d, n) for a, b, d, n in lados(F, 10) if n.x < -0.9 and min(a.y, b.y) < -6 < max(a.y, b.y))
a, b, dO, nO = OESTE
P = a + dO * ((-6 - a.y) / dO.y)
cerca_puerta = lambda c: (c - P).length < 3.4

def ventanas_piso(nombre, ancho, paso, z0, z1, saltar=lambda c: False):
    m = Malla(["M_Ventanas"])
    for a, b, d, n in lados(F):
        fila(m, a, b, d, n, ancho, paso, z0, z1, saltar)
    reemplazar_malla(nombre, m.malla(nombre))

ventanas_piso("EDIF_05_ventanas_1", 2.6, 3.3, 1.7, 2.5, cerca_puerta)   # franjas altas de la planta baja
ventanas_piso("EDIF_05_ventanas_2", 2.2, 2.8, 4.7, 6.9)
ventanas_piso("EDIF_05_ventanas_3", 2.2, 2.8, 8.6, 10.8)

Z_PISO = 0.5                                                 # la Biblioteca está sobre una loma
m = Malla(["M_FranjaVerde", "M_Edificio", "M_Ventanas"])
c = P + nO * 1.1
m.caja_ejes((c.x, c.y, 3.25), Vector((dO.x, dO.y, 0)) * 2.6, Vector((nO.x, nO.y, 0)) * 1.1, Vector((0, 0, 0.35)), "M_FranjaVerde")
ancho, alto = texto_a_malla("BIBLIOTECA", 0.36, 0.0, Matrix(), Malla(["M_Edificio"]), "M_Edificio")
frente = P + nO * 2.22 - dO * (ancho / 2)
texto_a_malla("BIBLIOTECA", 0.36, 0.0, plano_texto((frente.x, frente.y, 3.25 - alto / 2), (dO.x, dO.y, 0), (nO.x, nO.y, 0)), m, "M_Edificio")
vidrio(m, P, dO, nO, 4.2, Z_PISO, 2.85)                     # puertas de vidrio
nuevo_objeto("EDIF_05_detalles", m.malla("EDIF_05_detalles"), "Edificios", "EDIF_05")

# zócalo de hormigón alrededor (sin invadir el jardín del lado norte) y rampas de la entrada
def recortar_y(poli, ys):
    giro = [(y, x) for x, y in poli]
    return [(x, y) for y, x in recortar(giro, ys, -1)]

m = Malla(["M_Acero"])
m.prisma(recortar_y(desplazar(F, 1.6), 27.0), 0.0, Z_PISO, "M_Acero")
L1, L2 = P + nO * 2.3 + dO * 2.6, P + nO * 2.3 - dO * 2.6
m.prisma([tuple(P + dO * 2.6), tuple(P - dO * 2.6), tuple(L2), tuple(L1)], 0.0, Z_PISO, "M_Acero")   # descanso
for L, lado in ((L1, dO), (L2, -dO)):
    sentido = (nO + lado).normalized()
    rampa(m, L - sentido * 0.6, L + sentido * 7.5, 1.5, Z_PISO, 0.05, "M_Acero")
nuevo_objeto("Camino_Rampas_Biblioteca", m.malla("Camino_Rampas_Biblioteca"), "Calles")

# césped en pendiente hacia el edificio (loma de la foto 13)
v6 = OBJ["Verde_Academico_06"]
for v in v6.data.vertices:
    w = v6.matrix_world @ v.co
    if w.z > 0.1:
        t = min(1.0, max(0.0, (w.x + 215.5) / 5.5))
        w.z = 0.15 + t * (Z_PISO - 0.08 - 0.15)
        v.co = v6.matrix_world.inverted() @ w
v6.data.update()

# cisterna turquesa en el jardín oeste
m = Malla(["M_FranjaVerde", "M_Alero"])
m.caja(-214.0, -210.8, 7.0, 9.8, 0.0, 0.95, "M_FranjaVerde")
m.caja(-214.1, -210.7, 6.9, 9.9, 0.95, 1.02, "M_Alero")
nuevo_objeto("Cisterna_Biblioteca", m.malla("Cisterna_Biblioteca"), "Equipamiento")

# ================================================================ 3. Vía interna entre ambos edificios
m = Malla(["M_Terracota", "M_Alero"])
m.prisma([(-221.4, -24.0), (-219.0, -24.0), (-219.0, 22.1), (-221.4, 22.1)], 0.0, 0.12, "M_Terracota")
m.prisma([(-219.0, -24.0), (-218.5, -24.0), (-218.5, 22.1), (-219.0, 22.1)], 0.0, 0.06, "M_Alero")   # canal de hormigón
nuevo_objeto("Acera_Via_Biblioteca", m.malla("Acera_Via_Biblioteca"), "Calles")

piezas = componentes("Bordillos_Senderos", lambda xs, ys:
                     ((-222.6 < min(xs) and max(xs) < -220.8 and min(ys) > -26 and max(ys) < 24.6) or
                      (-228.6 < min(xs) and max(xs) < -225.4 and min(ys) > Y_S - 3 and max(ys) < 36.5))
                     and max(max(xs) - min(xs), max(ys) - min(ys)) > 2)
print("bordillos de la vía pintados:", len(piezas))
m = Malla(["M_BordilloAmarillo"])
copiar_pintado(piezas, m, "M_BordilloAmarillo", 1.01)
nuevo_objeto("Bordillos_Amarillos_Via", m.malla("Bordillos_Amarillos_Via"), "Senderos_Bordillos")

m = Malla(["M_Edificio"])                                   # paso cebra frente a la portada del Loyola
for x in (-225.3, -224.3, -223.3, -222.3):
    m.cara([(x, Y_S + 1.5, 0.07), (x + 0.5, Y_S + 1.5, 0.07), (x + 0.5, Y_S + 3.8, 0.07), (x, Y_S + 3.8, 0.07)], 0)
nuevo_objeto("Calle_PasoCebra_Loyola", m.malla("Calle_PasoCebra_Loyola"), "Calles")

m = Malla(["M_MetalOscuro", "M_Edificio", "M_Madera", "M_Arbol"])
for x, y in ((-220.7, 14.0), (-220.7, -4.0), (-220.7, -22.0)):          # postes de la vía, brazo hacia la calle
    m.cilindro((x, y), 0.11, 0.07, 0.12, 8.2, 6, "M_MetalOscuro")
    dd = Vector((-1, 0, 0)); top = Vector((x, y, 8.0)); fin = top + dd * 1.3 + Vector((0, 0, 0.25))
    m.viga(top, fin, 0.07, 0.07, "M_MetalOscuro")
    m.caja_ejes(fin + dd * 0.2 - Vector((0, 0, 0.05)), dd * 0.32, Vector((0, 0.13, 0)), Vector((0, 0, 0.06)), "M_MetalOscuro")
    m.caja_ejes(fin + dd * 0.2 - Vector((0, 0, 0.115)), dd * 0.26, Vector((0, 0.09, 0)), Vector((0, 0, 0.008)), "M_Edificio")
for x, y in ((-223.9, -2.0), (-223.9, -11.0)):                           # maceteros con ciprés en la vía
    m.caja(x - 0.5, x + 0.5, y - 0.5, y + 0.5, 0.0, 0.55, "M_Madera")
    m.cilindro((x, y), 0.42, 0.05, 0.55, 2.0, 6, "M_Arbol")
nuevo_objeto("Postes_Luz_Via", m.malla("Postes_Luz_Via"), "Equipamiento")

# ================================================================ 4. Pórtico: lema en la cara interior
m = malla_de("PORTICO_INGRESO_letras")
ancho, alto = texto_a_malla("La verdad os hará libres", 0.36, 0.0, Matrix(), Malla(["M_Letras"]), "M_Letras")
texto_a_malla("La verdad os hará libres", 0.36, 0.0,
              plano_texto((-275.4 + 0.03, 36.1 - ancho / 2, 4.55 - alto / 2), (0, 1, 0), (1, 0, 0)), m, "M_Letras")
reemplazar_malla("PORTICO_INGRESO_letras", m.malla("PORTICO_INGRESO_letras"))

# ================================================================ guardar
for nm in ("EDIF_02", "EDIF_02_ventanas_1", "EDIF_02_loyola", "Acera_Loyola", "EDIF_05", "EDIF_05_ventanas_1",
           "EDIF_05_ventanas_2", "EDIF_05_ventanas_3", "EDIF_05_detalles", "Camino_Rampas_Biblioteca",
           "Cisterna_Biblioteca", "Acera_Via_Biblioteca", "Bordillos_Amarillos_Via", "Calle_PasoCebra_Loyola",
           "Postes_Luz_Via", "PORTICO_INGRESO_letras"):
    print("  ", nm, triangulos(nm))
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
if argv:
    exportar(argv[0], argv[1:])
else:
    exportar()
