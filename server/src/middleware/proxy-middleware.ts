import { createProxyMiddleware, RequestHandler, responseInterceptor } from 'http-proxy-middleware';
import { IncomingMessage } from 'http';
import { Response } from 'express';
import cacheService from '../services/cache-service';
import { matchChapterImageDomain, stripBeforeData } from '../utils/utils';
import { MangadexProxyOptions } from '../utils/types';
import { CacheStatus, getCacheErrorName, setCacheStatus } from './cache-middleware';

function canCacheResponse(req: IncomingMessage, proxyRes: IncomingMessage): boolean {
  if (req.method !== 'GET') {
    return false;
  }

  const status = proxyRes.statusCode ?? 0;
  if (status < 200 || status >= 300) {
    console.warn(`UPSTREAM_RESPONSE_NOT_CACHED HTTP ${status}`);
    return false;
  }

  return true;
}

function restoreCacheHeader(res: Response): void {
  // The proxy copies upstream headers before calling the interceptor.
  const cacheStatus = res.locals.cacheStatus as CacheStatus | undefined;
  if (cacheStatus) {
    setCacheStatus(res, cacheStatus);
  }
}

export function createMangadexImageProxy({ target, pathRewrite, customRouter }: MangadexProxyOptions): RequestHandler {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    selfHandleResponse: true,
    router: customRouter,
    pathRewrite,
    logger: console,
    on: {
      proxyRes: responseInterceptor(async (responseBuffer, proxyRes, req, res) => {
        const response = res as Response;
        restoreCacheHeader(response);

        if (!canCacheResponse(req, proxyRes)) {
          return responseBuffer;
        }

        let finalPath: string;
        if (target.includes('/covers')) {
          finalPath = `https://uploads.mangadex.org/covers${req.url}`;
        } else {
          // Preserve the existing image cache key format for dynamic chapter domains.
          const domain = matchChapterImageDomain(req);
          const path = stripBeforeData(req.url);
          finalPath = `${domain}${path}`;
        }

        try {
          const contentType = proxyRes.headers['content-type'] || 'image/jpeg';
          await cacheService.cacheImage(finalPath, responseBuffer, contentType);
          console.log('CACHE_WRITE_OK S3');
        } catch (error) {
          setCacheStatus(response, 'FALLBACK');
          console.warn('CACHE_WRITE_ERROR S3:', getCacheErrorName(error));
        }

        return responseBuffer;
      })
    }
  });
}

export function createMangadexJsonProxy({ target }: MangadexProxyOptions): RequestHandler {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    selfHandleResponse: true,
    on: {
      proxyRes: responseInterceptor(async (responseBuffer, proxyRes, req, res) => {
        const response = res as Response;
        restoreCacheHeader(response);

        if (!canCacheResponse(req, proxyRes)) {
          return responseBuffer;
        }

        try {
          const fullUrl = req.url as string;
          const data = JSON.parse(responseBuffer.toString('utf8'));
          await cacheService.cacheJsonData(fullUrl, data);
          console.log('CACHE_WRITE_OK DynamoDB');
        } catch (error) {
          setCacheStatus(response, 'FALLBACK');
          console.warn('CACHE_WRITE_ERROR DynamoDB:', getCacheErrorName(error));
        }

        return responseBuffer;
      })
    }
  });
}
