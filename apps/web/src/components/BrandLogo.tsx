import Image from 'next/image';
import styles from './BrandLogo.module.css';

export function BrandLogo() {
  return (
    <span className={styles.brand} role="img" aria-label="너의 대학은.">
      <Image
        src="/logo.svg"
        width={28}
        height={28}
        alt=""
        className={styles.mark}
      />
      <span className={styles.wordmark} aria-hidden="true">
        너의 대학은.
      </span>
    </span>
  );
}
