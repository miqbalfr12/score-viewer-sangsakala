import React from 'react';
import ParticipantDashboard from './_components/ParticipantDashboard';
import CollectiveDashboard from './_components/CollectiveDashboard';

// Define the type for searchParams in Next.js 15+ (Promise-based)
type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function DashboardPage({ searchParams }: Props) {
  // Await the searchParams to extract values
  const params = await searchParams;
  const peserta = params.peserta as string | undefined;
  const kolektif = params.kolektif as string | undefined;

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-extrabold text-gray-900">Sangsakala Live Score</h1>
          <p className="mt-2 text-sm text-gray-600">Portal Informasi Atlet & Kontingen</p>
        </div>

        {peserta ? (
          <ParticipantDashboard id={peserta} />
        ) : kolektif ? (
          <CollectiveDashboard id={kolektif} />
        ) : (
          <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-100 text-center">
            <h3 className="text-lg font-medium text-gray-900 mb-2">Data Tidak Ditemukan</h3>
            <p className="text-gray-500">
              Silakan akses halaman ini melalui link E-Ticket yang dikirimkan via WhatsApp.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
