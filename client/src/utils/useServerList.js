// src/utils/useServerList.js
import { useCallback, useEffect, useState } from 'react';
import { useSection } from './useSection';

const PAUSE = 400;

/**
 * A list the server searches and sends ten at a time. Any change to the search
 * or filters goes back to the first page.
 * @param {Function} request - An API call taking { page, search, ...filters }. Must not change between renders.
 * @param {string} typed - What is in the search box. It is sent once typing pauses.
 * @param {object} filters - The other choices, as plain text values
 */
export const useServerList = (request, typed, filters = {}) => {
  const [search, setSearch] = useState(typed.trim());
  useEffect(() => {
    const timer = setTimeout(() => setSearch(typed.trim()), PAUSE);
    return () => clearTimeout(timer);
  }, [typed]);

  const query = JSON.stringify({ search, ...filters });
  const [chosen, setChosen] = useState({ query, page: 1 });
  const page = chosen.query === query ? chosen.page : 1;

  const load = useCallback(async () => {
    const ask = async (number) => (await request({ page: number, ...JSON.parse(query) })).data;
    const answer = await ask(page);
    // Deleting the only row on the last page leaves that page empty
    const last = answer.pagination.total;
    return !answer.data.length && last > 0 && page > last ? ask(last) : answer;
  }, [request, query, page]);

  const { data, failed, loading, reload } = useSection(load);
  return {
    rows: data?.data || [],
    answer: data,
    pagination: data?.pagination || { current: 1, total: 1, results: 0 },
    isReady: Boolean(data),
    failed,
    loading,
    reload,
    search,
    onPage: (number) => setChosen({ query, page: number })
  };
};
