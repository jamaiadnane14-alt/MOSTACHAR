const fs = require('fs');

const animateLoginRegister = (file) => {
  let txt = fs.readFileSync(file, 'utf8');
  if (txt.includes('framer-motion')) return;
  txt = txt.replace(
    "import Link from 'next/link';",
    "import Link from 'next/link';\nimport { motion } from 'framer-motion';\nimport { fadeUp } from '@/lib/animations';"
  );
  txt = txt.replace(
    /<div style={{\n\s*width: '100%', maxWidth: /g,
    "<motion.div variants={fadeUp} initial=\"hidden\" animate=\"visible\" style={{\n        width: '100%', maxWidth: "
  );
  // Replaces the corresponding closing tag for width: '100%' div, which is the second to last </div>
  let parts = txt.split('</div>\n    </div>');
  if (parts.length === 2) {
    txt = parts[0] + '</motion.div>\n    </div>' + parts[1];
  }
  fs.writeFileSync(file, txt);
  console.log('Added framer-motion to', file);
};

animateLoginRegister('app/client/login/page.tsx');
animateLoginRegister('app/client/register/page.tsx');

// Also for history and inbox
const animateHistoryInbox = (file) => {
  let txt = fs.readFileSync(file, 'utf8');
  if (txt.includes('framer-motion')) return;
  txt = txt.replace(
    "import { useRouter } from 'next/navigation';",
    "import { useRouter } from 'next/navigation';\nimport { motion } from 'framer-motion';\nimport { fadeUp, staggerContainer } from '@/lib/animations';"
  );
  txt = txt.replace(
    /<div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>/g,
    "<motion.div variants={staggerContainer} initial=\"hidden\" animate=\"visible\" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>"
  );
  txt = txt.replace(
    /         {items\.map\(item => {/g,
    "         {items.map(item => {\n            const status = statusStyle(item.status);\n            return (\n              <motion.div variants={fadeUp} key={item.id}"
  );
  txt = txt.replace(
    /          {conversations\.map\(\(conv: Conversation\) => \(/g,
    "          {conversations.map((conv: Conversation) => (\n            <motion.div variants={fadeUp} key={conv.id}"
  );
  fs.writeFileSync(file, txt);
  console.log('Added framer-motion to', file);
};

animateHistoryInbox('app/client/history/page.tsx');
animateHistoryInbox('app/client/inbox/page.tsx');
