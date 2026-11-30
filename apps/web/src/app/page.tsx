import { ShowcaseDashboard } from '@/components/ShowcaseDashboard';

const coverVisitScript = `(() => {
  try {
    document.documentElement.dataset.coverVisit =
      localStorage.getItem('your-univ-demo:cover-dismissed') === '1'
        ? 'returning'
        : 'first';
  } catch {}
})();`;

export default function Home() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: coverVisitScript }} />
      <ShowcaseDashboard />
    </>
  );
}
