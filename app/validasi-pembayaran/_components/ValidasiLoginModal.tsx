"use client";

import React from "react";

interface ValidasiLoginModalProps {
  inputPin: string;
  setInputPin: (val: string) => void;
  pinError: boolean;
  isAuthChecking: boolean;
  onLogin: (e: React.FormEvent) => void;
}

export function ValidasiLoginModal({
  inputPin,
  setInputPin,
  pinError,
  isAuthChecking,
  onLogin,
}: ValidasiLoginModalProps) {
  return (
    <div className="fixed inset-0 bg-gray-900 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-gray-800 p-8 rounded-xl shadow-lg text-center border border-gray-700">
        <div className="mb-6 flex justify-center">
          <div className="w-20 h-20 bg-blue-900/50 rounded-full flex items-center justify-center border-4 border-blue-600">
            <svg
              className="w-10 h-10 text-blue-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8V7a4 4 0 00-8 0v4h8z"></path>
            </svg>
          </div>
        </div>
        <h2 className="text-3xl font-bold text-white mb-2">Validasi Pembayaran</h2>
        <p className="text-gray-400 mb-8">
          Masukkan PIN untuk mengakses Validasi Pembayaran.
        </p>
        <form onSubmit={onLogin} className="space-y-4">
          <input
            type="password"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={6}
            value={inputPin}
            onChange={(e) => setInputPin(e.target.value.replace(/[^0-9]/g, ""))}
            className={`w-full text-center text-3xl tracking-widest px-4 py-3 border ${
              pinError ? "border-red-500" : "border-gray-600"
            } rounded-lg bg-gray-700 text-white placeholder-gray-500 focus:border-blue-500 focus:outline-none`}
            autoFocus
          />
          {pinError && (
            <p className="text-red-400 text-sm font-medium">
              PIN salah atau akses ditolak.
            </p>
          )}
          <button
            type="submit"
            disabled={isAuthChecking || inputPin.length < 4}
            className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50">
            {isAuthChecking ? "Memeriksa..." : "Buka Akses"}
          </button>
        </form>
      </div>
    </div>
  );
}
