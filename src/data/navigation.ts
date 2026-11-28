export type NavItem = {
  href: string;
  label: string;
};

export const navigation: NavItem[] = [
  { href: '/', label: 'Overview' },
  { href: '/f1', label: 'F1 & Applied ML' },
  { href: '/research', label: 'Research' },
  { href: '/publications', label: 'Publications' },
  { href: '/outreach', label: 'Outreach & Media' },
  { href: '/about', label: 'Experience & CV' },
  { href: '/about-me', label: 'About Me' },
];
