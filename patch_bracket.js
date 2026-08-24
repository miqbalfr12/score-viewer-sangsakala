const fs = require('fs');
let code = fs.readFileSync('app/components/TournamentBracket.tsx', 'utf8');

if (!code.includes('import { motion, AnimatePresence } from "framer-motion"')) {
  code = code.replace(
    'import React, { useState } from "react";',
    'import React, { useState } from "react";\nimport { motion, AnimatePresence } from "framer-motion";'
  );
}

code = code.replace(
  '{selected && <MatchModal match={selected} onClose={() => setSelected(null)} />}',
  '<AnimatePresence>\n        {selected && <MatchModal match={selected} onClose={() => setSelected(null)} />}\n      </AnimatePresence>'
);

code = code.replace(
  '    <div\n      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"',
  '    <motion.div\n      initial={{ opacity: 0 }}\n      animate={{ opacity: 1 }}\n      exit={{ opacity: 0 }}\n      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"'
);
code = code.replace(
  '    >\n      <div\n        className="bg-white rounded-xl shadow-2xl w-full max-w-4xl overflow-hidden"',
  '    >\n      <motion.div\n        initial={{ scale: 0.95, opacity: 0, y: 20 }}\n        animate={{ scale: 1, opacity: 1, y: 0 }}\n        exit={{ scale: 0.95, opacity: 0, y: 20 }}\n        transition={{ type: "spring", bounce: 0, duration: 0.3 }}\n        className="bg-white rounded-xl shadow-2xl w-full max-w-4xl overflow-hidden"'
);

// Close the tags
code = code.replace(
  '        </div>\n      </div>\n    </div>\n  );\n}',
  '        </div>\n      </motion.div>\n    </motion.div>\n  );\n}'
);

fs.writeFileSync('app/components/TournamentBracket.tsx', code);
console.log('Modified TournamentBracket.tsx');
