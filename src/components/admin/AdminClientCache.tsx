"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { MediaAssetItem } from "@/lib/media-library";
import type { MediaAssetRecord } from "@/lib/queries/media";
import type { EnquiryRecord, PageSectionRecord } from "@/types";

export interface MediaPageResult {
  items: MediaAssetRecord[];
  total: number;
  totalPages: number;
  page: number;
}

export interface EnquiriesPageResult {
  items: EnquiryRecord[];
  total: number;
  page: number;
  pageSize: number;
}

interface AdminClientCacheContextValue {
  // Picker media list (shared across all MediaPicker instances and admin tabs)
  pickerAssets: MediaAssetItem[] | null;
  pickerLoadedFromApi: boolean;
  seedPickerAssets: (assets: MediaAssetItem[]) => void;
  fetchPickerAssets: (options?: { force?: boolean; fallbackAssets?: MediaAssetItem[] }) => Promise<MediaAssetItem[]>;
  registerUploadedPickerAsset: (item: MediaAssetItem) => void;
  removePickerAssetByUrl: (url: string) => void;

  // Media Library manager paginated cache
  getMediaPage: (key: string) => MediaPageResult | null;
  setMediaPage: (key: string, data: MediaPageResult) => void;
  invalidateMediaCache: () => void;

  // Page Content sections cache (keyed by pageKey)
  getPageSections: (pageKey: string) => PageSectionRecord[] | null;
  seedPageSections: (pageKey: string, sections: PageSectionRecord[]) => void;
  fetchPageSections: (pageKey: string, options?: { force?: boolean }) => Promise<PageSectionRecord[]>;
  invalidatePageSections: (pageKey?: string) => void;

  // Enquiries paginated/filtered cache
  getEnquiriesPage: (key: string) => EnquiriesPageResult | null;
  seedEnquiriesPage: (key: string, data: EnquiriesPageResult) => void;
  fetchEnquiriesPage: (
    key: string,
    queryString: string,
    options?: { force?: boolean },
  ) => Promise<EnquiriesPageResult>;
  invalidateEnquiriesCache: () => void;
}

const AdminClientCacheContext = createContext<AdminClientCacheContextValue | null>(null);

export function AdminClientCacheProvider({ children }: { children: ReactNode }) {
  const [pickerAssets, setPickerAssets] = useState<MediaAssetItem[] | null>(null);
  const [pickerLoadedFromApi, setPickerLoadedFromApi] = useState(false);

  const pickerAssetsRef = useRef<MediaAssetItem[] | null>(null);
  const pickerLoadedRef = useRef(false);
  const pickerInFlightRef = useRef<Promise<MediaAssetItem[]> | null>(null);

  const mediaPagesRef = useRef<Map<string, MediaPageResult>>(new Map());
  const pageSectionsRef = useRef<Map<string, PageSectionRecord[]>>(new Map());
  const pageSectionsInFlightRef = useRef<Map<string, Promise<PageSectionRecord[]>>>(new Map());
  const enquiriesPagesRef = useRef<Map<string, EnquiriesPageResult>>(new Map());
  const enquiriesInFlightRef = useRef<Map<string, Promise<EnquiriesPageResult>>>(new Map());

  const seedPickerAssets = useCallback((assets: MediaAssetItem[]) => {
    if (pickerLoadedRef.current || pickerAssetsRef.current !== null) return;
    pickerAssetsRef.current = assets;
    setPickerAssets(assets);
  }, []);

  const fetchPickerAssets = useCallback(
    async (options?: { force?: boolean; fallbackAssets?: MediaAssetItem[] }) => {
      const force = Boolean(options?.force);
      if (!force && pickerLoadedRef.current && pickerAssetsRef.current) {
        return pickerAssetsRef.current;
      }
      if (!force && pickerInFlightRef.current) {
        return pickerInFlightRef.current;
      }

      const promise = (async () => {
        try {
          const res = await fetch("/api/admin/media?includeLocal=1&pageSize=100&forPicker=1", {
            cache: "no-store",
          });
          const json = (await res.json().catch(() => null)) as {
            ok?: boolean;
            items?: {
              id: number;
              cloudinaryPublicId: string;
              secureUrl: string;
              originalFilename: string;
              format: string;
              width: number | null;
              height: number | null;
              bytes: number;
              folder: string;
              category: string;
              createdAt: string;
              usageCount: number;
            }[];
            localAssets?: MediaAssetItem[];
          } | null;

          if (res.ok && json?.ok) {
            const cloudItems: MediaAssetItem[] = (json.items ?? []).map((it) => ({
              url: it.secureUrl,
              category: it.category,
              filename: it.originalFilename,
              source: "cloudinary",
              id: it.id,
              publicId: it.cloudinaryPublicId,
              format: it.format,
              width: it.width,
              height: it.height,
              bytes: it.bytes,
              folder: it.folder,
              createdAt: it.createdAt,
              usageCount: it.usageCount,
            }));
            const fallbackLocals = (options?.fallbackAssets ?? []).filter(
              (a) => a.source !== "cloudinary",
            );
            const locals = json.localAssets ?? fallbackLocals;
            const merged = [...cloudItems, ...locals];
            pickerAssetsRef.current = merged;
            pickerLoadedRef.current = true;
            setPickerAssets(merged);
            setPickerLoadedFromApi(true);
            return merged;
          }
        } catch {
          // Fall back to existing cached/seeded assets
        }
        return pickerAssetsRef.current ?? options?.fallbackAssets ?? [];
      })().finally(() => {
        pickerInFlightRef.current = null;
      });

      pickerInFlightRef.current = promise;
      return promise;
    },
    [],
  );

  const registerUploadedPickerAsset = useCallback((item: MediaAssetItem) => {
    setPickerAssets((prev) => {
      const base = prev ?? pickerAssetsRef.current ?? [];
      const next = [item, ...base.filter((p) => p.url !== item.url)];
      pickerAssetsRef.current = next;
      return next;
    });
    mediaPagesRef.current.clear();
  }, []);

  const removePickerAssetByUrl = useCallback((url: string) => {
    setPickerAssets((prev) => {
      const base = prev ?? pickerAssetsRef.current ?? [];
      const next = base.filter((p) => p.url !== url);
      pickerAssetsRef.current = next;
      return next;
    });
    mediaPagesRef.current.clear();
  }, []);

  const getMediaPage = useCallback((key: string) => {
    return mediaPagesRef.current.get(key) ?? null;
  }, []);

  const setMediaPage = useCallback((key: string, data: MediaPageResult) => {
    mediaPagesRef.current.set(key, data);
  }, []);

  const invalidateMediaCache = useCallback(() => {
    mediaPagesRef.current.clear();
    pickerLoadedRef.current = false;
    setPickerLoadedFromApi(false);
  }, []);

  const getPageSections = useCallback((pageKey: string) => {
    return pageSectionsRef.current.get(pageKey) ?? null;
  }, []);

  const seedPageSections = useCallback((pageKey: string, sections: PageSectionRecord[]) => {
    if (!pageSectionsRef.current.has(pageKey)) {
      pageSectionsRef.current.set(pageKey, sections);
    }
  }, []);

  const fetchPageSections = useCallback(
    async (pageKey: string, options?: { force?: boolean }) => {
      const force = Boolean(options?.force);
      if (!force) {
        const cached = pageSectionsRef.current.get(pageKey);
        if (cached) return cached;
        const existing = pageSectionsInFlightRef.current.get(pageKey);
        if (existing) return existing;
      }

      const promise = (async () => {
        const res = await fetch(`/api/admin/pages/${encodeURIComponent(pageKey)}`, {
          cache: "no-store",
        });
        const json = (await res.json().catch(() => null)) as {
          ok?: boolean;
          message?: string;
          sections?: PageSectionRecord[];
        } | null;

        if (!res.ok || !json?.ok || !Array.isArray(json.sections)) {
          throw new Error(json?.message || "Failed to load page sections.");
        }

        pageSectionsRef.current.set(pageKey, json.sections);
        return json.sections;
      })().finally(() => {
        pageSectionsInFlightRef.current.delete(pageKey);
      });

      pageSectionsInFlightRef.current.set(pageKey, promise);
      return promise;
    },
    [],
  );

  const invalidatePageSections = useCallback((pageKey?: string) => {
    if (pageKey) {
      pageSectionsRef.current.delete(pageKey);
    } else {
      pageSectionsRef.current.clear();
    }
  }, []);

  const getEnquiriesPage = useCallback((key: string) => {
    return enquiriesPagesRef.current.get(key) ?? null;
  }, []);

  const seedEnquiriesPage = useCallback((key: string, data: EnquiriesPageResult) => {
    if (!enquiriesPagesRef.current.has(key)) {
      enquiriesPagesRef.current.set(key, data);
    }
  }, []);

  const fetchEnquiriesPage = useCallback(
    async (key: string, queryString: string, options?: { force?: boolean }) => {
      const force = Boolean(options?.force);
      if (!force) {
        const cached = enquiriesPagesRef.current.get(key);
        if (cached) return cached;
        const existing = enquiriesInFlightRef.current.get(key);
        if (existing) return existing;
      }

      const promise = (async () => {
        const url = queryString ? `/api/admin/enquiries?${queryString}` : "/api/admin/enquiries";
        const res = await fetch(url, { cache: "no-store" });
        const json = (await res.json().catch(() => null)) as {
          ok?: boolean;
          message?: string;
          data?: EnquiriesPageResult;
        } | null;

        if (!res.ok || !json?.ok || !json.data) {
          throw new Error(json?.message || "Failed to load enquiries.");
        }

        enquiriesPagesRef.current.set(key, json.data);
        return json.data;
      })().finally(() => {
        enquiriesInFlightRef.current.delete(key);
      });

      enquiriesInFlightRef.current.set(key, promise);
      return promise;
    },
    [],
  );

  const invalidateEnquiriesCache = useCallback(() => {
    enquiriesPagesRef.current.clear();
  }, []);

  const value = useMemo<AdminClientCacheContextValue>(
    () => ({
      pickerAssets,
      pickerLoadedFromApi,
      seedPickerAssets,
      fetchPickerAssets,
      registerUploadedPickerAsset,
      removePickerAssetByUrl,
      getMediaPage,
      setMediaPage,
      invalidateMediaCache,
      getPageSections,
      seedPageSections,
      fetchPageSections,
      invalidatePageSections,
      getEnquiriesPage,
      seedEnquiriesPage,
      fetchEnquiriesPage,
      invalidateEnquiriesCache,
    }),
    [
      pickerAssets,
      pickerLoadedFromApi,
      seedPickerAssets,
      fetchPickerAssets,
      registerUploadedPickerAsset,
      removePickerAssetByUrl,
      getMediaPage,
      setMediaPage,
      invalidateMediaCache,
      getPageSections,
      seedPageSections,
      fetchPageSections,
      invalidatePageSections,
      getEnquiriesPage,
      seedEnquiriesPage,
      fetchEnquiriesPage,
      invalidateEnquiriesCache,
    ],
  );

  return (
    <AdminClientCacheContext.Provider value={value}>{children}</AdminClientCacheContext.Provider>
  );
}

export function useAdminClientCache(): AdminClientCacheContextValue | null {
  return useContext(AdminClientCacheContext);
}

