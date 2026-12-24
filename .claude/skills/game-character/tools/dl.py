# dl.py name=jobprefix ... : fetch png/glb result urls from transcript
import re,sys,subprocess
T=open('/root/.claude/projects/-home-user-game-making/d05b0c05-ebbe-564e-aaa5-5a3e766966ea.jsonl').read()
for a in sys.argv[1:]:
  n,j=a.split('=');u=re.findall(r'https://d8j0ntlcm91z4[^"\\ ]*'+j+r'[^"\\ ]*\.(?:png|glb)',T)
  if not u:print('none',n);continue
  subprocess.run(['curl','-sS','-o',n+u[0][-4:],u[0]],check=True)
