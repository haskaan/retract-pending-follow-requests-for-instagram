<div align="center">

<img src="extension/icons/icon128.png" width="96" alt="">

# Instagram için Bekleyen Takip İsteklerini Geri Al

**Gönderdiğiniz ve hâlâ bekleyen takip isteklerini, kendi veri dışa aktarımınızdan toplu olarak geri alın.**

Chrome / Edge eklentisi · Manifest V3 · Türkçe ve İngilizce arayüz · [MIT](LICENSE)

[English](README.md) · **Türkçe**

</div>

> [!IMPORTANT]
> **Bu resmî olmayan (unofficial) bir araçtır.** Instagram veya Meta ile bağlantılı değildir, onlar tarafından onaylanmamış ya da desteklenmemiştir. Otomatik işlemler Instagram'ın kullanım koşullarına aykırı olabilir ve hesabınız kısıtlanabilir. Önce [Riskler](#riskler) bölümünü okuyun; kullanım sorumluluğu size aittir.

## Özellikler

- **Kendi tarayıcınızda çalışır.** Açık oturumunuzu kullanır: şifre istemez, sunucu yoktur, listeniz hiçbir yere gönderilmez.
- **Kendi kendine ilerler.** Bir kez Başlat'a basın; listeyi arka plandaki bir sekmede, geri sayımla işler.
- **Temkinli ayarlar.** İstekler arası 30–75 saniye, günde 80; gece yarısından sonra kendiliğinden devam eder. Giriş, doğrulama veya kısıtlama ekranında hemen durur.
- **Güvenle deneyin.** "Önce 1 kişiyle dene" tam olarak bir kişiyi işler.
- **Kontrol sizde.** Arama, çoklu durum filtresi, kişi bazında seçim, duraklatma.
- **Sonuçlar sizde kalır.** CSV veya Excel olarak indirin.
- **Masaüstü bildirimleri**, seçtiğiniz olaylar için.

## Listenizi indirin

1. Instagram'da **Hesap Merkezi → Bilgilerin ve izinlerin → Bilgilerini indir** yolunu açın.
2. Verileri **JSON** biçiminde isteyin.
3. Gelen arşivden `pending_follow_requests.json` dosyasını alın.

Bu dosya kişisel veridir; paylaşmayın, depoya eklemeyin. Instagram arayüzünü güncelledikçe menü adları değişebilir.

## Kurulum

Eklenti Chrome Web Mağazası'nda değildir; kaynaktan yüklenir.

1. [Son sürümdeki](https://github.com/haskaan/retract-pending-follow-requests-for-instagram/releases/latest) zip dosyasını indirip açın (veya depoyu klonlayın).
2. `chrome://extensions` (veya `edge://extensions`) adresini açıp **Geliştirici modu**nu etkinleştirin.
3. **Paketlenmemiş öğe yükle** ile zip'i açtığınız klasörü seçin (klonladıysanız `extension` klasörünü).
4. Aynı tarayıcı profilinde, listenin ait olduğu Instagram hesabına giriş yapın.

## Kullanım

1. Eklenti simgesine tıklayıp `pending_follow_requests.json` dosyasını seçin veya sayfaya sürükleyin.
2. İsteği kalsın istediğiniz kişilerin işaretini kaldırın.
3. **Önce 1 kişiyle dene**'ye basıp sonucu Instagram'da kontrol edin.
4. **Başlat**'a basın. Açılan Instagram sekmesini kapatmayın ve başka iş için kullanmayın.

Bilgisayar uykuya geçerse işlem durur, uyanınca sürer. Tarayıcı kapanırsa yeniden açıldığında kaldığı yerden devam eder. Durdurmak için **Duraklat**'a basın.

> [!TIP]
> Chrome'un Bellek Tasarrufu ayarında `instagram.com`'u hariç tutun, yoksa arka plandaki sekme uyutulabilir.

**Bildirimler.** Varsayılan olarak yalnızca sizden bir şey beklendiğinde (giriş veya doğrulama, kısıtlama, art arda hata) ve her şey bittiğinde bildirim gelir. **Ayarlar**'dan değiştirebilirsiniz.

**Dil.** Arayüz tarayıcı dilinize göre açılır (Türkçe, değilse İngilizce). **Ayarlar → Dil**'den değiştirebilirsiniz.

## Ne yapar, ne yapmaz

- Her profili açar ve yalnızca butonda "İstek Gönderildi" / "Requested" yazıyorsa isteği geri alır.
- İsteğinizi kabul etmiş kişileri asla takipten çıkarmaz.
- Silinmiş, adı değişmiş veya sizi engellemiş hesapları işaretleyip geçer. Art arda 8 tanesi çıkarsa profillerin hâlâ yüklendiğini Instagram'ın resmi hesabıyla doğrular; yüklenmiyorsa durur ve bu kişileri yeniden "Bekliyor" yapar.
- Art arda 3 hatada durur.
- Türkçe ve İngilizce Instagram arayüzüyle çalışır.

## Riskler

Instagram'ın koşulları otomatik işlemleri kısıtlar. Geçici işlem engeli veya başka bir yaptırım gelebilir. Varsayılan hız temkinli bir tahmindir, garanti değildir. Instagram sizi kısıtladığını söylerse en az 24–48 saat ara verin.

## İzinler

| İzin | Neden |
|---|---|
| `https://www.instagram.com/*` | Profilleri açmak ve geri alma butonuna basmak |
| `scripting` | Instagram sekmesinde sayfayı okuyup butonlara tıklamak |
| `storage`, `unlimitedStorage` | Liste, sonuç ve ayarları bilgisayarınızda tutmak |
| `alarms` | Uzun beklemelerden sonra devam etmek |
| `notifications` | Durduğunda veya bittiğinde haber vermek |

## Sorun giderme

"Onay butonu bulunamadı" veya "Profil durumu okunamadı" hatası genellikle Instagram'ın buton yazılarını değiştirdiğini gösterir. Yazılar [`extension/page.js`](extension/page.js) içindeki `LABELS` listesindedir.

## Geliştirme

Derleme adımı ve bağımlılık yoktur; yalnızca Node.js gerekir.

```sh
npm test            # ayrıştırıcı birim testleri
npm run test:e2e    # geçici bir Chrome profilinde sahte Instagram'a karşı uçtan uca
npm run test:lang   # tarayıcı diline göre dil seçimi
```

Son ikisi Chrome, `test:e2e` ayrıca `openssl` gerektirir. Chrome başka bir yerdeyse `CHROME_PATH` değişkenini ayarlayın.

Yeni dil eklemek için [`extension/i18n.js`](extension/i18n.js) içindeki `DICT`'e aynı anahtarlarla bir blok ekleyip `LANGUAGES`'a yazın.

### Yeni sürüm yayınlama

`extension/manifest.json` içindeki `version` değerini artırıp commit atın, sonra aynı numarayla etiket gönderin (`git tag v1.3.0 && git push origin main v1.3.0`). [Release iş akışı](.github/workflows/release.yml) eklentiyi paketleyip sürümü yayınlar.

## Lisans

[MIT](LICENSE) © 2026 haskaan

Instagram, Meta Platforms, Inc.'in ticari markasıdır. Bu proje Meta'dan bağımsızdır.
