export interface RambahanData {
  nomor: number;
  arrows: string[];
  totalRambahan: string;
}

export interface StageData {
  gelombang?: string;
  bantalan?: string;
  totalSkor: string;
  rank: string;
  rambahanData: RambahanData[];
}

export interface CategoryScore {
  kategoriKey: string;
  kategoriNama: string;
  gbt: string;
  kualifikasi: StageData;
  eliminasi: StageData | null;
  aduanMatches?: any[];
  showEliminasi: boolean;
  showAduan: boolean;
  isPending?: boolean;
  isOfficial?: boolean;
  arrowCount?: number;
  arrowKualifikasi?: number;
  rambahanKualifikasi?: number;
  arrowEliminasi?: number;
  rambahanEliminasi?: number;
}

export type StepStatus = "done" | "loading" | "pending";

export interface TimelineStep {
  label: string;
  status: StepStatus;
}
