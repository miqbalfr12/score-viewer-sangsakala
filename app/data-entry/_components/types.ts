export interface RambahanRecord {
  rambahan: number;
  scores: string[];
  total: number;
  jmlPlus: number;
  jml6: number;
  jml5: number;
  photoUrl: string | null;
  createdAt?: string | null;
  isFilled: boolean;
}

export interface QueueItem {
  id?: string;
  uniqueId?: string;
  orderId?: string;
  isDirectCorrection?: boolean;
  "Nama Peserta"?: string;
  "ID Peserta"?: string;
  "Kategori"?: string;
  "Tahapan"?: string;
  "Runner"?: string;
  "Data-Entry"?: string;
  "URL Foto"?: string;
  "Timestamp"?: string;
  "Arrow"?: string | number;
  IsRunnerAdmin?: boolean;
  isRunnerAdmin?: boolean;
  TargetRambahan?: string | number;
  targetRambahan?: string | number;
  [key: string]: any;
}

export interface HistoryItem {
  "Nama Peserta"?: string;
  "ID Peserta"?: string;
  "Tahapan"?: string;
  "Timestamp"?: string;
  "Runner"?: string;
  "Data-Entry"?: string;
  "Kategori"?: string;
  "URL Foto"?: string;
  "Status"?: string;
  "Skor"?: string;
  "Jml 5"?: string | number;
  "Jml 6"?: string | number;
  "Jml +"?: string | number;
  "Total Rambahan"?: string | number;
  [key: string]: any;
}

export interface ParticipantSearchResult {
  id: string;
  uniqueId: string;
  name: string;
  kontingen: string;
  kategoriSlug: string;
  [key: string]: any;
}

export interface RambahanDisplayData {
  hasScores: boolean;
  isModified: boolean;
  scores: string[];
  total: number;
}
