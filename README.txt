RAINTECH V3.3 - Aplikasi Perhitungan Curah Hujan Rencana

ISI APLIKASI
- Input data curah hujan maksimum tahunan.
- Parameter statistik data asli: rata-rata, standar deviasi, Cs, dan Ck.
- Parameter logaritma: rata-rata log, standar deviasi log, dan Cs log.
- Metode Normal menggunakan Kt Tabel 6 PPT.
- Metode Log Normal menggunakan Kt Tabel 5 PPT.
- Metode Gumbel menggunakan YT Tabel 1 serta Yn dan Sn Tabel 2 dan 3 PPT.
- Metode Log Pearson Tipe III menggunakan K Tabel 4 PPT dengan interpolasi linier antarbaris Cs.
- Pilihan periode ulang 2, 5, 10, 25, 50, dan 100 tahun.
- Grafik perbandingan dan ekspor hasil ke CSV.
- Diagnostik konsistensi RAPS: Q/√n dan R/√n; pengguna membandingkan hasil dengan nilai kritis pada tabel acuan.
- Uji Smirnov–Kolmogorov (K-S) dengan D maks, D kritis (α=5%), dan status.
- Uji Chi-Kuadrat dengan kelas probabilitas sama, frekuensi, χ² hitung, df, nilai kritis pendekatan, dan status.
- Kesimpulan otomatis: lolos kedua uji, kandidat lolos salah satu uji, tidak lolos, atau belum bisa diuji.

CARA MENJALANKAN
1. Ekstrak ZIP.
2. Buka folder RainTech di Visual Studio Code.
3. Buka index.html menggunakan Live Server atau browser.
4. Klik Gunakan Data Contoh untuk mencoba contoh 15 tahun dari slide contoh soal PPT.
5. Klik Proses Data, pilih metode dan periode ulang, lalu klik Hitung Curah Hujan Rencana.
6. Klik Unduh CSV untuk menyimpan tabel hasil.

CATATAN PENTING MENGENAI TABEL PPT
- Tabel Gumbel pada slide memiliki beberapa angka yang tampak tidak konsisten/kemungkinan salah ketik pada baris n=20 dan n=50. Program menyalin angka yang terbaca dari tabel PPT; periksa angka tabel asli jika jumlah data memakai sel tersebut. Contoh data 15 tahun pada slide menggunakan baris n=10 kolom 5.
- Tabel Log Pearson III pada slide juga memiliki beberapa sel yang tampak janggal. Program menyalin nilai yang terbaca pada slide dan melakukan interpolasi linier terhadap Cs jika berada di antara dua baris tabel.
- Untuk Normal dan Log Normal, program menggunakan periode ulang yang tercantum pada pilihan aplikasi dan nilai Kt yang tertera pada tabel PPT.
- Gunakan hasil ini sebagai alat bantu pembelajaran. Sebelum menyerahkan laporan, cocokkan kembali sel tabel yang tampak janggal dengan dosen atau salinan PPT yang lebih jelas.

RUMUS YANG DITERAPKAN
Normal: XT = Xbar + Kt x S
Log Normal: log(XT) = mean(log X) + Kt x Slog; XT = 10^(log XT)
Gumbel: XT = Xbar + (S/Sn) x (YT - Yn)
Log Pearson III: log(XT) = mean(log X) + K x Slog; XT = 10^(log XT)

FITUR UJI KECOCOKAN V3.2
- Uji K-S menggunakan D kritis pendekatan 1,36/sqrt(n) untuk α=5%. Parameter distribusi diestimasi dari sampel, sehingga batas ini merupakan pendekatan dan perlu kehati-hatian.
- Uji Chi-Kuadrat menggunakan jumlah kelas adaptif: jumlah kelas maksimum yang menjaga Fe=n/k ≥5 dan df=k-1-p positif, dengan p=2 untuk Normal/Log Normal/Gumbel dan p=3 untuk Log Pearson III. Kebutuhan minimum perkiraan n=20 (p=2) dan n=25 (p=3) agar k cukup dan df positif. Jika data belum memenuhi, aplikasi tetap menampilkan nilai χ² deskriptif dari pembagian 2 hingga 4 kelas (sesuai jumlah data), tetapi status inferensi “Terhitung*” dan diagnostik menunjukkan jumlah data minimum yang disarankan. Nilai kritis menggunakan pendekatan Wilson–Hilferty. Nilai deskriptif pada sampel kecil bukan dasar keputusan lolos/tidak lolos.
- CDF Normal, Log Normal, dan Gumbel diestimasi dari sampel; CDF Log Pearson III menggunakan pendekatan Cornish-Fisher untuk skew log. Ini adalah pendekatan pembelajaran, bukan pengganti prosedur uji baku/penyesuaian parameter yang lebih ketat.
- Rekomendasi tidak memaksakan satu distribusi. Distribusi yang lolos kedua uji ditandai sebagai kandidat utama; yang lolos salah satu uji diberi catatan; metode yang gagal kedua uji tidak direkomendasikan.


PENYEMPURNAAN V3.2
- Tabel Chi-Kuadrat menampilkan χ² hitung, jumlah kelas, frekuensi harapan per kelas, df, nilai kritis, dan status.
- Kelas dipilih adaptif untuk menjaga frekuensi harapan ≥5 dan df positif bila ukuran sampel memungkinkan.
- Diagnostik otomatis menjelaskan syarat yang belum terpenuhi dan estimasi jumlah data minimum: 20 untuk Normal/Log Normal/Gumbel, 25 untuk Log Pearson III.
- Bila sampel belum cukup, χ² deskriptif tetap dihitung, tetapi status tidak dipaksakan menjadi lolos/tidak lolos.


PENYEMPURNAAN V3.3 UNTUK KAJIAN BENDUNG DAN IRIGASI
- Ditambahkan diagnostik RAPS (Rescaled Adjusted Partial Sums) untuk menilai konsistensi/ perubahan pola data berurutan.
- RAPS menampilkan Q/√n dan R/√n. Aplikasi tidak memaksakan status konsisten/tidak konsisten karena nilai kritis harus diambil dari tabel acuan sesuai jumlah data dan taraf nyata.
- Masukkan data dari tahun terlama ke tahun terbaru untuk RAPS. Jangan mengurutkan data berdasarkan besar curah hujan.
- Uji K-S dan Chi-Kuadrat tetap digunakan untuk menguji kecocokan distribusi probabilitas. RAPS adalah pemeriksaan konsistensi data, bukan pengganti kedua uji distribusi tersebut.
- Aplikasi ini tetap merupakan alat bantu akademik. Untuk perencanaan bendung, hasil hujan rencana perlu dilanjutkan dengan analisis hujan efektif, karakteristik DAS, hidrograf banjir rancangan, dan pemeriksaan hidraulika.
