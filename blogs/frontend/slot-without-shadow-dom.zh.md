---
tags: ["前端"]
---

# 没有 Shadow DOM 使用 slot

```svelte
<svelte:options customElement={{ tag: "example", shadow: "none" }} />

<div
  {@attach (slot) => {
    slot.appendChild($host().firstElementChild!);
  }}
></div>
```
