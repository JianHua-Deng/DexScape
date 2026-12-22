import { Handler } from 'aws-lambda';
import { S3Client, ListObjectsV2Command, DeleteObjectsCommand } from '@aws-sdk/client-s3';


export const handler: Handler = async (event, context): Promise<any> => {
  const S3_BUCKET_NAME = process.env.S3_BUCKET_NAME || "";
  const EXPIRATION_TIME = Number(process.env.EXPIRATION_TIME || 1800); // In seconds
  const region = process.env.AWS_REGION;

  if (!S3_BUCKET_NAME) {
    console.log("S3 Bucket Name is not provided");
    throw new Error("S3 Bucket Name is required");
  }

  // No need to provide credentials here since Lambda uses the execution role we assign to it on AWS, therefore we don't need credential here
  const s3Client = new S3Client({region: region});
  const expirationTimeMs = EXPIRATION_TIME * 1000 ; // Converting it to ms

  console.log(`Starting to clean up S3 Bucket of ${S3_BUCKET_NAME}. Deleting Objects that are older than: ${EXPIRATION_TIME / 60} minutes || ${EXPIRATION_TIME} seconds || ${expirationTimeMs}ms`);

  try {

    let objectsToDelete: any[] = [];
    let continuationToken: string | undefined;

    // Since the ListObjectsV2Command will only return list of objects with a total of no more than 1000
    // Hence we need to paginate through the results with the continuationToken
    do {

      const command = new ListObjectsV2Command({
        Bucket: S3_BUCKET_NAME,
        ContinuationToken: continuationToken,
      })

      const response = await s3Client.send(command);
      const contents = response.Contents || [];

      const now = new Date();

      const expiredObjects = contents.filter(object => {
        if (!object.LastModified || !object.Key) {
          return false;
        }

        const ageMs = now.getTime() - object.LastModified.getTime();
        const isExpired = (ageMs > expirationTimeMs);


        return isExpired;


      });

      objectsToDelete = objectsToDelete.concat(
        expiredObjects.map(object => ({ Key: object.Key })).filter((obj): obj is {Key: string} => obj.Key !== undefined)
      );

      continuationToken = response.NextContinuationToken;

    } while (continuationToken);

    console.log(`Found ${objectsToDelete.length} expired objects to delete. Deleting now`);

    // AWS requires deleting objects in batches of max 1000
    const BATCH_SIZE = 1000;
    let totalDeleted = 0;

    // We are incrementing with i += BATCH_SIZE because we are sending the command with each batch of 1000 objects at most
    for (let i = 0; i < objectsToDelete.length; i += BATCH_SIZE) {
      const batch = objectsToDelete.slice(i, i + BATCH_SIZE);

      if (batch.length === 0){
        continue;
      }

      const deleteCommand = new DeleteObjectsCommand({
        Bucket: S3_BUCKET_NAME,
        Delete: {
          Objects: batch,
          Quiet: false,
        },
      });

      const deleteResult = await s3Client.send(deleteCommand);
      totalDeleted += deleteResult.Deleted?.length || 0;

      if (deleteResult.Errors && deleteResult.Errors.length > 0) {
        console.error(`Error occured while deleting batches in S3 Bucket`, JSON.stringify(deleteResult.Errors));
      }

    }


    return {
      statusCode: 200,
      body: JSON.stringify({
        message: `Successfully deleted ${totalDeleted} expired objects`,
        totalObjectsProcessed: objectsToDelete.length,
      })
    };


  } catch (error) {
    console.log('Error cleaning up objects in bucket', error);
    throw error;
  }



}