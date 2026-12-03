// Renders BUCKET_LIST (from items.js) as nested, collapsible lists.

// Count leaf goals only, so a parent with sub-items isn't double-counted.
// An item with a `target` counts as `target` goals, of which its done
// children (up to the target) are complete.
function countItems(items) {
  let total = 0;
  let done = 0;
  for (const item of items) {
    const children = item.children || [];
    if (item.target) {
      total += item.target;
      done += Math.min(children.filter(isComplete).length, item.target);
    } else if (children.length) {
      const sub = countItems(children);
      total += sub.total;
      done += sub.done;
    } else {
      total += 1;
      if (item.done) done += 1;
    }
  }
  return { total, done };
}

function isComplete(item) {
  if (item.done) return true;
  const children = item.children || [];
  if (item.target) {
    return children.filter(isComplete).length >= item.target;
  }
  if (children.length) return children.every(isComplete);
  return false;
}

// "2026-04-26" -> "Apr 26, 2026"
function formatDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderItem(item) {
  const li = el("li", "item");
  const complete = isComplete(item);
  if (complete) li.classList.add("done");

  const label = el("div", "label");
  label.append(el("span", "mark", complete ? "✓" : ""));

  const text = el("div", "text");
  text.append(el("span", "title", item.title));
  if (item.note) text.append(el("span", "note", item.note));
  if (item.date) {
    text.append(el("span", "date", `Completed ${formatDate(item.date)}`));
  }
  label.append(text);

  const children = item.children || [];
  if (item.target && !children.length) {
    label.append(el("span", "count", `0/${item.target}`));
    li.append(label);
  } else if (children.length) {
    const { total, done } = countItems([item]);
    label.append(el("span", "count", `${done}/${total}`));

    const details = el("details");
    const summary = el("summary");
    summary.append(label);
    details.append(summary, renderList(children));
    li.append(details);
  } else {
    li.append(label);
  }
  return li;
}

function renderList(items) {
  const ul = el("ul", "list");
  for (const item of items) ul.append(renderItem(item));
  return ul;
}

function renderCategory(category) {
  const section = el("section", "category");
  const { total, done } = countItems(category.items);

  const head = el("div", "category-head");
  head.append(el("h2", null, category.name));
  head.append(el("span", "count", `${done}/${total}`));
  section.append(head);

  const bar = el("div", "bar");
  const fill = el("div", "bar-fill");
  fill.style.width = total ? `${(done / total) * 100}%` : "0%";
  bar.append(fill);
  section.append(bar);

  section.append(renderList(category.items));
  return section;
}

const container = document.getElementById("categories");
for (const category of BUCKET_LIST) container.append(renderCategory(category));

const all = countItems(BUCKET_LIST.flatMap((c) => c.items));
document.getElementById("summary").textContent =
  `${all.done} of ${all.total} goals complete`;
