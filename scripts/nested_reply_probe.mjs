import { chromium } from 'playwright';

const base = process.env.BASE_URL || 'http://localhost:3069';
const email = 'broadcaster@example.com';
const password = 'password123';

const run = async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  const out = {
    ok: false,
    base,
    postId: null,
    level1Id: null,
    level2Id: null,
    level1Found: false,
    level2Found: false,
    error: null,
  };

  try {
    await page.goto(`${base}/auth/signin`, { waitUntil: 'domcontentloaded', timeout: 20000 });
    await page.getByLabel(/email/i).fill(email);
    await page.getByLabel(/password/i).fill(password);
    await page.getByRole('button', { name: /^Sign in$/i }).click();
    await page.waitForURL('**/feed**', { timeout: 20000 });

    const feedRes = await page.request.get(`${base}/api/feed`);
    const feedData = await feedRes.json();
    const posts = Array.isArray(feedData)
      ? feedData
      : Array.isArray(feedData?.posts)
        ? feedData.posts
        : [];

    let postId = null;
    let rootId = null;
    for (const post of posts) {
      if (!post?.id) continue;
      const commentsRes = await page.request.get(`${base}/api/feed/${post.id}/comments`);
      if (!commentsRes.ok()) continue;
      const comments = await commentsRes.json();
      if (Array.isArray(comments) && comments.length > 0 && comments[0]?.id) {
        postId = post.id;
        rootId = comments[0].id;
        break;
      }
    }

    if (!postId || !rootId) {
      throw new Error('No post with root comments found');
    }

    out.postId = postId;

    const createReply = async (parentId, content) => {
      const response = await page.request.post(`${base}/api/feed/${postId}/comments`, {
        data: { content, parentId },
      });
      const json = await response.json();
      if (!response.ok()) {
        throw new Error(`Create failed ${response.status()}: ${JSON.stringify(json)}`);
      }
      return json;
    };

    const level1 = await createReply(rootId, `Nested parity L1 ${Date.now()}`);
    const level2 = await createReply(level1.id, `Nested parity L2 ${Date.now()}`);

    out.level1Id = level1.id;
    out.level2Id = level2.id;

    const verifyRes = await page.request.get(`${base}/api/feed/${postId}/comments`);
    const verify = await verifyRes.json();

    const root = Array.isArray(verify) ? verify.find((comment) => comment.id === rootId) : null;
    const foundLevel1 = root && Array.isArray(root.replies)
      ? root.replies.find((reply) => reply.id === level1.id)
      : null;
    const foundLevel2 = foundLevel1 && Array.isArray(foundLevel1.replies)
      ? foundLevel1.replies.find((reply) => reply.id === level2.id)
      : null;

    out.level1Found = Boolean(foundLevel1);
    out.level2Found = Boolean(foundLevel2);
    out.ok = Boolean(foundLevel2);
  } catch (error) {
    out.error = String(error);
  } finally {
    await browser.close();
  }

  console.log(JSON.stringify(out));
};

run();
