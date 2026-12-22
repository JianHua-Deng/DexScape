import { s3Client, S3_BUCKET_NAME, CLOUDFRONT_DOMAIN, CACHE_TTL } from "../aws-config";
import { generateS3ImageKey } from "../../utils/utils";
import { HeadObjectCommand, PutObjectCommand, DeleteObjectCommand, S3ServiceException } from '@aws-sdk/client-s3';

export class S3ImageCache {

  // Check whether an image exists in the S3 bucket.
  async exists(url: string): Promise<boolean> {
    const key = generateS3ImageKey(url);
    const command = new HeadObjectCommand({
      Bucket: S3_BUCKET_NAME,
      Key: key,
    });

    try {
      await s3Client.send(command);
      return true;
    } catch (error) {
      // A missing object is a normal cache miss; other AWS errors are failures.
      if (error instanceof S3ServiceException && error.$metadata.httpStatusCode === 404) {
        return false;
      }
      throw error;
    }
  }

  // Return the CloudFront URL for an existing S3 object.
  async getUrl(url: string, expiry: number = 3600): Promise<string | null> {
    const key = generateS3ImageKey(url);

    if (!(await this.exists(url))) {
      return null;
    }

    return `https://${CLOUDFRONT_DOMAIN}/${key}`;
  }

  // Cache an image in S3.
  async cacheImage(url: string, responseBuffer: Buffer, contentType: string): Promise<void> {
    const key = generateS3ImageKey(url);
    const command = new PutObjectCommand({
      Bucket: S3_BUCKET_NAME,
      Key: key,
      Body: responseBuffer,
      ContentType: contentType,
      CacheControl: `max-age=${CACHE_TTL}`,
    });

    await s3Client.send(command);
  }

  // Delete an image from the S3 bucket
  async delete(url: string): Promise<void> {
    try {
      const key = generateS3ImageKey(url);
      
      const command = new DeleteObjectCommand({
        Bucket: S3_BUCKET_NAME,
        Key: key,
      });

      await s3Client.send(command);
    } catch (error) {
      console.error('Error deleting image from S3:', error);
    }
  }
}

// Explicitly exporting default new, such so that we are not creating multiple instances of S3ImageCache when doing multiple imports in multiple files
// By doing this, all imports are referencing the same instance
export default new S3ImageCache();