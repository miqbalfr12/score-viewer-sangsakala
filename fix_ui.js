const fs = require('fs');
let code = fs.readFileSync('app/runner/page.tsx', 'utf8');

// 1. Remove the old select div that I injected
const oldSelectStr = `      <div className="absolute top-4 left-4 right-4 z-30 bg-black/80 rounded-xl p-3 border-2 border-blue-500 shadow-2xl flex flex-col items-center">
         <label className="text-blue-300 text-xs font-bold uppercase tracking-wider mb-1">
          Set Rambahan Sebelum Scan:
         </label>
         <select
          value={rambahan}
          onChange={(e) => setRambahan(e.target.value)}
          className="w-full bg-transparent text-white font-bold text-center text-lg focus:outline-none appearance-none cursor-pointer">
          <option value="Rambahan 1" className="text-black">Rambahan 1</option>
          <option value="Rambahan 2" className="text-black">Rambahan 2</option>
          <option value="Rambahan 3" className="text-black">Rambahan 3</option>
          <option value="Rambahan 4" className="text-black">Rambahan 4</option>
          <option value="Rambahan 5" className="text-black">Rambahan 5</option>
          <option value="Rambahan 6" className="text-black">Rambahan 6</option>
          <option value="Elim Rambahan 1" className="text-black">Elim Rambahan 1</option>
          <option value="Elim Rambahan 2" className="text-black">Elim Rambahan 2</option>
          <option value="Elim Rambahan 3" className="text-black">Elim Rambahan 3</option>
          <option value="Shoot Off" className="text-black">Shoot Off</option>
         </select>
      </div>`;
code = code.replace(oldSelectStr, "");

// 2. Put the new one at the top of the flex container (right under the style tag or id="qr-runner")
const targetLocation = `<div
       id="qr-runner"
       className="w-full h-full overflow-hidden bg-black relative"
      />`;

const newSelectStr = `
      <div className="absolute top-4 left-4 right-4 z-30 bg-black/80 rounded-xl p-3 border-2 border-blue-500 shadow-lg flex flex-col items-center">
         <label className="text-blue-300 text-xs font-bold uppercase tracking-wider mb-1">
          Set Rambahan Sebelum Scan:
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
      </div>`;

code = code.replace(targetLocation, targetLocation + '\n' + newSelectStr);

fs.writeFileSync('app/runner/page.tsx', code);
console.log("UI updated!");
