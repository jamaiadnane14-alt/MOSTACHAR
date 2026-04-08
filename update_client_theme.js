const fs = require('fs');

const replaceTheme = (content) => {
  let txt = content;
  // Backgrounds & Borders
  txt = txt.replace(/#F8F6F0/g, "#0f1a30");
  txt = txt.replace(/#F9F7F2/g, "#0f1a30");
  txt = txt.replace(/'#fff'/g, "'rgba(22,34,54,0.70)'");
  txt = txt.replace(/background: '#fff'/g, "background: 'rgba(22,34,54,0.70)', backdropFilter: 'blur(20px)'");
  txt = txt.replace(/#E5E7EB/g, "rgba(201,168,76,0.20)");
  txt = txt.replace(/#D1D5DB/g, "rgba(201,168,76,0.40)"); // Disabled grey
  
  // Texts
  txt = txt.replace(/#1a1a2e/g, "#e8ecf2"); // Main dark text
  txt = txt.replace(/#111827/g, "#e8ecf2"); // Gray-900 text
  txt = txt.replace(/#374151/g, "#e8ecf2"); // Gray-700
  txt = txt.replace(/#4B5563/g, "rgba(255,255,255,0.75)"); // Gray-600
  txt = txt.replace(/#6B7280/g, "rgba(255,255,255,0.55)"); // Gray-500
  txt = txt.replace(/#9CA3AF/g, "rgba(255,255,255,0.45)"); // Gray-400
  
  // Extra elements
  txt = txt.replace(/#F3F4F6/g, "rgba(201,168,76,0.10)"); // Gray-100 backgrounds
  
  // Chat specific replacements
  txt = txt.replace(/rgba\(255,255,255,0\.72\)/g, "rgba(22,34,54,0.70)");
  txt = txt.replace(/rgba\(255,255,255,0\.88\)/g, "rgba(22,34,54,0.88)");
  txt = txt.replace(/rgba\(244,240,234,0\.80\)/g, "rgba(15,26,48,0.80)");
  txt = txt.replace(/#1a1a1a/g, "#e8ecf2");
  txt = txt.replace(/#5a5a5a/g, "rgba(255,255,255,0.55)");
  txt = txt.replace(/#d4ccc0/g, "rgba(201,168,76,0.25)");
  txt = txt.replace(/rgba\(255,255,255,0\.60\)/g, "rgba(22,34,54,0.60)");
  txt = txt.replace(/color: '#1a2744'/g, "color: '#e8ecf2'");
  txt = txt.replace(/color: '#0f1a30'/g, "color: '#0f1a30'"); // Keep if needed, but watch out.
  
  // Inbox specific replacements
  txt = txt.replace(/#FEF3C7/g, "rgba(201,168,76,0.15)"); // amber-100
  txt = txt.replace(/#9A6D00/g, "#C9A84C"); // yellow-700
  txt = txt.replace(/#FDE68A/g, "rgba(201,168,76,0.35)"); // amber-200
  
  txt = txt.replace(/#D1FAE5/g, "rgba(16,185,129,0.15)"); // emerald-100
  txt = txt.replace(/#0F766E/g, "#34d399"); // teal-700
  txt = txt.replace(/#86EFAC/g, "rgba(16,185,129,0.35)"); // green-300
  
  return txt;
};

const applyToFile = (filepath) => {
  let txt = fs.readFileSync(filepath, 'utf8');
  txt = replaceTheme(txt);
  fs.writeFileSync(filepath, txt);
  console.log('Processed', filepath);
};

const files = [
  'app/client/chat/page.tsx',
  'app/client/history/page.tsx',
  'app/client/inbox/page.tsx',
  'app/client/login/page.tsx',
  'app/client/register/page.tsx'
];

files.forEach(applyToFile);
