import type { GenerationMode, PromptTopic, PromptVariant } from "./prompts";

export type PromptSort = "newest" | "oldest";
export type PromptFilters = {
  kind: PromptTopic["kind"];
  query: string;
  tags: readonly string[];
  sort: PromptSort;
};
export type TopicMatch = { topic: PromptTopic; variants: readonly PromptVariant[] };

export function summarizeTopic(topic: PromptTopic) {
  const hasGeneral = topic.variants.some(variant => variant.recommendation.kind === "general");
  const models = topic.variants.flatMap(variant => variant.recommendation.kind === "models" ? variant.recommendation.models : []);
  return {
    modelLabels: [...(hasGeneral ? ["通用"] : []), ...new Set(models)],
    modes: [...new Set<GenerationMode>(topic.variants.map(variant => variant.generationMode))],
    count: topic.variants.length,
  } as const;
}

export function filterTopics(topics: readonly PromptTopic[], filters: PromptFilters): TopicMatch[] {
  const terms = filters.query.trim().toLowerCase().split(/\s+/u).filter(Boolean);
  const matches: TopicMatch[] = [];
  for (const topic of topics) {
    if (topic.kind !== filters.kind) continue;
    const context = [topic.title, ...topic.tags].join("\n").toLowerCase();
    const shared = `${context}\n${topic.description.toLowerCase()}`;
    const contents = topic.variants.map(variant => {
      const models = variant.recommendation.kind === "general" ? ["通用"] : variant.recommendation.models;
      return [variant.title, variant.description, variant.text, variant.generationMode, ...models, ...variant.tags].join("\n").toLowerCase();
    });
    // Titles and tags apply to every variant; summary mentions must not hide a specific match.
    const specificTerms = terms.filter(term => !context.includes(term) && contents.some(content => content.includes(term)));
    if (!terms.every(term => specificTerms.includes(term) || shared.includes(term))) continue;
    const variants = topic.variants.filter((variant, index) => {
      const tags = [...topic.tags, ...variant.tags];
      if (filters.tags.length > 0 && !filters.tags.some(tag => tags.includes(tag))) return false;
      return specificTerms.every(term => contents[index].includes(term));
    });
    if (variants.length > 0) matches.push({ topic, variants });
  }
  const latest = (topic: PromptTopic) => Math.max(...topic.variants.map(variant => Date.parse(variant.publishedAt)));
  return matches.sort((a, b) => {
    const delta = latest(a.topic) - latest(b.topic);
    return (filters.sort === "newest" ? -delta : delta) || a.topic.title.localeCompare(b.topic.title, "zh-CN");
  });
}

export function getTopicTags(topics: readonly PromptTopic[], kind: PromptTopic["kind"]): string[] {
  return [...new Set(topics.filter(topic => topic.kind === kind).flatMap(topic => [...topic.tags, ...topic.variants.flatMap(variant => variant.tags)]))];
}
