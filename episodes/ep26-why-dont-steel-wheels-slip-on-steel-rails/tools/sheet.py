"""Contact sheet of a stills folder: python tools/sheet.py stills/a"""
import glob, os, sys
from PIL import Image
d = sys.argv[1]; f = sorted(glob.glob(d + '/t_*.jpg'), key=lambda p: float(os.path.basename(p)[2:-4]))
s = Image.new('RGB', (600 * len(f), 1067))
for i, p in enumerate(f): s.paste(Image.open(p).resize((600, 1067)), (600 * i, 0))
s.save(d + '.jpg')
