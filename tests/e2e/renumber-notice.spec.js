const { test, expect } = require('../app');

// 歌曲改編號（900 以上 → 500-620）的通知視窗：沒看過時開網站就跳出，關閉後記在 localStorage，不再顯示。
test.describe('改編號通知', () => {
  test.use({ renumberNoticeSeen: false });

  const notice = (app) => app.page.locator('#renumber-notice');
  const seen = (app) => app.page.evaluate(() => localStorage.getItem('renumber_notice_seen'));

  test('沒看過時，開列表就顯示通知與文字，且遮住後面的 UI', async ({ app }) => {
    await app.goto();
    await expect(notice(app)).toBeVisible();
    await expect(notice(app)).toContainText('通知');
    await expect(notice(app)).toContainText('編號 900 以上的歌，已重新編號平移至 500-620 了，請用新的編號查詢歌曲。');
    // 是 modal：後面的列表被遮罩擋住，點不到
    const blocked = await app.rows().nth(0).locator('td.song_name').click({ timeout: 500, trial: true }).then(() => false, () => true);
    expect(blocked).toBe(true);
    expect(await seen(app)).toBeNull();
  });

  test('從譜面網址打開也會顯示', async ({ app }) => {
    await app.goto('#song_id=1');
    await expect(notice(app)).toBeVisible();
    await expect(app.popup()).toHaveClass(/open/);
  });

  for (const [name, close] of [
    ['按「知道了」', (app) => notice(app).getByRole('button', { name: '知道了' }).click()],
    ['按右上角 ✕', (app) => notice(app).getByRole('button', { name: '關閉' }).click()],
    ['按 Esc', (app) => app.page.keyboard.press('Escape')],
  ]) {
    test(`${name}關閉，記住看過了，重新整理不再顯示`, async ({ app }) => {
      await app.goto();
      await expect(notice(app)).toBeVisible();
      await close(app);
      await expect(notice(app)).toHaveCount(0);
      expect(await seen(app)).toBe('1');
      await app.page.reload();
      await app.ready();
      await expect(notice(app)).toHaveCount(0);
    });
  }

  test('關閉通知後，搜尋框取得焦點（和沒有通知時一樣）', async ({ app }) => {
    await app.goto();
    await notice(app).getByRole('button', { name: '知道了' }).click();
    await expect(app.page.locator('#song_search')).toBeFocused();
  });

  test('從譜面網址打開，關閉通知後搜尋框不取得焦點（手機不跳出鍵盤）', async ({ app }) => {
    await app.goto('#song_id=1');
    await notice(app).getByRole('button', { name: '知道了' }).click();
    await expect(notice(app)).toHaveCount(0);
    await expect(app.page.locator('#song_search')).not.toBeFocused();
  });

  // 只擋通知的 key：其他模組（快取等）本來就假設 localStorage 能用，不在這個測試的範圍
  test('讀寫通知的 localStorage 丟例外時，通知照樣顯示、能關閉，頁面沒有錯誤', async ({ app }) => {
    await app.page.addInitScript(() => {
      const { getItem, setItem } = Storage.prototype;
      Storage.prototype.getItem = function (key) {
        if (key === 'renumber_notice_seen') throw new Error('blocked');
        return getItem.call(this, key);
      };
      Storage.prototype.setItem = function (key, value) {
        if (key === 'renumber_notice_seen') throw new Error('blocked');
        return setItem.call(this, key, value);
      };
    });
    await app.page.goto('/');
    await expect(notice(app)).toBeVisible();
    await notice(app).getByRole('button', { name: '知道了' }).click();
    await expect(notice(app)).toHaveCount(0);
    expect(app.errors).toEqual([]);
  });

  test('點遮罩（視窗外面）不會關閉', async ({ app }) => {
    await app.goto();
    await expect(notice(app)).toBeVisible();
    await app.page.mouse.click(5, 5);
    await expect(notice(app)).toBeVisible();
    expect(await seen(app)).toBeNull();
  });

  test('在譜面上按 Esc 只關通知，譜面不受影響', async ({ app }) => {
    await app.goto('#song_id=1');
    await expect(notice(app)).toBeVisible();
    await app.page.keyboard.press('Escape');
    await expect(notice(app)).toHaveCount(0);
    await expect(app.popup()).toHaveClass(/open/);
    expect((await app.hashParams()).song_id).toBe('1');
  });
});

test('已看過通知的人不會再看到', async ({ app }) => {
  await app.goto();
  await expect(app.page.locator('#renumber-notice')).toHaveCount(0);
});
