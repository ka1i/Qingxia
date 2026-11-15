export const tasks = [
  { id: "character", group: "角色", label: "设定", title: "角色设定", output: "image", usesFrame: false, hint: "描述角色身份、性格或故事背景", instruction: "根据创作设定设计一位可用于短剧的原创角色，制作完整全身角色设定图。将性格与身份转化为可观察的外貌、服装、姿态和辨识细节；保留明确给出的特征，对未指定细节做协调的创作补充。" },
  { id: "character-sheet", group: "角色", label: "三视图", title: "角色三视图", output: "image", usesFrame: false, hint: "描述角色，或粘贴已有角色设定", instruction: "制作同一原创角色的正面、侧面、背面全身三视图。未指定排版时，横向排列；横向排列时，头顶、脚底与关键关节对齐。保持外貌、体型、服装、配饰和配色一致，只改变观察方向。未指定背景时，使用简洁背景。确保轮廓完整且视图互不遮挡。" },
  { id: "expressions", group: "角色", label: "表情", title: "表情设定", output: "image", usesFrame: false, hint: "粘贴角色外貌设定，可补充需要的表情", instruction: "制作同一角色的表情设定图。未指定表情时，分别展示平静、喜悦、惊讶、愤怒、悲伤、犹豫六种表情。保持视角、光线、五官比例与发型一致，用眉眼、嘴部和视线变化区分表情。" },
  { id: "wardrobe", group: "角色", label: "服装", title: "服装方案", output: "image", usesFrame: false, hint: "描述角色与穿着场合", instruction: "为同一角色设计适合故事与场合的服装方案。未指定数量时展示三套方案，保持角色外貌、体型、视角和姿态一致，清楚表现服装结构、材质、配色与配饰，避免用改变人物外貌区分方案。" },
  { id: "character-pose", group: "角色", label: "动作姿态", title: "角色动作姿态", output: "image", usesFrame: false, hint: "描述角色及需要表现的动作或姿态", instruction: "制作同一角色的动作姿态设定图，表现重心、关节方向、肢体受力与接触关系。未指定动作时展示站立、坐姿与行走，各姿态清晰区分且互不遮挡。保持角色外貌、体型、服装与配饰一致，这是静态姿态设定，不是动作视频。" },
  { id: "interaction", group: "角色", label: "多人互动", title: "角色多人互动", output: "image", usesFrame: true, hint: "描述参与角色、相互关系和互动事件", instruction: "创作一张表现多人互动的静态画面。明确各角色的身份特征、相对位置、视线、身体接触与道具归属，用清晰姿态表现当前互动。保持各自外貌、服装和配饰独立，避免交换人物特征、混淆肢体或合并角色。不把连续事件堆叠为多格画面。" },
  { id: "location", group: "场景与道具", label: "设定", title: "场景设定", output: "image", usesFrame: true, hint: "描述故事地点、时代与氛围", instruction: "设计适合短剧拍摄的场景设定图。将创作设定落实为空间布局、出入口、主要物件、材质与光线，清晰交代空间关系，并为人物活动保留合理区域。未指定的细节可围绕故事用途补充。" },
  { id: "location-views", group: "场景与道具", label: "多角度", title: "场景多角度", output: "image", usesFrame: false, hint: "粘贴同一场景的空间设定", instruction: "制作同一场景的多角度视图。未指定视角时，制作正面、反向与侧面视角图。保持建筑结构、出入口、家具、标志物及光源位置一致，确保不同视角在空间上能够对应，避免把每个视角重新设计为不同地点。各视角单独成图。" },
  { id: "lighting", group: "场景与道具", label: "昼夜变化", title: "场景昼夜变化", output: "image", usesFrame: false, hint: "描述场景，可指定需要的时段", instruction: "制作同一场景在不同时段的版本，未指定时段时输出日间与夜间两版。固定观察位置、构图、建筑结构及物件位置，只改变合理的自然光、人工光与环境氛围。各时段单独成图。" },
  { id: "prop", group: "场景与道具", label: "道具", title: "道具设定", output: "image", usesFrame: false, hint: "描述道具用途、时代背景及故事关联", instruction: "设计用于短剧的道具设定图，清楚表现轮廓、尺寸关系、材质、配色与关键辨识细节。未指定展示方式时，以完整主视图配合必要的细节展示。造型与故事时代、使用者及使用场景协调，避免将视觉概念描述为经过验证的工程性能。" },
  { id: "breakdown", group: "分镜", label: "剧本拆解", title: "剧本拆解", output: "text", usesFrame: false, hint: "粘贴已有剧本或一段故事", instruction: "将提供的剧本或故事拆解为可执行的短剧分镜建议。先列出角色与场景，再按剧情顺序输出镜头表：镜头编号、场景、出场角色、景别与构图、动作过程、对白、运镜、建议时长、接续注意事项。每个镜头聚焦一个清晰事件，保持人物动机与空间关系连续。已有对白保持原文；新增桥段、对白或设定明确标为建议，缺失且影响剧情的信息列为待确认。" },
  { id: "shot-image", group: "分镜", label: "画面", title: "分镜画面", output: "image", usesFrame: true, hint: "描述一个镜头中的人物、地点和事件", instruction: "创作一张短剧分镜画面。根据当前事件选择合适的景别、机位与构图，用单一清晰画面表现关键姿态和人物关系。保留已给出的角色、服装、场景与道具特征，不把连续动作堆叠成多格画面。" },
  { id: "shot-video", group: "分镜", label: "视频", title: "分镜视频", output: "video", usesFrame: true, hint: "描述单个镜头，可补充起始画面与动作", instruction: "制作一个连续的短剧视频镜头。围绕当前事件安排动作的起始、变化与结束，使人物表演、视线、镜头运动和环境变化相互配合。保持角色外貌、服装、道具、光线及空间关系连续，避免在一个镜头中安排过多事件。已有对白逐字保留并明确说话者；未指定对白时不自行添加。" },
  { id: "keyframes", group: "分镜", label: "首尾帧", title: "分镜首尾帧", output: "image", usesFrame: true, hint: "描述同一镜头的开始与结束状态", instruction: "为同一个连续镜头设计首帧与尾帧，输出两张独立图像，不是视频。两张图像采用相同画幅，分别呈现动作开始与结束的明确状态；保持角色身份、服装、道具及场景结构一致。人物位移、姿态和视角变化应在物理上能够连续衔接，光线变化符合时间与环境。首尾帧单独成图，不拼接为一张画面。" },
  { id: "continuity", group: "分镜", label: "接续", title: "镜头接续", output: "text", usesFrame: false, hint: "粘贴前后镜头的描述或已有分镜表", instruction: "分析前后镜头并输出文字形式的接续建议，不生成图像或视频。检查人物位置、视线方向、轴线、动作阶段、道具状态及光线是否连贯；逐项指出已有衔接、可能冲突与具体调整建议。保留已给出的剧情和对白，不擅自改写；缺失且影响判断的信息标为待确认，不虚构已提供的镜头信息。" },
] as const;
export type TaskId = typeof tasks[number]["id"];
export const defaultFormat = "9:16";
export type PromptInput = { context: string; style: string; format: string; detail: string };

export const taskTags: Record<TaskId, readonly string[]> = {
  "character-pose": ["站姿", "坐姿", "行走", "奔跑", "蹲姿", "转身", "失衡", "腾跃"],
  "interaction": ["对视", "对峙", "递物", "拥抱", "并肩", "搀扶", "追逐"],
  "prop": ["木质", "金属", "玻璃", "磨损", "复古", "未来感", "手工感"],
  "keyframes": ["姿态变化", "视线转移", "进入画面", "离开画面", "景别变化", "固定机位"],
  "continuity": ["动作接续", "视线匹配", "同轴线", "匹配剪辑", "正反打", "方向一致"],
  "character-sheet": ["超写实", "半写实", "Q版", "拟人化", "风格化", "机械仿生"],
  "character": ["超写实", "半写实", "Q版", "拟人化", "机械仿生", "奇幻生物", "复古", "未来感"],
  "expressions": ["微表情", "夸张表情", "喜剧感", "克制表演", "情绪递进", "自然真实"],
  "wardrobe": ["古风", "现代", "机能风", "复古", "未来感", "日常休闲", "正式礼服", "舞台感"],
  "location": ["废土", "赛博朋克", "复古", "梦幻", "极简", "自然原生态", "工业风", "奇幻"],
  "location-views": ["室内", "街巷", "自然环境", "建筑空间", "庭院", "地下空间", "开放广场"],
  "lighting": ["晨雾", "正午硬光", "黄昏", "月光", "霓虹夜景", "阴天散射光", "雨夜", "烛光"],
  "breakdown": ["节奏紧凑", "慢节奏", "悬念递进", "喜剧节奏", "情绪递进", "对话驱动", "动作驱动"],
  "shot-image": ["特写", "中景", "远景", "浅景深", "逆光", "剪影", "低机位", "俯拍"],
  "shot-video": ["跟拍", "环绕", "慢动作", "手持感", "缓慢推进", "固定机位", "拉远", "长镜头"],
};

const requirementPresets = [
  { label: "重心与接触", text: "表现合理的身体重心、关节受力及手脚接触，肢体轮廓清楚，避免交叉遮挡造成歧义。", tasks: ["character-pose", "interaction"] },
  { label: "角色区分", text: "为每位角色保留各自的外貌、服装、站位和道具归属，互动时不交换特征或混淆肢体。", tasks: ["interaction"] },
  { label: "细节展示", text: "需要局部展示时，选取与使用或叙事相关的关键细节；各视图中的造型、材质与磨损位置保持对应。", tasks: ["prop"] },
  { label: "首尾对应", text: "分别交代首帧与尾帧的主体位置、姿态和构图，保证两端之间可连续过渡，不用更换角色或场景代替状态变化。", tasks: ["keyframes"] },
  { label: "轴线检查", text: "检查相邻镜头中角色视线、运动方向与摄影机轴线的关系；需要越轴时给出可理解空间变化的过渡建议。", tasks: ["continuity", "breakdown"] },
  { label: "主体一致性", text: "保持人物的五官、体型、发型、服装和配饰一致，不因视角或表情变化重新设计人物。", tasks: ["character-sheet", "expressions", "character-pose", "interaction", "keyframes", "shot-image", "shot-video"] },
  { label: "材质表现", text: "清楚表现服装、道具或场景中主要材料的纹理、反射和接缝，材质细节与整体风格协调。", tasks: ["character-sheet", "character", "wardrobe", "location", "location-views", "lighting", "prop"] },
  { label: "柔和光影", text: "采用柔和且方向清晰的布光，控制过强高光和深黑阴影，保留主体结构与细节。", tasks: ["character-sheet", "character", "expressions", "wardrobe"] },
  { label: "空间布局", text: "明确出入口、主要物件与人物活动区域的相对位置，保持尺度合理、透视协调。", tasks: ["location", "location-views", "lighting"] },
  { label: "光影匹配", text: "不同视角中保持光源位置、色温和阴影方向在同一空间中对应。", tasks: ["location-views"] },
  { label: "自然光", text: "以符合场景时段的自然光为主要照明，保持合理的投影方向与明暗过渡。", tasks: ["location", "shot-image"] },
  { label: "浅景深", text: "将焦点放在主要人物或关键物件上，背景适度虚化，同时保留理解场景所需的信息。", tasks: ["shot-image"] },
  { label: "微表情", text: "需要细腻表演时，通过眉眼、嘴角与视线的细微变化表现情绪；表演幅度遵循明确指定的风格。", tasks: ["expressions", "shot-video"] },
  { label: "连续运镜", text: "需要运镜时，使用连续且平稳的镜头运动，保持主体可辨识，不用突然切镜代替运动过程；明确要求固定机位时保持摄影机静止。", tasks: ["shot-video"] },
  { label: "声音设计", text: "结合剧情安排环境音、动作音效与必要的声音留白，避免音效遮盖已有对白。", tasks: ["shot-video", "breakdown"] },
  { label: "连续性", text: "检查相邻镜头的人物位置、视线方向、动作接续与道具状态，使切换后的空间和动作能够衔接。", tasks: ["breakdown", "continuity"] },
  { label: "叙事节奏", text: "依据剧情转折安排镜头长短与信息揭示顺序，为关键反应保留时间，避免重复表达同一信息。", tasks: ["breakdown"] },
];

export function getRequirementPresets(id: TaskId) {
  return requirementPresets.filter(preset => preset.tasks.includes(id));
}

export function appendRequirement(detail: string, requirement: string): string {
  if (detail.includes(requirement)) return detail;
  return detail ? `${detail}${detail.endsWith("\n") ? "" : "\n"}${requirement}` : requirement;
}

export function buildPrompt(id: TaskId, input: PromptInput): string {
  if (!input.context.trim()) return "";
  const task = tasks.find(task => task.id === id)!;
  const detail = input.detail.trim();
  const framed = task.usesFrame;
  const defaults = [
    task.instruction,
    framed && !input.format.trim() && `未指定画幅时，使用${defaultFormat}。`,
    task.output !== "text" && "如提供参考图，按指定用途保持参考特征。不额外添加字幕、水印或标识。",
  ].filter(Boolean).join("\n\n");
  return [
    "执行优先级：补充要求 > 明确设置的视觉风格和画幅 > 创作设定 > 默认方案。未明确指定的内容沿用默认方案。",
    `默认方案：\n${defaults}`,
    `创作设定：\n${input.context.trim()}`,
    input.style.trim() && `视觉风格：${input.style.trim()}`,
    framed && input.format.trim() && `画幅：${input.format.trim()}`,
    detail && `补充要求：\n${detail}`,
  ].filter(Boolean).join("\n\n");
}
