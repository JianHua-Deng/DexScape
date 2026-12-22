import { Request, Response, NextFunction } from 'express';
import cacheService from '../services/cache-service';
import { matchChapterImageDomain, stripBeforeData } from '../utils/utils';

export type CacheStatus = 'HIT' | 'MISS' | 'FALLBACK' | 'BYPASS';

export function setCacheStatus(res: Response, status: CacheStatus): void {
  res.locals.cacheStatus = status;
  res.setHeader('X-Cache', status);
}

export function getCacheErrorName(error: unknown): string {
  return error instanceof Error ? error.name : 'UnknownError';
}

export function isCacheAble(req: Request): boolean {
  return req.method === 'GET';
}

export async function coverImageCacheMiddleware(req: Request, res: Response, next: NextFunction) {
  if (!isCacheAble(req)) {
    setCacheStatus(res, 'BYPASS');
    return next();
  }

  try {
    const coverUrl = `https://uploads.mangadex.org/covers${req.url}`;
    const cachedImageUrl = await cacheService.getImageUrl(coverUrl);

    if (cachedImageUrl && cachedImageUrl !== coverUrl) {
      setCacheStatus(res, 'HIT');
      return res.redirect(cachedImageUrl);
    }

    setCacheStatus(res, 'MISS');
    next();
  } catch (error) {
    setCacheStatus(res, 'FALLBACK');
    console.warn('CACHE_READ_ERROR S3 cover:', getCacheErrorName(error));
    next();
  }
}

export async function chapterImageCacheMiddleware(req: Request, res: Response, next: NextFunction) {
  if (!isCacheAble(req)) {
    setCacheStatus(res, 'BYPASS');
    return next();
  }

  try {
    const mangadexDomainUrl = matchChapterImageDomain(req);
    const path = stripBeforeData(req.url);
    if (!mangadexDomainUrl) {
      setCacheStatus(res, 'BYPASS');
      return next();
    }

    const mangadexImageUrl = `${mangadexDomainUrl}${path}`;
    const cachedImageUrl = await cacheService.getImageUrl(mangadexImageUrl);

    if (cachedImageUrl && cachedImageUrl !== mangadexImageUrl) {
      setCacheStatus(res, 'HIT');
      return res.redirect(cachedImageUrl);
    }

    setCacheStatus(res, 'MISS');
    next();
  } catch (error) {
    setCacheStatus(res, 'FALLBACK');
    console.warn('CACHE_READ_ERROR S3 chapter:', getCacheErrorName(error));
    next();
  }
}

export async function jsonCacheMiddleware(req: Request, res: Response, next: NextFunction) {
  if (!isCacheAble(req)) {
    setCacheStatus(res, 'BYPASS');
    return next();
  }

  try {
    const fullUrl = req.url;
    const cachedData = await cacheService.getJsonData(fullUrl);

    if (cachedData !== null && cachedData !== undefined) {
      setCacheStatus(res, 'HIT');
      res.json(cachedData);
      return;
    }

    setCacheStatus(res, 'MISS');
    next();
  } catch (error) {
    setCacheStatus(res, 'FALLBACK');
    console.warn('CACHE_READ_ERROR DynamoDB:', getCacheErrorName(error));
    next();
  }
}
