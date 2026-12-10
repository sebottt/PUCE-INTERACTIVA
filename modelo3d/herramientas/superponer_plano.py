import sys, json
sys.path.insert(0, sys.argv[1])
import pymupdf as fitz
pdf, outl, outdir = sys.argv[2], sys.argv[3], sys.argv[4]
s, bx, by = map(float, sys.argv[5].split(","))
data = json.load(open(outl))
doc = fitz.open(pdf)
src = doc[31]
new = fitz.open(); pg = new.new_page(width=src.rect.width, height=src.rect.height)
pg.show_pdf_page(pg.rect, doc, 31)
colors = {"Edificios":(0,0,1),"Equipamiento":(0.6,0,0.8),"Calles":(0.1,0.1,0.1),"AreasVerdes":(0,0.5,0.9),"Terreno":(0.9,0.5,0),"ZonaDeportiva":(1,0,1),"Senderos_Bordillos":(0,0.7,0.7)}
skip = set(sys.argv[6].split(",")) if len(sys.argv)>6 else set()
for name, d in data.items():
    if d["col"] in skip: continue
    c = colors.get(d["col"], (0,0,0))
    sh = pg.new_shape()
    for x1,y1,x2,y2 in d["segs"]:
        sh.draw_line((s*x1+bx, -s*y1+by), (s*x2+bx, -s*y2+by))
    sh.finish(color=c, width=0.25)
    sh.commit()
for nm, clip, dpi in [("ov_nucleo",(110,250,420,465),300),("ov_campus",(110,210,960,470),150),("ov_este",(440,240,960,470),220)]:
    pg.get_pixmap(dpi=dpi, clip=fitz.Rect(*clip)).save(f"{outdir}/{nm}.png")
new.save(f"{outdir}/overlay.pdf")
