# 星枢跃者 · CHRONO HOP

一款零运行时依赖、纯代码构建的原创 **2D 横版像素风双界平台冒险游戏**（HTML5 Canvas + Web Audio API 芯片音乐合成器），已原生适配 **Cloudflare Workers Static Assets** 一键部署。

## 核心亮点

- **经典马里奥手感 + 现代平台进阶操控**：土狼时间（Coyote Time）、跳跃预输入缓冲、可变跳高、滞空减重、顶角修正（Corner Correction）、贴墙滑行与蹬墙跳、挤压拉伸（Squash & Stretch）、打击顿帧（Hitstop）与 5 节点像素围巾物理拖尾。
- **核心机制「阳界 ☀ / 月界 ☾」瞬时双界切换（支持空中切换）**：
  - **阳界 ☀**：金琥珀方块实体化、阳光清脆重力、烈焰活跃。
  - **月界 ☾**：星辉晶桥实体化、低重力漂浮、**水面瞬间冻结成可奔跑滑行的星光冰镜**、月界上升气流激活，并实时触发 Web Audio 音乐滤镜与星铃和声变换！
- **三大原创变身形态**：
  - **🔥 烈阳形态（Sunflame）**：发射弹跳烈阳火球，照亮漆黑洞窟并引爆炸弹箱。
  - **⚡ 雷羽形态（Voltwing）**：二段跳 + 金币磁吸 + 闪电冲刺麻痹附近敌人。
  - **🛡 巨岩形态（Titancore）**：结晶护盾防伤 + 地震冲击波下砸。
- **高互动物理世界 & 实时 2D 动态光照**：弹簧阻尼摇曳草地、1D 波动方程水池/岩浆、甲壳虫保龄球连击、炸弹箱爆破密室、冲刺弹反红球（PARRY）、HD-2D 原生高清 UI/路牌渲染层。
- **4 个完整手工设计关卡 + 三阶段多关节 Boss 战**：`1-1 晨曦翠谷` → `1-2 暮光晶窟` → `1-3 苍穹发条城` → `1-4 日蚀圣殿 · 克洛诺斯机神`。
- **内置「炫技实验室（Tab）」**：一键切换形态、传送关卡、`0.5x` 慢动作摄影、碰撞箱/速度矢量视图、实时光照开关与双语切换。

## 部署到 Cloudflare Workers

项目采用 Cloudflare Workers Static Assets 架构（[wrangler.toml](./wrangler.toml) + [worker/index.js](./worker/index.js) + `public/`）。

### 方式一：Cloudflare Dashboard Git 自动部署（推荐）
1. 在 Cloudflare Dashboard 进入 **Workers & Pages → Create → Workers → Connect to Git**。
2. 选择本仓库，保持默认构建设置（无需构建命令，Deploy command：`npx wrangler deploy`）。
3. 点击部署即可获得全球边缘加速的 `*.workers.dev` 访问地址。

### 方式二：Wrangler CLI 本地部署
```bash
npm install
npx wrangler login
npm run deploy
```

## 本地开发运行

无需安装依赖即可直接启动本地预览：
```bash
npm start
# 访问 http://127.0.0.1:4820
```

或使用 Cloudflare Workers 本地模拟环境：
```bash
npm install
npm run dev
```

## 按键操作

| 按键 | 功能 |
|---|---|
| `A / D` 或 `← / →` | 移动 / 惯性急停 |
| `Space / W / ↑ / Z` | 跳跃 / 蹬墙跳 / 二段跳（雷羽） |
| `Shift / E / K / C` | **阳界 ☀ / 月界 ☾ 双界切换** |
| `X / J / Enter` | 星光冲刺（破砖、弹反红球）/ 烈阳火球 |
| `空中 S / ↓` | 重击下砸（碎砖、震飞敌人、超级弹簧跳） |
| `P / Esc` / `R` / `M` | 暂停 / 重开本关 / 静音开关 |
| `Tab` | 打开「炫技实验室 / Engine Lab」 |
