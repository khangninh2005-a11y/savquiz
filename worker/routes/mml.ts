import { Hono } from 'hono';

export const mmlRouter = new Hono();

function renderMmlToSvgString(input: string): { svg: string; width: number; height: number; baseline: number } {
  let clean = (input || '').replace(/\r/g, '').replace(/\n/g, '').trim();
  clean = clean
    .replace(/«/g, '<')
    .replace(/»/g, '>')
    .replace(/&laquo;/g, '<')
    .replace(/&raquo;/g, '>')
    .replace(/¨/g, '"')
    .replace(/&quot;/g, '"')
    .replace(/§/g, "'");

  // Check if it contains a fraction: <mfrac>(...)</mfrac>
  const fracMatch = clean.match(/<mfrac[^>]*>([\s\S]*?)<\/mfrac>/i);
  if (fracMatch) {
    const fracContent = fracMatch[1];
    const parts = fracContent.match(/<m[a-z]+[^>]*>[\s\S]*?<\/m[a-z]+>/gi) || [];
    let numText = '';
    let denText = '';
    if (parts.length >= 2) {
      numText = parts[0].replace(/<[^>]+>/g, '').trim();
      denText = parts.slice(1).join('').replace(/<[^>]+>/g, '').trim();
    } else {
      const allText = fracContent.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().split(' ');
      numText = allText[0] || '1';
      denText = allText.slice(1).join(' ') || '2';
    }

    const afterFrac = clean.substring(clean.indexOf('</mfrac>') + 8).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

    const charW = 10;
    const numW = Math.max(16, numText.length * charW);
    const denW = Math.max(16, denText.length * charW);
    const fracBarW = Math.max(numW, denW) + 12;
    const restW = afterFrac ? afterFrac.length * charW + 20 : 0;
    const totalW = fracBarW + restW + 16;
    const totalH = 42;
    const baseline = 26;
    const fracCenterX = 8 + fracBarW / 2;

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:wrs="http://www.wiris.com/xml/cvs-extension" width="${totalW}" height="${totalH}" wrs:baseline="${baseline}" viewBox="0 0 ${totalW} ${totalH}">
  <text x="${fracCenterX}" y="14" font-family="Cambria Math, KaTeX_Main, serif" font-size="14" fill="#1e293b" text-anchor="middle">${numText}</text>
  <line x1="8" y1="20" x2="${8 + fracBarW}" y2="20" stroke="#1e293b" stroke-width="1.5"/>
  <text x="${fracCenterX}" y="34" font-family="Cambria Math, KaTeX_Main, serif" font-size="14" fill="#1e293b" text-anchor="middle">${denText}</text>
  ${afterFrac ? `<text x="${8 + fracBarW + 10}" y="${baseline}" font-family="Cambria Math, KaTeX_Main, serif" font-size="16" fill="#1e293b">${afterFrac}</text>` : ''}
</svg>`;
    return { svg, width: totalW, height: totalH, baseline };
  }

  // Fallback for general expressions
  const text = clean.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() || 'f(x)';
  const width = Math.max(48, text.length * 10 + 24);
  const height = 32;
  const baseline = 22;

  const escText = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:wrs="http://www.wiris.com/xml/cvs-extension" width="${width}" height="${height}" wrs:baseline="${baseline}" viewBox="0 0 ${width} ${height}">
  <text x="${Math.round(width / 2)}" y="${baseline}" font-family="Cambria Math, KaTeX_Main, serif" font-size="15" fill="#1e293b" text-anchor="middle">${escText}</text>
</svg>`;

  return { svg, width, height, baseline };
}

const handleShowImage = async (c: any) => {
  let mml = '';
  if (c.req.method === 'POST') {
    try {
      const contentType = c.req.header('content-type') || '';
      if (contentType.includes('application/json')) {
        const body = await c.req.json();
        mml = body.mml || '';
      } else {
        const body = await c.req.parseBody();
        mml = (body.mml as string) || '';
      }
    } catch {
      // fallback
    }
  } else {
    mml = c.req.query('mml') || '';
  }

  // If no mml provided (e.g. GET request from createShowImageSrc), return status warning as Wiris expects
  if (!mml) {
    return c.json({ status: 'warning' });
  }

  const { svg, width, height, baseline } = renderMmlToSvgString(mml);
  return c.json({
    status: 'ok',
    result: {
      width,
      height,
      baseline,
      content: svg,
      format: 'svg',
      role: 'math',
    },
  });
};

// Root /mml2svg endpoints
mmlRouter.get('/', async (c) => {
  const mml = c.req.query('mml');
  if (mml) {
    const { svg } = renderMmlToSvgString(mml);
    return c.body(svg, 200, { 'Content-Type': 'image/svg+xml;charset=utf-8' });
  }
  return c.json({ status: 'mml2svg ready' });
});

mmlRouter.post('/', async (c) => {
  let mml = '';
  try {
    const contentType = c.req.header('content-type') || '';
    if (contentType.includes('application/json')) {
      const body = await c.req.json();
      mml = body.mml || '';
    } else {
      const body = await c.req.parseBody();
      mml = (body.mml as string) || '';
    }
  } catch {}
  const { svg } = renderMmlToSvgString(mml);
  return c.body(svg, 200, { 'Content-Type': 'image/svg+xml;charset=utf-8' });
});

// Showimage endpoints (support GET, POST, and double slash)
mmlRouter.get('/showimage', handleShowImage);
mmlRouter.post('/showimage', handleShowImage);
mmlRouter.get('//showimage', handleShowImage);
mmlRouter.post('//showimage', handleShowImage);

// Createimage fallback
mmlRouter.all('/createimage', async (c) => {
  let mml = c.req.query('mml') || '';
  if (!mml && c.req.method === 'POST') {
    try {
      const body = await c.req.parseBody();
      mml = (body.mml as string) || '';
    } catch {}
  }
  const { svg } = renderMmlToSvgString(mml);
  return c.body(svg, 200, { 'Content-Type': 'image/svg+xml;charset=utf-8' });
});

mmlRouter.post('/mathml2content', async (c) => {
  try {
    const body = await c.req.parseBody();
    return c.text((body.input as string) || '', 200, { 'Content-Type': 'application/xml;charset=UTF-8' });
  } catch {
    return c.text('', 200, { 'Content-Type': 'application/xml;charset=UTF-8' });
  }
});

mmlRouter.post('/mathml2internal', async (c) => {
  try {
    const body = await c.req.parseBody();
    return c.text((body.mml as string) || '<math/>', 200, { 'Content-Type': 'application/xml;charset=UTF-8' });
  } catch {
    return c.text('<math/>', 200, { 'Content-Type': 'application/xml;charset=UTF-8' });
  }
});

mmlRouter.post('/tick', async (c) => {
  return c.text('');
});

mmlRouter.all('/latex2mathml', async (c) => {
  return c.text('<math/>', 200, { 'Content-Type': 'application/xml;charset=UTF-8' });
});

mmlRouter.all('/service', async (c) => {
  return c.json({ status: 'ok', result: { text: '' } });
});
