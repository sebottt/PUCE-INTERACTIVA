import bpy, sys
from mathutils import Vector
argv = sys.argv[sys.argv.index("--")+1:]
out, xmin, xmax, ymin, ymax, res = argv[0], *map(float, argv[1:5]), int(argv[5])
sc = bpy.context.scene
# etiquetas temporales (no se guarda el archivo)
lab = bpy.data.materials.new("LAB"); lab.diffuse_color = (1,0,0,1)
for o in list(bpy.data.objects):
    if o.type=='MESH' and o.parent is None and not o.name.startswith(("Arbol","Verde_","Fondo","Terreno","Lote","Bordillos","Jardin")):
        bb=[o.matrix_world@Vector(c) for c in o.bound_box]
        cx=sum(v.x for v in bb)/8; cy=sum(v.y for v in bb)/8
        if not (xmin<cx<xmax and ymin<cy<ymax): continue
        cu=bpy.data.curves.new("t","FONT"); cu.body=o.name.replace("Verde_Academico","VA"); cu.size=(xmax-xmin)/110; cu.align_x='CENTER'
        t=bpy.data.objects.new("lab",cu); t.location=(cx,cy,30); t.data.materials.append(lab); sc.collection.objects.link(t)
cam=bpy.data.objects.new("C",bpy.data.cameras.new("C")); sc.collection.objects.link(cam); sc.camera=cam
cam.data.type='ORTHO'; w=xmax-xmin; h=ymax-ymin; cam.data.ortho_scale=max(w,h)
cam.location=((xmin+xmax)/2,(ymin+ymax)/2,300); cam.rotation_euler=(0,0,0); cam.data.clip_end=1000
sc.render.resolution_x=res; sc.render.resolution_y=int(res*h/w); sc.render.resolution_percentage=100
try: sc.render.engine='BLENDER_WORKBENCH'
except TypeError as e: print(e)
sc.display.shading.light='FLAT'; sc.display.shading.color_type='MATERIAL'
sc.display.shading.show_object_outline=True
sc.render.filepath=out; bpy.ops.render.render(write_still=True)
