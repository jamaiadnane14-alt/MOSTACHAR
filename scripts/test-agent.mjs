const baseUrl = process.env.BASE_URL || 'http://localhost:3000';

const payload = {
  message: 'Je veux un rendez-vous demain',
  user_id: process.env.TEST_USER_ID || '00000000-0000-0000-0000-000000000000',
  channel: 'whatsapp',
};

const res = await fetch(`${baseUrl}/api/agent`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(payload),
});

const data = await res.json();
console.log(data);

