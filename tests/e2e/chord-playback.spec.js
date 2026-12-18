// MIDI 伴奏（abcjs_midi_5.8.0-min-mod.js 的和弦聲部）：沒有標新和弦的拍子延續原本的和弦
const path = require('path');
const { test, expect } = require('@playwright/test');

const ABCJS_FILE = path.join(__dirname, '../../abcjs_midi_5.8.0-min-mod.js');

// 把 renderMidi 產生的 data:audio/midi 連結解析成「最後一軌（伴奏）每個時間點按下的音」，時間以四分音符為單位
function chord_track(url) {
  const body = url.slice(url.indexOf(',') + 1);
  const bytes = [];
  for (let k = 0; k < body.length;) {
    if (body[k] === '%') { bytes.push(parseInt(body.substr(k + 1, 2), 16)); k += 3; }
    else { bytes.push(body.charCodeAt(k)); k++; }
  }
  let i = 0;
  const read = (n) => { let v = 0; for (let k = 0; k < n; k++) v = v * 256 + bytes[i++]; return v; };
  const vlq = () => { let v = 0, b; do { b = bytes[i++]; v = v * 128 + (b & 127); } while (b & 128); return v; };
  i = 8;
  const division = (read(2), read(2), read(2));
  const tracks = [];
  while (i < bytes.length) {
    i += 4;
    const end = read(4) + i;
    const notes = {};
    let t = 0, status;
    while (i < end) {
      t += vlq();
      if (bytes[i] >= 128) status = bytes[i++];
      const type = status & 0xf0;
      if (status === 0xff) { i++; const length = vlq(); i += length; }
      else if (type === 0x90 || type === 0x80) {
        const pitch = bytes[i++], velocity = bytes[i++];
        if (type === 0x90 && velocity > 0) (notes[t / division] ||= []).push(pitch);
      }
      else if (type === 0xc0 || type === 0xd0) i++;
      else i += 2;
    }
    tracks.push(notes);
  }
  return tracks[tracks.length - 1];
}

async function chords_of(page, abc) {
  await page.goto('about:blank');
  await page.addScriptTag({ path: ABCJS_FILE });
  const url = await page.evaluate((abc) => {
    const div = document.createElement('div');
    div.id = 'midi';
    document.body.appendChild(div);
    window.ABCJS.renderMidi('midi', abc, { generateDownload: true, generateInline: false });
    return div.querySelector('a').href;
  }, abc);
  return chord_track(url);
}

// 4/4 的伴奏是「低音、和弦、低音、和弦」：C 和弦低音 36、和弦 48,52,55；G 是 43、55,59,62；Am 是 33、45,48,52
const C = [48, 52, 55], G = [55, 59, 62];

test('小節中間才換和弦時，前面的拍子延續上一個和弦', async ({ page }) => {
  const notes = await chords_of(page, 'X:1\nM:4/4\nL:1/4\nK:C\n"C"C D E F|G A "G"B c|d c B A|]\n');
  expect(notes).toEqual({
    0: [36], 1: C, 2: [36], 3: C,
    4: [36], 5: C, 6: [43], 7: G,
    8: [43], 9: G, 10: [43], 11: G,
  });
});

test('第一個和弦在小節中間時，前面的拍子不彈，後面的伴奏也不會錯開', async ({ page }) => {
  const notes = await chords_of(page, 'X:1\nM:4/4\nL:1/4\nK:C\nz2 "C"E F|G A B c|"Am"A4|]\n');
  expect(notes).toEqual({
    2: [36], 3: C,
    4: [36], 5: C, 6: [36], 7: C,
    8: [33], 9: [45, 48, 52], 10: [33], 11: [45, 48, 52],
  });
});
