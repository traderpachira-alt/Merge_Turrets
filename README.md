# Merge Turrets

Mobil uyumlu, tarayıcıda çalışan bir merge + tower defense oyunu (Phaser 3 + Spine 4.2).

## Çalıştırma

```bash
npm install
npm run dev      # geliştirme sunucusu (telefondan da aynı ağdan açılabilir)
npm run build    # dist/ klasörüne yayınlanabilir sürüm
```

## Oynanış
- **BUY TURRET** ile seviye 1 kule al.
- Aynı seviyedeki iki kuleyi üst üste sürükle → bir üst seviye (maks. 20).
- Sadece barikattaki **ön sıra (5 slot)** ateş eder; alttaki 10 slot depodur.
- Kuleyi çöp kutusuna sürükleyerek sat.
- Her 5 dalgada bir boss (Hybrid) gelir, arka plan değişir. İlerleme otomatik kaydedilir.

## Klasörler
- `src/` – oyun kodu (`config.js` denge ayarları, `scenes/`, `objects/`)
- `public/assets/` – oyunun kullandığı, isimleri düzenlenmiş assetler
- `art/` – orijinal asset paketi (Png, Json Atlas, Spine, font linkleri). Ai/Eps kaynak dosyaları repoda yok.
