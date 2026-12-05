import { integrations } from 'zitejs/integrations';
import { ZiteError } from 'zitejs/start';

const GRAPH = 'https://graph.facebook.com/v23.0';

export async function graph(path: string, init?: RequestInit) {
  const res = await fetch(`${GRAPH}${path}`, init);
  const text = await res.text();
  let json: any = {};
  try { json = JSON.parse(text); } catch {}
  if (!res.ok || json.error) {
    console.error('Graph error', res.status, json.error?.message ?? text.slice(0, 200));
    throw new ZiteError({
      code: res.status === 429 ? 'RATE_LIMITED' : 'BAD_REQUEST',
      message: `Facebook Graph API error (${res.status}): ${json.error?.message ?? ''}`,
      userFacingMessage: json.error?.code === 190
        ? 'Your Meta connection expired. Reconnect Facebook Pages from Integrations.'
        : `Meta rejected the request: ${json.error?.error_user_msg ?? json.error?.message ?? 'unknown error'}`,
    });
  }
  return json;
}

export type MetaPage = { id: string; name: string; token: string; igId: string | null; igUsername: string | null };

export async function getPages(): Promise<MetaPage[]> {
  const { accessToken } = await integrations.get('facebookPages-2');
  const { data } = await graph(`/me/accounts?fields=id,name,access_token,instagram_business_account{id,username}&access_token=${accessToken}`);
  return (data ?? []).map((p: any) => ({
    id: p.id, name: p.name, token: p.access_token,
    igId: p.instagram_business_account?.id ?? null, igUsername: p.instagram_business_account?.username ?? null,
  }));
}

const post = (path: string, body: Record<string, unknown>) =>
  graph(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

export async function publishToFacebook(page: MetaPage, message: string, media: string[]) {
  if (media[0]) return post(`/${page.id}/photos`, { url: media[0], caption: message, access_token: page.token });
  return post(`/${page.id}/feed`, { message, access_token: page.token });
}

export async function publishToInstagram(page: MetaPage, caption: string, media: string[], postType: string) {
  if (!page.igId) throw new ZiteError('BAD_REQUEST', `No Instagram Business account is linked to "${page.name}".`);
  const ig = page.igId, t = page.token;
  const isVideo = (u: string) => /\.(mp4|mov)(\?|$)/i.test(u);
  const item = (u: string, extra: Record<string, unknown> = {}) =>
    post(`/${ig}/media`, { ...(isVideo(u) ? { video_url: u, media_type: postType === 'Story' ? 'STORIES' : 'REELS' } : { image_url: u, ...(postType === 'Story' ? { media_type: 'STORIES' } : {}) }), ...extra, access_token: t });
  let creationId: string;
  if (media.length > 1 && postType === 'Feed') {
    const children = await Promise.all(media.map(u => item(u, { is_carousel_item: true })));
    creationId = (await post(`/${ig}/media`, { media_type: 'CAROUSEL', children: children.map(c => c.id), caption, access_token: t })).id;
  } else {
    creationId = (await item(media[0], postType === 'Story' ? {} : { caption })).id;
  }
  // Videos need processing before they can be published.
  for (let i = 0; i < 20; i++) {
    const s = await graph(`/${creationId}?fields=status_code&access_token=${t}`);
    if (s.status_code === 'FINISHED' || !s.status_code) break;
    if (s.status_code === 'ERROR') throw new ZiteError('BAD_REQUEST', 'Instagram could not process this media.');
    await new Promise(r => setTimeout(r, 3000));
  }
  return post(`/${ig}/media_publish`, { creation_id: creationId, access_token: t });
}
