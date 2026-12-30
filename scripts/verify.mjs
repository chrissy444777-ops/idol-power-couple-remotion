import assert from 'node:assert/strict';
import { getVideoMetadata } from '@remotion/renderer';

const path = process.argv[2] ?? 'out/power-couple.mp4';
const info = await getVideoMetadata(path);
assert.equal(info.width, 720);
assert.equal(info.height, 1280);
assert.equal(info.fps, 25);
assert.equal(info.codec, 'h264');
assert.ok(Math.abs(info.durationInSeconds - 2.6) < 0.001, 'Expected a 2.600 s export');
assert.ok(!info.audioCodec, 'Expected a video-only stream');
console.log('OK — 720 × 1280, 25 fps, 2.600 s, H.264, silent');
