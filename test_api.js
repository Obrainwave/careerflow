const http = require('http');

const data = JSON.stringify({
  auto_save: true,
  full_name: "", // Invalid, should trigger 422
  email: "test@example.com"
});

const req = http.request({
  hostname: 'localhost',
  port: 8300,
  path: '/api/resume',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  }
}, (res) => {
  let body = '';
  res.on('data', (chunk) => body += chunk);
  res.on('end', () => {
    console.log(`STATUS: ${res.statusCode}`);
    console.log(`BODY: ${body}`);
  });
});

req.on('error', (e) => console.error(e));
req.write(data);
req.end();
