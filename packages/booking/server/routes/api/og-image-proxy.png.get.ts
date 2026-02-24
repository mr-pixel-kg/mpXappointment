import sharp from 'sharp';

const ALLOWED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp', '.gif'];

export default defineEventHandler(async (event) => {
  const encoded = getQuery(event).u as string | undefined;

  if (!encoded) {
    throw createError({ statusCode: 400, message: 'Missing u parameter' });
  }

  const url = Buffer.from(encoded, 'base64').toString('utf-8');
  const pathname = new URL(url, 'http://localhost').pathname.toLowerCase();

  if (!ALLOWED_EXTENSIONS.some((ext) => pathname.endsWith(ext))) {
    throw createError({ statusCode: 403, message: 'Not an image URL' });
  }

  const { apiBaseUrl } = useRuntimeConfig();
  const fetchUrl = url.startsWith('/') ? `${apiBaseUrl}${url}` : url;

  const response = await $fetch.raw(fetchUrl, { responseType: 'arrayBuffer' });
  const png = await sharp(Buffer.from(response._data as ArrayBuffer))
    .png({ quality: 90 })
    .toBuffer();

  setResponseHeaders(event, {
    'Content-Type': 'image/png',
    'Cache-Control': 'public, max-age=86400, s-maxage=86400',
  });

  return png;
});
