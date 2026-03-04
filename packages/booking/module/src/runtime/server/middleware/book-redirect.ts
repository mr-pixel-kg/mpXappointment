import { defineEventHandler, getRequestURL, sendRedirect } from 'h3';

export default defineEventHandler((event) => {
  const url = getRequestURL(event);
  if (url.pathname.startsWith('/book/')) {
    const newPath = url.pathname.slice('/book'.length) + url.search;
    return sendRedirect(event, newPath, 301);
  }
});
