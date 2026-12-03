import { FaInstagram, FaTiktok } from 'react-icons/fa6';
import { MdAlternateEmail } from 'react-icons/md';
import { SOCIALS } from '@/lib/content';

export default function Socials({ size = 22, className = 'socials' }) {
  const items = [
    { href: SOCIALS.instagram, label: 'Instagram', Icon: FaInstagram },
    { href: SOCIALS.tiktok, label: 'TikTok', Icon: FaTiktok },
    { href: `mailto:${SOCIALS.email}`, label: 'E-mail', Icon: MdAlternateEmail },
  ];
  return (
    <ul className={className}>
      {items.map(({ href, label, Icon }) => (
        <li key={label}>
          <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" aria-label={label}>
            <Icon size={size} />
          </a>
        </li>
      ))}
    </ul>
  );
}
