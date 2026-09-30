declare global {
  interface Window {
    loadJokulCheckout?: (url: string) => void;
  }
}

export const DOKU_JOKUL_SCRIPT_URL =
  process.env.NEXT_PUBLIC_DOKU_IS_PRODUCTION === "true"
    ? "https://jokul.doku.com/jokul-checkout-js/v1/jokul-checkout-1.0.0.js"
    : "https://sandbox.doku.com/jokul-checkout-js/v1/jokul-checkout-1.0.0.js";

/**
 * Membuka Popup Modal DOKU Checkout di atas halaman saat ini
 */
export function openDokuCheckout(paymentUrl: string): void {
  if (!paymentUrl) {
    console.error("🚨 paymentUrl DOKU tidak valid");
    return;
  }

  if (typeof window !== "undefined") {
    if (typeof window.loadJokulCheckout === "function") {
      console.log("💳 Membuka Popup DOKU Checkout:", paymentUrl);
      window.loadJokulCheckout(paymentUrl);
      return;
    }

    const existing = document.querySelector(`script[src="${DOKU_JOKUL_SCRIPT_URL}"]`);
    if (!existing) {
      const script = document.createElement("script");
      script.src = DOKU_JOKUL_SCRIPT_URL;
      script.async = true;
      script.onload = () => {
        if (typeof window.loadJokulCheckout === "function") {
          window.loadJokulCheckout(paymentUrl);
        } else {
          window.open(paymentUrl, "_blank");
        }
      };
      script.onerror = () => {
        window.open(paymentUrl, "_blank");
      };
      document.body.appendChild(script);
    } else {
      window.open(paymentUrl, "_blank");
    }
  }
}
