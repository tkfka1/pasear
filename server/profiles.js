// Agent profiles are launch setups the host owner saved in Paseo: provider,
// model, mode, thinking level, optional features and system prompt, plus notes
// on when to use them. Only these fields leave this module. Daemon config also
// holds credentials and private settings that must never reach a chat.

const text = (value) => typeof value === "string" && value.length > 0 ? value : null;
const record = (value) => value && typeof value === "object" && !Array.isArray(value) ? value : {};

// The daemon stores a profile's features in `options` and mirrors them in
// `featureValues` for older clients. Both are read, and an explicit `options`
// key wins, as it does on the daemon.
function features(profile) {
  const values = { ...record(profile.featureValues), ...record(profile.options) };
  return Object.keys(values).length ? values : null;
}

const saved = (profile) => !!profile && typeof profile === "object"
  && !!text(profile.id) && typeof profile.name === "string" && !!text(profile.provider);

export function compactProfile({ id, name, provider, model, modeId, thinkingOptionId, notes }) {
  const selected = text(model);
  return {
    id, name,
    provider: selected ? (selected.startsWith(`${provider}/`) ? selected : `${provider}/${selected}`) : provider,
    modeId: text(modeId),
    thinkingOptionId: text(thinkingOptionId),
    notes: text(notes),
  };
}

// The profile an agent was started with, for the chat to report back.
export function appliedProfile(profile) {
  const { notes, ...applied } = compactProfile(profile);
  return applied;
}

export async function savedAgentProfiles(api) {
  const { config } = await api.config.get();
  // Daemons without agent profiles omit the field.
  const profiles = Array.isArray(config?.agentProfiles) ? config.agentProfiles : [];
  return profiles.filter(saved);
}

// A profile is launch configuration only. Its notes guide the choice; the task
// itself always comes from the user's prompt.
export function profileLaunchConfig(profile, provider) {
  const config = { provider };
  const modeId = text(profile.modeId);
  const thinkingOptionId = text(profile.thinkingOptionId);
  const systemPrompt = typeof profile.systemPrompt === "string" && profile.systemPrompt.trim() ? profile.systemPrompt : null;
  const featureValues = features(profile);
  if (modeId) config.modeId = modeId;
  if (thinkingOptionId) config.thinkingOptionId = thinkingOptionId;
  if (systemPrompt) config.systemPrompt = systemPrompt;
  if (featureValues) config.featureValues = featureValues;
  return config;
}
