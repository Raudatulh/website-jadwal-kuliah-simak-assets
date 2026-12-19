
$(document).ready(function () {
    let daftarJadwal = [];
    const STORAGE_KEY = "simak_jadwal_kuliah_v1";

    // Memuat data dari LocalStorage atau file JSON melalui AJAX
    function muatData() {
        const dataTersimpan = localStorage.getItem(STORAGE_KEY);

        if (dataTersimpan) {
            daftarJadwal = JSON.parse(dataTersimpan);
            tampilkanSemua();
        } else {
            $.getJSON("data/jadwal.json")
                .done(function (data) {
                    daftarJadwal = data;
                    simpanData();
                    tampilkanSemua();
                })
                .fail(function () {
                    $("#jadwalTable").html(
                        '<tr><td colspan="12" class="empty">Data gagal dimuat. Jalankan project menggunakan Live Server.</td></tr>'
                    );
                });
        }
    }

    function simpanData() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(daftarJadwal));
            return true;
        } catch (error) {
            tampilkanToast("Penyimpanan penuh. Gunakan gambar yang lebih kecil atau hapus beberapa data.");
            return false;
        }
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, function (char) {
            return {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            }[char];
        });
    }

    function tampilkanSemua() {
        tampilkanJadwal();
        tampilkanStatistik();
        tampilkanRingkasanHari();
    }

    function tampilkanJadwal() {
        const keyword = $("#searchInput").val().toLowerCase().trim();
        const prodi = $("#prodiFilter").val();
        const hari = $("#hariFilter").val();
        const kelas = $("#kelasFilter").val().toLowerCase().trim();
        const semester = $("#semesterFilter").val();

        const hasil = daftarJadwal.filter(function (item) {
            const cocokKeyword =
                item.mataKuliah.toLowerCase().includes(keyword) ||
                item.dosen.toLowerCase().includes(keyword) ||
                item.kode.toLowerCase().includes(keyword) ||
                item.ruang.toLowerCase().includes(keyword);

            const cocokProdi = !prodi || item.prodi === prodi;
            const cocokHari = !hari || item.hari === hari;
            const cocokKelas = !kelas || item.kelas.toLowerCase().includes(kelas);
            const cocokSemester = !semester || String(item.semester) === semester;

            return cocokKeyword && cocokProdi && cocokHari &&
                cocokKelas && cocokSemester;
        });

        if (hasil.length === 0) {
            $("#jadwalTable").html(
                '<tr><td colspan="12" class="empty">Tidak ada jadwal yang sesuai dengan pencarian.</td></tr>'
            );
            $("#jumlahData").text("Total 0 jadwal ditemukan");
            return;
        }

        let html = "";

        hasil.forEach(function (item, index) {
            html += `
                <tr>
                    <td>${index + 1}</td>
                    <td><strong>${escapeHTML(item.kode)}</strong></td>
                    <td><strong>${escapeHTML(item.mataKuliah)}</strong></td>
                    <td>${escapeHTML(item.dosen)}</td>
                    <td>${escapeHTML(item.prodi)}</td>
                    <td>${escapeHTML(item.semester)}</td>
                    <td><span class="class-badge">${escapeHTML(item.kelas)}</span></td>
                    <td>${escapeHTML(item.sks)}</td>
                    <td>${escapeHTML(item.hari)}</td>
                    <td>${escapeHTML(item.ruang)}</td>
                    <td><span class="time-badge">${escapeHTML(item.jamMulai)} - ${escapeHTML(item.jamSelesai)}</span></td>
                    <td>
                        <div class="action-buttons">
                            <button class="btn-detail" data-id="${item.id}">Detail</button>
                            <button class="btn-delete" data-id="${item.id}">Hapus</button>
                        </div>
                    </td>
                </tr>
            `;
        });

        $("#jadwalTable").html(html);
        $("#jumlahData").text("Menampilkan " + hasil.length + " dari " + daftarJadwal.length + " jadwal");
    }

    function tampilkanStatistik() {
        $("#totalMatkul").text(daftarJadwal.length);
        $("#totalProdi").text(new Set(daftarJadwal.map(x => x.prodi)).size);
        $("#totalKelas").text(new Set(daftarJadwal.map(x => x.kelas)).size);
        $("#totalHari").text(new Set(daftarJadwal.map(x => x.hari)).size);
    }

    function tampilkanRingkasanHari() {
        const daftarHari = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
        let html = "";

        daftarHari.forEach(function (hari) {
            const jumlah = daftarJadwal.filter(item => item.hari === hari).length;

            html += `
                <div class="day-item">
                    <span>${hari}</span>
                    <strong>${jumlah}</strong>
                </div>
            `;
        });

        $("#ringkasanHari").html(html);
    }

    function tampilkanToast(pesan) {
        $("#toast").text(pesan).addClass("show");

        setTimeout(function () {
            $("#toast").removeClass("show");
        }, 2800);
    }

    // Pencarian dan filter
    $("#searchInput, #kelasFilter").on("input", tampilkanJadwal);
    $("#prodiFilter, #hariFilter, #semesterFilter").on("change", tampilkanJadwal);

    $("#resetFilter").click(function () {
        $("#searchInput, #kelasFilter").val("");
        $("#prodiFilter, #hariFilter, #semesterFilter").val("");
        tampilkanJadwal();
    });

    // Preview gambar yang dipilih pada form tambah jadwal
    $("#gambarJadwal").on("change", function () {
        const file = this.files[0];
        if (!file) {
            $("#previewContainer").prop("hidden", true);
            return;
        }
        if (!file.type.match(/^image\/(png|jpeg|webp)$/)) {
            tampilkanToast("Pilih gambar berformat JPG, PNG, atau WEBP.");
            this.value = "";
            $("#previewContainer").prop("hidden", true);
            return;
        }
        if (file.size > 1.5 * 1024 * 1024) {
            tampilkanToast("Ukuran gambar maksimal 1,5 MB.");
            this.value = "";
            $("#previewContainer").prop("hidden", true);
            return;
        }
        const reader = new FileReader();
        reader.onload = function (event) {
            $("#gambarPreview").attr("src", event.target.result);
            $("#previewContainer").prop("hidden", false);
        };
        reader.readAsDataURL(file);
    });

    $("#jadwalForm").on("reset", function () {
        $("#previewContainer").prop("hidden", true);
        $("#gambarPreview").attr("src", "assets/images/default-image.svg");
    });

    // Tambah jadwal
    $("#jadwalForm").submit(function (event) {
        event.preventDefault();

        const jadwalBaru = {
            id: Date.now(),
            kode: $("#kode").val().trim(),
            mataKuliah: $("#mataKuliah").val().trim(),
            dosen: $("#dosen").val().trim(),
            prodi: $("#prodi").val(),
            semester: $("#semester").val(),
            kelas: $("#kelas").val().trim(),
            sks: Number($("#sks").val()),
            hari: $("#hari").val(),
            ruang: $("#ruang").val().trim(),
            jamMulai: $("#jamMulai").val(),
            jamSelesai: $("#jamSelesai").val(),
            gambar: ""
        };

        if (jadwalBaru.jamSelesai <= jadwalBaru.jamMulai) {
            tampilkanToast("Jam selesai harus setelah jam mulai!");
            return;
        }
        if (jadwalBaru.sks < 1 || jadwalBaru.sks > 6) {
            tampilkanToast("Jumlah SKS harus antara 1 sampai 6!");
            return;
        }
        const bentrok = daftarJadwal.some(function (item) {
            return item.hari === jadwalBaru.hari &&
                item.ruang.toLowerCase() === jadwalBaru.ruang.toLowerCase() &&
                jadwalBaru.jamMulai < item.jamSelesai &&
                jadwalBaru.jamSelesai > item.jamMulai;
        });
        if (bentrok) {
            tampilkanToast("Jadwal bentrok dengan jadwal lain di ruangan tersebut!");
            return;
        }

        const file = $("#gambarJadwal")[0].files[0];
        const simpanJadwal = function () {
            daftarJadwal.push(jadwalBaru);
            if (!simpanData()) {
                daftarJadwal.pop();
                return;
            }
            tampilkanSemua();
            document.getElementById("jadwalForm").reset();
            tampilkanToast("Jadwal perkuliahan berhasil ditambahkan!");
            document.getElementById("jadwal").scrollIntoView({ behavior: "smooth" });
        };

        if (file) {
            if (file.size > 1.5 * 1024 * 1024) {
                tampilkanToast("Ukuran gambar maksimal 1,5 MB.");
                return;
            }
            const reader = new FileReader();
            reader.onload = function (event) {
                jadwalBaru.gambar = event.target.result;
                simpanJadwal();
            };
            reader.onerror = function () { tampilkanToast("Gambar gagal dibaca. Silakan coba lagi."); };
            reader.readAsDataURL(file);
        } else {
            simpanJadwal();
        }
    });

    // Event delegation untuk tombol Detail dan Hapus
    $("#jadwalTable").on("click", ".btn-detail", function () {
        const id = Number($(this).data("id"));
        const item = daftarJadwal.find(x => x.id === id);

        if (!item) return;

        const detail = [
            ["Kode Mata Kuliah", item.kode],
            ["Mata Kuliah", item.mataKuliah],
            ["Dosen Pengampu", item.dosen],
            ["Program Studi", item.prodi],
            ["Semester", item.semester],
            ["Kelas", item.kelas],
            ["Jumlah SKS", item.sks],
            ["Hari", item.hari],
            ["Ruang", item.ruang],
            ["Waktu", item.jamMulai + " - " + item.jamSelesai]
        ];

        let html = "";
        if (item.gambar) {
            html += `<img class="detail-image" src="${item.gambar}" alt="Gambar ${escapeHTML(item.mataKuliah)}">`;
        } else {
            html += '<img class="detail-image" src="assets/images/default-image.svg" alt="Gambar default jadwal">';
        }
        html += '<div class="detail-grid">';

        detail.forEach(function (baris) {
            html += `
                <div class="detail-item">
                    <small>${escapeHTML(baris[0])}</small>
                    <strong>${escapeHTML(baris[1])}</strong>
                </div>
            `;
        });

        html += "</div>";

        $("#detailContent").html(html);
        $("#detailModal").addClass("show");
    });

    $("#jadwalTable").on("click", ".btn-delete", function () {
        const id = Number($(this).data("id"));

        if (confirm("Apakah Anda yakin ingin menghapus jadwal ini?")) {
            daftarJadwal = daftarJadwal.filter(item => item.id !== id);
            simpanData();
            tampilkanSemua();
            tampilkanToast("Jadwal berhasil dihapus!");
        }
    });

    // Modal detail
    $("#closeModal").click(function () {
        $("#detailModal").removeClass("show");
    });

    $("#detailModal").click(function (event) {
        if (event.target === this) {
            $(this).removeClass("show");
        }
    });



    // Download jadwal dalam format PDF
    $("#downloadBtn").click(function () {

        if (daftarJadwal.length === 0) {
            tampilkanToast("Belum ada jadwal yang dapat diunduh!");
            return;
        }

        if (!window.jspdf || !window.jspdf.jsPDF.API.autoTable) {
            tampilkanToast("Library PDF belum berhasil dimuat. Periksa koneksi internet.");
            return;
        }

        const { jsPDF } = window.jspdf;

        const doc = new jsPDF({
            orientation: "landscape",
            unit: "mm",
            format: "a4"
        });

        const tanggal = new Date().toLocaleDateString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });

        doc.setFont("helvetica", "bold");
        doc.setFontSize(18);
        doc.text("JADWAL PERKULIAHAN", 148, 18, {
            align: "center"
        });

        doc.setFont("helvetica", "normal");
        doc.setFontSize(11);
        doc.text("SISTEM INFORMASI AKADEMIK (SIMAK)", 148, 25, {
            align: "center"
        });

        doc.setFontSize(10);
        doc.text("Tahun Akademik: 2026/2027", 14, 37);
        doc.text("Semester: Ganjil", 14, 43);
        doc.text("Tanggal Download: " + tanggal, 282, 37, {
            align: "right"
        });

        doc.setDrawColor(40, 100, 170);
        doc.setLineWidth(0.6);
        doc.line(14, 48, 283, 48);

        const kolom = [
            "No", "Kode", "Mata Kuliah", "Dosen Pengampu",
            "Program Studi", "Semester", "Kelas", "SKS",
            "Hari", "Ruang", "Waktu"
        ];

        const baris = daftarJadwal.map(function (item, index) {
            return [
                index + 1,
                item.kode,
                item.mataKuliah,
                item.dosen,
                item.prodi,
                item.semester,
                item.kelas,
                item.sks,
                item.hari,
                item.ruang,
                item.jamMulai + " - " + item.jamSelesai
            ];
        });

        doc.autoTable({
            head: [kolom],
            body: baris,
            startY: 54,
            theme: "grid",
            margin: {
                left: 14,
                right: 14,
                bottom: 18
            },
            styles: {
                font: "helvetica",
                fontSize: 7,
                cellPadding: 2.5,
                valign: "middle",
                lineColor: [220, 226, 235],
                lineWidth: 0.2,
                overflow: "linebreak"
            },
            headStyles: {
                fillColor: [30, 75, 125],
                textColor: [255, 255, 255],
                fontStyle: "bold",
                halign: "center"
            },
            alternateRowStyles: {
                fillColor: [242, 247, 253]
            },
            columnStyles: {
                0: { halign: "center", cellWidth: 9 },
                1: { cellWidth: 17 },
                2: { cellWidth: 32 },
                3: { cellWidth: 34 },
                4: { cellWidth: 30 },
                5: { halign: "center", cellWidth: 13 },
                6: { halign: "center", cellWidth: 15 },
                7: { halign: "center", cellWidth: 10 },
                8: { cellWidth: 17 },
                9: { cellWidth: 24 },
                10: { halign: "center", cellWidth: 27 }
            },
            didDrawPage: function () {
                const tinggiHalaman = doc.internal.pageSize.height;

                doc.setFontSize(8);
                doc.setTextColor(120);

                doc.text(
                    "SIMAK - Sistem Informasi Akademik",
                    14,
                    tinggiHalaman - 9
                );

                doc.text(
                    "Halaman " + doc.internal.getNumberOfPages(),
                    283,
                    tinggiHalaman - 9,
                    { align: "right" }
                );
            }
        });

        doc.save("Jadwal-Perkuliahan-SIMAK.pdf");

        tampilkanToast("Jadwal berhasil diunduh dalam format PDF!");
    });

    // Menu untuk tampilan HP
    $("#menuToggle").click(function () {
        $("#sidebar").toggleClass("open");
    });

    $(".menu").click(function () {
        $(".menu").removeClass("active");
        $(this).addClass("active");
        $("#sidebar").removeClass("open");
    });

    // Memulai aplikasi
    muatData();
});
