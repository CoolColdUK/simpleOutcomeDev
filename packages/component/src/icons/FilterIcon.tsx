import type {IconProps} from './IconProps';

export function FilterIcon({size = 14}: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M4 5h16l-6.2 7.2V19l-3.6-2v-4.8L4 5z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
