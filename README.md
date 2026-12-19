# Retract Pending Follow Requests for Instagram

> GitHub: `retract-pending-follow-requests-for-instagram` · Retract your pending Instagram follow requests in bulk from your data-export JSON (Chrome/Edge extension, Turkish and English UI).

> [!IMPORTANT]
> **Resmî olmayan (unofficial) bir araçtır.** Instagram veya Meta ile bağlantılı değildir. Otomatik işlemler Instagram'ın kullanım koşullarına aykırı olabilir; [risklere](#riskler) bakın.
>
> **Unofficial tool.** Not affiliated with, endorsed by, or sponsored by Instagram or Meta. Automation may violate Instagram's Terms of Use; use at your own risk.

## Quick start (English)

1. Request your data from Instagram (Accounts Center → Your information and permissions → Download your information) in **JSON** format and find `pending_follow_requests.json`.
2. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked** and choose the `extension` folder.
3. Log in to Instagram in the same Chrome profile, click the extension icon, load the file, then use **Try with 1 person first** before **Start**.

The extension uses your existing browser session: it never asks for your password and never sends your list anywhere. The detailed documentation below is in Turkish; the interface itself is available in English.

Gönderdiğiniz ve hâlâ bekleyen Instagram takip isteklerini, indirdiğiniz JSON listesinden sırayla geri alan Chrome/Edge eklentisi. Kendi tarayıcınızdaki açık oturumu kullanır: şifre istemez, listeyi hiçbir yere göndermez.

## Listeyi indirme

Instagram'da Hesap Merkezi → Bilgilerin ve izinlerin → Bilgilerini indir yolundan verilerinizi **JSON** biçiminde isteyin. Gelen arşivdeki `pending_follow_requests.json` dosyasını kullanacaksınız. Bu dosya kişisel veridir, kimseyle paylaşmayın ve depoya eklemeyin.

## Kurulum

1. Chrome'da `chrome://extensions` adresini açın ve **Geliştirici modu**nu etkinleştirin.
2. **Paketlenmemiş öğe yükle** ile bu projedeki `extension` klasörünü seçin.
3. Aynı Chrome profilinde, listenin ait olduğu Instagram hesabına giriş yapın.

## Kullanım

1. Eklenti simgesine tıklayın ve `pending_follow_requests.json` dosyasını seçin.
2. Geri almak istemediğiniz kişilerin işaretini kaldırın.
3. **Önce 1 kişiyle dene** ile başlayın ve sonucu Instagram'da kontrol edin.
4. **Başlat**'a basın. Açılan Instagram sekmesini kapatmayın ve başka iş için kullanmayın. Bilgisayar uykuya geçerse işlem durur, uyanınca sürer.

Günlük sınıra ulaşınca bekler ve gece yarısından sonra kendiliğinden devam eder. Chrome kapanırsa, yeniden açıldığında kaldığı yerden sürer. Durdurmak için **Duraklat**'a basın.

Çalışırken Instagram sekmesi arka planda açılır; kapatmayın. Chrome'un Bellek Tasarrufu ayarında `instagram.com`'u hariç tutun, yoksa sekme uyutulabilir.

**Bildirimler:** Varsayılan olarak yalnızca sizden bir şey beklenen durumlarda (giriş veya doğrulama gerekli, Instagram kısıtlaması, art arda hata) ve her şey bittiğinde masaüstü bildirimi gelir. Günlük sınır ve deneme bitişi bildirimleri kapalıdır. Hangilerinin geleceğini eklenti sayfasındaki **Ayarlar** düğmesinden seçebilirsiniz. Bildirime tıklayınca eklenti sayfası açılır.

**Sonuçları indirme:** Listenin altındaki çubukta "Sonuçları indir:" yanındaki **CSV** veya **Excel** düğmesine basın. Kullanıcı adı, ad, istek tarihi, durum, not ve işlem zamanı yer alır. "Listeyi temizle"den önce indirmenizi öneririm.

## Ne yapar, ne yapmaz

- Her kişinin profilini açar ve yalnızca butonda "İstek Gönderildi" / "Requested" yazıyorsa isteği geri alır.
- İsteğinizi kabul etmiş kişileri takipten çıkarmaz.
- Sizi engellemiş, silinmiş veya adı değişmiş hesapları işaretleyip geçer. Art arda 8 tanesi çıkarsa Instagram'ın resmi hesabını açarak profillerin yüklendiğini doğrular. Yüklenmiyorsa durur ve bu kişileri yeniden "Bekliyor" yapar.
- Instagram kısıtlama, doğrulama veya giriş ekranı gösterirse hemen durur.
- Türkçe ve İngilizce Instagram arayüzünü destekler.

## Riskler

Instagram'ın kullanım koşulları otomatik işlemleri kısıtlar. Hesabınıza geçici işlem engeli veya başka bir yaptırım gelebilir. Varsayılan hız (30–75 saniye arayla, günde 80) temkinli bir tahmindir, garanti değildir. "Kısıtladı" uyarısı alırsanız en az 24–48 saat ara verin.

## Sorun giderme

"Onay butonu bulunamadı" veya "Profil durumu okunamadı" hatası alıyorsanız Instagram buton yazılarını değiştirmiş olabilir. Yazılar `extension/page.js` içindeki `LABELS` listesindedir.

## Testler

```powershell
npm test
npm run test:e2e
npm run test:lang
```

`test:e2e`, eklentiyi geçici bir Chrome profilinde sahte bir Instagram sunucusuna karşı çalıştırır (Chrome ve `openssl` gerektirir); `test:lang` tarayıcı diline göre dil seçimini doğrular. Node.js gerekir, ek paket kurulumu yoktur. Chrome başka bir yerdeyse `CHROME_PATH` ortam değişkenini ayarlayın.

## Dil / Language

Arayüz Türkçe ve İngilizcedir. İlk açılışta tarayıcınızın diline göre seçilir (Türkçe değilse İngilizce); Ayarlar → Dil bölümünden değiştirebilirsiniz. The interface is available in Turkish and English; the default follows your browser language and can be changed under Settings → Language. Yeni dil eklemek için `extension/i18n.js` içindeki `DICT`e aynı anahtarlarla bir blok ekleyip `LANGUAGES`e yazın.

## Sorumluluk reddi / Disclaimer

Bu proje bağımsızdır; Instagram veya Meta ile bağlantılı, onlar tarafından onaylanmış ya da desteklenmiş değildir. Instagram, Meta'nın ticari markasıdır. Kendi hesabınızda, kendi sorumluluğunuzda kullanın.

This project is independent and is not affiliated with, endorsed by, or sponsored by Instagram or Meta. Instagram is a trademark of Meta Platforms, Inc. Use it on your own account and at your own risk.

## Lisans / License

[MIT](LICENSE) © 2026 haskaan
