'use client';

import { useEffect, useRef } from 'react';
import { ChevronRight } from 'lucide-react';
import { ui } from './ui';
import styles from './Cover.module.css';

export function Cover({
  open,
  ready,
  onEnter,
}: {
  open: boolean;
  ready: boolean;
  onEnter: () => void;
}) {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (ready && open) button.current?.focus();
  }, [open, ready]);

  return (
    <section
      className={ui('intro', !open && 'hidden')}
      data-cover-pending={!ready ? 'true' : undefined}
      role="dialog"
      aria-modal={open ? true : undefined}
      aria-labelledby="cover-title"
      aria-hidden={!open}
      inert={!open}
      onKeyDown={(event) => {
        if (event.key === 'Tab') {
          event.preventDefault();
          button.current?.focus();
        }
      }}
    >
      <div className={`${ui('intro-inner')} ${styles.reveal}`}>
        <h1 id="cover-title">너의 대학은.</h1>
        <p>
          <span className={ui('subtitle-desktop')}>
            관심 있는 대학과 학과를 모아, 정시 경쟁률을 한눈에 비교하세요.
          </span>
          <span className={ui('subtitle-mobile')}>
            관심 대학과 학과의 정시 경쟁률을 비교하세요.
          </span>
        </p>
        <button
          ref={button}
          type="button"
          className={ui('enter')}
          onClick={onEnter}
        >
          경쟁률 보러가기
          <ChevronRight className={ui('enter-icon')} aria-hidden="true" />
        </button>
      </div>
      <div className={ui('cover-footer')}>너의 대학은. · 샘플 데이터 데모</div>
    </section>
  );
}
