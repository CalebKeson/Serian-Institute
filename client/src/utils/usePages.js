// src/utils/usePages.js
import { useState } from 'react';

const PAGE_SIZE = 10;

/** Shows a list ten at a time. Spread `pager` on <Pager>. */
export const usePages = (rows) => {
  const [chosen, setChosen] = useState(1);
  // A search or filter can leave fewer pages than the one being looked at
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const page = Math.min(chosen, pageCount);
  const first = (page - 1) * PAGE_SIZE;
  const shown = rows.slice(first, first + PAGE_SIZE);
  return { shown, pager: { first, shown: shown.length, total: rows.length, page, pageCount, onPage: setChosen } };
};
