const fs = require('fs');

const files = [
  'app/client/chat/page.tsx',
  'app/client/history/page.tsx',
  'app/client/inbox/page.tsx',
  'app/client/login/page.tsx',
  'app/client/register/page.tsx'
];

files.forEach(filepath => {
  let txt = fs.readFileSync(filepath, 'utf8');
  txt = txt.replace(/rgba\(255,255,255,0\.80\)/g, "rgba(22,34,54,0.70)");
  txt = txt.replace(/background: '#fff'/g, "background: 'rgba(22,34,54,0.70)'");
  // ensure we handled all occurrences of background: '#fff' - maybe there are others
  fs.writeFileSync(filepath, txt);
});
console.log('all sorted');
