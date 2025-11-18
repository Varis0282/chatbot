"use client";

import { useEffect, useRef, useState, KeyboardEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { highlightText } from "@/lib/highlight";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

type SearchResult = { text: string; query: string };
type MentionResult = { name: string; query: string };

function useSearch(query: string, enabled: boolean) {
  return useQuery<SearchResult[]>({
    queryKey: ["search", query],
    queryFn: async () => {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
      return res.json();
    },
    enabled: enabled && query.trim().length > 0,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

function useMentions(query: string, enabled: boolean) {
  return useQuery<MentionResult[]>({
    queryKey: ["mentions", query],
    queryFn: async () => {
      const res = await fetch(`/api/mentions?q=${encodeURIComponent(query)}`);
      return res.json();
    },
    enabled: enabled && query.trim().length > 0,
    staleTime: 5 * 60 * 1000,
  });
}

type AutocompleteProps = {
  value: string;
  onChange: (value: string) => void;
  onSelect?: (value: string) => void;
  placeholder?: string;
  className?: string;
};

export function Autocomplete({
  value,
  onChange,
  onSelect,
  placeholder = "Ask anything...",
  className,
}: AutocompleteProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const mentionMatch = value.match(/@(\w*)$/);
  const isMention = !!mentionMatch;
  const mentionQuery = mentionMatch ? mentionMatch[1] : "";

  // Extract search query (everything not after @)
  const searchQuery_clean = isMention ? "" : value.trim();
  const debounceMs = 250;
  const debouncedSearchQuery = useDebouncedValue(searchQuery_clean, debounceMs);
  const debouncedMentionQuery = useDebouncedValue(mentionQuery, debounceMs);

  const shouldSearch = !isMention && debouncedSearchQuery.length > 0;
  const shouldMentionFetch = isMention && debouncedMentionQuery.length > 0;

  const {
    data: searchResults = [],
    isLoading: searchLoading,
    error: searchError,
  } = useSearch(
    debouncedSearchQuery,
    shouldSearch
  );
  const {
    data: mentionResults = [],
    isLoading: mentionLoading,
    error: mentionError,
  } = useMentions(debouncedMentionQuery, shouldMentionFetch);

  const results = isMention ? mentionResults : searchResults;
  const isLoading = isMention ? mentionLoading : searchLoading;
  const queryError = (isMention ? mentionError : searchError) as Error | null;

  useEffect(() => {
    if (results.length > 0 || isLoading || queryError) {
      setIsOpen(true);
      if (results.length > 0) {
        setSelectedIndex(-1);
      }
    } else {
      setIsOpen(false);
    }
  }, [results.length, isLoading, queryError]);

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (!isOpen || results.length === 0) {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setSelectedIndex((prev) => (prev < results.length - 1 ? prev + 1 : 0));
        break;
      case "ArrowUp":
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : results.length - 1));
        break;
      case "Enter":
        if (selectedIndex >= 0 && results[selectedIndex]) {
          e.preventDefault();
          handleSelect(results[selectedIndex]);
        } else if (onSelect) {
          // If no selection, let parent handle Enter (e.g., send message)
          // Don't prevent default here
        }
        break;
      case "Escape":
        e.preventDefault();
        setIsOpen(false);
        setSelectedIndex(-1);
        break;
    }
  }

  function handleSelect(result: SearchResult | MentionResult) {
    const selected = "text" in result ? result.text : result.name;
    if (isMention && mentionMatch) {
      const before = value.slice(0, mentionMatch.index);
      onChange(before + `@${selected} `);
    } else {
      onChange(selected);
      onSelect?.(selected);
    }
    setIsOpen(false);
    setSelectedIndex(-1);
    inputRef.current?.focus();
  }

  function handleChange(newValue: string) {
    onChange(newValue);
  }

  useEffect(() => {
    if (selectedIndex >= 0 && listRef.current) {
      const item = listRef.current.children[selectedIndex] as HTMLElement;
      item?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [selectedIndex]);

  return (
    <div className="relative w-full">
      <Input
        ref={inputRef}
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        onKeyDown={(e) => {
          handleKeyDown(e);
          // If Enter is pressed without selection and autocomplete is closed, let parent handle it
          if (e.key === "Enter" && (!isOpen || selectedIndex < 0)) {
            // Allow default behavior (parent can handle it)
            return;
          }
        }}
        onFocus={() => {
          if (results.length > 0 || isLoading) setIsOpen(true);
        }}
        onBlur={() => {
          // Delay to allow click to register
          setTimeout(() => setIsOpen(false), 200);
        }}
        placeholder={placeholder}
        className={className}
      />
      {isOpen && results.length > 0 && (
        <div
          ref={listRef}
          className="absolute z-50 mt-1 w-full rounded-md border border-zinc-200 bg-white shadow-lg max-h-60 overflow-auto dark:bg-black dark:border-zinc-800"
        >
          {results.map((result, idx) => {
            const text = "text" in result ? result.text : result.name;
            const query = result.query;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelect(result)}
                className={`w-full px-3 py-2 text-left text-sm hover:bg-zinc-100 dark:hover:bg-zinc-900 ${
                  selectedIndex === idx ? "bg-zinc-100 dark:bg-zinc-900" : ""
                }`}
              >
                <span>{highlightText(text, query)}</span>
              </button>
            );
          })}
        </div>
      )}
      {isOpen && isLoading && (
        <div className="absolute z-50 mt-1 w-full rounded-md border border-zinc-200 bg-white p-3 text-sm text-zinc-500 dark:bg-black dark:border-zinc-800">
          Searching...
        </div>
      )}
      {isOpen && !isLoading && queryError && (
        <div className="absolute z-50 mt-1 w-full rounded-md border border-red-200 bg-white p-3 text-sm text-red-600 dark:bg-black dark:border-red-500">
          Something went wrong. Please try again.
        </div>
      )}
      {isOpen &&
        !isLoading &&
        !queryError &&
        results.length === 0 &&
        (shouldSearch || isMention) && (
        <div className="absolute z-50 mt-1 w-full rounded-md border border-zinc-200 bg-white p-3 text-sm text-zinc-500 dark:bg-black dark:border-zinc-800">
          {isMention && debouncedMentionQuery.length === 0
            ? "Start typing to mention someone."
            : "No matches found."}
        </div>
      )}
    </div>
  );
}
