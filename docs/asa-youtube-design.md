# Asa YouTube — desain

Asa adalah aplikasi mirip YouTube untuk iPhone yang hanya menampilkan channel dan link video yang sudah diset di **daftar izin**. Isinya satu app Next.js di Vercel dengan dua bagian. **Player** (`/`) dipasang di iPhone sebagai PWA (Safari → Add to Home Screen): beranda berupa feed video terbaru, halaman channel, dan **pemutar terkunci** yang tidak bisa dipakai untuk pindah video. **Dashboard** (`/parents`, dilindungi password) dipakai untuk mengelola daftar izin seperti to-do list. Daftar izin disimpan sebagai satu file JSON di Vercel Blob, dan daftar video channel diambil lewat YouTube Data API v3 di server dengan cache. Tidak ada deploy ulang untuk perubahan daftar, tidak ada install ulang di iPhone, dan API key tidak pernah sampai ke HP.

## Terms

- **daftar izin**: File berisi channel dan link video yang boleh tampil; semua list, suggestion, dan next video hanya diambil dari sini. *Avoid:* whitelist, playlist, database.
- **pemutar terkunci**: Layar putar video yang tidak bisa dipakai untuk pindah ke video lain; hanya kontrol yang diizinkan yang aktif. *Avoid:* kiosk, player mode.
- **dashboard**: Halaman web di Vercel (`/parents`) untuk menambah/menghapus/mengatur channel dan link video di daftar izin, seperti to-do list. *Avoid:* admin panel, CMS.
- **player**: PWA di iPhone yang hanya untuk menonton: beranda, halaman channel, dan pemutar terkunci. *Avoid:* app utama, client.

## Why

Dalam kata-kata pengguna: aplikasi seperti YouTube yang bisa langsung ditaruh di iPhone, dengan UI mirip YouTube, tapi channel yang tampil bisa disetting. Kalau satu channel ditambahkan, yang tampil hanya channel itu; kalau channel lain ditambahkan, next video, suggestion, dan more video hanya berkutat pada yang sudah disetup. Bukan hanya channel, tapi juga link langsung ke satu video. Saat video diputar, tampilannya tidak bisa ditekan-tekan untuk ganti video atau next video (membuka kunci dengan ketuk 3x ditunda). Tanpa engineering rumit; awalnya ingin JSON tanpa dashboard, lalu diputuskan memakai dashboard sederhana seperti to-do list yang diakses via Vercel, dengan PWA hanya sebagai player.

## Locked decisions

### 1. Cara masuk ke iPhone: PWA di Vercel

| Opsi | UX | Correctness | Risk | Cost |
|---|---|---|---|---|
| **A. Web app (PWA) di Vercel, Add to Home Screen** | **good** | **good** | **good** | **good** |
| B. Native Swift via Xcode, Apple ID gratis (pasang ulang tiap 7 hari) | poor | good | mixed | good |
| C. Native via Apple Developer berbayar + TestFlight | good | good | mixed | poor |

**Keputusan: A.** Video diputar lewat player embed resmi YouTube, yang jalan sama baiknya di web dan native, jadi native tidak memberi keuntungan nyata. PWA tidak butuh Mac/Xcode, tidak kadaluarsa, dan update cukup deploy (iPhone mengambil versi baru saat app dibuka). Risiko kecil: iOS membatasi autoplay/background play di PWA; tidak masalah untuk pemakaian ini.

- B kalah: dipasang ulang tiap 7 hari dan setiap perubahan butuh compile + install ulang.
- C kalah: $99/tahun untuk hal yang PWA berikan gratis.

### 2. Arti "offline": tanpa server sendiri, tetap streaming

| Opsi | UX | Correctness | Risk | Cost |
|---|---|---|---|---|
| **A. Tanpa server/dashboard/API milik sendiri; streaming dari YouTube** | **good** | **good** | **good** | **good** |
| B. Benar-benar tanpa internet: video di-download ke iPhone | good | poor | poor | poor |

**Keputusan: A.** Yang dihindari adalah engineering rumit, bukan internet. B melanggar Terms of Service YouTube (download video), mudah rusak saat YouTube berubah, dan memakan penyimpanan. Catatan: keputusan dashboard (routine choice Q4) kemudian menambahkan API route dan Blob di Vercel; itu tetap tanpa server yang harus dirawat sendiri (serverless + storage terkelola).

### 3. Sumber daftar video channel: YouTube Data API v3

| Opsi | UX | Correctness | Risk | Cost |
|---|---|---|---|---|
| A. RSS feed channel (tanpa key, hanya 15 video terbaru) | mixed | mixed | good | good |
| **B. YouTube Data API v3 dengan API key** | **good** | **good** | **mixed** | **good** |
| C. Semua video ditulis manual sebagai link | poor | good | good | good |

**Keputusan: B.** "Tambah satu channel, lalu yang tampil video channel itu" butuh semua video, bukan 15 terbaru. Sekali setup API key di Google Cloud (kuota gratis 10.000 unit/hari). Sumbu terlemah adalah risiko: satu key yang harus disimpan (env var Vercel, tidak pernah di HP) dan Google bisa mengubah kuota.

- A kalah: 15 video terbaru terlalu sempit untuk channel dengan ratusan video. Bisa jadi fallback tanpa mengubah UI.
- C kalah: menambah setiap video satu per satu tidak sesuai maksud "tambah channel".

Pelaksanaan (diubah oleh keputusan dashboard): pengambilan berjalan di API route Vercel dengan cache beberapa jam, bukan script saat deploy. Channel yang baru ditambah langsung diambil saat ditambahkan. Video baru dari channel terdaftar muncul sendiri setelah cache kedaluwarsa.

### 4. Penyimpanan daftar izin: satu file JSON di Vercel Blob

| Opsi | UX | Correctness | Risk | Cost |
|---|---|---|---|---|
| **A. `allowlist.json` di Vercel Blob (private), ditimpa setiap perubahan** | **good** | **good** | **good** | **good** |
| B. Database (Upstash Redis / Neon Postgres via Marketplace) | good | good | mixed | mixed |
| C. Dashboard commit `allowlist.json` ke GitHub lalu redeploy | mixed | mixed | mixed | good |

**Keputusan: A.** Daftar sekecil to-do list cukup satu file JSON: tanpa skema, tanpa database, masuk kuota gratis. Terbaik di semua sumbu; batasnya hanya edit bersamaan oleh dua orang (yang terakhir menang), tidak relevan untuk satu pengelola. **Tidak perlu redeploy**: dashboard menulis Blob, player membaca lewat API route saat dibuka. Cache daftar izin dibersihkan setiap kali dashboard menyimpan, jadi perubahan langsung terlihat saat player dibuka/di-refresh.

- B kalah: berlebihan untuk satu daftar yang diedit satu orang.
- C kalah: setiap perubahan menunggu deploy (~1 menit) dan butuh token GitHub.

### 5. Perlindungan dashboard: satu app, `/parents` dengan password

| Opsi | UX | Correctness | Risk | Cost |
|---|---|---|---|---|
| **A. Satu app Next.js; `/parents` dikunci satu password (env var), dicek di server** | **good** | **good** | **mixed** | **good** |
| B. Dua project Vercel; dashboard pakai Vercel Deployment Protection | mixed | good | good | good |
| C. Tanpa pengaman, URL rahasia | good | poor | poor | good |

**Keputusan: A.** Satu app dan satu deploy; dashboard bisa dibuka dari HP mana pun dengan password. Sumbu terlemah adalah risiko: password lemah/bocor membuka akses ubah daftar izin (tidak lebih). Pakai password panjang. Player di `/` tetap bisa dibuka tanpa login.

- B kalah: login Vercel setiap kali dan dua project untuk dirawat.
- C kalah: daftar izin adalah inti pengamanan app; membiarkannya terbuka meniadakan tujuan app.

## Routine choices

- **Q4 — Cara tambah/hapus link:** dashboard sederhana seperti to-do list, diakses via Vercel; PWA hanya untuk player (jawaban teks pengguna, menggantikan opsi "edit JSON + git push").
- **Q5 — Saat video selesai:** otomatis lanjut ke video berikutnya dari daftar izin (channel yang sama dulu). App menutup/mengganti player sebelum layar akhir YouTube (berisi video di luar daftar izin) muncul.
- **Q6 — Kontrol aktif di pemutar terkunci:** play/pause dan seek bar. Kecepatan putar dan fullscreen tidak aktif. Kontrol bawaan YouTube disembunyikan (`controls=0`), player ditutup lapisan transparan yang menahan semua ketukan, dan kontrol dibuat sendiri di atasnya lewat IFrame Player API. Daftar "video berikutnya" di bawah player tampil tapi tidak bisa diketuk.
- **Q9 — Input link di dashboard:** satu kotak; tempel link apa saja (`@handle`, `/channel/UC…`, `youtu.be/…`, `watch?v=…`, `/shorts/…`), server mengenali channel atau video lalu mengambil judul dan thumbnail/avatar. Link tak dikenali ditolak dengan pesan jelas.
- **Q10 — Beranda player:** seperti YouTube, satu feed campuran video terbaru dari semua channel + link video, diurutkan terbaru. Ketuk avatar channel membuka halaman channel.
- **Q11 — Urutan autoplay:** video berikutnya secara urutan di channel yang sama (lama → baru, seperti seri); kalau habis, pindah ke channel berikutnya sesuai urutan di dashboard. Video yang sudah ditonton (disimpan di HP, localStorage) dilewati. Urutan yang sama menentukan daftar "video berikutnya" di bawah player.
- **Q12 — Jenis video channel:** hanya video biasa. Shorts, rekaman live, live yang berjalan, dan premiere yang belum tayang disaring. Link video yang ditambahkan manual selalu tampil apa pun jenisnya.
- **Q13 — Pencarian:** tidak ada search di player.
- **Q14 — Aksi per baris dashboard:** hapus, centang aktif/nonaktif (sembunyikan tanpa menghapus), dan ubah urutan (drag). Tidak ada label/catatan.
- **Q15 — Nama, ikon, tema:** nama "Asa", ikon huruf A putih di kotak merah, tema terang. Tata letak mirip YouTube, tapi logo dan nama YouTube tidak dipakai.

## Verified facts

- Folder proyek `asa-youtube` kosong saat grill dimulai; tidak ada kode yang membatasi pilihan.
- Judul dan thumbnail video tunggal bisa didapat tanpa API key: oEmbed (`https://www.youtube.com/oembed?url=…`) dan `https://i.ytimg.com/vi/<id>/hqdefault.jpg`.
- RSS feed channel (`https://www.youtube.com/feeds/videos.xml?channel_id=…`) tidak butuh key tapi hanya memuat 15 video terbaru, dan tidak bisa diambil langsung dari browser (tidak ada header CORS).
- YouTube Data API v3 punya kuota gratis 10.000 unit/hari; daftar upload channel diambil lewat playlist "uploads" channel.
- Player embed YouTube menampilkan layar akhir berisi video lain dan link ke YouTube; `rel=0` hanya membatasinya ke channel yang sama, tidak menghilangkannya.
- Fullscreen embed di iPhone memakai player bawaan iOS, sehingga lapisan pengunci app tidak ikut.
- Menyimpan file video YouTube ke perangkat melanggar Terms of Service YouTube.

## Risks

- **Layar akhir / elemen YouTube lolos:** kalau lapisan pengunci atau deteksi akhir video (event `ENDED`) gagal, penonton bisa mengetuk ke video di luar daftar izin atau keluar ke YouTube. Uji di iPhone sungguhan.
- **Kebijakan embed:** sebagian video menonaktifkan pemutaran embed; video seperti itu harus disaring atau ditandai di dashboard.
- **Kuota API:** banyak channel besar + refresh sering bisa mendekati 10.000 unit/hari; cache beberapa jam menjaga ini.
- **Deteksi Shorts heuristik:** berdasarkan durasi dan cek URL `/shorts/`; sesekali bisa ada yang lolos.
- **Password dashboard:** satu password bersama; kalau bocor, daftar izin bisa diubah. Ganti env var untuk mencabut.
- **Batasan PWA di iOS:** autoplay dengan suara bisa diblokir tanpa interaksi pengguna; autoplay video berikutnya mungkin perlu dimulai dalam keadaan mute atau setelah ketukan pertama.

## Deferred

- **Ketuk 3x untuk membuka kunci pemutar** (ganti/next video): ditunda sesuai permintaan pengguna. Dibuka lagi setelah list channel dan list video sudah dites.

## Open threads

- **Kecepatan putar:** pesan awal pengguna bilang mempercepat video "masih bisa", tapi di Q6 kecepatan tidak dipilih. Jawaban Q6 dipakai apa adanya (play/pause + seek); konfirmasi sebelum membangun pemutar.
- **Fokus tahap pertama:** pengguna ingin mengetes list channel dan list video dulu, sebelum detail pemutar.
