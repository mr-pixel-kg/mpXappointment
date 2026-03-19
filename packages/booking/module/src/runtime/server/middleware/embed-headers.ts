import { defineEventHandler, getRequestURL, setResponseHeader, removeResponseHeader } from 'h3';

export default defineEventHandler((event) => {
  const url = getRequestURL(event);
  if (!url.pathname.startsWith('/embed/') && url.pathname !== '/embed') return;

  setResponseHeader(event, 'Content-Security-Policy', 'frame-ancestors *');
  removeResponseHeader(event, 'X-Frame-Options');
});
