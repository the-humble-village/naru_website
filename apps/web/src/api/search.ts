import { SearchResponse } from '@naru/shared';
import { apiClient } from './client';

/**
 * Search across families, parents, children by name
 */
export const searchByName = async (query: string): Promise<SearchResponse> => {
  const searchParams = new URLSearchParams();
  searchParams.set('q', query.trim());

  const url = `/search?${searchParams.toString()}`;
  const response = await apiClient.get<SearchResponse>(url);
  return response.data;
};

export const searchApi = {
  searchByName,
};
