"use client";

import React from "react";

interface DataEntryLoginModalProps {
  inputPin: string;
  setInputPin: (pin: string) => void;
  pinError: string | null;
  isLoggingIn: boolean;
  onLogin: (e: React.FormEvent) => void;
}

export function DataEntryLoginModal({
  inputPin,
  setInputPin,
  pinError,
  isLoggingIn,
  onLogin,
}: DataEntryLoginModalProps) {
  return (
    <div className="fixed inset-0 bg-gray-900 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-gray-800 p-8 rounded-xl shadow-lg text-center border border-gray-700">
        <div className="mb-6 flex justify-center">
          <div className="w-20 h-20 bg-blue-900/50 rounded-full flex items-center justify-center border-4 border-blue-600">
            <svg className="w-10 h-10 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8V7a4 4 0 00-8 0v4h8z"></path>
            </svg>
          </div>
        </div>
        <h2 className="text-2xl font-bold mb-2 text-white">Login Data-Entry</h2>
        <p className="text-gray-400 text-sm mb-6">
          Masukkan PIN Petugas Data-Entry untuk mengakses antrean skor lapangan.
        </p>

        <form onSubmit={onLogin} className="space-y-4">
          <div>
            <input
              type="password"
              maxLength={6}
              value={inputPin}
              onChange={(e) => setInputPin(e.target.value)}
              placeholder="Masukkan 6 Digit PIN"
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-center text-2xl tracking-widest text-white focus:outline-none focus:border-blue-500"
              autoFocus
            />
          </div>
          {pinError && <p className="text-red-400 text-sm">{pinError}</p>}
          <button
            type="submit"
            disabled={isLoggingIn}
            className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg shadow hover:bg-blue-700 disabled:opacity-50 transition-colors">
            {isLoggingIn ? "Memverifikasi..." : "Masuk Sistem"}
          </button>
        </form>
      </div>
    </div>
  );
}
