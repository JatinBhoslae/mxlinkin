"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

interface SearchResults {
  query: string;
  totalResults: number;
  results: {
    people?: any[];
    jobs?: any[];
    posts?: any[];
    companies?: any[];
    courses?: any[];
    groups?: any[];
  };
}

export default function GlobalSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchRef.current &&
        !searchRef.current.contains(event.target as Node)
      ) {
        setShowResults(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (query.trim().length >= 2) {
        performSearch();
      } else {
        setResults(null);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [query]);

  const performSearch = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `/api/search?q=${encodeURIComponent(query)}&type=all&limit=5`
      );
      const data = await response.json();
      setResults(data);
      setShowResults(true);
    } catch (error) {
      console.error("Search error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleViewAll = (type: string) => {
    router.push(`/search?q=${encodeURIComponent(query)}&type=${type}`);
    setShowResults(false);
  };

  return (
    <div ref={searchRef} className="relative w-full max-w-md">
      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => query.length >= 2 && setShowResults(true)}
          placeholder="Search for people, jobs, companies..."
          className="w-full px-4 py-2 pl-10 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <svg
          className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
      </div>

      {showResults && results && (
        <div className="absolute z-50 mt-2 w-full max-w-2xl bg-white rounded-lg shadow-xl border border-gray-200 max-h-[600px] overflow-y-auto">
          {loading && (
            <div className="p-4 text-center text-gray-500">Searching...</div>
          )}

          {!loading && results.totalResults === 0 && (
            <div className="p-4 text-center text-gray-500">
              No results found for "{query}"
            </div>
          )}

          {!loading && results.totalResults > 0 && (
            <div className="divide-y">
              {/* People Results */}
              {results.results.people && results.results.people.length > 0 && (
                <div className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-gray-900">People</h3>
                    <button
                      onClick={() => handleViewAll("people")}
                      className="text-sm text-blue-600 hover:underline"
                    >
                      View all
                    </button>
                  </div>
                  <div className="space-y-2">
                    {results.results.people.map((person) => (
                      <Link
                        key={person.id}
                        href={`/profile/${person.id}`}
                        className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg"
                        onClick={() => setShowResults(false)}
                      >
                        {person.image ? (
                          <Image
                            src={person.image}
                            alt={person.name || "User"}
                            width={40}
                            height={40}
                            className="rounded-full"
                          />
                        ) : (
                          <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
                            <span className="text-gray-600 font-semibold">
                              {person.name?.charAt(0) || "?"}
                            </span>
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-900 truncate">
                            {person.name}
                          </p>
                          {person.headline && (
                            <p className="text-sm text-gray-600 truncate">
                              {person.headline}
                            </p>
                          )}
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Jobs Results */}
              {results.results.jobs && results.results.jobs.length > 0 && (
                <div className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-gray-900">Jobs</h3>
                    <button
                      onClick={() => handleViewAll("jobs")}
                      className="text-sm text-blue-600 hover:underline"
                    >
                      View all
                    </button>
                  </div>
                  <div className="space-y-2">
                    {results.results.jobs.map((job) => (
                      <Link
                        key={job.id}
                        href={`/jobs/${job.id}`}
                        className="block p-2 hover:bg-gray-50 rounded-lg"
                        onClick={() => setShowResults(false)}
                      >
                        <p className="font-medium text-gray-900">{job.title}</p>
                        <p className="text-sm text-gray-600">{job.company}</p>
                        <p className="text-sm text-gray-500">
                          {job.location} • {job.type}
                        </p>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Companies Results */}
              {results.results.companies &&
                results.results.companies.length > 0 && (
                  <div className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-semibold text-gray-900">Companies</h3>
                      <button
                        onClick={() => handleViewAll("companies")}
                        className="text-sm text-blue-600 hover:underline"
                      >
                        View all
                      </button>
                    </div>
                    <div className="space-y-2">
                      {results.results.companies.map((company) => (
                        <Link
                          key={company.id}
                          href={`/companies/${company.id}`}
                          className="block p-2 hover:bg-gray-50 rounded-lg"
                          onClick={() => setShowResults(false)}
                        >
                          <p className="font-medium text-gray-900">
                            {company.name}
                          </p>
                          <p className="text-sm text-gray-600">
                            {company.industry}
                          </p>
                          <p className="text-sm text-gray-500">
                            {company._count.followers} followers •{" "}
                            {company._count.jobs} jobs
                          </p>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

              {/* Courses Results */}
              {results.results.courses &&
                results.results.courses.length > 0 && (
                  <div className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-semibold text-gray-900">Courses</h3>
                      <button
                        onClick={() => handleViewAll("courses")}
                        className="text-sm text-blue-600 hover:underline"
                      >
                        View all
                      </button>
                    </div>
                    <div className="space-y-2">
                      {results.results.courses.map((course) => (
                        <Link
                          key={course.id}
                          href={`/learning/${course.id}`}
                          className="block p-2 hover:bg-gray-50 rounded-lg"
                          onClick={() => setShowResults(false)}
                        >
                          <p className="font-medium text-gray-900">
                            {course.title}
                          </p>
                          <p className="text-sm text-gray-600">
                            {course.instructor.name}
                          </p>
                          <p className="text-sm text-gray-500">
                            {course.category} • {course.level}
                          </p>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

              {/* Posts Results */}
              {results.results.posts && results.results.posts.length > 0 && (
                <div className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-gray-900">Posts</h3>
                    <button
                      onClick={() => handleViewAll("posts")}
                      className="text-sm text-blue-600 hover:underline"
                    >
                      View all
                    </button>
                  </div>
                  <div className="space-y-2">
                    {results.results.posts.map((post) => (
                      <button
                        key={post.id}
                        type="button"
                        onClick={() => {
                          router.push(`/feed/${post.id}`);
                          setShowResults(false);
                        }}
                        className="p-2 hover:bg-gray-50 rounded-lg cursor-pointer"
                      >
                        <div className="flex items-center gap-2 mb-1">
                          {post.author.image ? (
                            <Image
                              src={post.author.image}
                              alt={post.author.name || "User"}
                              width={24}
                              height={24}
                              className="rounded-full"
                            />
                          ) : (
                            <div className="w-6 h-6 bg-gray-300 rounded-full" />
                          )}
                          <span className="text-sm font-medium">
                            {post.author.name}
                          </span>
                        </div>
                        <p className="text-sm text-gray-700 line-clamp-2">
                          {post.content}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {post.reactions} reactions • {post.comments} comments
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Groups Results */}
              {results.results.groups && results.results.groups.length > 0 && (
                <div className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-gray-900">Groups</h3>
                    <button
                      onClick={() => handleViewAll("groups")}
                      className="text-sm text-blue-600 hover:underline"
                    >
                      View all
                    </button>
                  </div>
                  <div className="space-y-2">
                    {results.results.groups.map((group) => (
                      <Link
                        key={group.id}
                        href={`/groups/${group.id}`}
                        className="block p-2 hover:bg-gray-50 rounded-lg"
                        onClick={() => setShowResults(false)}
                      >
                        <p className="font-medium text-gray-900">{group.name}</p>
                        <p className="text-sm text-gray-600 line-clamp-1">
                          {group.description}
                        </p>
                        <p className="text-sm text-gray-500">
                          {group._count.members} members • {group._count.posts}{" "}
                          posts
                        </p>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
