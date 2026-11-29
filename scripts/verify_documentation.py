"""Verify the current documentation against shipped data, demo IDs, team names and local links."""
from pathlib import Path
import hashlib, json, re, subprocess
from urllib.parse import urlsplit,unquote
ROOT=Path(__file__).resolve().parents[1]
readme=(ROOT/'README.md').read_text();campaign=json.loads((ROOT/'frontend/public/data/campaign.json').read_text())
rows=[line for line in readme.splitlines() if re.match(r'^\| (?:A|D|M|C|O|N)\d+ \|',line)]
assert len(rows)==len(campaign['missions'])==45
for row,m in zip(rows,campaign['missions'],strict=True):
    assert f"| {m['id']} | {m['title']} |" in row,m['id']
    district=next(d['name'] for d in campaign['districts'] if d['id']==m['district'])
    assert district in row and m['kind'] in row and m['learning_objective'].replace('|','\\|') in row
assert len(campaign['districts'])==6 and sum(m.get('role')=='side_operation' for m in campaign['missions'])==8
block=(ROOT/'frontend/src/engine.ts').read_text().split('export const DEMO_STEPS: DemoStep[] = [',1)[1].split('];',1)[0]
demo=re.findall(r'id: "([A-Z]\d+)"',block);assert len(demo)==6
for ident in demo: assert ident in readme.split('The Quick Demo uses **',1)[1].split('**',1)[0]
names=['Emre Yücel','Atakan Berkan Karadeniz','Mert Efe Sakaroğlu','Kadir Korkut']
for file in ['README.md','docs/ai_assistance.md','docs/team_contributions.md','submission/project_writeup.md','submission/README.md','submission/SUBMIT_THIS.md','frontend/src/config.ts']:
    text=(ROOT/file).read_text()
    for name in names:assert name in text,(file,name)
files=['README.md','docs/ai_assistance.md','docs/team_contributions.md','docs/mission_catalogue.md','docs/competition_writeup.md','docs/documentation_update.md','docs/deployment.md','docs/mnoxu_integration.md','submission/project_writeup.md','submission/README.md','submission/SUBMIT_THIS.md']
broken=[]
for file in files:
    p=ROOT/file;text=p.read_text()
    refs=re.findall(r'\]\(([^\s)]+)',text)+re.findall(r'(?:src|href)="([^"]+)"',text)
    for ref in refs:
        u=urlsplit(ref.strip('<>'))
        if u.scheme or not u.path or ref.startswith(('#','/')):continue
        if not (p.parent/unquote(u.path)).exists():broken.append({'file':file,'target':ref})
assert not broken,broken
qr=json.loads((ROOT/'results/documentation/qr_verification.json').read_text());assert qr['ok']
for c in json.loads((ROOT/'docs/screenshots/current/manifest.json').read_text())['captures']:
    f=ROOT/'docs/screenshots/current'/c['file'];assert hashlib.sha256(f.read_bytes()).hexdigest()==c['sha256']
old=subprocess.check_output(['git','show','HEAD:submission/project_writeup.md'],cwd=ROOT,text=True)
new=(ROOT/'submission/project_writeup.md').read_text()
section=lambda text,a,b:text.split(a,1)[1].split(b,1)[0]
assert section(old,'## 5. Scientific methods','## 6.')==section(new,'## 5. Scientific methods','## 6.')
assert section(old,'## 7. Experimental results','## 8.')==section(new,'## 7. Experimental results','## 8.')
# This feature integration deliberately changes the scientific/game implementation and data.
# Scientific invariants are checked by the Python, conformance and campaign-regression suites.
assert not subprocess.check_output(['git','diff','--name-only','HEAD','--','research','notebooks'],cwd=ROOT,text=True)
report={'ok':True,'districts':6,'main_missions':37,'side_operations':8,'total_missions':45,'demo_ids':demo,'names':names,'local_link_errors':broken,'report_scientific_methods_and_results_unchanged':True,'research_and_notebooks_unchanged':True}
(ROOT/'results/integration/source_checks.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(json.dumps(report,ensure_ascii=False,indent=2))
