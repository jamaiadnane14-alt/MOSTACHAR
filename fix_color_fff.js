const fs = require('fs');
const files = [
  'app/client/chat/page.tsx',
  'app/client/history/page.tsx',
  'app/client/inbox/page.tsx',
  'app/client/login/page.tsx',
  'app/client/register/page.tsx'
];

files.forEach(file => {
  let txt = fs.readFileSync(file, 'utf8');
  txt = txt.replace(/color: 'rgba\(22,34,54,0\.70\)'/g, "color: '#fff'");
  fs.writeFileSync(file, txt);
  console.log('Fixed color in', file);
});
