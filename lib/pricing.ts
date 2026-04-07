const MODEL_PRICING: Record<string, {
  input: number;
  cacheCreation: number;
  cacheRead: number;
  output: number;
}> = {
  "claude-sonnet": { input: 3, cacheCreation: 3.75, cacheRead: 0.30, output: 15 },
  "claude-opus": { input: 15, cacheCreation: 18.75, cacheRead: 1.50, output: 75 },
  "claude-haiku": { input: 0.80, cacheCreation: 1.0, cacheRead: 0.08, output: 4 },
  "codex": { input: 2, cacheCreation: 0, cacheRead: 0.50, output: 8 },
};

function getModelFamily(model: string): string {
  if (model.startsWith("claude-opus")) return "claude-opus";
  if (model.startsWith("claude-haiku")) return "claude-haiku";
  if (model === "codex" || model.startsWith("gpt-")) return "codex";
  return "claude-sonnet";
}

export interface TokenUsage {
  model: string;
  input_tokens: number;
  output_tokens: number;
  cache_creation_tokens: number;
  cache_read_tokens: number;
}

export function calculateCost(usage: TokenUsage): number {
  const pricing = MODEL_PRICING[getModelFamily(usage.model)];
  if (!pricing) return 0;

  return (
    (usage.input_tokens * pricing.input) / 1_000_000 +
    (usage.cache_creation_tokens * pricing.cacheCreation) / 1_000_000 +
    (usage.cache_read_tokens * pricing.cacheRead) / 1_000_000 +
    (usage.output_tokens * pricing.output) / 1_000_000
  );
}

export function calculateTotalTokens(usage: Omit<TokenUsage, "model">): number {
  return (
    usage.input_tokens +
    usage.output_tokens +
    usage.cache_creation_tokens +
    usage.cache_read_tokens
  );
}

export function formatTokens(tokens: number): string {
  if (tokens >= 1_000_000_000_000) return `${(tokens / 1_000_000_000_000).toFixed(1)}T`;
  if (tokens >= 1_000_000_000) return `${(tokens / 1_000_000_000).toFixed(1)}B`;
  if (tokens >= 1_000_000) return `${(tokens / 1_000_000).toFixed(1)}M`;
  if (tokens >= 1_000) return `${(tokens / 1_000).toFixed(1)}K`;
  return tokens.toString();
}

export function formatCost(cost: number): string {
  if (cost >= 1_000) return `$${(cost / 1_000).toFixed(1)}K`;
  if (cost >= 100) return `$${cost.toFixed(0)}`;
  if (cost >= 1) return `$${cost.toFixed(1)}`;
  return `$${cost.toFixed(2)}`;
}
