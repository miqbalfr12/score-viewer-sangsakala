"use client";
import { useState, useEffect } from "react";

type QueueItem = {
  id: string;
  type: string;
  payload: any;
  timestamp: number;
  errorMsg: string;
};

export default function FailedQueueMonitor() {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);
  const [progress, setProgress] = useState(0);

  const fetchQueue = async () => {
    try {
      const pin = sessionStorage.getItem("panitia_pin") || "";
      const res = await fetch(`/api/failed-queue?pin=${pin}`);
      if (res.ok) {
        const json = await res.json();
        setQueue(json.data || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueue();
    // Auto-refresh tiap 10 detik
    const interval = setInterval(fetchQueue, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleRetryAll = async () => {
    if (queue.length === 0) return;
    if (!confirm(`Anda yakin ingin mencoba upload ulang ${queue.length} data ini ke Google?`)) return;

    setRetrying(true);
    setProgress(0);
    const pin = sessionStorage.getItem("panitia_pin") || "";

    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      try {
        await fetch(`/api/failed-queue`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pin, action: "retry", id: item.id })
        });
      } catch (err) {
        console.error(err);
      }
      setProgress(i + 1);
      // Jeda 2 detik antar upload agar Google tidak 429 lagi
      await new Promise(r => setTimeout(r, 2000));
    }

    setRetrying(false);
    fetchQueue();
    alert("Proses upload ulang masal selesai!");
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus data ini? Data yang dihapus tidak bisa dikembalikan.")) return;
    const pin = sessionStorage.getItem("panitia_pin") || "";
    await fetch(`/api/failed-queue`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin, action: "delete", id })
    });
    fetchQueue();
  };

  if (loading) return null;

  return (
    <div className="space-y-4 pt-8">
      <h3 className="text-xl font-bold border-b border-gray-800 pb-2 text-orange-400 flex items-center justify-between">
        <span>📦 Antrean Data Nyangkut (DLQ)</span>
        <span className="text-sm bg-gray-800 px-3 py-1 rounded-full">{queue.length} Data</span>
      </h3>
      
      {queue.length === 0 ? (
        <div className="p-4 bg-gray-900 border border-gray-800 rounded-lg text-center text-gray-500 text-sm">
          Aman! Tidak ada data yang nyangkut.
        </div>
      ) : (
        <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
          <div className="p-4 flex flex-col sm:flex-row justify-between items-center gap-4 bg-gray-800/50">
            <p className="text-sm text-gray-400 text-center sm:text-left">
              Data ini diselamatkan server lokal saat Google sibuk.
            </p>
            <button
              onClick={handleRetryAll}
              disabled={retrying}
              className="bg-orange-600 hover:bg-orange-500 text-white font-bold py-2 px-4 rounded transition-colors disabled:opacity-50 text-sm whitespace-nowrap"
            >
              {retrying ? `Memproses... (${progress}/${queue.length})` : "🔄 Upload Ulang Semua"}
            </button>
          </div>
          
          {retrying && (
            <div className="w-full bg-gray-700 h-1">
              <div 
                className="bg-orange-500 h-1 transition-all" 
                style={{ width: `${(progress / queue.length) * 100}%` }}
              />
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-gray-400 bg-gray-800/80">
                <tr>
                  <th className="px-4 py-3">Waktu</th>
                  <th className="px-4 py-3">Tipe</th>
                  <th className="px-4 py-3">Nama/ID Peserta</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {queue.map(item => {
                  const date = new Date(item.timestamp);
                  const timeStr = date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                  return (
                    <tr key={item.id} className="hover:bg-gray-800/50">
                      <td className="px-4 py-3 font-mono text-gray-400">{timeStr}</td>
                      <td className="px-4 py-3">
                        {item.type === 'input-score' ? (
                          <span className="text-blue-400">Data Entry</span>
                        ) : (
                          <span className="text-green-400">Runner</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-300">
                        {item.type === 'input-score' 
                          ? `${item.payload.idPeserta} (${item.payload.kategori})` 
                          : `${item.payload.namaPeserta} (${item.payload.idPeserta})`}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button 
                          onClick={() => handleDelete(item.id)}
                          disabled={retrying}
                          className="text-red-500 hover:text-red-400 font-bold px-2 py-1 rounded"
                        >
                          Hapus
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
