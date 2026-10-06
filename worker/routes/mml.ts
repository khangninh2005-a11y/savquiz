import { Hono } from 'hono';

export const mmlRouter = new Hono();

function renderMmlToSvgString(input: string): { svg: string; width: number; height: number; baseline: number } {
  const clean = (input || '').replace(/\r/g, '').replace(/\n/g, '').trim();
  // Extract text/symbol tokens from MathML for a clean visual representation
  const text = clean.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() || 'f(x)';
  const width = Math.max(50, Math.min(600, text.length * 10 + 24));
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
