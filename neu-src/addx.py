import sys,re
n=sys.argv[1]; add=sys.argv[2]
s=open('units_spec.py',encoding='utf-8').read()
i=s.index('U(n=%s,'%n); j=s.index('extra={',i); s=s[:j+7]+add+', '+s[j+7:]
open('units_spec.py','w',encoding='utf-8').write(s)
