import bpy, bmesh, json, sys, math
out = sys.argv[sys.argv.index("--")+1]
res = {}
dg = bpy.context.evaluated_depsgraph_get()
for o in bpy.data.objects:
    if o.type!='MESH' or o.name in ("Fondo",) or o.name.startswith("Arbol"): continue
    bm = bmesh.new(); bm.from_object(o, dg); bm.transform(o.matrix_world)
    zs=[v.co.z for v in bm.verts]
    if not zs: continue
    mn,mx=min(zs),max(zs); tol = 0.35 if mx-mn<1.2 else 0.1
    segs=[]
    for e in bm.edges:
        a,b=e.verts
        if a.co.z>mn+tol or b.co.z>mn+tol: continue
        lf=e.link_faces
        if len(lf)<2 or lf[0].normal.angle(lf[1].normal,0)>math.radians(30):
            segs.append([round(a.co.x,2),round(a.co.y,2),round(b.co.x,2),round(b.co.y,2)])
    res[o.name]={"col":o.users_collection[0].name if o.users_collection else "", "segs":segs, "par": o.parent.name if o.parent else ""}
    bm.free()
json.dump(res, open(out,"w"))
print("objs", len(res), "segs", sum(len(v["segs"]) for v in res.values()))
