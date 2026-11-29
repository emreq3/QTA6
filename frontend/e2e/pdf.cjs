// Print an HTML document through a local HTTP server (also works where file:// navigation is disabled).
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
(async () => {
  const [input, output] = process.argv.slice(2);
  if (!input || !output) throw new Error('Usage: node e2e/pdf.cjs input.html output.pdf');
  const root = path.dirname(path.resolve(input));
  const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
  const server = http.createServer((req,res)=>{
    const file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url,'http://localhost').pathname));
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {res.writeHead(404);res.end();return;}
    res.writeHead(200,{'Content-Type':types[path.extname(file)] || 'application/octet-stream'});fs.createReadStream(file).pipe(res);
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  try {
    browser=await chromium.launch();const page=await browser.newPage();
    await page.goto(`http://127.0.0.1:${server.address().port}/${encodeURIComponent(path.basename(input))}`);
    await page.evaluate(()=>document.fonts.ready);
    await page.pdf({path:output,format:'A4',printBackground:true,preferCSSPageSize:true});
  } finally {if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
})();
