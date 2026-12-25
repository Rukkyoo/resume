export type NavItem = {
  label: string;
  href: string;
  external?: boolean;
};

export const landingNavItems: NavItem[] = [
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Features', href: '#features' },
  { label: 'Example', href: '#demo' },
];
