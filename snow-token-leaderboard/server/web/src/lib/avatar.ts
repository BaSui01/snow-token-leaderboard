const AVATAR_HUES = [158, 202, 262, 24, 342, 118, 288, 44];

export function avatarColor(seed: string): string {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) % 100000;
  }
  const hue = AVATAR_HUES[hash % AVATAR_HUES.length];
  return `hsl(${hue} 44% 42%)`;
}

export function avatarInitial(name: string): string {
  const trimmed = name.trim();
  return trimmed.length > 0 ? trimmed.charAt(0) : '?';
}
