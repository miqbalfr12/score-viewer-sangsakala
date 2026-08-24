'use client';

import React, { useState, useEffect } from 'react';

const ADMIN_PIN = process.env.NEXT_PUBLIC_ADMIN_PIN || '123456';

export default function DataEntryPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [inputPin, setInputPin] = useState('');
  const [pinError, setPinError] = useState(false);
  
  const [queue, setQueue] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  
  const [arrowInputs, setArrowInputs] = useState<string[]>(['', '', '', '', '', '']);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState('');

  useEffect(() => {
    const authStatus = sessionStorage.getItem('data_entry_auth');
    if (authStatus === 'true') {
      setIsAuthenticated(true);
      fetchQueue();
    }
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputPin === ADMIN_PIN) {
      sessionStorage.setItem('data_entry_auth', 'true');
      setIsAuthenticated(true);
      setPinError(false);
      fetchQueue();
    } else {
      setPinError(true);
      setInputPin('');
    }
  };

  const fetchQueue = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/get-score-queue');
      const result = await res.json();
      if (result.success) {
        setQueue(result.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const selectItem = (item: any) => {
    setSelectedItem(item);
    setArrowInputs(['', '', '', '', '', '']);
    setSubmitMessage('');
  };

  const handleArrowChange = (index: number, value: string) => {
    const newInputs = [...arrowInputs];
    // Limit to valid archery score characters if needed, but allow flexible input for now
    newInputs[index] = value.toUpperCase();
    setArrowInputs(newInputs);
  };

  const submitScore = async () => {
    if (!selectedItem) return;
    setIsSubmitting(true);
    setSubmitMessage('');

    // Filter empty inputs, convert to what GAS expects
    const scores = arrowInputs.map(v => v.trim() === '' ? '' : v.trim()).filter(v => v !== '');

    // The runner separated them with " - "
    // Example: "KUALIFIKASI - Rambahan 1"
    const tahapanParts = selectedItem['Tahapan'] ? selectedItem['Tahapan'].split(' - ') : [];
    const tahapan = tahapanParts[0] || 'KUALIFIKASI';
    const rambahan = tahapanParts[1] || 'Rambahan 1';

    try {
      const res = await fetch('/api/input-score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          queueRowIndex: selectedItem.rowIndex,
          idPeserta: selectedItem['ID Peserta'],
          kategori: selectedItem['Kategori'],
          tahapan: tahapan,
          rambahan: rambahan,
          scores: scores,
          photoUrl: selectedItem['URL Foto']
        })
      });
      const result = await res.json();
      if (result.success) {
        setSubmitMessage('Skor berhasil disimpan!');
        setTimeout(() => {
          setSelectedItem(null);
          fetchQueue();
        }, 1500);
      } else {
        setSubmitMessage('Error: ' + result.message);
      }
    } catch (err: any) {
      setSubmitMessage('Error koneksi: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white p-8 rounded-xl shadow-lg text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Akses Dapur IT</h2>
          <p className="text-gray-500 mb-6">Masukkan PIN untuk mengakses form Data Entry.</p>
          <form onSubmit={handleLogin} className="space-y-4">
            <input type="password" maxLength={6} value={inputPin} onChange={(e) => setInputPin(e.target.value)}
                   className="w-full text-center text-3xl tracking-widest px-4 py-3 border rounded-lg text-gray-900" autoFocus />
            {pinError && <p className="text-red-500 text-sm">PIN salah.</p>}
            <button type="submit" disabled={inputPin.length < 4}
                    className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700">Login</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col md:flex-row">
      {/* Sidebar / Queue List */}
      <div className="w-full md:w-1/3 lg:w-1/4 bg-white border-r shadow-sm flex flex-col h-screen">
        <div className="p-4 bg-gray-800 text-white flex justify-between items-center">
          <h1 className="font-bold">Antrean Skor</h1>
          <button onClick={fetchQueue} className="text-sm bg-gray-700 px-2 py-1 rounded hover:bg-gray-600">🔄 Refresh</button>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-2">
          {loading && <p className="text-center p-4 text-gray-500">Memuat...</p>}
          {!loading && queue.length === 0 && <p className="text-center p-4 text-gray-500">Tidak ada antrean.</p>}
          {queue.map((item, idx) => (
            <div 
              key={idx} 
              onClick={() => selectItem(item)}
              className={`p-3 rounded-lg border cursor-pointer hover:bg-blue-50 transition-colors ${selectedItem?.rowIndex === item.rowIndex ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}
            >
              <div className="flex justify-between items-start">
                <strong className="text-gray-900">{item['ID Peserta']}</strong>
                <span className="text-xs text-gray-500">{item['Timestamp']}</span>
              </div>
              <p className="text-sm text-gray-600">{item['Kategori']}</p>
              <p className="text-xs text-blue-600 font-medium">{item['Tahapan']}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row h-screen overflow-hidden">
        {selectedItem ? (
          <>
            {/* Left: Image Viewer */}
            <div className="w-full lg:w-1/2 p-4 bg-gray-200 flex flex-col">
              <h2 className="text-lg font-bold mb-2 text-gray-800">Bukti Score Card</h2>
              <div className="flex-1 bg-white border rounded-lg overflow-auto flex items-center justify-center">
                <img src={selectedItem['URL Foto']} alt="Scorecard" className="max-w-full h-auto" />
              </div>
            </div>

            {/* Right: Data Entry Form */}
            <div className="w-full lg:w-1/2 p-4 bg-white flex flex-col overflow-y-auto">
              <h2 className="text-xl font-bold mb-4 border-b pb-2 text-gray-800">Form Input Skor</h2>
              
              <div className="grid grid-cols-2 gap-4 mb-6 bg-gray-50 p-4 rounded-lg border">
                <div>
                  <p className="text-sm text-gray-500">ID Peserta</p>
                  <p className="font-bold text-lg text-gray-900">{selectedItem['ID Peserta']}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Kategori</p>
                  <p className="font-bold text-gray-900">{selectedItem['Kategori']}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-sm text-gray-500">Tahapan / Rambahan</p>
                  <p className="font-bold text-blue-600">{selectedItem['Tahapan']}</p>
                </div>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">Skor Anak Panah</label>
                <p className="text-xs text-gray-500 mb-3">Isi dari kiri ke kanan. Biarkan kosong jika jumlah anak panah kurang dari 6. (Gunakan 'X', 'M' sesuai template).</p>
                <div className="grid grid-cols-6 gap-2">
                  {arrowInputs.map((val, idx) => (
                    <input 
                      key={idx}
                      type="text"
                      maxLength={2}
                      value={val}
                      onChange={(e) => handleArrowChange(idx, e.target.value)}
                      className="w-full text-center text-xl font-bold p-2 border border-gray-300 rounded focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-gray-900"
                      placeholder={(idx + 1).toString()}
                    />
                  ))}
                </div>
              </div>

              {submitMessage && (
                <div className={`p-3 rounded mb-4 text-center ${submitMessage.includes('berhasil') ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  {submitMessage}
                </div>
              )}

              <button 
                onClick={submitScore} 
                disabled={isSubmitting}
                className="w-full bg-blue-600 text-white font-bold py-4 rounded-lg shadow-md hover:bg-blue-700 disabled:opacity-50 text-lg transition-colors"
              >
                {isSubmitting ? 'Menyimpan...' : 'Simpan & Selesai'}
              </button>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400 p-8 text-center">
            <svg className="w-24 h-24 mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path></svg>
            <h2 className="text-2xl font-bold text-gray-500 mb-2">Pilih Antrean</h2>
            <p>Silakan pilih antrean skor di sebelah kiri untuk mulai menginput data.</p>
          </div>
        )}
      </div>
    </div>
  );
}
