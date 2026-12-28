# stamp every script with a version made from the files, so browsers can never mix old and new
import re,hashlib,glob
fs=sorted(glob.glob('js/*.js'));s=open('index.html').read();s0=re.sub(r'\?v=[0-9a-f]{8}','',re.sub(r"BUILD = '[^']*'","BUILD = ''",s))
v=hashlib.sha1(b''.join(open(f,'rb').read() for f in fs+sorted(glob.glob('sounds/*')))+s0.encode()).hexdigest()[:8]
s=re.sub(r"BUILD = '[^']*'",f"BUILD = '{v}'",s);s=re.sub(r'src="js/([a-z]+)\.js(\?v=[0-9a-f]+)?"',rf'src="js/\1.js?v={v}"',s)
open('index.html','w').write(s);open('version.txt','w').write(v);print(v)
