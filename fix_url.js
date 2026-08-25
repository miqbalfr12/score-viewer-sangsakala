const fs = require('fs');

let apiCode = fs.readFileSync('app/api/get-score-queue/route.ts', 'utf8');
apiCode = apiCode.replace(
  `// Convert Google Drive view URL to embeddable UC URL
    if (item["URL Foto"] && item["URL Foto"].includes("file/d/")) {
      const match = item["URL Foto"].match(/file\\/d\\/([a-zA-Z0-9_-]+)\\//);
      if (match && match[1]) {
        item["URL Foto"] = \`https://drive.google.com/file/d/\${match[1]}/preview\`;
      }
    }`,
  `// Convert Google Drive view URL to embeddable preview URL
    if (item["URL Foto"]) {
      let fileId = "";
      if (item["URL Foto"].includes("file/d/")) {
        const match = item["URL Foto"].match(/file\\/d\\/([a-zA-Z0-9_-]+)/);
        if (match && match[1]) fileId = match[1];
      } else if (item["URL Foto"].includes("id=")) {
        const match = item["URL Foto"].match(/id=([a-zA-Z0-9_-]+)/);
        if (match && match[1]) fileId = match[1];
      }
      
      if (fileId) {
        item["URL Foto"] = \`https://drive.google.com/file/d/\${fileId}/preview\`;
      }
    }`
);
fs.writeFileSync('app/api/get-score-queue/route.ts', apiCode);
console.log("Updated API to parse all GDrive URL formats!");
