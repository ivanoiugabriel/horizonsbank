import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { canOptIn, rankContest } from './cronici-rules';

export type Cronica = {
  id: string; user_id: string; title: string; content: string; image_url: string | null;
  author_name: string | null; social_platform: string | null; social_username: string | null;
  status: string; votes: number; is_in_contest: boolean; views_count: number; likes_count: number; created_at: string;
};
export type CronicaComment = { id: string; cronica_id: string; user_id: string; content: string; created_at: string; author?: string; avatar_url?: string | null };
export const STORY_FIELDS = 'id,user_id,title,content,image_url,author_name,social_platform,social_username,status,votes,is_in_contest,views_count,likes_count,created_at';
export const croniciKeys = { all: ['cronici'] as const, feed: ['cronici', 'public'] as const, contest: ['cronici', 'contest'] as const, mine: (id: string) => ['cronici', 'mine', id] as const, story: (id: string) => ['cronici', 'story', id] as const, social: (id: string, uid?: string) => ['cronici', 'social', id, uid ?? 'anon'] as const };
export const feedOptions = queryOptions({ queryKey: croniciKeys.feed, queryFn: async () => {
  const { data, error } = await supabase.from('cronici').select(STORY_FIELDS).eq('status', 'approved').order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Cronica[];
}, staleTime: 30_000 });
export const contestOptions = queryOptions({ queryKey: croniciKeys.contest, queryFn: async () => {
  const { data, error } = await supabase.from('cronici').select(STORY_FIELDS).eq('status', 'approved').eq('is_in_contest', true).order('votes', { ascending: false });
  if (error) throw error;
  return rankContest((data ?? []) as Cronica[]);
}, staleTime: 30_000 });
export const myStoriesOptions = (uid: string) => queryOptions({ queryKey: croniciKeys.mine(uid), enabled: Boolean(uid), queryFn: async () => {
  if (!uid) return [];
  const { data, error } = await supabase.from('cronici').select(STORY_FIELDS).eq('user_id', uid).order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Cronica[];
} });
export async function setContestOptIn(story: Cronica, userId: string, value: boolean) {
  if (!canOptIn(story, userId)) throw new Error('Doar poveștile tale aprobate pot participa la concurs.');
  const { data, error } = await supabase.from('cronici').update({ is_in_contest: value }).eq('id', story.id).eq('user_id', userId).eq('status', 'approved').select(STORY_FIELDS).single();
  if (error) throw error;
  return data as Cronica;
}
export const storyOptions = (id: string) => queryOptions({ queryKey: croniciKeys.story(id), queryFn: async () => {
  const { data, error } = await supabase.from('cronici').select(STORY_FIELDS).eq('id', id).single();
  if (error) throw error;
  return data as Cronica;
} });
export const socialOptions = (id: string, uid?: string) => queryOptions({ queryKey: croniciKeys.social(id, uid), queryFn: async () => {
  const comments = await supabase.from('arena_cronici_comments').select('id,cronica_id,user_id,content,created_at').eq('cronica_id', id).order('created_at', { ascending: true });
  if (comments.error) throw comments.error;
  const likes = await supabase.from('arena_cronici_likes').select('cronica_id', { count: 'exact', head: true }).eq('cronica_id', id);
  if (likes.error) throw likes.error;
  let liked = false;
  if (uid) {
    const own = await supabase.from('arena_cronici_likes').select('cronica_id').eq('cronica_id', id).eq('user_id', uid).maybeSingle();
    if (own.error) throw own.error;
    liked = Boolean(own.data);
  }
  let rows = (comments.data ?? []) as CronicaComment[];
  const ids = [...new Set(rows.map(c => c.user_id))];
  if (ids.length) {
    const authors = await supabase.from('profiles').select('user_id,username,full_name,avatar_url').in('user_id', ids);
    if (!authors.error) rows = rows.map(c => { const p = authors.data?.find(p => p.user_id === c.user_id); return { ...c, author: p?.username || p?.full_name || 'Membru Horizons', avatar_url: p?.avatar_url }; });
  }
  return { comments: rows, likes: likes.count ?? 0, liked };
} });
export function safeMediaUrl(value: string | null) {
  if (!value) return null;
  try { const url = new URL(value); return url.protocol === 'https:' ? url.href : null; } catch { return null; }
}
