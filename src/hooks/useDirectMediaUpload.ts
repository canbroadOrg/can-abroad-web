"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { MediaCategory } from "@/lib/media-constants";
import {
  uploadInspectedMediaFile,
  validateAndInspectMediaFile,
  type DirectUploadPhase,
  type UploadedMediaAsset,
} from "@/lib/media-upload-client";

interface UseDirectMediaUploadOptions {
  category: MediaCategory;
  onSuccess?: (asset: UploadedMediaAsset) => void;
  onError?: (message: string) => void;
}

export function useDirectMediaUpload({
  category,
  onSuccess,
  onError,
}: UseDirectMediaUploadOptions) {
  const [phase, setPhase] = useState<DirectUploadPhase>("idle");
  const [progress, setProgress] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [lastUploadedAsset, setLastUploadedAsset] = useState<UploadedMediaAsset | null>(null);

  const uploadSeqRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  const revokePreview = useCallback(() => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setLocalPreviewUrl(null);
  }, []);

  const reset = useCallback(() => {
    uploadSeqRef.current += 1;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    revokePreview();
    setPhase("idle");
    setProgress(0);
    setErrorMessage(null);
    setLastUploadedAsset(null);
  }, [revokePreview]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
    };
  }, []);

  const uploadFile = useCallback(
    async (file: File): Promise<UploadedMediaAsset | null> => {
      const seq = ++uploadSeqRef.current;
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      revokePreview();
      setErrorMessage(null);
      setPhase("validating");
      setProgress(4);

      const inspected = await validateAndInspectMediaFile(file);
      if (seq !== uploadSeqRef.current || controller.signal.aborted) {
        if (inspected.ok) URL.revokeObjectURL(inspected.data.previewUrl);
        return null;
      }

      if (!inspected.ok) {
        setPhase("error");
        setProgress(0);
        setErrorMessage(inspected.message);
        onError?.(inspected.message);
        return null;
      }

      previewUrlRef.current = inspected.data.previewUrl;
      setLocalPreviewUrl(inspected.data.previewUrl);

      try {
        const asset = await uploadInspectedMediaFile({
          file,
          category,
          width: inspected.data.width,
          height: inspected.data.height,
          headerBase64: inspected.data.headerBase64,
          signal: controller.signal,
          onPhase: (nextPhase, pct) => {
            if (seq !== uploadSeqRef.current) return;
            setPhase(nextPhase);
            setProgress(pct);
          },
        });

        if (seq !== uploadSeqRef.current || controller.signal.aborted) {
          return null;
        }

        revokePreview();
        setPhase("success");
        setProgress(100);
        setErrorMessage(null);
        setLastUploadedAsset(asset);
        onSuccess?.(asset);
        return asset;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return null;
        }
        if (seq !== uploadSeqRef.current) {
          return null;
        }
        revokePreview();
        const msg = err instanceof Error ? err.message : "Image upload failed.";
        setPhase("error");
        setProgress(0);
        setErrorMessage(msg);
        onError?.(msg);
        return null;
      }
    },
    [category, onError, onSuccess, revokePreview],
  );

  const isUploading =
    phase === "validating" ||
    phase === "authorizing" ||
    phase === "uploading" ||
    phase === "verifying";

  return {
    phase,
    progress,
    isUploading,
    errorMessage,
    localPreviewUrl,
    lastUploadedAsset,
    setLastUploadedAsset,
    uploadFile,
    reset,
  };
}
