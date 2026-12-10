import bpy, sys, math
from mathutils import Vector
argv = sys.argv[sys.argv.index("--")+1:]
sc=bpy.context.scene
cam=bpy.data.objects.new("C",bpy.data.cameras.new("C")); sc.collection.objects.link(cam); sc.camera=cam
cam.data.lens=float(argv[0]); cam.data.clip_end=3000; cam.data.sensor_width=36
try: sc.render.engine='BLENDER_WORKBENCH'
except TypeError as e: print(e)
sh=sc.display.shading; sh.light='STUDIO'; sh.color_type='MATERIAL'; sh.show_cavity=True; sh.show_shadows=True; sh.shadow_intensity=0.35
sh.background_type='VIEWPORT'; sh.background_color=(0.62,0.80,0.90)
sc.display.light_direction=(0.45,-0.35,0.82)
sc.render.resolution_x=int(argv[1]); sc.render.resolution_y=int(argv[2])
a=argv[3:]
for i in range(0,len(a),7):
    name=a[i]; x,y,z,tx,ty,tz=map(float,a[i+1:i+7])
    cam.location=(x,y,z); d=Vector((tx,ty,tz))-Vector((x,y,z))
    cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
    sc.render.filepath=name; bpy.ops.render.render(write_still=True)
