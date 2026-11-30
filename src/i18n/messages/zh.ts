import type { Messages } from "./en";

export default {
  title: "澪依的博客",
  nav: { home: "首页", blogs: "文章", tags: "标签", language: "语言" },
  home: {
    greeting: "你好～我是澪依！",
    welcome: "欢迎来到我的博客，希望你喜欢这里～",
    socials: "社交链接",
    email: "邮箱",
    zhihu: "知乎",
    xiaohongshu: "小红书",
    douyin: "抖音",
    posts: (n) => `文章（${n}）`,
    allPosts: "全部文章 →",
    tags: (n) => `标签（${n}）`,
    allTags: "全部标签 →",
  },
  blogs: { title: "全部文章", empty: "暂无文章。" },
  tags: { title: "标签", empty: "暂无标签。" },
  code: { copy: "复制", copied: "已复制", collapse: "折叠", expand: "展开" },
  callout: { note: "备注", tip: "提示", important: "重要", warning: "警告", caution: "危险" },
  toc: { title: "本页目录" },
  search: { label: "搜索", unavailable: "搜索仅在构建后的站点中可用。" },
  image: { preview: "图片预览" },
  tag: {
    title: (tag) => `#${tag}`,
    count: (n) => `${n} 篇文章`,
  },
} satisfies Messages;
