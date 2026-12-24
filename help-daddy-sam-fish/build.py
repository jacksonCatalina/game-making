# run after any change: lists the files for offline play and stamps a new version
import hashlib, os, re, json
os.chdir(os.path.dirname(os.path.abspath(__file__)))
F = sorted(os.path.relpath(os.path.join(d, f), '.') for d, _, fs in os.walk('.') for f in fs if f not in ('sw.js', 'build.py', 'index.html') and not f.startswith('LICENSE'))
h = hashlib.sha256()
for f in F + ['index.html']: h.update(f.encode()); h.update(open(f, 'rb').read())
s = open('sw.js').read(); s = re.sub(r"const V = '[^']*', FILES = \[.*?\];", lambda m: "const V = 'hdsf-%s', FILES = %s;" % (h.hexdigest()[:10], json.dumps(['./'] + F)), s, flags=re.S)
open('sw.js', 'w').write(s); print(len(F) + 1, h.hexdigest()[:10])
