interface Entry {
  text?: string;
  link?: string;
  items?: Array<Entry>;
}

export function breadcrumbs(
  relativePath: string,
  title: string,
  sidebar: Array<Entry>,
) {
  const path =
    '/' + relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '');
  const trail = [{text: 'relwolf', link: '/'}];

  for (const group of sidebar) {
    const child = group.items?.find(item => item.link === path);

    if (child && group.link && group.text) {
      trail.push({text: group.text, link: group.link});
    }

    if (child || group.link === path) {
      title = child?.text ?? group.text ?? title;
      break;
    }
  }

  return [...trail, {text: title, link: ''}];
}
