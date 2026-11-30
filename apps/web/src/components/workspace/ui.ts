import foundation from './Foundation.module.css';
import comparison from './Comparison.module.css';
import cover from './CoverLayout.module.css';
import responsive from './Responsive.module.css';
import refinements from './ReviewRefinements.module.css';

const sheets = [foundation, comparison, cover, responsive, refinements];

export const ui = (...names: (string | false | null | undefined)[]) =>
  names
    .filter(Boolean)
    .flatMap((name) =>
      sheets.map((sheet) => sheet[name as string]).filter(Boolean),
    )
    .join(' ');
