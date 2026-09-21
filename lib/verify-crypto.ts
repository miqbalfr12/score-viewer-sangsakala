/**
 * Helper enkripsi & dekripsi parameter URL verifikasi sertifikat Sangsakala.
 * Menggunakan pergeseran karakter (Caesar cipher) 5 langkah untuk alfanumerik (A-Z, a-z, 0-9),
 * simbol seperti dash '-' dipertahankan.
 *
 * Format plain: [ID_PESERTA_ATAU_NO_SURAT]-[KODE_PENANDATANGAN]
 * Kode Penandatangan:
 * 1 = Ketua Pelaksana (Lia Nurlaela)
 * 2 = Ketua Pengcab FESPATI Garut (Alif Firmansyah)
 * 3 = Juri (untuk halaman 2 riwayat skor)
 */

export function encryptVerificationParam(rawId: string, signerCode: number | string = "1"): string {
  const plain = `${rawId.trim()}-${signerCode}`;
  return shiftCipher(plain, 5);
}

export function decryptVerificationParam(cipherText: string): {
  id: string;
  signerCode: string;
} {
  if (!cipherText) return { id: "", signerCode: "1" };

  // Coba dekripsi dengan rotasi mundur 5 langkah
  const decrypted = shiftCipher(cipherText.trim(), -5);

  const lastDashIdx = decrypted.lastIndexOf("-");
  if (lastDashIdx !== -1) {
    const id = decrypted.slice(0, lastDashIdx);
    const signerCode = decrypted.slice(lastDashIdx + 1);
    // Validasi apakah formatnya cocok
    if (signerCode === "1" || signerCode === "2" || signerCode === "3") {
      return { id, signerCode };
    }
  }

  // Jika cipherText ternyata adalah rawId yang belum dienkripsi (backward compatibility)
  const rawDashIdx = cipherText.lastIndexOf("-");
  if (rawDashIdx !== -1) {
    const rawSigner = cipherText.slice(rawDashIdx + 1);
    if (rawSigner === "1" || rawSigner === "2" || rawSigner === "3") {
      return { id: cipherText.slice(0, rawDashIdx), signerCode: rawSigner };
    }
  }

  return { id: decrypted || cipherText, signerCode: "1" };
}

function shiftCipher(str: string, shift: number): string {
  return str
    .split("")
    .map((char) => {
      const code = char.charCodeAt(0);
      // Uppercase A-Z (65-90)
      if (code >= 65 && code <= 90) {
        return String.fromCharCode((((code - 65 + shift) % 26) + 26) % 26 + 65);
      }
      // Lowercase a-z (97-122)
      if (code >= 97 && code <= 122) {
        return String.fromCharCode((((code - 97 + shift) % 26) + 26) % 26 + 97);
      }
      // Digits 0-9 (48-57)
      if (code >= 48 && code <= 57) {
        return String.fromCharCode((((code - 48 + shift) % 10) + 10) % 10 + 48);
      }
      return char;
    })
    .join("");
}
