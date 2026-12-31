"""Contact sheet of a stills folder: python tools/sheet.py stills/a [columns]"""
import glob, os, sys
from PIL import Image
d = sys.argv[1]; n = int(sys.argv[2]) if len(sys.argv) > 2 else 6
f = sorted(glob.glob(d + '/t_*.jpg'), key=lambda p: float(os.path.basename(p)[2:-4]))
s = Image.new('RGB', (450 * n, 800 * -(-len(f) // n)))
for i, p in enumerate(f): s.paste(Image.open(p).resize((450, 800)), (450 * (i % n), 800 * (i // n)))
s.save(d + '.jpg')
