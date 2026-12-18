import { createId } from '@/lib/id'
import { storage, STORAGE_KEYS } from '@/services/storage'

/**
 * Anonymous id this browser votes with in local mode. The public site votes
 * through an anonymous Supabase login instead; there this id only survives
 * from before that, until its votes are moved to the login.
 */
export async function getVoterId(): Promise<string> {
  const saved = await storage.getItem(STORAGE_KEYS.voter)
  if (saved) return saved
  const id = createId()
  await storage.setItem(STORAGE_KEYS.voter, id)
  return id
}
