const fs = require('fs');
const file = '../lawyer-agent-landingpage/src/app/layout.tsx';
let txt = fs.readFileSync(file, 'utf8');

if (!txt.includes('icons:')) {
  txt = txt.replace(
    '  description: "احصل على استشارات قانونية دقيقة، صياغة مستندات احترافية، وتحليل شامل لوضعك القانوني.",',
    '  description: "احصل على استشارات قانونية دقيقة، صياغة مستندات احترافية، وتحليل شامل لوضعك القانوني.",\n  icons: {\n    icon: [\n      { url: \'/images/favicon.svg\', type: \'image/svg+xml\' },\n      { url: \'/images/favicon.png\', type: \'image/png\', sizes: \'512x512\' },\n    ],\n    shortcut: \'/images/favicon.svg\',\n    apple: \'/images/favicon.png\',\n  },'
  );
  fs.writeFileSync(file, txt);
  console.log('Updated landing page layout with favicon');
} else {
  console.log('Landing page layout already has icons.');
}
