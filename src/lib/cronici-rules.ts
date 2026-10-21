export type ContestEntry = { status: string; is_in_contest: boolean; votes: number; id: string; created_at: string };
export function isContestEligible(story: Pick<ContestEntry, 'status' | 'is_in_contest'>) {
  return story.status === 'approved' && story.is_in_contest === true;
}
export function rankContest<T extends ContestEntry>(stories: T[]): T[] {
  return stories.filter(isContestEligible).sort((a, b) => b.votes - a.votes || a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
}
export function canOptIn(story: { status: string; user_id: string }, userId: string) {
  return story.status === 'approved' && story.user_id === userId;
}
