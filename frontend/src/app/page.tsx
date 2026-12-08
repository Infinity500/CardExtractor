"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

type ScanResult = {
  fields: Record<string, unknown>;
  raw_text?: string;
  preprocessed_image?: string;
};

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, unknown> | null>(null);
  const [rawText, setRawText] = useState<string | null>(null);
  const [preprocessedImage, setPreprocessedImage] = useState<string | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      if (preview) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  function handleFile(selected: File | undefined) {
    if (!selected) return;

    if (!selected.type.startsWith("image/")) {
      setError("Please upload an image file.");
      return;
    }

    if (selected.size > 8 * 1024 * 1024) {
      setError("Image must be smaller than 8 MB.");
      return;
    }

    if (preview) {
      URL.revokeObjectURL(preview);
    }

    setFile(selected);
    setPreview(URL.createObjectURL(selected));
    setResults(null);
    setRawText(null);
    setPreprocessedImage(null);
    setError("");
  }

  async function scanCard() {
    if (!file) return;

    setLoading(true);
    setError("");
    setResults(null);
    setRawText(null);
    setPreprocessedImage(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const apiUrl = (
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
      ).replace(/\/$/, "");

      const response = await fetch(`${apiUrl}/scan`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        let message = "Scanning failed.";
        try {
          const body = await response.json();
          message = body.detail ?? message;
        } catch {}
        throw new Error(message);
      }

      const data: ScanResult = await response.json();
      setResults(data.fields ?? {});
      setRawText(data.raw_text ?? null);
      setPreprocessedImage(data.preprocessed_image ?? null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while scanning."
      );
    } finally {
      setLoading(false);
    }
  }

  function formatLabel(key: string) {
    return key
      .replaceAll("_", " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  }

  function formatValue(value: unknown) {
    if (Array.isArray(value)) return value.join(", ");
    if (typeof value === "boolean") return value ? "Valid" : "Invalid";
    return String(value);
  }

  return (
    <main className="min-h-screen bg-[#080b12] text-white">
      <nav className="flex items-center justify-between border-b border-white/10 px-8 py-5">
        <div className="text-2xl font-bold tracking-tight">
          uni<span className="text-blue-400">pay</span>
        </div>
        <span className="text-sm text-gray-400">Gift Card Scanner</span>
      </nav>

      <section className="mx-auto max-w-5xl px-6 py-20">
        <div className="mb-12 text-center">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.25em] text-blue-400">
            Your gift cards, simplified
          </p>

          <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
            Every gift card.
            <br />
            <span className="text-blue-400">One place.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-gray-400">
            Upload a gift card image and let Unipay&apos;s OCR system
            automatically identify its information.
          </p>
        </div>

        <div className="mx-auto max-w-2xl rounded-2xl border border-white/10 bg-[#111827] p-6 shadow-2xl sm:p-9">
          <h2 className="mb-2 text-xl font-semibold">Scan a gift card</h2>
          <p className="mb-6 text-sm text-gray-400">
            Upload a clear image of the front or back of your card.
          </p>

          <label className="flex min-h-64 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-white/20 bg-white/[0.02] p-5 text-center transition hover:border-blue-400 hover:bg-blue-400/5">
            {preview ? (
              <Image
                src={preview}
                alt="Gift card preview"
                width={600}
                height={400}
                unoptimized
                className="max-h-56 w-full rounded-lg object-contain"
              />
            ) : (
              <>
                <div className="mb-4 text-4xl">↑</div>
                <p className="font-medium">Drop your image here</p>
                <p className="mt-2 text-sm text-gray-500">
                  or click to browse · PNG, JPG · Max 8 MB
                </p>
              </>
            )}

            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => handleFile(event.target.files?.[0])}
            />
          </label>

          {file && (
            <p className="mt-3 text-sm text-gray-400">Selected: {file.name}</p>
          )}

          <button
            onClick={scanCard}
            disabled={!file || loading}
            className="mt-6 w-full rounded-xl bg-blue-500 py-4 font-semibold transition hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading ? "Scanning your card..." : "Scan Gift Card"}
          </button>

          {error && (
            <p className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
              {error}
            </p>
          )}
        </div>

        {results && (
          <div className="mx-auto mt-8 max-w-2xl space-y-8 rounded-2xl border border-white/10 bg-[#111827] p-6 sm:p-9">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-green-400">
                Scan complete
              </p>
              <h2 className="mt-2 text-2xl font-bold">Extracted information</h2>
            </div>

            {Object.keys(results).length === 0 ? (
              <p className="text-gray-400">
                No recognizable information was found. Try a clearer image.
              </p>
            ) : (
              <div className="divide-y divide-white/10">
                {Object.entries(results).map(([key, value]) => (
                  <div
                    key={key}
                    className="flex flex-col justify-between gap-2 py-4 sm:flex-row"
                  >
                    <span className="text-sm text-gray-400">
                      {formatLabel(key)}
                    </span>
                    <span className="break-all font-medium sm:text-right">
                      {formatValue(value)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {preprocessedImage && (
              <div className="border-t border-white/10 pt-6">
                <h3 className="mb-3 text-lg font-semibold">
                  Preprocessed image
                </h3>
                <div className="overflow-hidden rounded-xl border border-white/10 bg-black/40 p-3">
                  <Image
                    src={preprocessedImage}
                    alt="Preprocessed gift card image"
                    width={800}
                    height={500}
                    unoptimized
                    className="max-h-72 w-full rounded-lg object-contain"
                  />
                </div>
              </div>
            )}

            {rawText !== null && (
              <div className="border-t border-white/10 pt-6">
                <h3 className="mb-3 text-lg font-semibold">Raw OCR output</h3>
                <pre className="max-h-64 overflow-auto rounded-xl border border-white/10 bg-[#080b12] p-4 font-mono text-xs leading-relaxed text-gray-300 whitespace-pre-wrap">
                  {rawText || "(No raw text detected)"}
                </pre>
              </div>
            )}
          </div>
        )}

        <p className="mt-8 text-center text-xs text-gray-600">
          Unipay CSCI 128 Project · OCR-powered gift card recognition
        </p>
      </section>
    </main>
  );
}