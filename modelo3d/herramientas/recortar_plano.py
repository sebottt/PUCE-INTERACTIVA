import sys
sys.path.insert(0, sys.argv[1])
import pymupdf as fitz
doc = fitz.open(sys.argv[2])
p, x0, y0, x1, y1, dpi, out = sys.argv[3:10]
pg = doc[int(p)-1]
pg.get_pixmap(dpi=int(dpi), clip=fitz.Rect(float(x0), float(y0), float(x1), float(y1))).save(out)
