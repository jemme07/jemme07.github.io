export type NavItem = {
  href: string;
  label: string;
};

export const navigation: NavItem[] = [
  { href: '/', label: 'Home' },
  { href: '/research', label: 'Research' },
  { href: '/explainers', label: 'Explainers' },
  { href: '/f1', label: 'F1 / Data Science' },
  { href: '/notes', label: 'Notes' },
  { href: '/about', label: 'About' },
];
