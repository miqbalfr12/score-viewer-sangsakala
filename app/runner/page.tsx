'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import CryptoJS from 'crypto-js';

const ADMIN_PIN = process.env.NEXT_PUBLIC_ADMIN_PIN || '123456';
const QR_SECRET = process.env.NEXT_PUBLIC_QR_SECRET || 'sangsakala-secure-qr-2026';

export default function RunnerPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [inputPin, setInputPin] = useState('');
  const [pinError, setPinError] = useState(false);
  const [isAuthChecking, setIsAuthChecking] = useState(true);

  const [scanMode, setScanMode] = useState<'qr' | 'form' | 'success'>('qr');
  const [scannedId, setScannedId] = useState('');
  const [scannedError, setScannedError] = useState('');
  
  const [kategori, setKategori] = useState('');
  const [tahapan, setTahapan] = useState('KUALIFIKASI');
  const [rambahan, setRambahan] = useState('Rambahan 1');
  const [photoBase64, setPhotoBase64] = useState('');
  const [photoMimeType, setPhotoMimeType] = useState('');
  const [photoName, setPhotoName] = useState('');
  
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const scannerRef = useRef<Html5Qrcode | null>(null);

  useEffect(() => {
    const authStatus = sessionStorage.getItem('runner_auth');
    if (authStatus === 'true') {
      setIsAuthenticated(true);
    }
    setIsAuthChecking(false);
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputPin === ADMIN_PIN) {
      sessionStorage.setItem('runner_auth', 'true');
      setIsAuthenticated(true);
      setPinError(false);
    } else {
      setPinError(true);
      setInputPin('');
    }
  };

  const startScanner = async () => {
    try {
      if (!scannerRef.current) {
        scannerRef.current = new Html5Qrcode("qr-runner");
      }
      await scannerRef.current.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => handleQrSuccess(decodedText),
        (error) => {}
      );
    } catch (err) {
      console.error(err);
      setScannedError("Kamera tidak dapat diakses.");
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current && scannerRef.current.isScanning) {
      try { await scannerRef.current.stop(); } catch (err) {}
    }
  };

  useEffect(() => {
    if (isAuthenticated && scanMode === 'qr') {
      startScanner();
    } else {
      stopScanner();
    }
    return () => { stopScanner(); };
  }, [isAuthenticated, scanMode]);

  const handleQrSuccess = (encodedText: string) => {
    try {
      // Dekode dari Base64
      const decodedString = atob(encodedText);
      const parts = decodedString.split('||');
      
      if (parts.length < 2 || parts[0] !== 'SANGSAKALA2026') {
        throw new Error("QR Code bukan milik Dapur IT Sangsakala.");
      }
      
      // text format: tahap_idPeserta_idKategori_idEvent
      const qrData = parts[1].split('_');
      if (qrData.length < 3) throw new Error("Format QR tidak lengkap.");
      
      const rawTahap = qrData[0].toUpperCase(); // KUALIFIKASI / ELIMINASI / ADUAN...
      const idPeserta = qrData[1];
      const kategori = qrData[2];
      
      // Auto-fill form
      setScannedId(idPeserta);
      setKategori(kategori);
      
      if (rawTahap.includes('KUALIFIKASI')) setTahapan('KUALIFIKASI');
      else if (rawTahap.includes('ELIMINASI')) setTahapan('ELIMINASI');
      else setTahapan(rawTahap); // Untuk aduan misal ADUAN1/16
      
      setScannedError('');
      setScanMode('form');
    } catch (err: any) {
      // Coba fallback ke format E-Ticket (JSON AES) jika wasit menscan ID Card peserta
      try {
        const bytes = CryptoJS.AES.decrypt(encodedText, QR_SECRET);
        const decryptedData = bytes.toString(CryptoJS.enc.Utf8);
        const payload = JSON.parse(decryptedData);
        if (payload.id) {
          setScannedId(payload.id);
          setKategori(''); // Kategori harus diisi manual jika scan ID Card
          setScannedError('');
          setScanMode('form');
          return;
        }
      } catch (fallbackErr) {
        // Abaikan error fallback
      }
      
      setScannedError("QR Code tidak dikenali: " + (err.message || ''));
      setTimeout(() => setScannedError(''), 3000);
    }
  };

  const handleCapturePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      setPhotoBase64(event.target?.result as string);
      setPhotoMimeType(file.type);
      setPhotoName(`Score_${scannedId}_${tahapan}_${rambahan}_${Date.now()}.jpg`);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitScorecard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scannedId || !photoBase64 || !kategori) return;
    
    setIsUploading(true);
    setUploadError('');

    try {
      const res = await fetch('/api/runner-upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idPeserta: scannedId,
          kategori,
          tahapan: `${tahapan} - ${rambahan}`, // Gabungan untuk dibaca Dapur IT
          fileBase64: photoBase64,
          mimeType: photoMimeType,
          fileName: photoName
        })
      });

      const result = await res.json();
      if (result.success) {
        setScanMode('success');
      } else {
        setUploadError(result.message || 'Gagal menyimpan scorecard');
      }
    } catch (err: any) {
      setUploadError(err.message || 'Terjadi kesalahan sistem');
    } finally {
      setIsUploading(false);
    }
  };

  const resetScanner = () => {
    setScannedId('');
    setPhotoBase64('');
    setUploadError('');
    setScanMode('qr');
  };

  if (isAuthChecking) return <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center">Memuat...</div>;

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white p-8 rounded-xl shadow-lg text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Akses Runner Lapangan</h2>
          <p className="text-gray-500 mb-6">Masukkan PIN untuk mengakses kamera.</p>
          <form onSubmit={handleLogin} className="space-y-4">
            <input type="password" maxLength={6} value={inputPin} onChange={(e) => setInputPin(e.target.value)}
                   className="w-full text-center text-3xl tracking-widest px-4 py-3 border rounded-lg" autoFocus />
            {pinError && <p className="text-red-500 text-sm">PIN salah.</p>}
            <button type="submit" disabled={inputPin.length < 4}
                    className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700">Buka Akses</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <div className="p-4 bg-gray-800 text-white flex justify-between items-center shadow-md">
        <h1 className="font-bold">Runner Score</h1>
        <button onClick={() => { sessionStorage.removeItem('runner_auth'); window.location.reload(); }} className="text-xs bg-red-600 px-3 py-1 rounded">Logout</button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center p-4">
        {scanMode === 'qr' && (
          <div className="w-full max-w-md flex flex-col items-center">
            <h2 className="text-xl font-bold text-white mb-4">Scan QR Peserta</h2>
            <div className="w-full bg-black rounded-lg overflow-hidden border-2 border-blue-500 relative aspect-square">
              <div id="qr-runner" className="w-full h-full object-cover"></div>
            </div>
            {scannedError && <div className="mt-4 p-3 bg-red-900/50 text-red-200 rounded-lg w-full text-center">{scannedError}</div>}
          </div>
        )}

        {scanMode === 'form' && (
          <form onSubmit={handleSubmitScorecard} className="w-full max-w-md bg-white rounded-xl shadow-xl overflow-hidden animate-in fade-in zoom-in p-6">
            <h2 className="text-xl font-bold text-gray-800 border-b pb-2 mb-4">Input Data Scorecard</h2>
            <p className="text-sm text-gray-600 mb-4">Peserta: <strong className="text-blue-600">{scannedId}</strong></p>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Kategori</label>
                <input type="text" required value={kategori} onChange={(e) => setKategori(e.target.value)} 
                       placeholder="Contoh: Dewasa Putra" className="mt-1 w-full border rounded-md px-3 py-2 text-gray-900" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Tahapan</label>
                  <select value={tahapan} onChange={(e) => setTahapan(e.target.value)} className="mt-1 w-full border rounded-md px-3 py-2 text-gray-900">
                    <option value="KUALIFIKASI">KUALIFIKASI</option>
                    <option value="ELIMINASI">ELIMINASI</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Rambahan</label>
                  <select value={rambahan} onChange={(e) => setRambahan(e.target.value)} className="mt-1 w-full border rounded-md px-3 py-2 text-gray-900">
                    <option value="Rambahan 1">Rambahan 1</option>
                    <option value="Rambahan 2">Rambahan 2</option>
                    <option value="Rambahan 3">Rambahan 3</option>
                    <option value="Rambahan 4">Rambahan 4</option>
                    <option value="Rambahan 5">Rambahan 5</option>
                    <option value="Rambahan 6">Rambahan 6</option>
                    <option value="Elim Rambahan 1">Elim Rambahan 1</option>
                    <option value="Elim Rambahan 2">Elim Rambahan 2</option>
                    <option value="Elim Rambahan 3">Elim Rambahan 3</option>
                  </select>
                </div>
              </div>
              
              <div className="pt-2">
                {!photoBase64 ? (
                  <label className="cursor-pointer block w-full bg-blue-100 text-blue-700 border-2 border-dashed border-blue-300 font-bold py-4 text-center rounded-lg hover:bg-blue-200">
                    📸 Ambil Foto Scorecard
                    <input type="file" accept="image/*" capture="environment" onChange={handleCapturePhoto} className="hidden" />
                  </label>
                ) : (
                  <div className="space-y-3">
                    <img src={photoBase64} className="w-full h-40 object-cover rounded-lg border" alt="Preview"/>
                    <button type="button" onClick={() => setPhotoBase64('')} className="w-full text-sm text-gray-500 py-1 underline">Foto Ulang</button>
                  </div>
                )}
              </div>

              {uploadError && <p className="text-red-600 text-sm">{uploadError}</p>}
              
              <button type="submit" disabled={isUploading || !photoBase64} 
                      className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50">
                {isUploading ? 'Mengunggah...' : 'Kirim ke Dapur IT'}
              </button>
            </div>
          </form>
        )}

        {scanMode === 'success' && (
          <div className="w-full max-w-md bg-white rounded-xl shadow-xl p-8 text-center animate-in fade-in">
            <div className="text-green-500 text-6xl mb-4">✅</div>
            <h2 className="text-2xl font-bold text-gray-800">Terkirim!</h2>
            <p className="text-gray-600 mb-6">Scorecard sudah masuk antrean Dapur IT.</p>
            <button onClick={resetScanner} className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg">Scan Peserta Berikutnya</button>
          </div>
        )}
      </div>
    </div>
  );
}
