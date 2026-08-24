'use client';

import React, { useState, useEffect } from 'react';

const ADMIN_PIN = process.env.NEXT_PUBLIC_ADMIN_PIN || '123456';

export default function ValidasiPembayaranPage() {
  // === Auth State ===
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [inputPin, setInputPin] = useState('');
  const [pinError, setPinError] = useState(false);
  const [isAuthChecking, setIsAuthChecking] = useState(true);

  // === App State ===
  const [orderId, setOrderId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [status, setStatus] = useState<{ type: 'idle' | 'success' | 'error', message: string }>({ type: 'idle', message: '' });
  const [pendingList, setPendingList] = useState<any[]>([]);
  const [loadingPending, setLoadingPending] = useState(true);

  // === Check Auth on Load ===
  useEffect(() => {
    const authStatus = sessionStorage.getItem('panitia_auth');
    if (authStatus === 'true') {
      setIsAuthenticated(true);
      fetchPending();
    }
    setIsAuthChecking(false);
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputPin === ADMIN_PIN) {
      sessionStorage.setItem('panitia_auth', 'true');
      setIsAuthenticated(true);
      setPinError(false);
      fetchPending();
    } else {
      setPinError(true);
      setInputPin('');
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('panitia_auth');
    setIsAuthenticated(false);
    setInputPin('');
  };

  const fetchPending = async () => {
    setLoadingPending(true);
    try {
      const res = await fetch('/api/pending-validations');
      const result = await res.json();
      if (result.success) setPendingList(result.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingPending(false);
    }
  };

  const handleReject = async (e: React.FormEvent, targetOrderId: string) => {
    if (e) e.preventDefault();
    if (!targetOrderId) return;
    
    if (!confirm('Tolak bukti pembayaran ini dan minta unggah ulang?')) return;
    
    setIsLoading(true);
    setStatus({ type: 'idle', message: '' });

    try {
      const response = await fetch('/api/reject-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: targetOrderId }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Gagal menolak pembayaran');
      }
      
      setStatus({ 
        type: 'success', 
        message: 'Pembayaran ditolak. Peserta telah dinotifikasi.' 
      });
      fetchPending();
      
    } catch (error: any) {
      setStatus({ 
        type: 'error', 
        message: error.message || 'Terjadi kesalahan saat menolak pembayaran.' 
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleValidate = async (e: React.FormEvent, isResend = false, targetOrderId?: string) => {
    if (e) e.preventDefault();
    const idToValidate = targetOrderId || orderId;
    if (!idToValidate) return;
    
    setIsLoading(true);
    setIsResending(isResend);
    setStatus({ type: 'idle', message: '' });

    try {
      const response = await fetch('/api/validate-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: idToValidate, isResend }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Gagal memvalidasi pembayaran');
      }
      
      setStatus({ 
        type: 'success', 
        message: data.message || 'Pembayaran berhasil divalidasi! E-Ticket sedang dikirim via WhatsApp.' 
      });
      if (!targetOrderId) setOrderId('');
      
      // Refresh pending list if a payment was validated
      if (!isResend) fetchPending();
      
    } catch (error: any) {
      setStatus({ 
        type: 'error', 
        message: error.message || 'Terjadi kesalahan saat memvalidasi pembayaran.' 
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (isAuthChecking) {
    return <div className="min-h-screen bg-gray-50 flex items-center justify-center">Memuat sistem keamanan...</div>;
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white p-8 rounded-xl shadow-lg border border-gray-100">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-gray-900">Akses Terkunci 🔒</h2>
            <p className="text-gray-500 text-sm mt-2">Masukkan PIN Panitia untuk mengakses Dashboard Validasi.</p>
          </div>
          
          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <input
                type="password"
                maxLength={6}
                value={inputPin}
                onChange={(e) => setInputPin(e.target.value)}
                placeholder="• • • • • •"
                className="block w-full text-center text-3xl tracking-widest px-4 py-3 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                autoFocus
              />
              {pinError && <p className="text-red-500 text-sm text-center mt-2">PIN salah. Silakan coba lagi.</p>}
            </div>
            <button
              type="submit"
              disabled={inputPin.length < 4}
              className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Buka Akses
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-3xl font-extrabold text-gray-900">
            Dashboard Validasi Pembayaran
          </h2>
          <button 
            onClick={handleLogout}
            className="px-4 py-2 bg-red-100 text-red-700 font-medium rounded-lg hover:bg-red-200 text-sm"
          >
            Tutup Akses (Logout)
          </button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* BAGIAN KIRI: DAFTAR ANTREAN */}
          <div className="bg-white py-6 px-4 shadow rounded-lg border border-gray-100 flex flex-col">
            <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center justify-between">
              Antrean Validasi
              <button onClick={fetchPending} className="text-sm font-normal text-blue-600 hover:underline">
                Refresh
              </button>
            </h3>
            
            {loadingPending ? (
              <div className="text-center text-gray-500 py-8 animate-pulse">Memuat antrean...</div>
            ) : pendingList.length === 0 ? (
              <div className="text-center text-gray-500 py-8 bg-gray-50 rounded-lg border border-dashed border-gray-300">
                Tidak ada pembayaran yang menunggu validasi.
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto pr-2 space-y-4 max-h-[500px]">
                {pendingList.map((item, idx) => {
                  const isDitolak = item.statusTagihan?.toLowerCase() === 'ditolak';
                  const isRevisi = item.statusTagihan?.toLowerCase() === 'revisi bukti';
                  
                  let borderColor = 'border-gray-200';
                  let bgColor = 'bg-blue-50/30';
                  if (isDitolak) { borderColor = 'border-red-300'; bgColor = 'bg-red-50'; }
                  else if (isRevisi) { borderColor = 'border-orange-300'; bgColor = 'bg-orange-50'; }

                  return (
                  <div key={idx} className={`border ${borderColor} ${bgColor} rounded-lg p-4 hover:shadow-md transition-shadow`}>
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-gray-900">{item.koordinator}</h4>
                          {isDitolak && (
                            <span className="bg-red-100 text-red-700 text-[10px] font-bold px-2 py-0.5 rounded uppercase">Ditolak</span>
                          )}
                          {isRevisi && (
                            <span className="bg-orange-100 text-orange-800 text-[10px] font-bold px-2 py-0.5 rounded uppercase">Pengajuan Ulang</span>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 font-mono">{item.orderId}</p>
                      </div>
                      <span className="bg-blue-100 text-blue-800 text-xs font-bold px-2 py-1 rounded">
                        {item.jumlahPeserta} Peserta
                      </span>
                    </div>
                    <p className="text-sm text-gray-700 mb-3">Total: <strong>Rp {Number(item.total).toLocaleString('id-ID')}</strong></p>
                    
                    <div className="flex flex-col gap-2">
                      <a 
                        href={item.buktiUrl} 
                        target="_blank" 
                        rel="noreferrer"
                        className="text-center w-full bg-gray-100 text-gray-700 hover:bg-gray-200 py-2 rounded-md text-sm font-medium transition-colors"
                      >
                        Lihat Bukti Transfer
                      </a>
                      <div className="flex gap-2">
                        <button
                          onClick={(e) => handleValidate(e, false, item.orderId)}
                          disabled={isLoading}
                          className="text-center flex-1 bg-blue-600 text-white hover:bg-blue-700 py-2 rounded-md text-sm font-medium transition-colors disabled:opacity-50"
                        >
                          Validasi
                        </button>
                        <button
                          onClick={(e) => handleReject(e, item.orderId)}
                          disabled={isLoading}
                          className="text-center flex-1 bg-red-100 text-red-700 hover:bg-red-200 py-2 rounded-md text-sm font-medium transition-colors disabled:opacity-50"
                        >
                          Tolak Bukti
                        </button>
                      </div>
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* BAGIAN KANAN: MANUAL INPUT */}
          <div className="bg-white py-6 px-4 shadow rounded-lg border border-gray-100 h-fit">
            <h3 className="text-lg font-bold text-gray-800 mb-4">Validasi Manual (Bypass)</h3>
            <p className="text-sm text-gray-500 mb-6">Gunakan form ini jika peserta tidak mengunggah bukti tapi sudah transfer, atau untuk mengirim ulang E-Ticket.</p>
            
            <form className="space-y-6" onSubmit={(e) => handleValidate(e, false)}>
              <div>
                <label htmlFor="orderId" className="block text-sm font-medium text-gray-700">
                  Order ID / ID Peserta
                </label>
                <div className="mt-1">
                  <input
                    id="orderId"
                    type="text"
                    required
                    value={orderId}
                    onChange={(e) => setOrderId(e.target.value)}
                    placeholder="Contoh: ORD-12345"
                    className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm text-gray-900"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <button
                  type="submit"
                  disabled={isLoading || !orderId}
                  className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-blue-300 disabled:cursor-not-allowed transition-colors"
                >
                  {isLoading && !isResending && orderId ? 'Memproses...' : 'Setujui Pembayaran & Kirim Tiket'}
                </button>
                
                <button
                  type="button"
                  onClick={(e) => handleValidate(e, true)}
                  disabled={isLoading || !orderId}
                  className="w-full flex justify-center py-2 px-4 border border-blue-600 rounded-md shadow-sm text-sm font-medium text-blue-600 bg-white hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:border-blue-300 disabled:text-blue-300 disabled:cursor-not-allowed transition-colors"
                >
                  {isLoading && isResending && orderId ? 'Meresend...' : 'Kirim Ulang E-Ticket'}
                </button>
              </div>
            </form>

            {status.type !== 'idle' && (
              <div className={`mt-6 p-4 rounded-md ${status.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
                <p className="text-sm font-medium">{status.message}</p>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
