const fs = require('fs');

const fixChat = () => {
  let txt = fs.readFileSync('app/client/chat/page.tsx', 'utf8');
  // NavBtn color
  txt = txt.replace(/color: 'rgba\(255,255,255,0\.65\)'/g, "color: '#fff'");
  
  // AL MOUSTACHAAR Logo color to white
  txt = txt.replace(/color: '#c9a84c',\s*letterSpacing: '2px'/g, "color: '#fff',\n                letterSpacing: '2px'");
  txt = txt.replace(/color: '#e4cf8e',\s*letterSpacing: isMobile \? '2px' : '4px'/g, "color: '#fff', letterSpacing: isMobile ? '2px' : '4px'");
  
  fs.writeFileSync('app/client/chat/page.tsx', txt);
}

const fixHistoryInbox = (filepath) => {
  let txt = fs.readFileSync(filepath, 'utf8');
  
  // The logo text 
  txt = txt.replace(/color: '#e8ecf2', direction: 'rtl'/g, "color: '#fff', direction: 'rtl'");
  
  // The secondary buttons in header which have rgba(255,255,255,0.55) -> #fff
  txt = txt.replace(/color: 'rgba\(255,255,255,0\.55\)'/g, "color: '#fff'");
  
  fs.writeFileSync(filepath, txt);
}

fixChat();
fixHistoryInbox('app/client/history/page.tsx');
fixHistoryInbox('app/client/inbox/page.tsx');

console.log('Fixed header colors');
