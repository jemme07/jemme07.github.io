export type NavItem = {
  href: string;
  label: string;
};

export const navigation: NavItem[] = [
  { href: '/research', label: 'Research' },
  { href: '/simulations', label: 'Simulations' },
  { href: '/data-science', label: 'Data Science' },
  { href: '/outreach', label: 'Outreach' },
  { href: '/about', label: 'About' },
];
