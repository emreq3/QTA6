"""Compare the migrated tree with the original ZIP's per-file SHA-256 inventory.

Every original file must exist. Scientific code/data, research, notebooks,
submission evidence, and original non-QR media must remain byte-identical.
Repository URL and setup changes are reported separately.
"""
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
manifest = json.loads((ROOT / 'results/migration/source_manifest.json').read_text())
missing, changed, protected_changes = [], [], []
for name, digest in manifest['files'].items():
    path = ROOT / name
    if not path.is_file():
        missing.append(name)
        continue
    if hashlib.sha256(path.read_bytes()).hexdigest() == digest:
        continue
    changed.append(name)
    protected = name.startswith(('src/', 'research/', 'notebooks/', 'submission/', 'frontend/public/data/', 'frontend/tests/golden/'))
    protected |= name.startswith('frontend/public/') and not name.startswith('frontend/public/brand/qr-')
    if protected:
        protected_changes.append(name)
report = {'original_files': len(manifest['files']), 'excluded': manifest['excluded'], 'missing': missing,
          'byte_identical': len(manifest['files']) - len(missing) - len(changed),
          'changed': changed, 'protected_changes': protected_changes}
(ROOT / 'results/migration/file_comparison.json').write_text(json.dumps(report, indent=2) + '\n')
print(json.dumps(report, indent=2))
raise SystemExit(bool(missing or protected_changes))
