import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { firestore } from './firebaseConfig';

type PublicProfileUpdates = {
  displayName?: string;
  username?: string;
  bio?: string;
  avatarUrl?: string;
  coverUrl?: string;
  profileVibes?: Record<string, number>;
  discoverable?: boolean;
};

const cleanText = (value: unknown, maxLength: number) =>
  typeof value === 'string' ? value.trim().slice(0, maxLength) : '';

const cleanImageUrl = (value: unknown) => {
  const url = cleanText(value, 2048);
  return /^https:\/\//i.test(url) ? url : '';
};

const cleanVibes = (value: unknown) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};

  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .filter(([key, count]) => key.length <= 8 && Number.isInteger(count) && Number(count) >= 0)
      .slice(0, 16)
      .map(([key, count]) => [key, Math.min(Number(count), 1_000_000)])
  );
};

/**
 * Writes an allowlisted discovery projection. Private account fields such as
 * email, phone, exact location, date of birth, wallet balance, and passwords
 * are intentionally never copied into publicProfiles.
 */
export async function syncPublicProfile(uid: string, updates: PublicProfileUpdates = {}) {
  if (!uid) throw new Error('A signed-in user ID is required.');

  const profileRef = doc(firestore, 'publicProfiles', uid);
  const existingSnap = await getDoc(profileRef);
  const existing = existingSnap.exists() ? existingSnap.data() : {};
  const merged = { ...existing, ...updates };

  const displayName = cleanText(merged.displayName || merged.username, 60) || 'Pivvo User';
  const username = cleanText(merged.username, 30) || displayName.toLowerCase();

  const publicProfile = {
    uid,
    displayName,
    displayNameLower: displayName.toLowerCase(),
    username,
    usernameLower: username.toLowerCase(),
    bio: cleanText(merged.bio, 300),
    avatarUrl: cleanImageUrl(merged.avatarUrl),
    coverUrl: cleanImageUrl(merged.coverUrl),
    profileVibes: cleanVibes(merged.profileVibes),
    discoverable: typeof merged.discoverable === 'boolean' ? merged.discoverable : true,
    updatedAt: serverTimestamp(),
  };

  // Replace the document so fields outside the public allowlist cannot linger.
  await setDoc(profileRef, publicProfile);
  return publicProfile;
}
