import { z } from 'zod';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { getPages, publishToFacebook, publishToInstagram } from './meta.server';

export type PostView = {
  id: string;
  title: string;
  caption: string;
  hashtags: string;
  media: string[];
  platforms: string[];
  status: string;
  postType: string;
  scheduledFor: string | null;
  publishedAt: string | null;
  created: string | null;
};

type Row = Awaited<ReturnType<typeof zite.posts.findOne>>;

const toView = (r: NonNullable<Row>): PostView => ({
  id: r.id,
  title: r.title ?? '',
  caption: r.caption ?? '',
  hashtags: r.hashtags ?? '',
  media: (r.media ?? []).map(m => m.url),
  platforms: r.platforms ?? [],
  status: r.status ?? 'Draft',
  postType: r.postType ?? 'Feed',
  scheduledFor: r.scheduledFor ?? null,
  publishedAt: r.publishedAt ?? null,
  created: r.created ?? null,
});

async function ownPost(id: string, userId: string) {
  const post = await zite.posts.findOne({ id });
  if (!post || ![post.owner ?? []].flat().includes(userId)) throw new ZiteError('NOT_FOUND', 'Post not found');
  return post;
}

export const listPosts = signedInFn({ method: 'GET', description: "Lists the signed-in user's posts" }).handler(
  async ({ context }) => {
    const { records } = await zite.posts.findAll({
      filters: { owner: context.user.id },
      sort: [{ field: 'created', direction: 'desc' }],
      limit: 500,
    });
    return records.map(toView);
  },
);

export const getPost = signedInFn({ method: 'GET', description: 'Gets one of the signed-in user’s posts' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => toView(await ownPost(data.id, context.user.id)));

const postInput = z.object({
  id: z.string().optional(),
  title: z.string().max(200),
  caption: z.string().max(2200),
  hashtags: z.string().max(2000),
  media: z.array(z.string().url()).max(10),
  platforms: z.array(z.enum(['Instagram', 'Facebook'])),
  postType: z.enum(['Feed', 'Reel', 'Story']),
  status: z.enum(['Draft', 'Scheduled']),
  scheduledFor: z.string().nullable(),
});

export const savePost = signedInFn({ method: 'POST', description: 'Creates or updates a draft or scheduled post' })
  .validator(postInput)
  .handler(async ({ data, context }) => {
    if (data.status === 'Scheduled' && !data.scheduledFor) throw new ZiteError('BAD_REQUEST', 'Pick a date and time to schedule');
    const record = {
      title: data.title || data.caption.slice(0, 60) || 'Untitled post',
      caption: data.caption,
      hashtags: data.hashtags,
      media: data.media.map(url => ({ url })),
      platforms: data.platforms,
      postType: data.postType,
      status: data.status,
      scheduledFor: data.status === 'Scheduled' ? data.scheduledFor : null,
    };
    if (data.id) {
      await ownPost(data.id, context.user.id);
      await zite.posts.update({ id: data.id, record });
      return { id: data.id };
    }
    const created = await zite.posts.create({ record: { ...record, owner: context.user.id } as never });
    return { id: created.id };
  });

export const deletePost = signedInFn({ method: 'POST', description: 'Deletes one of the signed-in user’s posts' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    await ownPost(data.id, context.user.id);
    await zite.posts.delete({ id: data.id });
  });

export const publishPost = signedInFn({ method: 'POST', description: 'Publishes a post to connected Instagram/Facebook accounts' })
  .validator(z.object({ id: z.string(), pageId: z.string().optional() }))
  .handler(async ({ data, context }) => {
    const post = await ownPost(data.id, context.user.id);
    const platforms = post.platforms ?? [];
    const media = (post.media ?? []).map(m => m.url);
    if (!media.length && platforms.includes('Instagram'))
      throw new ZiteError('BAD_REQUEST', 'Instagram posts need at least one image or video');
    const pages = await getPages();
    const page = pages.find(p => p.id === data.pageId) ?? pages[0];
    if (!page)
      throw new ZiteError('BAD_REQUEST', 'Your Meta account shares no Facebook Pages with Social Studio. Reconnect and select your Page(s) when Meta asks.');
    const text = [post.caption, post.hashtags].filter(Boolean).join('\n\n');
    try {
      if (platforms.includes('Facebook')) await publishToFacebook(page, text, media);
      if (platforms.includes('Instagram')) await publishToInstagram(page, text, media, post.postType ?? 'Feed');
    } catch (e) {
      await zite.posts.update({ id: post.id, record: { status: 'Failed' } });
      throw e;
    }
    await zite.posts.update({ id: post.id, record: { status: 'Published', publishedAt: new Date().toISOString() } });
  });

export const listAccounts = signedInFn({ method: 'GET', description: 'Lists connected Facebook Pages and linked Instagram accounts' }).handler(
  async () => (await getPages()).map(({ token: _t, ...p }) => p),
);
