const http = require('http');
const fs = require('fs');

const mimeTypes = {
  html: 'text/html',
  js: 'text/javascript',
  css: 'text/css',
  jpg: 'image/jpg',
  mp3: 'audio/mpeg',
  png: 'image/png',
  ico: 'image/vnd.microsoft.icon',
  json: 'application/json',
};

http
  .createServer(function (req, res) {
    const parsedUrl = new URL(
      req.url,
      `http://${req.headers.host || 'localhost'}`
    );

    if (parsedUrl.pathname === '/') {
      const index = fs.readFileSync('./public/index.html');
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.write(index);
      res.end();
    } else {
      try {
        const page = fs.readFileSync(`./public${parsedUrl.pathname}`);
        const splitedUrl = parsedUrl.pathname.split('.');
        const fileExtention = splitedUrl[splitedUrl.length - 1];
        res.writeHead(200, {
          'Content-Type': mimeTypes[fileExtention] || 'application/octet-stream',
        });
        res.write(page);
        res.end();
      } catch {
        console.log('error');
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.write('Error');
        res.end();
      }
    }
  })
  .listen(8587);
