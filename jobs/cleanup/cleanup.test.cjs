const test = require('node:test')
const assert = require('node:assert/strict')
const { S3Client, ListObjectsV2Command, DeleteObjectsCommand } = require('@aws-sdk/client-s3')
const { handler } = require('./src/clean-up.ts')

test('cleanup rejects an unconfigured bucket', async () => {
  delete process.env.S3_BUCKET_NAME
  await assert.rejects(handler({}), /Bucket Name is required/)
})

test('cleanup paginates, skips fresh keys and batches deletes', async t => {
  process.env.S3_BUCKET_NAME = 'test-only'
  process.env.EXPIRATION_TIME = '1800'
  const batches = []
  t.mock.method(S3Client.prototype, 'send', async command => {
    assert.equal(command.input.Bucket, 'test-only')
    if (command instanceof ListObjectsV2Command) {
      if (!command.input.ContinuationToken) {
        return { Contents: [{ Key: 'fresh', LastModified: new Date() }], NextContinuationToken: 'next' }
      }
      assert.equal(command.input.ContinuationToken, 'next')
      return { Contents: Array.from({ length: 1001 }, (_, i) => ({ Key: String(i), LastModified: new Date(0) })) }
    }
    assert.ok(command instanceof DeleteObjectsCommand)
    batches.push(command.input.Delete.Objects)
    return { Deleted: command.input.Delete.Objects }
  })
  const result = await handler({})
  assert.equal(result.statusCode, 200)
  assert.deepEqual(batches.map(batch => batch.length), [1000, 1])
  assert.deepEqual(batches.flat().map(o => o.Key), Array.from({ length: 1001 }, (_, i) => String(i)))
})
