/* =========================================================
   CONFIG — ganti semua data di sini.
   Foto: taruh di folder assets/ lalu ubah path "src".
   ========================================================= */
window.CONFIG = {
  nama: "Kepi",
  umur: 20,
  tanggalTiket: "17 januari 2027",
  tanggalPendek: "17 · 01 · 2027",
  jam: "19:00",
  studio: "Studio 25",
  kursi: "A-25",
  nomorTiket: "No. 0025",
  sutradara: "AKU",
  openingText: "Malam ini cuma ada satu bintang utama. Duduk yang nyaman, pertunjukannya baru mulai.",

  musik: "assets/monokrom.mp3",

  // Efek suara singkat. Suara lain (bip countdown, proyektor, popcorn,
  // ding/buzz kuis, tiupan) sudah dibuat otomatis lewat kode.
  efekSuara: {
    aktif: true,
    volume: 0.3,  // 0–1, sengaja lebih pelan dari musik
    // Taruh file mp3 pendek di assets/sfx/ dengan nama di bawah ini.
    // Selama file belum ada, momen itu diam saja (tidak error).
    file: {
      sobekTiket: "assets/sfx/sobek-tiket.mp3",     // tiket disobek
      tirai:      "assets/sfx/tirai.mp3",           // tirai panggung terbuka
      terompet:   "assets/sfx/terompet.mp3",        // setelah lilin ditiup
      clapper:    "assets/sfx/clapperboard.mp3"     // Finale terbuka (kalau kosong, pakai bunyi "tak" bawaan)
    }
  },

  // Teater 1 — Reel Kenangan
  foto: [
    { src: "assets/foto1.svg", caption: "Scene 01 · Awal petualangan" },
    { src: "assets/foto2.svg", caption: "Scene 02 · Hobi paruh" },
    { src: "assets/foto3.svg", caption: "Scene 03 · Classic banget" },
    { src: "assets/foto4.svg", caption: "Scene 04 · Lihatlah bersama" },
    { src: "assets/foto5.svg", caption: "Scene 05 · Sampai sekarang" },
    { src: "assets/foto6.svg", caption: "Scene 06 · Dan seterusnya" }
  ],

  // Teater 2 — Popcorn & Pesan
  pesan: [
    {
      judul: "Scene 1 · Terima kasih",
      isi: "Makasih udah selalu ada, bahkan di hari-hari yang nggak gampang. Kamu bikin banyak hal terasa lebih ringan."
    },
    {
      judul: "Scene 2 · Doa buat kamu",
      isi: "Semoga di umur 20 ini kamu makin sehat, makin bahagia, dan dikelilingi orang-orang yang tulus sayang sama kamu."
    },
    {
      judul: "Scene 3 · Aku bangga",
      isi: "Aku bangga sama semua yang udah kamu lewati. Kamu tumbuh jadi orang yang hebat, dan kamu pantas dapet semua hal baik."
    },
    {
      judul: "Scene 4 · Janji kecil",
      isi: "Aku janji bakal tetap jadi penonton nomor satu di setiap babak hidup kamu — termasuk babak-babak yang belum ditulis."
    }
  ],

  // Teater 3 — Kue
  jumlahLilin: 5,
  ucapanKue: "Make a wish… semoga semua yang kamu harapkan jadi kenyataan.",

  // Teater 4 — Soundtrack
  video: "assets/laut.mp4",
  judulLagu: "LAUT",
  subLagu: "me & you",
  captionLagu: "video ini selalu bikin aku inget kamu.",

  // Teater 5 — Kuis (answer = index pilihan yang benar, mulai dari 0)
  kuis: [
    { q: "Makanan favorit aku apa?", options: ["Nasi goreng", "Mie ayam", "Sate", "Bebek goreng"], answer: 3 },
    { q: "Kita pertama kali ketemu di mana?", options: ["Kampus", "Kafe", "Konser", "Online"], answer: 0 },
    { q: "Film yang paling sering kita tonton bareng?", options: ["Horor", "Komedi", "Animasi", "Romantis"], answer: 1 },
    { q: "Warna favorit aku?", options: ["Biru", "Hitam", "Merah", "Kuning"], answer: 0 },
    { q: "Kalau lagi bete, aku paling butuh apa?", options: ["Tidur", "Jajan", "Dipeluk", "Main game"], answer: 2 }
  ],
  pesanSkor: [
    { min: 5, teks: "Sempurna! Kamu emang paling kenal aku. Bintang utama sejati" },
    { min: 3, teks: "Lumayan banget! Tinggal nonton ulang beberapa scene lagi" },
    { min: 1, teks: "Hmm… kayaknya kamu sering ketiduran pas filmnya diputar" },
    { min: 0, teks: "Nol?! Oke, kita jadwalkan pemutaran ulang secepatnya" }
  ]
};
