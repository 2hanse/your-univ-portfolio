import { ui } from './ui';

export function LoadingDots() {
  return (
    <span aria-hidden="true" className={ui('loading-dots')}>
      ...
    </span>
  );
}
