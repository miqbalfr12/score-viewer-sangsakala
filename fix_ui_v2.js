const fs = require('fs');
let code = fs.readFileSync('app/runner/page.tsx', 'utf8');

const newSelectStr = `
      <div className="absolute top-4 left-4 right-4 z-30 bg-black/80 rounded-xl p-3 border-2 border-blue-500 shadow-lg flex flex-col items-center">
         <label className="text-blue-300 text-xs font-bold uppercase tracking-wider mb-1">
          SET RAMBAHAN SEBELUM SCAN:
         </label>
         <select
          value={rambahan}
          onChange={(e) => setRambahan(e.target.value)}
          className="w-full bg-transparent text-white font-bold text-center text-xl focus:outline-none appearance-none cursor-pointer">
          <option value="Rambahan 1" className="text-black">Rambahan 1</option>
          <option value="Rambahan 2" className="text-black">Rambahan 2</option>
          <option value="Rambahan 3" className="text-black">Rambahan 3</option>
          <option value="Rambahan 4" className="text-black">Rambahan 4</option>
          <option value="Rambahan 5" className="text-black">Rambahan 5</option>
          <option value="Rambahan 6" className="text-black">Rambahan 6</option>
          <option value="Shoot Off" className="text-black">Shoot Off</option>
         </select>
         <div className="absolute right-4 top-1/2 transform -translate-y-1/2 pointer-events-none">
           ?
         </div>
      </div>
`;

// Insert after the qr-runner div
const target = 'id="qr-runner"';
const targetIndex = code.indexOf(target);
const endOfDiv = code.indexOf('/>', targetIndex) + 2;

code = code.substring(0, endOfDiv) + newSelectStr + code.substring(endOfDiv);

fs.writeFileSync('app/runner/page.tsx', code);
console.log("UI added successfully!");
