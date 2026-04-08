const fs = require('fs');
const file = 'app/admin/users/[id]/page.tsx';
let txt = fs.readFileSync(file, 'utf8');

// Replace imports to add framer-motion
txt = txt.replace(
  "import type { Conversation } from '@/lib/types';",
  "import type { Conversation } from '@/lib/types';\nimport { motion } from 'framer-motion';\nimport { fadeUp, staggerContainer } from '@/lib/animations';\nimport { AnimatedTitle } from '@/components/ui/AnimatedTitle';"
);

// Replace standard colors
txt = txt.replace(/rgba\(255,255,255,0\.80\)/g, "rgba(22,34,54,0.70)");
txt = txt.replace(/rgba\(255,255,255,0\.96\)/g, "rgba(22,34,54,0.96)");
txt = txt.replace(/#0D1B3E/g, "#e8ecf2");
txt = txt.replace(/rgba\(13,27,62,/g, "rgba(255,255,255,");

// Also replace specific light backgrounds to dark backgrounds inside textareas / divs
txt = txt.replace(/background: 'rgba\(255,255,255,0\.72\)'/g, "background: 'rgba(22,34,54,0.60)'");
txt = txt.replace(/background: 'rgba\(255,255,255,0\.75\)'/g, "background: 'rgba(22,34,54,0.60)'");

// Add motion tags to the main containers. Let's do it with replace carefully.
// Container 1 (Profile)
txt = txt.replace(
  /<div style={{\n\s*background: 'rgba\(22,34,54,0\.70\)', border: '1px solid rgba\(201,168,76,0\.10\)',\n\s*borderRadius: '16px', backdropFilter: 'blur\(20px\)', padding: '28px 24px',\n\s*}}>/g,
  "<motion.div variants={fadeUp} initial=\"hidden\" animate=\"visible\" style={{\n            background: 'rgba(22,34,54,0.70)', border: '1px solid rgba(201,168,76,0.15)',\n            borderRadius: '16px', backdropFilter: 'blur(20px)', padding: '28px 24px',\n          }}>"
);

// Container 2 (Conversations list)
txt = txt.replace(
  /<div style={{\n\s*background: 'rgba\(22,34,54,0\.70\)', border: '1px solid rgba\(201,168,76,0\.10\)',\n\s*borderRadius: '16px', backdropFilter: 'blur\(20px\)', overflow: 'hidden',\n\s*}}>/g,
  "<motion.div variants={fadeUp} initial=\"hidden\" animate=\"visible\" style={{\n            background: 'rgba(22,34,54,0.70)', border: '1px solid rgba(201,168,76,0.15)',\n            borderRadius: '16px', backdropFilter: 'blur(20px)', overflow: 'hidden',\n          }}>"
);

// Containers inside grid
txt = txt.replace(
  /<div\n\s*style={{\n\s*background: 'rgba\(22,34,54,0\.70\)',\n\s*border: '1px solid rgba\(201,168,76,0\.10\)',\n\s*borderRadius: '16px',\n\s*backdropFilter: 'blur\(20px\)',\n\s*overflow: 'hidden',\n\s*}}\n\s*>/g,
  "<motion.div\n            variants={fadeUp} initial=\"hidden\" whileInView=\"visible\" viewport={{ once: true }}\n            style={{\n              background: 'rgba(22,34,54,0.70)',\n              border: '1px solid rgba(201,168,76,0.15)',\n              borderRadius: '16px',\n              backdropFilter: 'blur(20px)',\n              overflow: 'hidden',\n            }}\n          >"
);

// Ensure closing tags are updated. This can be tricky so let's just leave closing tags as </div> since framer motion <motion.div> needs </motion.div>.
// Actually since we replaced <div with <motion.div, we have to replace </div> with </motion.div> for these blocks. 
// It's safer to just let me do it via multi_replace in a second step or refine here.

fs.writeFileSync(file, txt);
console.log('UI theme rewritten in', file);
