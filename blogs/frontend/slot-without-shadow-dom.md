---
tags: ["frontend"]
---

# slot without shadow dom

```svelte
<svelte:options customElement={{ tag: "example", shadow: "none" }} />

<div
  {@attach (slot) => {
    slot.appendChild($host().firstElementChild!);
  }}
></div>
```
