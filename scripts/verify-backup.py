"""Offline backup rehearsal; database and objects never printed."""
import hashlib,json,pathlib,sqlite3,sys
root=pathlib.Path(sys.argv[1])
manifest=json.loads((root/'manifest.json').read_text())
sql=(root/'database.sql').read_bytes()
assert hashlib.sha256(sql).hexdigest()==manifest['databaseSha256'],'SQL checksum mismatch'
db=sqlite3.connect(':memory:')
db.executescript(sql.decode())
assert db.execute('PRAGMA integrity_check').fetchone()[0]=='ok','SQL integrity failed'
assert not db.execute('PRAGMA foreign_key_check').fetchall(),'Foreign key violations'
objects={}
for item in manifest['objects']:
 assert item['file'].startswith('object-') and item['file'][7:].isdigit(),'Unsafe file name'
 raw=(root/item['file']).read_bytes()
 assert hashlib.sha256(raw).hexdigest()==item['sha256'],'Object checksum mismatch'
 objects[item['key']]=(raw,item['sha256'])
for key,digest,state,size in db.execute('SELECT storage_key,sha256,state,byte_size FROM photos'):
 if state=='ready':
  assert key in objects,'Ready photograph missing from backup'
  raw,actual=objects[key]
  assert actual==digest and len(raw)==size,'Original integrity failure'
print('Backup SQL, foreign keys, object checksums and original-photo references verified.')
