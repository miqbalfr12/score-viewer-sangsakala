export interface BuktiModalState {
  isOpen: boolean;
  orderId: string;
  koordinator: string;
  urls: string;
}

export interface ValidationStatus {
  type: "idle" | "success" | "error";
  message: string;
}
