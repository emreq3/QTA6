# QTA6 UI/UX doğrulama raporu — 29 Kasım 2026

Değişiklikler mevcut `work` dalında, `630117dcebbf11dac90e98592054e3a62213a7f4` üzerine hazırlandı. Yeni branch/repository, commit, push veya PR oluşturulmadı. Git kimliği ve geçmişi değiştirilmedi.

## Yapılan düzeltmeler

- **Result metrikleri:** kök neden, resimlerdeki matematik katmanının genel `.ml` sınıfının metrik açıklamalarını da mutlak konumlandırmasıydı. Matematik kuralları `.poster-math` içine sınırlandı; metrik açıklamaları ayrı `.metric-label` sınıfına taşındı. Değer/etiket boşluğu, padding, minimum yükseklik, satır yüksekliği ve kelime sarma düzenlendi. Aynı griddeki kutular eşit yükseklikte; etiketlerde gölge ve stroke yok. Gizleyerek veya kırparak çözülmedi.
- **Giriş:** dört özgün bilim insanı illüstrasyonu, matematik çizimleri, logo ve animasyonlar tek ekranda birlikte duruyor. Ayrı stüdyo bekleme ekranı yok. Tek, kesintisiz progress track %25, %50, %75, %100 adımlarını gösteriyor. Henüz kaynak yüklenmediyse 0 da görülebilir; gösterge gerçek yükleme tamamlanmadan %100 iddia etmez.
- **Atlama:** `Skip Intro` ilk render'dan itibaren görünür, etkin ve klavye odağındadır. Escape/Enter/Space ve mevcut dokunarak atlama davranışı korunur. Tab odağı giriş kontrollerinde kalır; Escape kontrol odaktayken de çalışır. Ses seçime bağlıdır; reduced motion korunur. Menüye geçiş kayıt/görev/skor değiştirmez. Yükleme takılsa bile atlanabilir; otomatik bekleme sınırlıdır.
- **Başlık:** `quantum error detection · mitigation · correction` üst başlıktan kaldırıldı; yerine slogan eklenmedi. Başlık ve logo korundu. Görevlerdeki bilimsel terimler değiştirilmedi.
- **Diğer taşmalar:** A5/A7 devre hücreleri dar ekranda kendi alanında yatay kayar ve dokunma hedef boyutunu korur. D12/M11/M12 fieldset minimum genişliği ve O4 dahil uzun seçenekli select genişlikleri panel içine sığar. D12'nin açıklamaları artık sayfayı genişletmez.
- **360p giriş:** yatay küçük ekranda dört sütunlu kompozisyon; portrait telefonda iki sütun. Kontroller, galeri ve progress bar çakışmaz. İsimlerde okunurluğu bozan katlı gölgeler kaldırıldı, mevcut paletle koyu etiket zeminleri kullanıldı.

## Kapsam ve kanıt

**29 ana görev + 8 yan operasyon = 37 görev** denetlendi. Briefing, çalıştırılmış workspace (çok örnekli görevlerde her örnek) ve sonuçlar; ayrıca menü ve şehir haritası kontrol edildi.

Çözünürlükler: **640×360 (360p), 1280×720, 1920×1080, 2560×1440, 3840×2160 (4K), 360×800 telefon**. Tarayıcı viewport emülasyonudur; fiziksel cihaz deneyi değildir.

Nihai Chromium taramasında **792 ekran/viewport durumu, 0 sorun**: sayfa taşması, panelden kaçan metin, metrik etiket/değer sınırları, metrik grid yüksekliği, uygunsuz absolute/gölge ve ham LaTeX kontrol edildi. Geometrik tarama her olası piksel çakışmasının kanıtı değildir; ekran görüntüleriyle örnek inceleme ve 37 sonucun contact sheet incelemesi de yapıldı.

Örnek görüntüler:

- [Masaüstü giriş](screenshots/uiux/intro_desktop.png), [360p giriş](screenshots/uiux/intro_360p.png), [mobil giriş](screenshots/uiux/intro_mobile.png)
- [Masaüstü Result](screenshots/uiux/result_desktop.png), [mobil Result](screenshots/uiux/result_mobile.png)
- 37 görevin sonuçları: [sayfa 1](screenshots/uiux/all_results_1.jpg), [sayfa 2](screenshots/uiux/all_results_2.jpg)

Yeniden üretilen tam boy tarayıcı görüntüleri `results/uiux/screenshots/` altında üretilir ve Git'ten hariçtir; ilk/son audit görüntülerinin bir kısmı mevcut makinede `/workspace/artifacts/qta6-uiux/` altındadır. Seçilmiş 7 görsel yukarıdaki dokümantasyon klasörüne dahil edilmiştir.

## Test sonuçları

| Kontrol | Sonuç |
|---|---|
| Python tam test paketi | **330 passed**, mevcut Starlette/httpx deprecation uyarısı 1 |
| Frontend tam Vitest paketi | **26 dosya, 326 passed** |
| TypeScript + production Vite build | Başarılı |
| `verify:dist` | Başarılı, 37 görev, 46 build dosyası, yaklaşık 5.55 MB |
| Altı çözünürlükte bütün görevlerin UI taraması | **792 durum, 0 sorun** |
| Sıfır kayıttan kampanya | **37/37 görev**, bitiş ekranı ve kayıtlar başarılı |
| Ham matematik kontrolü (kampanya) | **130 durum, 0 ham LaTeX** |
| Yeni giriş | Altı çözünürlükte anında atlama, tek bar, kayıt bütünlüğü, çakışmasız kontroller; otomatik menü ve dört milestone başarılı |
| Klavye ile oyun/navigasyon | Mevcut keyboard audit başarılı |
| Axe ana oyun | **68 ekran, 0 farklı ihlal kuralı** |
| Axe mobil giriş | **0 ihlal**; belirsiz/incomplete sonuçlar JSON'da tutulur |
| Web Audio lifecycle | Başarılı, tek context ve mute/resume/arka plan davranışı |
| `/QTA6/` alt dizini | A1 oynama/reload başarılı; prefix dışı istek 0, başarısız istek 0, sayfa hatası 0 |
| Yerel Pages benzeri sunucu | **24/24 başarılı** |

Chromium **156.0.8078.79**, Python 3.12.14, Node 24.22.3 kullanıldı. Tarayıcı testleri sistem Chromium'u `/workspace/migration-tools/system-chromium.cjs` preload'u ile kullandı; bu makineye özgü helper uygulama veya CI bağımlılığı değildir. CI Playwright'ın kendi tarayıcılarını kullanmaya devam eder.

Firefox/WebKit yerel doğrulaması tamamlanamadı: `playwright install firefox webkit` Firefox indirmesinde `cdn.playwright.dev` için **403 Domain forbidden** aldı ve durdu; bu iki tarayıcı makinede kurulu değil. Sonuçları geçti olarak gösterilmedi. Mevcut CI üç tarayıcı matrisini korur.

### İlk başarısız kontroller

İlk taramada **12 sorunlu durum** vardı (A5/A7, D12, M11/M12, O4). `initial_scan_chromium.json` korunur; CSS düzeltmeleri sonrasında aynı tarama **0** sorunla tekrar tamamlandı.

İlk 4K giriş geometri testinde screenshot işlemi sürerken giriş doğal süresinde bitmişti; sonrasında kaybolan Skip düğmesine basmaya çalışan test timeout aldı. Screenshot ayrı sayfaya alındı; atlama testi animasyon beklemeden doğrulama yapar. İlk başarısız rapor da korunur.

İlk subpath çalışmasında reload sonrası City Map beklemesi timeout aldı. Kontrol aynı assertion'larla, değişmeden tekrar çalıştırıldı ve geçti. Ayrı reload teşhisinde A1 kaydı korundu ve menü oluştu; önceki timeout tekrar üretilemedi. Önceki log korunur; kesin kök neden kanıtlanmadığından tamamen açıklanmış bir hata olarak sunulmaz.

## Korunan bileşenler ve yayın

SHA-256 denetiminde bilimsel motor/veri, araştırma, notebook, golden digest ve submission kapsamındaki **126 özgün dosya birebir aynı**. Skor algoritmaları, engine/qsim/store/progression, kayıt sistemi, görev verisi, bağımlılık/lock dosyaları, Vite config ve `.github` değişmedi. Hikâye, harita ve mekanikler korunur. Lisans/telif ve mevcut AI kullanım açıklamaları değiştirilmedi.

Pages URL'si **https://emreq3.github.io/QTA6/**. Göreli asset yolları, hash routing, 404 fallback ve mevcut deployment gate korundu. `run_all.cjs` yeni UI taramasını da içerir; Actions browser matrisinde gelecekte çalışacaktır. GitHub Actions/Pages ayarları veya canlı sürüm bu görevde değiştirilmedi. Yeni kod push edilmediği için canlı güncelleme yapılmış değildir. Otomatik yayın, mevcut workflow'daki Pages etkinleştirme/PAGES_ENABLED şartlarına bağlıdır.

## Değişen dosyalar ve tekrar çalıştırma

Uygulama: `frontend/src/App.tsx`, `frontend/src/components/common.tsx`, `frontend/src/screens/Opening.tsx`, `frontend/src/styles.css`.

Testler: `frontend/tests/opening.test.tsx`, `frontend/tests/intro_audio.test.tsx`, `frontend/e2e/opening.cjs`, `frontend/e2e/uiux.cjs` (yeni), `frontend/e2e/run_all.cjs`. Eski giriş tasarımını doğrulayan assertion'lar yeni tek ekran davranışına uyarlandı; test dosyaları silinmedi, testler skip/disable edilmedi; toplam Vitest test sayısı 323'ten 326'ya çıktı.

Kanıt: bu rapor, `docs/screenshots/uiux/`, `results/uiux/`; büyük üretilmiş ekran görüntüleri için `.gitignore` kuralı.

```bash
cd /workspace/QTA6
.venv/bin/pytest
cd frontend
npm test
npm run build
npm run verify:dist
# Playwright tarayıcılarının kurulu olduğu bir makinede:
npm run e2e
```

Test JSON'ları ve ilk başarısız çalışmaları da içeren loglar `results/uiux/` altındadır.

Kullanıcının inceleyip çalıştıracağı Git komutları:

```bash
cd /workspace/QTA6
git status --short
git diff --check
git add .
git diff --cached --stat
git commit -m "Improve QTA6 result layouts and unify the skippable intro"
git push origin HEAD:main
```

Git kullanıcı adı/e-posta ayarını değiştirmeyin; force push gerekmez. Bu komutlar ajan tarafından çalıştırılmadı.
