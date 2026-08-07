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

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'OPTIONS, POST, GET',
  'Access-Control-Allow-Headers': 'Content-Type, Accept',
};

function getRandomInt(max) {
  return Math.floor(Math.random() * Math.floor(max));
}

http
  .createServer(function (req, res) {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, corsHeaders);
      res.end();
      return;
    }
    const parsedUrl = new URL(
      req.url,
      `http://${req.headers.host || 'localhost'}`
    );

    if (parsedUrl.pathname === '/') {
      const index = fs.readFileSync('./public/index.html');
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.write(index);
      res.end();
    } else if (parsedUrl.pathname === '/upload/game' && req.method === 'POST') {
      const chunks = [];
      req.on('data', (chunk) => {
        chunks.push(chunk);
      });
      req.on('end', () => {
        const body = Buffer.concat(chunks).toString('utf8');
        const pseudoSimpleHash =
          new Date().getTime() * Math.ceil(getRandomInt(10));
        fs.writeFile(
          `./saved_games/${pseudoSimpleHash}.json`,
          body,
          'utf8',
          () => {
            res.writeHead(200, {
              ...corsHeaders,
              'Content-Type': 'application/json',
            });
            res.end(JSON.stringify({ done: true, hash: pseudoSimpleHash }));
          }
        );
      });
    } else if (parsedUrl.pathname === '/fetch/game') {
      const hash = parsedUrl.searchParams.get('hash');
      const json = fs.readFileSync(`./saved_games/${hash}.json`);
      res.writeHead(200, {
        ...corsHeaders,
        'Content-Type': 'application/json',
      });
      res.end(json);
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
