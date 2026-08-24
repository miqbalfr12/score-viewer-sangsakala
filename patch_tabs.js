const fs = require('fs');
let code = fs.readFileSync('app/dashboard/_components/ParticipantDashboard.tsx', 'utf8');

// Add state for tabs
if (!code.includes('activeTab')) {
    code = code.replace(
        'const p = data.participants[0]; // Info peserta individu',
        \const p = data.participants[0]; // Info peserta individu\n  const [activeTab, setActiveTab] = useState('kualifikasi');\
    );

    // Replace the tab list
    const tabRegex = /<ul className="flex flex-wrap -mb-px[^>]*>[\s\S]*?<\/ul>/;
    code = code.replace(tabRegex, \<ul className="flex flex-wrap -mb-px text-sm font-medium text-center text-gray-500 border-b border-gray-200">
            <li className="mr-2">
              <button 
                onClick={() => setActiveTab('kualifikasi')}
                className={\\\inline-block p-4 rounded-t-lg \\\\\\}>
                Kualifikasi
              </button>
            </li>
            <li className="mr-2">
              <button 
                onClick={() => setActiveTab('eliminasi')}
                className={\\\inline-block p-4 rounded-t-lg \\\\\\}>
                Eliminasi
              </button>
            </li>
            <li className="mr-2">
              <button 
                onClick={() => setActiveTab('aduan')}
                className={\\\inline-block p-4 rounded-t-lg \\\\\\}>
                Aduan ??
              </button>
            </li>
          </ul>\);

    // Replace the content area
    const contentRegex = /<div className="py-4 text-center text-gray-500">[\s\S]*?<\/div>/;
    code = code.replace(contentRegex, \<div className="py-6">
          {activeTab === 'kualifikasi' && (
            <div className="text-center text-gray-500">
              <p>Belum ada skor kualifikasi yang tercatat untuk turnamen ini.</p>
            </div>
          )}
          {activeTab === 'eliminasi' && (
            <div className="text-center text-gray-500">
              <p>Babak eliminasi belum dimulai atau data belum tersedia.</p>
            </div>
          )}
          {activeTab === 'aduan' && (
            <div className="text-center bg-red-50 p-6 rounded-lg border border-red-100">
              <h4 className="font-bold text-red-800 mb-2">Pusat Layanan Aduan</h4>
              <p className="text-sm text-red-700">Jika terdapat ketidaksesuaian skor atau masalah lainnya selama pertandingan, silakan hubungi Panitia atau Wasit yang bertugas di lapangan.</p>
            </div>
          )}
        </div>\);

    fs.writeFileSync('app/dashboard/_components/ParticipantDashboard.tsx', code);
}
