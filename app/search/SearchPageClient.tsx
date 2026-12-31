"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

export default function SearchPageClient() {
  const searchParams = useSearchParams();
  const query = searchParams?.get("q") || "";
  const typeParam = searchParams?.get("type") || "all";

  const [activeTab, setActiveTab] = useState(typeParam);
  const [results, setResults] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (query.trim().length >= 2) {
      performSearch();
    }
  }, [query, activeTab]);

  const performSearch = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `/api/search?q=${encodeURIComponent(query)}&type=${activeTab}&limit=20`
      );
      const data = await response.json();
      setResults(data);
    } catch (error) {
      console.error("Search error:", error);
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: "all", label: "All" },
    { id: "people", label: "People" },
    { id: "jobs", label: "Jobs" },
    { id: "companies", label: "Companies" },
    { id: "posts", label: "Posts" },
    { id: "courses", label: "Courses" },
    { id: "groups", label: "Groups" }
  ];

  return (
    <div className="min-h-screen bg-[#f3f2ef] py-6">
      <div className="max-w-[1128px] mx-auto px-6">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-gray-900 mb-2">
            Search results for "{query}"
          </h1>
          {results && (
            <p className="text-sm text-gray-600">
              {results.totalResults} result{results.totalResults !== 1 ? "s" : ""}{" "}
              found
            </p>
          )}
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 mb-6">
          <nav className="flex space-x-8">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`pb-3 px-1 border-b-2 font-semibold text-sm ${
                  activeTab === tab.id
                    ? "border-gray-900 text-gray-900"
                    : "border-transparent text-gray-600 hover:text-gray-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="text-center py-12 bg-white border border-gray-200 rounded-lg">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-gray-300 border-t-blue-600"></div>
            <p className="mt-2 text-gray-600">Searching...</p>
          </div>
        )}
        {/* Results */}
        {!loading && results && (
          <div className="space-y-6">
            {/* People Results */}
            {(activeTab === "all" || activeTab === "people") &&
              results.results.people &&
              results.results.people.length > 0 && (
                <div className="bg-white border border-gray-200 rounded-lg">
                  {activeTab === "all" && (
                    <h2 className="text-lg font-semibold p-4 border-b border-gray-200 text-gray-900">People</h2>
                  )}
                  <div className="divide-y divide-gray-200">
                    {results.results.people.map((person: any) => (
                      <Link
                        key={person.id}
                        href={`/profile/${person.id}`}
                        className="flex items-center gap-4 p-4 hover:bg-gray-50 transition-colors"
                      >
                        {person.image ? (
                          <Image
                            src={person.image}
                            alt={person.name || "User"}
                            width={64}
                            height={64}
                            className="rounded-full"
                          />
                        ) : (
                          <div className="w-16 h-16 bg-gray-300 rounded-full flex items-center justify-center">
                            <span className="text-2xl text-gray-600 font-semibold">
                              {person.name?.charAt(0) || "?"}
                            </span>
                          </div>
                        )}
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900">
                            {person.name}
                          </h3>
                          {person.headline && (
                            <p className="text-gray-600 text-sm">{person.headline}</p>
                          )}
                          {person.location && (
                            <p className="text-sm text-gray-500">
                              {person.location}
                            </p>
                          )}
                        </div>
                        <button className="px-4 py-2 bg-blue-700 text-white rounded-full hover:bg-blue-800 font-semibold text-sm">
                          Connect
                        </button>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            {(activeTab === "all" || activeTab === "jobs") &&
              results.results.jobs &&
              results.results.jobs.length > 0 && (
                <div className="bg-white border border-gray-200 rounded-lg">
                  {activeTab === "all" && (
                    <h2 className="text-lg font-semibold p-4 border-b border-gray-200 text-gray-900">Jobs</h2>
                  )}
                  <div className="divide-y divide-gray-200">
                    {results.results.jobs.map((job: any) => (
                      <Link
                        key={job.id}
                        href={`/jobs/${job.id}`}
                        className="block p-4 hover:bg-gray-50 transition-colors"
                      >
                        <h3 className="font-semibold text-blue-700 hover:underline">
                          {job.title}
                        </h3>
                        <p className="text-gray-900 mt-1 text-sm">{job.company}</p>
                        <p className="text-sm text-gray-600 mt-1">
                          {job.location} • {job.type}
                        </p>
                        {job.requiredSkills && job.requiredSkills.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-2">
                            {job.requiredSkills.slice(0, 5).map((skill: string) => (
                              <span
                                key={skill}
                                className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        )}
                        <p className="text-sm text-gray-500 mt-2">
                          Posted {new Date(job.createdAt).toLocaleDateString()}
                        </p>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            {(activeTab === "all" || activeTab === "companies") &&
              results.results.companies &&
              results.results.companies.length > 0 && (
                <div className="bg-white border border-gray-200 rounded-lg">
                  {activeTab === "all" && (
                    <h2 className="text-lg font-semibold p-4 border-b border-gray-200 text-gray-900">
                      Companies
                    </h2>
                  )}
                  <div className="divide-y divide-gray-200">
                    {results.results.companies.map((company: any) => (
                      <Link
                        key={company.id}
                        href={`/companies/${company.id}`}
                        className="block p-4 hover:bg-gray-50 transition-colors"
                      >
                        <div className="flex items-start gap-4">
                          {company.image ? (
                            <Image
                              src={company.image}
                              alt={company.name || "Company"}
                              width={48}
                              height={48}
                              className="rounded"
                            />
                          ) : (
                            <div className="w-12 h-12 bg-gray-300 rounded flex items-center justify-center">
                              <span className="text-xl text-gray-600 font-semibold">
                                {company.name?.charAt(0) || "?"}
                              </span>
                            </div>
                          )}
                          <div>
                            <h3 className="font-semibold text-gray-900">
                              {company.name}
                            </h3>
                            {company.industry && (
                              <p className="text-sm text-gray-600">{company.industry}</p>
                            )}
                            {company.location && (
                              <p className="text-sm text-gray-500">{company.location}</p>
                            )}
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            {(activeTab === "all" || activeTab === "posts") &&
              results.results.posts &&
              results.results.posts.length > 0 && (
                <div className="bg-white border border-gray-200 rounded-lg">
                  {activeTab === "all" && (
                    <h2 className="text-lg font-semibold p-4 border-b border-gray-200 text-gray-900">Posts</h2>
                  )}
                  <div className="divide-y divide-gray-200">
                    {results.results.posts.map((post: any) => (
                      <div key={post.id} className="p-4">
                        <div className="flex items-center gap-3 mb-2">
                          {post.author?.image ? (
                            <Image
                              src={post.author.image}
                              alt={post.author.name || "User"}
                              width={40}
                              height={40}
                              className="rounded-full"
                            />
                          ) : (
                            <div className="w-10 h-10 bg-gray-300 rounded-full" />
                          )}
                          <div>
                            <p className="font-semibold text-gray-900">
                              {post.author?.name || "Unknown"}
                            </p>
                            <p className="text-sm text-gray-500">
                              {new Date(post.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <p className="text-gray-800 whitespace-pre-line">
                          {post.content}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            {(activeTab === "all" || activeTab === "courses") &&
              results.results.courses &&
              results.results.courses.length > 0 && (
                <div className="bg-white border border-gray-200 rounded-lg">
                  {activeTab === "all" && (
                    <h2 className="text-lg font-semibold p-4 border-b border-gray-200 text-gray-900">Courses</h2>
                  )}
                  <div className="divide-y divide-gray-200">
                    {results.results.courses.map((course: any) => (
                      <Link
                        key={course.id}
                        href={`/learning/${course.id}`}
                        className="flex items-start gap-4 p-4 hover:bg-gray-50 transition-colors"
                      >
                        {course.image ? (
                          <Image
                            src={course.image}
                            alt={course.title}
                            width={96}
                            height={64}
                            className="rounded"
                          />
                        ) : (
                          <div className="w-24 h-16 bg-gray-300 rounded" />
                        )}
                        <div>
                          <h3 className="font-semibold text-gray-900">
                            {course.title}
                          </h3>
                          <p className="text-sm text-gray-600 mt-1">
                            {course.instructor}
                          </p>
                          <p className="text-sm text-gray-500 mt-1">
                            {course.duration} • {course.level}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            {(activeTab === "all" || activeTab === "groups") &&
              results.results.groups &&
              results.results.groups.length > 0 && (
                <div className="bg-white border border-gray-200 rounded-lg">
                  {activeTab === "all" && (
                    <h2 className="text-lg font-semibold p-4 border-b border-gray-200 text-gray-900">Groups</h2>
                  )}
                  <div className="divide-y divide-gray-200">
                    {results.results.groups.map((group: any) => (
                      <Link
                        key={group.id}
                        href={`/groups/${group.id}`}
                        className="flex items-start gap-4 p-4 hover:bg-gray-50 transition-colors"
                      >
                        {group.image ? (
                          <Image
                            src={group.image}
                            alt={group.name}
                            width={64}
                            height={64}
                            className="rounded"
                          />
                        ) : (
                          <div className="w-16 h-16 bg-gray-300 rounded" />
                        )}
                        <div>
                          <h3 className="font-semibold text-gray-900">
                            {group.name}
                          </h3>
                          <p className="text-sm text-gray-600 mt-1">
                            {group.memberCount} members
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
          </div>
        )}
      </div>
    </div>
  );
}
