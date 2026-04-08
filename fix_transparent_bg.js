const fs = require('fs');
const files = [
  'app/client/history/page.tsx',
  'app/client/inbox/page.tsx',
  'app/client/login/page.tsx',
  'app/client/register/page.tsx'
];

files.forEach(filepath => {
  let txt = fs.readFileSync(filepath, 'utf8');
  txt = txt.replace(/background: '#0f1a30'/g, "background: 'transparent'");
  fs.writeFileSync(filepath, txt);
  console.log('Fixed background in', filepath);
});
