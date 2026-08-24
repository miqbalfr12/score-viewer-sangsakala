const fs = require('fs');
let code = fs.readFileSync('app/page.tsx', 'utf8');

// 1. Remove Champion from roundNamesAll
code = code.replace(
\    const roundNamesAll = [
     "Babak 1/32",
     "Babak 1/16",
     "Babak 1/8",
     "Quarter Final",
     "Semi Final",
     "Final",
     "Champion"
    ];\,
\    const roundNamesAll = [
     "Babak 1/32",
     "Babak 1/16",
     "Babak 1/8",
     "Quarter Final",
     "Semi Final",
     "Final"
    ];\
);

// 2. Replace the old match extraction logic
const oldExtraction = \    const elimRounds = Math.log2(baganSize);
    roundCols.forEach((rCol, roundIndex) => {
     const roundNum = roundIndex;
     const stepR = Math.pow(2, roundNum) * 4;
     const startR = 5 + Math.pow(2, roundNum) * 2 - 2;
     const matchCount = baganSize / Math.pow(2, roundNum);
     const matches: BracketMatch[] = [];
     if (rCol.title === "Final") {
      const p1RowIdx = startR - 1;
      const p2RowIdx = p1RowIdx + stepR;
      const p1 = extractParticipant(p1RowIdx, rCol.labelCol, rCol.nameCol);
      const p2 = extractParticipant(p2RowIdx, rCol.labelCol, rCol.nameCol);
      matches.push(makeMatch(p1, p2, \Final-0\));
      rounds.push({title: "Final", matches});
     } else {
      for (let match = 0; match < matchCount; match += 2) {
       const row1Idx = startR + match * stepR - 1;
       const row2Idx = startR + (match + 1) * stepR - 1;
       const p1 = extractParticipant(row1Idx, rCol.labelCol, rCol.nameCol);
       const p2 = extractParticipant(row2Idx, rCol.labelCol, rCol.nameCol);
       matches.push(
        makeMatch(p1, p2, \\-\\),
       );
      }
      rounds.push({title: rCol.title, matches});
     }
    });

    if (elimRounds >= 2 && roundCols.length >= 2) {
     const finalCol = roundCols[roundCols.length - 1];
     const bronzeStartRow = 5 + baganSize * 4 + 4;
     const j3ARowIdx = bronzeStartRow - 1;
     const j3BRowIdx = bronzeStartRow + 4 - 1;
     const j3p1 = extractParticipant(
      j3ARowIdx,
      finalCol.labelCol,
      finalCol.nameCol,
     );
     const j3p2 = extractParticipant(
      j3BRowIdx,
      finalCol.labelCol,
      finalCol.nameCol,
     );
     if (j3p1 || j3p2) juara3Match = makeMatch(j3p1, j3p2, "juara3");
    }\;

const newExtraction = \    const elimRounds = Math.log2(baganSize);
    let j3p1: BracketParticipant | null = null;
    let j3p2: BracketParticipant | null = null;

    roundCols.forEach((rCol) => {
      const matches: BracketMatch[] = [];
      let currentP1: BracketParticipant | null = null;

      for (let rIdx = startRowIdx; rIdx < allRows.length; rIdx += 2) {
        const labelCell = allRows[rIdx][rCol.labelCol] ? allRows[rIdx][rCol.labelCol].toString().trim() : "";
        
        // Skip header/empty labels
        if (!labelCell || labelCell.includes("PEREBUTAN") || labelCell.includes("JUARA") || labelCell.includes("Champion")) {
          // If empty, but next row is part of the same participant (because rIdx is skipping 2), wait we just check row 1.
          continue;
        }

        const p = extractParticipant(rIdx, rCol.labelCol, rCol.nameCol);
        
        if (labelCell.startsWith("J3-")) {
          // It's the Juara 3 match!
          if (!j3p1) j3p1 = p;
          else j3p2 = p;
        } else {
          // Regular Match
          if (!currentP1) {
            currentP1 = p;
          } else {
            matches.push(makeMatch(currentP1, p, \\-\\));
            currentP1 = null;
          }
        }
      }
      
      if (matches.length > 0 || rCol.title === "Final") {
        rounds.push({title: rCol.title, matches});
      }
    });

    if (j3p1 || j3p2) {
      juara3Match = makeMatch(j3p1, j3p2, "juara3");
    }\;

if (code.includes('if (rCol.title === "Final") {')) {
  code = code.replace(oldExtraction, newExtraction);
  fs.writeFileSync('app/page.tsx', code);
  console.log('Successfully patched Aduan logic!');
} else {
  console.log('Could not find old extraction block');
}
