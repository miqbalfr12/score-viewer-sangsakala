      // ------------------------------------------------------------------
      // BLOK INTERCEPTOR KHUSUS TAHAP ADUAN (BRACKET)
      // ------------------------------------------------------------------
      if (tahapan.toUpperCase().indexOf("ADUAN") !== -1) {
         var searchString = tahapan.toUpperCase().replace("ADUAN_", "").trim(); // contoh: "SEMI FINAL"
         
         // 1. Cari Kolom Babak di Baris ke-2 (index 1)
         var babakCol = -1;
         for (var c = 0; c < h2.length; c++) {
           if (h2[c] && String(h2[c]).toUpperCase().trim() === searchString) {
             babakCol = c;
             break;
           }
         }
         if (babakCol === -1) throw new Error("Gagal! Babak Aduan '" + searchString + "' tidak ditemukan di header sheet.");
         
         // 2. Cari Baris Peserta di kolom babakCol + 1
         var targetRow = -1;
         var headerRowIndex = -1;
         for (var r = 3; r < data.length - 1; r++) {
           var cellId = String(data[r][babakCol + 1]).trim().toUpperCase();
           if (cellId === idPeserta.toUpperCase()) {
             headerRowIndex = r;
             targetRow = r + 2; // +1 pindah ke baris input (bawah nama), +1 utk 1-indexed
             break;
           }
         }
         if (targetRow === -1) throw new Error("Gagal! Pemanah " + idPeserta + " tidak ada di bagan " + searchString);
         
         // 3. Masukkan Skor Anak Panah
         var rxMatch = rambahan.match(/\d+/);
         var rambahanIndex = parseInt(rxMatch ? rxMatch[0] : 1);
         var currentRambahanZone = 1;
         var arrowIndex = 0;
         
         if (rambahan.toUpperCase().indexOf("SHOOT") !== -1) {
            currentRambahanZone = 999; // Kode khusus SO
         }
         
         var startCol = babakCol + 3; // Kolom A1 dimulai dari sini
         
         for (var c = startCol; c < data[headerRowIndex].length; c++) {
           var h = String(data[headerRowIndex][c]).toUpperCase().trim();
           if (h === "") break; // Batas area bracket habis
           
           if (h === "SO" && currentRambahanZone === 999) {
             // Isi Shoot Off
             if (scores[0] !== undefined) {
                var val = scores[0];
                if (val === "+" || val === "=" || val === "-") val = "'" + val;
                inputSheet.getRange(targetRow, c + 1).setValue(val);
             }
             if (photoUrl) {
                var curVal = inputSheet.getRange(targetRow, c + 1).getValue();
                inputSheet.getRange(targetRow, c + 1).setFormula('=HYPERLINK("' + photoUrl + '"; "' + curVal + '")');
             }
             break;
           }
           
           if (h.startsWith("R") && h !== "R") { // R1, R2, dst
             // Jika zona rambahan ini yang dituju, pasang Hyperlink di sel Total Rx ini
             if (currentRambahanZone === rambahanIndex && photoUrl) {
                var cell = inputSheet.getRange(targetRow, c + 1);
                var curForm = cell.getFormula();
                var innerVal = curForm ? curForm.substring(1) : cell.getValue();
                cell.setFormula('=HYPERLINK("' + photoUrl + '"; ' + innerVal + ')');
             }
             currentRambahanZone++; // Pindah ke blok A1..A6 berikutnya
             continue;
           }
           
           if (h.startsWith("A") && currentRambahanZone === rambahanIndex) {
              // Ini adalah sel anak panah yang tepat!
              if (arrowIndex < scores.length) {
                 var val = scores[arrowIndex];
                 if (val === "+" || val === "=" || val === "-") val = "'" + val;
                 inputSheet.getRange(targetRow, c + 1).setValue(val);
                 arrowIndex++;
              }
           }
         }
         
         // Langsung loncat ke update status Antrean Skor (DONE)
         updateAntreanStatus(ss, queueRowIndex, scores);
         
         return ContentService.createTextOutput(JSON.stringify({
           success: true,
           message: "Skor Aduan berhasil disimpan ke bagan " + searchString
         })).setMimeType(ContentService.MimeType.JSON);
      }
      // ------------------------------------------------------------------
