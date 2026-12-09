import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectMediaKind } from './media.ts';

test('detects by extension, ignoring query and hash', () => {
  assert.equal(detectMediaKind('https://x/y/clip.mp4?x=1'), 'video');
  assert.equal(detectMediaKind('https://x/y/clip.webm#t=3'), 'video');
  assert.equal(detectMediaKind('https://x/y/p.PNG'), 'image');
  assert.equal(detectMediaKind('https://x/y/p.jpeg'), 'image');
});

test('detects data URIs', () => {
  assert.equal(detectMediaKind('data:image/jpeg;base64,AAA'), 'image');
  assert.equal(detectMediaKind('data:video/mp4;base64,AAA'), 'video');
});

test('unknown when nothing identifies it', () => {
  assert.equal(detectMediaKind('https://x/y/file'), 'unknown');
  assert.equal(detectMediaKind(undefined), 'unknown');
  assert.equal(detectMediaKind('https://x/y/doc.pdf'), 'unknown');
});

test('MIME type wins over extension', () => {
  assert.equal(detectMediaKind('https://x/y/file', 'video/webm'), 'video');
  assert.equal(detectMediaKind('https://x/y/clip.mp4', 'image/png'), 'image');
  assert.equal(detectMediaKind(undefined, 'IMAGE/JPEG'), 'image');
});
