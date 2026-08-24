const fs = require('fs');

const code = 'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

export default function CollectiveDashboard({ id }: { id: string }) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  
  const fetchDashboard = async () => {
    try {
      const res = await fetch('/api/dashboard-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      const result = await res.json();
      if (result.success) setData(result.data);
      else setError(result.message);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [id]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError('');

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const base64 = event.target?.result as string;
        const res = await fetch('/api/upload-bukti', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderId: data.orderId,
            fileBase64: base64,
            mimeType: file.type,
            fileName: \Bukti_\_\\
          })
        });
        const result = await res.json();
        if (result.success) {
          alert('Bukti berhasil diunggah! Menunggu validasi panitia.');
          fetchDashboard(); // Refresh data
        } else {
          setError(result.message);
        }
      } catch (err: any) {
        setError('Gagal mengunggah bukti: ' + err.message);
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  if (loading) return <div className="text-center p-8">Memuat data kontingen...</div>;
  if (error) return <div className="text-center text-red-600 p-8">Error: {error}</div>;
  if (!data) return null;

  const isLunas = data.statusTagihan?.toLowerCase() === 'lunas';
  const hasBukti = data.buktiUrl && data.buktiUrl.trim() !== '';

  return (
    <div className="p-6 bg-white rounded-xl shadow-sm border border-gray-100">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Dashboard Kontingen</h2>
        <p className="text-gray-500">Koordinator: {data.koordinator} | Order ID: {data.orderId}</p>
        
        <div className="mt-4">
          {!isLunas ? (
            <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg">
              <h3 className="text-lg font-bold text-yellow-800 mb-2">Status: Menunggu Pembayaran</h3>
              <p className="text-sm text-yellow-700 mb-2">Total Tagihan: <strong>Rp {data.total.toLocaleString('id-ID')}</strong></p>
              
              {!hasBukti ? (
                <div className="mt-4">
                  <p className="text-sm font-medium text-gray-700 mb-2">Silakan unggah bukti transfer Anda di sini:</p>
                  <input 
                    type="file" 
                    accept="image/*"
                    onChange={handleUpload}
                    disabled={uploading}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                  {uploading && <p className="text-xs text-blue-600 mt-2">Mengunggah file, mohon tunggu...</p>}
                </div>
              ) : (
                <div className="mt-2 text-sm text-green-700 font-medium">
                  ? Bukti pembayaran telah diterima dan sedang menunggu validasi panitia.
                </div>
              )}
            </div>
          ) : (
            <span className="inline-block mt-2 px-3 py-1 bg-blue-100 text-blue-700 text-xs font-bold rounded-full">
              PEMBAYARAN LUNAS
            </span>
          )}
        </div>
      </div>

      <div className="overflow-x-auto mt-6">
        <h3 className="font-bold text-gray-800 mb-3">Daftar Atlet ({data.participants.length})</h3>
        <table className="w-full text-sm text-left text-gray-500">
          <thead className="text-xs text-gray-700 uppercase bg-gray-50">
            <tr>
              <th className="px-4 py-3">Nama Anggota</th>
              <th className="px-4 py-3">Kategori</th>
              <th className="px-4 py-3">Status Absen</th>
              <th className="px-4 py-3">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {data.participants.map((p: any, i: number) => (
              <tr key={i} className="bg-white border-b hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-900">{p['Nama Atlet'] || p['Name'] || p['Nama Peserta']}</td>
                <td className="px-4 py-3">{p['Kategori']}</td>
                <td className="px-4 py-3">
                  {p['Kehadiran'] === 'Hadir' 
                    ? <span className="px-2 py-1 bg-green-100 text-green-700 rounded-md text-xs font-bold">HADIR</span>
                    : <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded-md text-xs font-bold">BELUM HADIR</span>}
                </td>
                <td className="px-4 py-3">
                  {isLunas && (
                    <Link href={\/dashboard?peserta=\\} className="text-blue-600 hover:underline">
                      Lihat Dasbor
                    </Link>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
;

fs.writeFileSync('app/dashboard/_components/CollectiveDashboard.tsx', code);
