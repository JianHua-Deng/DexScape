const test = require('node:test')
const assert = require('node:assert/strict')
const { generateS3ImageKey, stripBeforeData, matchChapterImageDomain } = require('./dist/utils/utils')

test('chapter routing keeps the image path and cache key stable', () => {
  const url = '/https://uploads.mangadex.org/data/hash/001.png'
  assert.equal(matchChapterImageDomain({ url }), 'https://uploads.mangadex.org')
  assert.equal(stripBeforeData(url), '/data/hash/001.png')
  assert.equal(generateS3ImageKey(url.slice(1)), 'chapter-images/hash/001.png')
})

test('covers are grouped by manga ID', () => {
  assert.equal(generateS3ImageKey('https://uploads.mangadex.org/covers/id/cover.jpg'), 'covers/id/cover.jpg')
})
