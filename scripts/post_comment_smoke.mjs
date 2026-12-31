import { chromium } from 'playwright';

const baseUrl = process.env.BASE_URL || 'http://localhost:3069';
const demoEmail = 'broadcaster@example.com';
const demoPassword = 'password123';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  const out = { baseUrl, steps: [], errors: [], requestFailures: [] };
  const step = (name, data = {}) => out.steps.push({ name, ...data });
  const firstLine = (value) => String(value ?? '').split('\n')[0];

  page.on('pageerror', (err) => {
    out.errors.push(`pageerror: ${firstLine(err)}`);
  });
  page.on('console', (msg) => {
    const type = msg.type();
    if (type === 'error' || type === 'warning') {
      out.errors.push(`console:${type}: ${firstLine(msg.text())}`);
    }
  });
  page.on('requestfailed', (request) => {
    out.requestFailures.push({
      method: request.method(),
      url: request.url(),
      failure: request.failure()?.errorText || 'unknown',
    });
  });

  try {
    await page.goto(`${baseUrl}/feed`, { waitUntil: 'domcontentloaded', timeout: 20000 });
    step('open-feed', { url: page.url(), title: await page.title() });

    if (!page.url().includes('/feed')) {
      step('auth-or-redirect-detected', { redirectedTo: page.url() });

      if (page.url().includes('/auth/signin')) {
        await page.getByLabel(/email/i).fill(demoEmail);
        await page.getByLabel(/password/i).fill(demoPassword);
        await page.getByRole('button', { name: /^Sign in$/i }).click();
        await page.waitForURL('**/feed**', { timeout: 20000 });
        step('signed-in-with-demo-user', { url: page.url() });
      } else {
        console.log(JSON.stringify(out, null, 2));
        await browser.close();
        return;
      }
    }

    await page.waitForTimeout(1200);

    const feedRes = await page.request.get(`${baseUrl}/api/feed`);
    if (!feedRes.ok()) {
      throw new Error(`Feed API failed: ${feedRes.status()} ${feedRes.statusText()}`);
    }

    const feedData = await feedRes.json();
    const feedPosts = Array.isArray(feedData) ? feedData : Array.isArray(feedData?.posts) ? feedData.posts : [];
    let targetPostId = null;

    for (const candidate of feedPosts) {
      if (!candidate?.id) continue;
      const commentsRes = await page.request.get(`${baseUrl}/api/feed/${candidate.id}/comments`);
      if (!commentsRes.ok()) continue;
      const comments = await commentsRes.json();
      if (Array.isArray(comments) && comments.length > 0) {
        targetPostId = candidate.id;
        step('selected-post-with-comments', { postId: targetPostId, commentCount: comments.length });
        break;
      }
    }

    if (!targetPostId) {
      const createRes = await page.request.post(`${baseUrl}/api/feed`, {
        data: {
          content: `Smoke test post ${new Date().toISOString()}`,
        },
      });

      if (!createRes.ok()) {
        throw new Error(`Create post failed: ${createRes.status()} ${createRes.statusText()}`);
      }

      const created = await createRes.json();
      targetPostId = created?.id;
      step('created-smoke-post', { postId: targetPostId ?? null });
    } else {
      step('selected-existing-post', { postId: targetPostId });
    }

    if (!targetPostId) {
      throw new Error('Could not resolve target post id for smoke test');
    }

    await page.goto(`${baseUrl}/feed/${targetPostId}`, { waitUntil: 'domcontentloaded', timeout: 20000 });
    step('open-post-detail', { url: page.url() });
    await page.getByText('Loading post...').waitFor({ state: 'hidden', timeout: 15000 }).catch(() => null);
    step('post-detail-body-snippet', { text: (await page.locator('body').innerText()).slice(0, 600) });

    const commentToggle = page.getByRole('button', { name: /^Comment(\s|$)/i }).first();
    if ((await commentToggle.count()) > 0) {
      await commentToggle.click({ timeout: 5000 });
      step('open-comments-panel');
      await page.waitForTimeout(1200);
      step('comments-panel-body-snippet', { text: (await page.locator('body').innerText()).slice(0, 1200) });
    } else {
      step('comment-toggle-missing');
    }

    const commentBox = page.locator('textarea[placeholder*="comment" i]').first();
    step('comment-box-visible', { visible: await commentBox.isVisible().catch(() => false) });

    const commentLike = page.locator('button', { hasText: /^Like \(/i }).first();
    const commentDislike = page.locator('button', { hasText: /^Dislike \(/i }).first();
    const commentRepost = page.locator('button', { hasText: /^Repost \(/i }).first();

    const likeCount = await commentLike.count();
    const dislikeCount = await commentDislike.count();
    const repostCount = await commentRepost.count();

    step('comment-action-buttons-present', { like: likeCount, dislike: dislikeCount, repost: repostCount });

    if (likeCount > 0) {
      await commentLike.click();
      step('comment-like-clicked');
      await page.waitForTimeout(400);
    }
    if (dislikeCount > 0) {
      await commentDislike.click();
      step('comment-dislike-clicked');
      await page.waitForTimeout(400);
    }
    if (repostCount > 0) {
      await commentRepost.click();
      step('comment-repost-clicked');
      await page.waitForTimeout(400);
    }

    const postRepost = page.locator('button', { hasText: /^Repost$/i }).first();
    if ((await postRepost.count()) > 0) {
      await postRepost.click();
      step('post-repost-clicked');
      await page.waitForTimeout(400);
    }

    await page.waitForLoadState('networkidle').catch(() => null);
    await page.reload({ waitUntil: 'domcontentloaded' });
    step('reloaded-post-detail', { url: page.url() });
  } catch (e) {
    out.errors.push(String(e));
  } finally {
    console.log(JSON.stringify(out, null, 2));
    await browser.close();
  }
})();
