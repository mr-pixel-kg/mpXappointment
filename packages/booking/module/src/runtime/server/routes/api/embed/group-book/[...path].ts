import { defineEventHandler, proxyRequest, getRequestURL, setResponseHeader } from 'h3';
import { useRuntimeConfig } from '#imports';

export default defineEventHandler((event) => {
  const config = useRuntimeConfig();
  const apiBaseUrl = (config.apiBaseUrl || config.public.apiBaseUrl) as string;

  if (!apiBaseUrl) {
    throw new Error('API base URL not configured');
  }

  setResponseHeader(event, 'Access-Control-Allow-Origin', '*');
  setResponseHeader(event, 'Access-Control-Allow-Methods', 'GET, OPTIONS');
  setResponseHeader(event, 'Access-Control-Allow-Headers', 'Content-Type');

  const url = getRequestURL(event);
  const path = url.pathname.replace('/api/embed/group-book', '/public/group-book');
  const target = `${apiBaseUrl.replace(/\/+$/, '')}${path}${url.search}`;

  return proxyRequest(event, target);
});
