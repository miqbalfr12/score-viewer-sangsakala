const fs = require('fs');
let code = fs.readFileSync('app/validasi-pembayaran/page.tsx', 'utf8');

const regex = /const handleValidate = async \(e: React\.FormEvent\) => \{/;
code = code.replace(regex, "const handleValidate = async (e: React.FormEvent, isResend: boolean = false) => {\n");

code = code.replace(/body: JSON\.stringify\(\{ orderId \}\),/, "body: JSON.stringify({ orderId, isResend }),");
code = code.replace(/e\.preventDefault\(\);/, "e.preventDefault();\n    setIsResending(isResend);");
code = code.replace(/const \[isLoading, setIsLoading\] = useState\(false\);/, "const [isLoading, setIsLoading] = useState(false);\n  const [isResending, setIsResending] = useState(false);");
code = code.replace(/\{isLoading \? 'Memproses\.\.\.' : 'Setujui Pembayaran & Kirim Tiket'\}/, "{isLoading && !isResending ? 'Memproses...' : 'Setujui Pembayaran & Kirim Tiket'}");

code = code.replace(/<form className="space-y-6" onSubmit=\{handleValidate\}>/, '<form className="space-y-6" onSubmit={(e) => handleValidate(e, false)}>');

const resendBtn = 
            <div>
              <button
                type="button"
                onClick={(e) => handleValidate(e as any, true)}
                disabled={isLoading || !orderId}
                className="w-full flex justify-center py-2 px-4 border border-blue-600 rounded-md shadow-sm text-sm font-medium text-blue-600 bg-white hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:border-blue-300 disabled:text-blue-300 disabled:cursor-not-allowed transition-colors"
              >
                {isLoading && isResending ? 'Meresend...' : 'Kirim Ulang E-Ticket'}
              </button>
            </div>
;
code = code.replace(/<\/form>/, resendBtn + '\n          </form>');

fs.writeFileSync('app/validasi-pembayaran/page.tsx', code);
