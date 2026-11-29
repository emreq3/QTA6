# QTA6 kaynak migrasyonu — 29 Kasım 2026

Kaynak: kullanıcının yüklediği `quantumgrad-main.zip`. Hedef: `emreq3/QTA6`, `/workspace/QTA6` kökü.

## Kapsam ve koruma

ZIP'teki 564 dosyanın tamamı, ek üst klasör olmadan aktarıldı. Hariç tutulan veya eksik kaynak dosyası yoktur. Nihai karşılaştırma: **543 dosya byte düzeyinde aynı, 21 dosyada hedef URL/QR/taşınabilir kurulum değişikliği**; bilimsel veya submission dosyalarında değişiklik yok. Ayrıntı: `results/migration/file_comparison.json`. ZIP eski `.git`, sanal ortam, node_modules veya cache içermiyordu. Bilinen özel anahtar/GitHub token/AWS anahtarı imzaları taramasında eşleşme bulunmadı; bu tarama her tür sırrın yokluğuna dair mutlak garanti değildir.

Kaynak kampanya **29 ana görev + 8 yan operasyon = 37 görev** içeriyor; hiçbir görev kaldırılmadı. Python motoru, frontend bilimsel veri ve golden digest dosyaları, araştırmalar, notebook ve submission dosyaları SHA-256 düzeyinde değişmeden korundu. QR kodları hedef URL değiştiği için yeniden üretildi. Görsel/ses sistemlerinin kodu ve diğer görseller değiştirilmedi.

Geçmiş deney sonuçları, ekran görüntüleri, sunum/PDF ve `submission/release/QTA6-v1.0-static.zip` özgün kanıt olarak korunur. İçlerindeki eski repository URL'leri ve commit kimlikleri tarihsel kayıtlardır; güncel deployment bu arşivden yapılmaz. Yeni doğrulama sonuçları `results/migration/` altındadır. Zorunlu telif ve AI açıklamaları korunmuştur. Kaynak pyproject Apache-2.0 beyan eder; ZIP'te bağımsız bir LICENSE dosyası yoktur. Hak sahibi adına yeni telif/lisans metni uydurulmamıştır.

## Teknik değişiklikler

- README, çalışma zamanı oyun/paylaşım/araştırma URL'leri, Pages workflow hedefi, güncel deployment rehberi, alt dizin testleri ve üretim betikleri `emreq3/QTA6` adresine geçirildi.
- `requirements-lock.txt` içindeki `-e file:///home/user/quantumgrad`, taşınabilir `-e .` yapıldı. Sürüm pinleri ve npm kilit dosyası değiştirilmedi.
- Dört QR görseli yeni oyun/demo URL'leri için üretildi; PNG ve SVG tekrar çözülerek doğrulandı.
- Vite `base: "./"` korundu: `/QTA6/` altında çalışan göreli asset yolları mevcut. Hash routing, ilerleme/unlock kuralları ve 404 yönlendirmesi korundu.
- SHA-256 envanteri ve tekrar çalıştırılabilir `python scripts/verify_migration.py` karşılaştırma aracı eklendi.

## Kurulum ve doğrulama

Python 3.12.14; Node 24.22.3; npm 11.19.1. CI Node 22 ve Python 3.12 kullanır; bu makinede Node 22 veya Windows/macOS çalıştırılmadı.

- Kilit dosyalarından `pip install -r requirements-lock.txt` ve `npm ci` başarılı; `pip check` başarılı.
- Python: **330 passed**, bir mevcut Starlette/httpx kullanımdan kaldırma uyarısı. YAML workflow ve deployment koruma testleri dahil.
- Frontend: **26 test dosyası, 323 passed**; bilimsel golden digest, routing, oyun ve UI testleri dahil.
- Production: TypeScript kontrolü, Vite build ve `verify:dist` başarılı; 37 görev, 46 çıktı dosyası, yaklaşık 5.55 MB.
- `qta6 doctor`: Paulice/Aer detection, mitigation, Stim/PyMatching correction başarılı.
- Özgün bilimsel notebook'un **6 kod hücresi** çalıştırıldı; kaynak notebook değiştirilmedi. Çalışma çıktısı ayrıca kaydedildi. Fontconfig yazılamayan varsayılan cache uyarıları hesaplamaları durdurmadı.
- Canlı yerel API sağlık isteği ve tarayıcı üzerinden detection/mitigation/correction hesaplamaları başarılı.
- Chromium 156.0.8078.79 ile **37/37 görev**, kampanya sonu ekranı, kayıtlar ve **6/6 demo adımı** başarılı.
- `/QTA6/` alt dizini: A1 oynama, yeniden yükleme, font yükleme başarılı; prefix dışı istek, başarısız istek ve sayfa hatası yok.
- Yerel GitHub Pages benzeri sunucuda **24/24** yayın kontrolü geçti (deep links, 404, kampanya verisi, navigasyon ve statik Sandbox davranışı).
- Chromium tam E2E paketi: campaign, demo, opening, n1_paths, math, keyboard, responsive, a11y, a11y_tree, audio, subpath ve live_check kontrollerinin tamamı başarılı. 10 viewport / 200 ekran kombinasyonunda sorun yok; axe 68 ekranda 0 ihlal; erişilebilirlik ağacı 21 ekranda 0 yapısal sorun. Ağaç raporunda 44 px altı 90 kontrol örneği kayıtlıdır (mevcut testin hata kriteri değildir); fiziksel cihaz veya gerçek ekran okuyucu testi yapılmadı. Web Audio yaşam döngüsü kontrolü geçti; insan dinleme değerlendirmesi yapılmadı.
- Göreli Markdown belge bağlantıları: eksik hedef **0**. Dış araştırma/DOI bağlantılarının tamamına HTTP isteği yapılmadı; korunmuş tarihsel eski repo bağlantıları kırık güncel deployment bağımlılığı sayılmadı.

## GitHub Pages ve dış adımlar

Hedef: https://emreq3.github.io/QTA6/ . Oyun kampanyası statiktir, ziyaretçi program kurmaz. Canlı bilimsel Sandbox sunucu ister; Pages Python çalıştırmaz ve uygulama bunu açıklar. Bu özellik korunmuştur.

`.github/workflows/pages.yml` main push veya manuel tetiklemeyle test/typecheck/bilimsel regresyon/build/asset doğrulamasını yapar, Pages artifact yükler, OIDC ile yayınlar ve üç tarayıcıda canlı kontrol çalıştırır. Başarısız gate deployment'ı engeller. `ci.yml` Python, notebook, frontend, üç browser ve Windows/macOS smoke işlerini korur. Workflow'lar bu makinede incelendi ve ilgili yerel testler geçti; GitHub runner çalışması henüz yapılmadı.

Repository sahibi Settings → Pages → Source: **GitHub Actions** seçmeli; ilk push sonrasında **Deploy static game (GitHub Pages)** workflow'unu manuel başlatmalı. Sonraki otomatik yayınlar için repository Actions variable `PAGES_ENABLED=true` kullanılabilir (mevcut workflow'un Pages API okuma izni yetersizse gereklidir).

Firefox/WebKit Playwright paketleri ağ politikasındaki `cdn.playwright.dev` engeli nedeniyle indirilemedi; bu iki motor yerel olarak test edilmedi. Sistem Chromium'u dışarıdaki yardımcı preload ile kullanıldı; uygulama veya test assertion'ları değiştirilmedi. Ağ alan adları, kurulum betiği ve başlangıç talimatları bulut ortamı taslağına kaydedildi. Ortam ayarlarında inceleyip kaydetmek ve ortamı Publish etmek kullanıcıya aittir; taslak kaydı yayına alma anlamına gelmez.

Canlı GitHub Pages yayını yapılmadı veya doğrulanmadı. Commit/push yapılmadı, Git kimliği değiştirilmedi, Codex/OpenAI co-author satırı eklenmedi.

## Kullanıcının Git komutları

Mevcut yerel branch `work` ve henüz commit yoktur. Kimlik ayarlarını değiştirmeden:

```bash
cd /workspace/QTA6
python scripts/verify_migration.py
git status --short
git add .
git diff --cached --stat
git commit -m "Migrate QTA6 Quantum City sources and configure GitHub Pages"
git push -u origin HEAD:main
```

Uzak main bu sırada değişmişse force push kullanmayın; önce değişiklikleri değerlendirin. Sonrasında GitHub Pages ayarını etkinleştirip workflow'u çalıştırın.
