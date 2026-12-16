// Renders every *.mmd in this folder to png/<name>.png with mermaid in headless Chromium.
const fs = require('fs');
const path = require('path');
const { chromium } = require(process.argv[2]); // path to playwright-core

(async () => {
  const dir = __dirname;
  const only = process.argv[3];
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: 4000, height: 3000 } });
  await page.setContent('<html><body style="margin:0;background:#fff"><div id="out"></div></body></html>');
  await page.addScriptTag({ path: path.join(dir, 'node_modules/mermaid/dist/mermaid.min.js') });
  await page.evaluate(() =>
    mermaid.initialize({
      startOnLoad: false,
      theme: 'base',
      themeVariables: {
        fontFamily: 'Arial', fontSize: '15px', primaryColor: '#e6f4ee', primaryBorderColor: '#087f5b',
        primaryTextColor: '#17211d', lineColor: '#4a5a53', secondaryColor: '#f7f9f8', tertiaryColor: '#ffffff',
      },
      flowchart: { htmlLabels: true, curve: 'basis', useMaxWidth: false },
      sequence: { useMaxWidth: false },
      gantt: { useMaxWidth: false, barHeight: 26, fontSize: 17, sectionFontSize: 17, leftPadding: 120, useWidth: 1350 },
      er: { useMaxWidth: false, nodeSpacing: 40, rankSpacing: 60 }, class: { useMaxWidth: false },
    }));
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.mmd'))) {
    if (only && !f.startsWith(only)) continue;
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    try {
      await page.evaluate(async (src) => {
        const { svg } = await mermaid.render('d' + Math.random().toString(36).slice(2), src);
        document.getElementById('out').innerHTML = svg;
        const s = document.querySelector('#out svg');
        s.style.maxWidth = 'none';
        const vb = s.viewBox && s.viewBox.baseVal;
        if (vb && vb.width) { s.setAttribute('width', vb.width); s.setAttribute('height', vb.height); s.style.width = vb.width + 'px'; s.style.height = vb.height + 'px'; }
      }, src);
      const el = await page.$('#out svg');
      await el.screenshot({ path: path.join(dir, 'png', f.replace('.mmd', '.png')) });
      console.log('ok', f);
    } catch (e) {
      console.log('FAIL', f, String(e).slice(0, 300));
    }
  }
  await browser.close();
})();
