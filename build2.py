#!/usr/bin/env python3
"""Baut neu/index.html (die neue App, Mustereinheit) aus neu-src/ und den vorhandenen Daten in src/."""
from pathlib import Path
R = Path(__file__).parent
rd = lambda p: (R / p).read_text(encoding='utf-8')
s = rd('neu-src/index.tpl.html')
parts = {'/*CSS*/': rd('neu-src/app.css'), '/*LIB*/': rd('src/hanzi-writer.min.js'), '/*DATA*/': rd('src/data.js'),
         '/*AUDIO*/': rd('src/audio.js'), '/*UNIT*/': rd('neu-src/unit1.js') + '\n' + rd('neu-src/unit2.js') + '\n' + rd('neu-src/units_gen.js'), '/*APP*/': rd('neu-src/app.js')}
for k, v in parts.items():
    assert s.count(k) == 1, k
    s = s.replace(k, v.replace('</script', '<\\/script') if k != '/*CSS*/' else v)
(R / 'neu').mkdir(exist_ok=True)
(R / 'neu/index.html').write_text(s, encoding='utf-8')
(R / 'neu/manifest.webmanifest').write_text('{"name":"汉字 · China entdecken (neu)","short_name":"汉字 neu","start_url":"./","scope":"./","display":"standalone","background_color":"#F4F5FA","theme_color":"#F4F5FA","icons":[{"src":"../icon-192.png","sizes":"192x192","type":"image/png"},{"src":"../icon-512.png","sizes":"512x512","type":"image/png"}]}', encoding='utf-8')
print('neu/index.html gebaut:', len(s), 'Zeichen')
import re
(R / 'neu/version.txt').write_text(re.search(r'Fassung (\d+)', rd('neu-src/app.js')).group(1), encoding='utf-8')
