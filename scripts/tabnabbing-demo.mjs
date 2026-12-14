import { createServer } from 'node:http';

const port = Number(process.argv[2] ?? 8876);
const page = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>PhishGuard tab change test</title>
<h1>PhishGuard tab change test</h1>
<button id="start">Start 8-second test</button>
<script>
  document.getElementById('start').addEventListener('click', () => {
    setTimeout(() => location.assign('http://127.0.0.1:${port}/'), 8000);
  }, { once: true });
</script>
</html>`;

createServer((_request, response) => {
  response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  response.end(page);
}).listen(port, '127.0.0.1', () => {
  console.log(`Open http://localhost:${port}/ in the Chrome profile running PhishGuard.`);
});
