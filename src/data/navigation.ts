export type NavItem = {
  href: string;
  label: string;
};

export const navigation: NavItem[] = [
  { href: '/', label: 'Home' },
  { href: '/f1', label: 'F1 & Applied ML' },
  { href: '/research', label: 'Research' },
  { href: '/publications', label: 'Publications' },
  { href: '/outreach', label: 'Outreach & Media' },
  { href: '/cv', label: 'Experience & CV' },
  { href: '/about', label: 'About Me' },
];
