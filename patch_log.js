const fs = require('fs');
let code = fs.readFileSync('app/runner/page.tsx', 'utf8');

const targetString = `const decodedString = atob(encodedText);`;
const replacementString = `const decodedString = atob(encodedText);\n     console.log("Decoded QR (Raw):", decodedString);`;

code = code.replace(targetString, replacementString);

const targetJSON = `const jsonData = JSON.parse(dataString);`;
const replacementJSON = `const jsonData = JSON.parse(dataString);\n          console.log("Parsed JSON:", jsonData);`;

code = code.replace(targetJSON, replacementJSON);

fs.writeFileSync('app/runner/page.tsx', code);
console.log("Added console.log for QR debugging.");
