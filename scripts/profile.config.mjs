// Everything personal lives here. Edit it, push to main, and the workflow redraws the cards.
// Icon names come from scripts/data/icons.json (Simple Icons and Lucide, the sets behind React Icons).
export const profile = {
  owner: 'XSaitoKung2X',
  handle: 'XSaitoKung2X',
  tagline: 'Mark, software developer from Germany',
  closing: 'Always learning. Always building.',
  builds: [
    { label: 'Discord bots', icon: 'discord' },
    { label: 'Websites', icon: 'panels-top-left' },
    { label: 'CLIs', icon: 'terminal' },
    { label: 'Tools', icon: 'wrench' },
  ],
};

export const stack = [
  {
    id: 'languages', title: 'Languages', icon: 'code-xml',
    items: [['TypeScript', 'typescript'], ['JavaScript', 'javascript'], ['Java', 'openjdk'], ['Rust', 'rust'], ['Python', 'python'], ['PHP', 'php'], ['SQL', 'database']],
  },
  {
    id: 'frontend', title: 'Frontend', icon: 'panels-top-left',
    items: [['React', 'react'], ['Next.js', 'nextdotjs'], ['Vite', 'vite'], ['CSS', 'css'], ['Tailwind CSS', 'tailwindcss'], ['Vue.js', 'vuedotjs'], ['HTML', 'html5']],
  },
  {
    id: 'backend', title: 'Backend & data', icon: 'server',
    items: [['Node.js', 'nodedotjs'], ['Bun', 'bun'], ['Fastify', 'fastify'], ['Better Auth', 'betterauth'], ['PostgreSQL', 'postgresql'], ['Redis', 'redis']],
  },
  {
    id: 'infrastructure', title: 'Infrastructure', icon: 'container',
    items: [['Linux', 'linux'], ['Docker', 'docker'], ['Proxmox', 'proxmox'], ['Git', 'git'], ['GitHub Actions', 'githubactions']],
  },
];

// Optional extras per public repository, keyed by lowercase name.
// The description is only used while the repository has none on GitHub.
export const projectExtras = {
  disclaude: {
    description: 'Shows what Claude Code is doing as Discord Rich Presence, with live token metrics and a local dashboard. Private by default.',
    art: 'assets/art/disclaude.svg',
  },
};

// Shown next to the last project when the number of projects is odd.
export const more = {
  title: 'More to come',
  description: 'New open-source projects land here as soon as they are ready for a public release.',
  action: 'All repositories',
};
