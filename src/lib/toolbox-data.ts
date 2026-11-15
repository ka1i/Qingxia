export type ToolCategory = {
  id: string;
  name: string;
  description: string;
  icon: string;
};
export type ToolboxTool = {
  id: string;
  name: string;
  /** 排序名保留英文，中文使用完整拼音；不用于界面显示。 */
  sortName: string;
  description: string;
  categoryId: string;
  keywords: string[];
  icon: string;
};

// 中文名称按完整拼音、英文名称按英文排序；显式编排以保持中英文混排一致。
export const categories: ToolCategory[] = [
  {
    id: "ai",
    name: "AI 工具",
    description: "创作编排、提示词参考与文本 Token 分析",
    icon: "bot",
  },
  {
    id: "convert",
    name: "编码转换",
    description: "Base64 与 URL 编码转换",
    icon: "arrows",
  },
  {
    id: "design",
    name: "设计工具",
    description: "分辨率、画面比例与尺寸换算",
    icon: "palette",
  },
];

const toolDefinitions: ToolboxTool[] = [
  {
    id: "drama-prompts",
    name: "短剧提示词",
    sortName: "duanjutishici",
    description: "编排角色、场景、道具与分镜提示词，涵盖设定、动作、首尾帧和镜头接续",
    categoryId: "ai",
    keywords: ["短剧", "漫剧", "剧本", "分镜", "角色", "三视图", "提示词", "视频", "表情", "场景", "道具", "动作", "首尾帧", "镜头接续"],
    icon: "clapperboard",
  },
  {
    id: "base64",
    name: "Base64 编解码",
    sortName: "Base64 bianjiema",
    description: "UTF-8 字符串与 Base64 双向转换，支持 Base64URL",
    categoryId: "convert",
    keywords: ["base64", "base64url", "data url", "encode", "decode", "字符串"],
    icon: "binary",
  },
  {
    id: "url-encode",
    name: "URL 编解码",
    sortName: "URL bianjiema",
    description: "支持完整 URL 与 URL 组件的 UTF-8 百分号编码、解码",
    categoryId: "convert",
    keywords: ["url", "链接", "百分号"],
    icon: "link",
  },
  {
    id: "aspect",
    name: "分辨率计算",
    sortName: "fenbianlvjisuan",
    description: "计算总像素，按比例与资源倍数换算尺寸，对照常见分辨率规格",
    categoryId: "design",
    keywords: ["宽高比", "比例", "分辨率", "像素", "总像素", "尺寸", "等比例缩放", "资源倍数", "1x", "2x", "3x", "2K", "4K", "8K"],
    icon: "scaling",
  },
  {
    id: "prompt-library",
    name: "提示词库",
    sortName: "tishiciku",
    description: "按创作主题查找图片与视频提示词，选择方案并复制使用",
    categoryId: "ai",
    keywords: ["prompt", "prompts", "提示词", "图片", "视频", "案例", "LLM"],
    icon: "library",
  },
  {
    id: "token-count",
    name: "Token 计数",
    sortName: "Token jishu",
    description: "统计文本的 Token 数和字符数，查看分词结果与 Token IDs",
    categoryId: "ai",
    keywords: ["token", "tokenizer", "分词", "上下文", "LLM"],
    icon: "hash",
  },
];

const nameCollator = new Intl.Collator("en", {
  sensitivity: "base",
  numeric: true,
});

export function sortToolsByName(items: readonly ToolboxTool[]): ToolboxTool[] {
  return [...items].sort((a, b) => nameCollator.compare(a.sortName, b.sortName));
}

export const tools: ToolboxTool[] = sortToolsByName(toolDefinitions);

const featuredIds = ["aspect"];
export const getTool = (id: string) => tools.find((tool) => tool.id === id);
export const getCategory = (id: string) =>
  categories.find((category) => category.id === id);
export function groupToolsByCategory(items: readonly ToolboxTool[]) {
  return categories
    .map((category) => ({
      category,
      tools: items.filter((tool) => tool.categoryId === category.id),
    }))
    .filter((group) => group.tools.length > 0);
}
export function searchTools(query: string): ToolboxTool[] {
  const needle = query.trim().toLocaleLowerCase();
  if (!needle) return tools;
  const ranked = tools.map((tool, index) => {
    const name = tool.name.toLocaleLowerCase();
    const content = [
      tool.description,
      getCategory(tool.categoryId)?.name,
      ...tool.keywords,
    ]
      .join(" ")
      .toLocaleLowerCase();
    return {
      tool,
      index,
      rank:
        name === needle
          ? 0
          : name.includes(needle)
            ? 1
            : content.includes(needle)
              ? 2
              : 3,
    };
  });
  return ranked
    .filter((item) => item.rank < 3)
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map((item) => item.tool);
}
export function getQuickOpenTools(
  recent: readonly string[],
  favorites: readonly string[],
): ToolboxTool[] {
  return [
    ...new Set([
      ...recent,
      ...favorites,
      ...featuredIds,
      ...tools.map((tool) => tool.id),
    ]),
  ]
    .flatMap((id) => {
      const tool = getTool(id);
      return tool ? [tool] : [];
    })
    .slice(0, 8);
}
