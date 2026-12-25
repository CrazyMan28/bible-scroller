"""Import eBible's public domain World English Bible Updated, 66-book edition."""
from pathlib import Path
import json
from urllib.request import urlopen
import io
import sys
import zipfile

source = "https://ebible.org/Scriptures/engwebp_vpl.zip"
archive = Path(sys.argv[1]) if len(sys.argv) > 1 else io.BytesIO(urlopen(source).read())
books = {}
with zipfile.ZipFile(archive) as z:
    for line in z.read('engwebp_vpl.txt').decode('utf-8-sig').splitlines():
        code, ref, verse = line.split(' ', 2)
        ch, n = ref.split(':')
        verses = books.setdefault(code, {}).setdefault(ch, {})
        assert n not in verses, line
        if verse.strip():
            verses[n] = verse.strip()
assert len(books) == 66 and sum(map(len, books.values())) == 1189
assert books['GEN']['1']['1'] and books['REV']['22']['21']
print(sum(len(c) for b in books.values() for c in b.values()), 'nonempty verses')
out = Path(__file__).resolve().parents[1] / 'web' / 'bible.js'
out.write_text('const scripture = ' + json.dumps(books, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf8')
