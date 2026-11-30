const en = {
  title: "MioYi's Blog",
  nav: { home: "Home", blogs: "Blogs", tags: "Tags", language: "Language" },
  home: {
    greeting: "Hi there~ I'm MioYi!",
    welcome: "Welcome to my blog, hope you like it here~",
    socials: "Social links",
    email: "Email",
    zhihu: "Zhihu",
    xiaohongshu: "Xiaohongshu",
    douyin: "Douyin",
    posts: (n: number) => `Posts (${n})`,
    allPosts: "All posts →",
    tags: (n: number) => `Tags (${n})`,
    allTags: "All tags →",
  },
  blogs: { title: "All Posts", empty: "No posts yet." },
  tags: { title: "Tags", empty: "No tags yet." },
  code: { copy: "Copy", copied: "Copied", collapse: "Collapse", expand: "Expand" },
  callout: {
    note: "Note",
    tip: "Tip",
    important: "Important",
    warning: "Warning",
    caution: "Caution",
  },
  toc: { title: "On this page" },
  search: { label: "Search", unavailable: "Search is only available in the built site." },
  image: { preview: "Image preview" },
  tag: {
    title: (tag: string) => `#${tag}`,
    count: (n: number) => (n === 1 ? "1 post" : `${n} posts`),
  },
};

export type Messages = typeof en;
export default en;
