import type { Messages } from "./en";

export default {
  title: "澪依的博客",
  description: "TODO",
  nav: { home: "首页", blogs: "文章", tags: "标签", language: "语言" },
  home: { posts: "文章", allPosts: "全部文章 →", tags: "标签", allTags: "全部标签 →" },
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
