import re,subprocess,sys
from concurrent.futures import ThreadPoolExecutor
t=open('/root/.claude/projects/-home-user-game-making/d05b0c05-ebbe-564e-aaa5-5a3e766966ea.jsonl').read()
def go(a):
  i,f=a.split('=');u=re.findall(r'https://upload\.higgsfield\.ai/user_\w+/'+i+r'[^"\\\' ]+',t)[0]
  r=subprocess.run(['curl','-s','-o','/dev/null','-w','%{http_code}','-X','PUT','-H','Content-Type: image/jpeg','--data-binary','@'+f,u],capture_output=True,text=True);return f,r.stdout,r.stderr[:200]
with ThreadPoolExecutor(6) as p:
  for r in p.map(go,sys.argv[1:]):print(r)
