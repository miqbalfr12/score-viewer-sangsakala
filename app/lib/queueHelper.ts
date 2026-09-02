import fs from 'fs';
import path from 'path';

// Pastikan folder data ada
const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const queueFile = path.join(dataDir, 'failed-queue.json');

export type QueueItem = {
  id: string;
  type: 'input-score' | 'runner-upload';
  payload: any;
  timestamp: number;
  errorMsg: string;
};

// Baca antrean
export function getQueue(): QueueItem[] {
  try {
    if (!fs.existsSync(queueFile)) return [];
    const data = fs.readFileSync(queueFile, 'utf8');
    return JSON.parse(data) || [];
  } catch (err) {
    console.error('[QueueHelper] Error reading queue:', err);
    return [];
  }
}

// Simpan antrean
function saveQueue(queue: QueueItem[]) {
  try {
    fs.writeFileSync(queueFile, JSON.stringify(queue, null, 2), 'utf8');
  } catch (err) {
    console.error('[QueueHelper] Error saving queue:', err);
  }
}

// Tambah ke antrean
export function enqueue(type: 'input-score' | 'runner-upload', payload: any, errorMsg: string) {
  const queue = getQueue();
  const newItem: QueueItem = {
    id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
    type,
    payload,
    timestamp: Date.now(),
    errorMsg
  };
  queue.push(newItem);
  saveQueue(queue);
  return newItem;
}

// Hapus dari antrean
export function dequeue(id: string) {
  const queue = getQueue();
  const newQueue = queue.filter(item => item.id !== id);
  saveQueue(newQueue);
}

// Ambil item berdasarkan ID
export function getQueueItem(id: string): QueueItem | undefined {
  const queue = getQueue();
  return queue.find(item => item.id === id);
}
