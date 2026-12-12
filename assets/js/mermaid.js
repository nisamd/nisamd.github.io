// Draws ```mermaid code blocks with the self-hosted Mermaid in static/mermaid/,
// colored from the site's CSS variables and redrawn when the theme changes.
import mermaid from '/mermaid/mermaid.esm.min.mjs';

const root = document.documentElement;
const blocks = [...document.querySelectorAll('pre.mermaid')];
blocks.forEach((el) => { el.dataset.source = el.textContent; });

const draw = async () => {
  const css = getComputedStyle(root);
  const v = (name) => css.getPropertyValue(name).trim();
  mermaid.initialize({
    startOnLoad: false,
    theme: 'base',
    look: 'classic',
    fontFamily: v('--sans'),
    themeVariables: {
      darkMode: css.colorScheme === 'dark',
      background: v('--bg'),
      fontFamily: v('--sans'),
      primaryColor: v('--surface'),
      primaryTextColor: v('--text'),
      primaryBorderColor: v('--accent'),
      secondaryColor: v('--inline-code-bg'),
      tertiaryColor: v('--bg'),
      lineColor: v('--muted'),
      textColor: v('--text'),
      clusterBkg: v('--accent-soft'),
      clusterBorder: v('--border'),
      edgeLabelBackground: v('--bg'),
    },
  });
  blocks.forEach((el) => {
    el.removeAttribute('data-processed');
    el.textContent = el.dataset.source;
  });
  await mermaid.run({ nodes: blocks });
  blocks.forEach(addBackArrows);
};

// Mermaid has no one-way backwards link: "A <-.- B" is drawn with no arrowhead.
// It's still useful (it lays out like A --> B), so put the arrowhead back at A.
const addBackArrows = (el) => {
  const marker = el.querySelector('svg marker[id$="-pointStart"]');
  if (!marker) return;
  const links = el.dataset.source.matchAll(/^\s*(\w+)\s*<[-.=]{2,}(?:\|[^|\n]*\|)?\s*(\w+)\s*$/gm);
  for (const [, from, to] of links) {
    el.querySelectorAll(`path[data-id^="L_${from}_${to}_"]`)
      .forEach((path) => path.setAttribute('marker-start', `url(#${marker.id})`));
  }
};

draw();
new MutationObserver(draw).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', draw);
