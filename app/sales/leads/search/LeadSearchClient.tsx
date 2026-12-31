"use client";

import { useState, useEffect } from "react";
import { useFeatureAccess } from "@/contexts/PremiumContext";
import { UpgradePrompt } from "@/components/PremiumGate";
import { Modal } from "@/components/ui/Modal";
import Link from "next/link";

interface LeadSearchFilters {
  keywords: string,
  location: string,
  title: string,
  company: string,
  industry: string,
  seniorityLevel: string,
  skills: string,
  companySize: string,
  recentlyActive: boolean,
  connectionDegree: string,
  school: string,
  minScore: number,
  priority: string,
  recentJobChange: boolean,
  openToWork: boolean;
  includeKeywords: string,
  excludeKeywords: string,
}

interface SavedSearch {
  id: string,
  name: string,
  filters: any,
  createdAt: string,
  updatedAt: string,
}

interface Team {
  id: string,
  name: string,
}

interface SalesAlert {
  id: string,
  source: string,
  severity: string,
  title: string,
  message: string,
  link?: string,
  createdAt: string,
}

interface AccountSearchResult {
  accountId: string,
  companyName: string,
  employeeCount: number,
  savedLeadCount: number,
  hotLeadCount: number,
  topTitles: string[],
  topLocations: string[],
}

interface ScoredLead {
  userId: string,
  name: string,
  email: string,
  image: string | null,
  headline: string | null,
  location: string | null,
  currentTitle: string | null,
  currentCompany: string | null,
  skills: string[],
  connections: number,
  score: number,
  scoreGrade: string,
  priority: string,
  scoreBreakdown: {
    profile: number,
    activity: number,
    network: number,
    relevance: number;
  },
  buyingSignals: Array<{ signal: string; strength: string; description: string }>,
  recentActivity: number;
}

export function LeadSearchClient() {
  const { hasAccess, loading: premiumLoading } = useFeatureAccess("sales_navigator");
  const [mode, setMode] = useState<"lead" | "account">("lead");
  const [showFilters, setShowFilters] = useState(true);
  const [loading, setLoading] = useState(false);
  const [leads, setLeads] = useState<ScoredLead[]>([]);
  const [accounts, setAccounts] = useState<AccountSearchResult[]>([]);
  const [totalResults, setTotalResults] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>([]);
  const [selectedSavedSearchId, setSelectedSavedSearchId] = useState("");
  const [showDeleteSearchModal, setShowDeleteSearchModal] = useState(false);
  const [isDeletingSearch, setIsDeletingSearch] = useState(false);
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState("");
  const [alerts, setAlerts] = useState<SalesAlert[]>([]);
  const [pinnedFilters, setPinnedFilters] = useState<string[]>([
    "keywords",
    "location",
    "title",
    "company",
    "minScore",
  ]);

  const [filters, setFilters] = useState<LeadSearchFilters>({
    keywords: "",
    location: "",
    title: "",
    company: "",
    industry: "",
    seniorityLevel: "",
    skills: "",
    companySize: "",
    recentlyActive: false,
    connectionDegree: "",
    school: "",
    minScore: 0,
    priority: "",
    recentJobChange: false,
    openToWork: false,
    includeKeywords: "",
    excludeKeywords: "",
  });

  useEffect(() => {
    if (hasAccess) {
      void loadSavedSearches();
      void loadTeams();
      void loadAlerts();
      void searchLeads();
    }
  }, [hasAccess]);

  const searchLeads = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== "" && value !== false && value !== 0) {
          params.append(key, value.toString());
        }
      });
      params.append("sortBy", "score");
      params.append("mode", mode);

      const response = await fetch(`/api/sales/leads/search?${params}`);
      const data = await response.json();

      if (response.ok) {
        setLeads(data.leads || []);
        setAccounts(data.accounts || []);
        setTotalResults(data.total);
        setHasMore(data.hasMore);
      } else {
        console.error("Search error:", data.error);
      }

    } catch (error) {
      console.error("Failed to search leads:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadSavedSearches = async () => {
    try {
      const response = await fetch("/api/sales/searches?limit=50&offset=0");
      const data = await response.json();
      if (!response.ok) return;

      if (Array.isArray(data)) {
        setSavedSearches(data);
      } else {
        setSavedSearches(data.searches || []);
      }
    } catch (error) {
      console.error("Failed to load saved searches:", error);
    }
  };

  const loadTeams = async () => {
    try {
      const response = await fetch("/api/sales/team");
      const data = await response.json();
      if (!response.ok) return;

      const teamList = (data.teams || []).map((team: any) => ({
        id: team.id,
        name: team.name,
      }));
      setTeams(teamList);
      if (teamList.length > 0) {
        setSelectedTeamId(teamList[0].id);
      }
    } catch (error) {
      console.error("Failed to load teams:", error);
    }
  };

  const loadAlerts = async () => {
    try {
      const response = await fetch("/api/sales/alerts");
      const data = await response.json();
      if (response.ok) {
        setAlerts(data.alerts || []);
      }
    } catch (error) {
      console.error("Failed to load alerts:", error);
    }
  };

  const saveCurrentSearch = async () => {
    const name = window.prompt("Name this search", `${mode === "lead" ? "Lead" : "Account"} Search`);
    if (!name) return;

    try {
      const payload = {
        name,
        filters: {
          version: 2,
          mode,
          base: filters,
          include: filters.includeKeywords
            ? [{ field: "keywords", values: filters.includeKeywords.split(",").map((value) => value.trim()).filter(Boolean) }]
            : [],
          exclude: filters.excludeKeywords
            ? [{ field: "keywords", values: filters.excludeKeywords.split(",").map((value) => value.trim()).filter(Boolean) }]
            : [],
          pinned: pinnedFilters,
        },
      };

      const response = await fetch("/api/sales/searches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        await loadSavedSearches();
      }
    } catch (error) {
      console.error("Failed to save search:", error);
    }
  };

  const runSavedSearch = () => {
    const search = savedSearches.find((item) => item.id === selectedSavedSearchId);
    if (!search) return;

    const nextMode = search.filters?.mode === "account" ? "account" : "lead";
    setMode(nextMode);

    const nextFilters = search.filters?.base || {};
    setFilters((prev) => ({
      ...prev,
      ...nextFilters,
      includeKeywords:
        search.filters?.include?.flatMap((rule: any) => rule.values || []).join(", ") || "",
      excludeKeywords:
        search.filters?.exclude?.flatMap((rule: any) => rule.values || []).join(", ") || "",
    }));
    setPinnedFilters(Array.isArray(search.filters?.pinned) ? search.filters.pinned : pinnedFilters);
  };

  const renameSelectedSearch = async () => {
    if (!selectedSavedSearchId) return;
    const selected = savedSearches.find((item) => item.id === selectedSavedSearchId);
    const name = window.prompt("Rename saved search", selected?.name || "");
    if (!name) return;

    const response = await fetch(`/api/sales/searches/${selectedSavedSearchId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (response.ok) {
      await loadSavedSearches();
    }
  };

  const deleteSelectedSearch = async () => {
    if (!selectedSavedSearchId) return;
    setIsDeletingSearch(true);

    try {
      const response = await fetch(`/api/sales/searches/${selectedSavedSearchId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        setSelectedSavedSearchId("");
        await loadSavedSearches();
      }
    } catch (error) {
      console.error("Failed to delete saved search:", error);
    } finally {
      setIsDeletingSearch(false);
      setShowDeleteSearchModal(false);
    }
  };

  const duplicateSelectedSearch = async () => {
    if (!selectedSavedSearchId) return;
    const response = await fetch(`/api/sales/searches/${selectedSavedSearchId}/duplicate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    if (response.ok) {
      await loadSavedSearches();
    }
  };

  const shareSelectedSearch = async () => {
    if (!selectedSavedSearchId || !selectedTeamId) return;

    const response = await fetch(`/api/sales/searches/${selectedSavedSearchId}/share`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teamId: selectedTeamId }),
    });

    if (response.ok) {
      window.alert("Search shared with team members");
    }
  };

  const handleFilterChange = (key: keyof LeadSearchFilters, value: any) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters({
      keywords: "",
      location: "",
      title: "",
      company: "",
      industry: "",
      seniorityLevel: "",
      skills: "",
      companySize: "",
      recentlyActive: false,
      connectionDegree: "",
      school: "",
      minScore: 0,
      priority: "",
      recentJobChange: false,
      openToWork: false
      ,
      includeKeywords: "",
      excludeKeywords: "",
    });
  };

  const togglePinned = (key: string) => {
    setPinnedFilters((prev) =>
      prev.includes(key) ? prev.filter((value) => value !== key) : [...prev, key]
    );
  };

  if (premiumLoading) {
    return (
      <div className="flex justify-center items-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-300 border-t-blue-600" />
      </div>
    );
  }

  if (!hasAccess) {
    return <UpgradePrompt feature="sales_navigator" />;
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "hot":
        return "text-red-600 bg-red-50";
      case "warm":
        return "text-orange-600 bg-orange-50";
      case "cold":
        return "text-blue-600 bg-blue-50"
      default:
        return "text-gray-600 bg-gray-50";
    }
  };

  const getGradeColor = (grade: string) => {
    if (grade.startsWith("A")) return "text-green-600 font-bold";
    if (grade.startsWith("B")) return "text-blue-600 font-semibold";
    if (grade.startsWith("C")) return "text-orange-600";
    return "text-gray-600";
  };

  return (
    <>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-gray-900">Lead Search</h1>
        <p className="text-gray-600 text-sm mt-1">
          Find and qualify high-value leads with advanced filtering and AI scoring
        </p>
      </div>

      <div className="bg-white rounded border border-gray-200 p-4 mb-4">
        <div className="flex flex-wrap gap-2 items-center justify-between">
          <div className="flex gap-2">
            <button
              onClick={() => setMode("lead")}
              className={`px-4 py-2 rounded-full text-sm font-semibold ${
                mode === "lead" ? "bg-blue-700 text-white" : "bg-gray-100 text-gray-700"
              }`}
            >
              Lead Search
            </button>
            <button
              onClick={() => setMode("account")}
              className={`px-4 py-2 rounded-full text-sm font-semibold ${
                mode === "account" ? "bg-blue-700 text-white" : "bg-gray-100 text-gray-700"
              }`}
            >
              Account Search
            </button>
          </div>

          <div className="flex gap-2 items-center">
            <select
              value={selectedSavedSearchId}
              onChange={(event) => setSelectedSavedSearchId(event.target.value)}
              className="px-3 py-2 text-sm border border-gray-300 rounded"
            >
              <option value="">Saved searches</option>
              {savedSearches.map((search) => (
                <option key={search.id} value={search.id}>
                  {search.name}
                </option>
              ))}
            </select>
            <button onClick={runSavedSearch} className="px-3 py-2 text-sm rounded bg-gray-100 hover:bg-gray-200">Run</button>
            <button onClick={saveCurrentSearch} className="px-3 py-2 text-sm rounded bg-gray-100 hover:bg-gray-200">Save</button>
            <button onClick={renameSelectedSearch} className="px-3 py-2 text-sm rounded bg-gray-100 hover:bg-gray-200">Rename</button>
            <button onClick={duplicateSelectedSearch} className="px-3 py-2 text-sm rounded bg-gray-100 hover:bg-gray-200">Duplicate</button>
            <button
              onClick={() => setShowDeleteSearchModal(true)}
              className="px-3 py-2 text-sm rounded bg-red-100 text-red-700 hover:bg-red-200"
            >
              Delete
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2 items-center">
          <select
            value={selectedTeamId}
            onChange={(event) => setSelectedTeamId(event.target.value)}
            className="px-3 py-2 text-sm border border-gray-300 rounded"
          >
            <option value="">Select team to share</option>
            {teams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}
              </option>
            ))}
          </select>
          <button
            onClick={shareSelectedSearch}
            disabled={!selectedSavedSearchId || !selectedTeamId}
            className="px-3 py-2 text-sm rounded bg-blue-100 text-blue-700 hover:bg-blue-200 disabled:opacity-50"
          >
            Share Search
          </button>
        </div>
      </div>

      <div className="bg-white rounded border border-gray-200 p-4 mb-4">
        <div className="text-xs font-semibold text-gray-700 mb-2">Pinned filters</div>
        <div className="flex flex-wrap gap-2">
          {["keywords", "location", "title", "company", "industry", "seniorityLevel", "skills", "minScore", "priority"].map((field) => (
            <button
              key={field}
              onClick={() => togglePinned(field)}
              className={`px-2 py-1 text-xs rounded-full border ${
                pinnedFilters.includes(field)
                  ? "bg-blue-50 border-blue-300 text-blue-700"
                  : "bg-gray-50 border-gray-300 text-gray-600"
              }`}
            >
              {pinnedFilters.includes(field) ? "📌" : "○"} {field}
            </button>
          ))}
        </div>
      </div>

      <Modal
        isOpen={showDeleteSearchModal}
        onClose={() => setShowDeleteSearchModal(false)}
        title="Delete saved search"
        size="sm"
      >
        <p className="text-sm text-gray-700 mb-4">Are you sure you want to delete this saved search?</p>
        <div className="flex justify-end gap-2">
          <button
            onClick={() => setShowDeleteSearchModal(false)}
            className="px-3 py-2 text-sm rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50"
            disabled={isDeletingSearch}
          >
            Cancel
          </button>
          <button
            onClick={deleteSelectedSearch}
            className="px-3 py-2 text-sm rounded-md bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
            disabled={isDeletingSearch || !selectedSavedSearchId}
          >
            {isDeletingSearch ? "Deleting..." : "Delete"}
          </button>
        </div>
      </Modal>

      <div className="flex gap-6">
        {/* Filters Sidebar */}
        {showFilters && (
          <div className="w-80 flex-shrink-0">
            <div className="bg-white rounded border border-gray-200 p-6 sticky top-4">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-gray-900 text-sm">Filters</h2>
                <button
                  onClick={clearFilters}
                  className="text-sm text-blue-600 hover:underline"
                >
                  Clear all
                </button>
              </div>

              <div className="space-y-4">
                {/* Keywords */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Keywords
                  </label>
                  <input
                    type="text"
                    value={filters.keywords}
                    onChange={(e) => handleFilterChange("keywords", e.target.value)}
                    placeholder="Name, headline, bio..."
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  />
                </div>

                {/* Job Title */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Job Title
                  </label>
                  <input
                    type="text"
                    value={filters.title}
                    onChange={(e) => handleFilterChange("title", e.target.value)}
                    placeholder="e.g., Software Engineer"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  />
                </div>

                {/* Company */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Company
                  </label>
                  <input
                    type="text"
                    value={filters.company}
                    onChange={(e) => handleFilterChange("company", e.target.value)}
                    placeholder="e.g., Google"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Include keywords (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={filters.includeKeywords}
                    onChange={(e) => handleFilterChange("includeKeywords", e.target.value)}
                    placeholder="e.g., aws, enterprise"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Exclude keywords (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={filters.excludeKeywords}
                    onChange={(e) => handleFilterChange("excludeKeywords", e.target.value)}
                    placeholder="e.g., intern, student"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  />
                </div>

                {/* Location */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Location
                  </label>
                  <input
                    type="text"
                    value={filters.location}
                    onChange={(e) => handleFilterChange("location", e.target.value)}
                    placeholder="City, State, or Country"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  />
                </div>

                {/* Industry */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Industry
                  </label>
                  <select
                    value={filters.industry}
                    onChange={(e) => handleFilterChange("industry", e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  >
                    <option value="">Any Industry</option>
                    <option value="Technology">Technology</option>
                    <option value="Finance">Finance</option>
                    <option value="Healthcare">Healthcare</option>
                    <option value="Education">Education</option>
                    <option value="Manufacturing">Manufacturing</option>
                    <option value="Retail">Retail</option>
                    <option value="Consulting">Consulting</option>
                  </select>
                </div>

                {/* Seniority Level */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Seniority Level
                  </label>
                  <select
                    value={filters.seniorityLevel}
                    onChange={(e) =>
                      handleFilterChange("seniorityLevel", e.target.value)
                    }
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  >
                    <option value="">Any Level</option>
                    <option value="c-level">C-Level</option>
                    <option value="vp">VP</option>
                    <option value="director">Director</option>
                    <option value="manager">Manager</option>
                    <option value="senior">Senior</option>
                    <option value="mid">Mid-Level</option>
                    <option value="entry">Entry Level</option>
                  </select>
                </div>

                {/* Skills */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Skills (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={filters.skills}
                    onChange={(e) => handleFilterChange("skills", e.target.value)}
                    placeholder="e.g., React, Python, AWS"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  />
                </div>

                {/* Company Size */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Company Size
                  </label>
                  <select
                    value={filters.companySize}
                    onChange={(e) => handleFilterChange("companySize", e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  >
                    <option value="">Any Size</option>
                    <option value="1-10">1-10 employees</option>
                    <option value="11-50">11-50 employees</option>
                    <option value="51-200">51-200 employees</option>
                    <option value="201-500">201-500 employees</option>
                    <option value="501+">501+ employees</option>
                  </select>
                </div>

                {/* School */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    School
                  </label>
                  <input
                    type="text"
                    value={filters.school}
                    onChange={(e) => handleFilterChange("school", e.target.value)}
                    placeholder="e.g., Stanford University"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  />
                </div>

                {/* Priority */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Lead Priority
                  </label>
                  <select
                    value={filters.priority}
                    onChange={(e) => handleFilterChange("priority", e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  >
                    <option value="">All Priorities</option>
                    <option value="hot">🔥 Hot (Score 80+)</option>
                    <option value="warm">⚡ Warm (Score 60-79)</option>
                    <option value="cold">❄️ Cold (Score &lt;60)</option>
                  </select>
                </div>

                {/* Min Score */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Minimum Score: {filters.minScore}
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={filters.minScore}
                    onChange={(e) =>
                      handleFilterChange("minScore", parseInt(e.target.value))
                    }
                    className="w-full"
                  />
                </div>

                {/* Checkboxes */}
                <div className="space-y-2">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={filters.recentlyActive}
                      onChange={(e) =>
                        handleFilterChange("recentlyActive", e.target.checked)
                      }
                      className="mr-2"
                    />
                    <span className="text-sm">Recently active (30 days)</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={filters.recentJobChange}
                      onChange={(e) =>
                        handleFilterChange("recentJobChange", e.target.checked)
                      }
                      className="mr-2"
                    />
                    <span className="text-sm">Recent job change</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={filters.openToWork}
                      onChange={(e) =>
                        handleFilterChange("openToWork", e.target.checked)
                      }
                      className="mr-2"
                    />
                    <span className="text-sm">Open to work</span>
                  </label>
                </div>
              </div>

              {/* Search Button */}
              <button
                onClick={searchLeads}
                disabled={loading}
                className="w-full mt-6 bg-blue-700 text-white py-2 px-4 rounded-full hover:bg-blue-800 disabled:opacity-50 text-sm font-semibold"
              >
                {loading ? "Searching..." : "Search Leads"}
              </button>
            </div>
          </div>
        )}
        {/* Results */}
        <div className="flex-1">
          {/* Results Header */}
          <div className="bg-white rounded border border-gray-200 p-4 mb-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-sm text-gray-600">
                  {totalResults} results found
                </span>
              </div>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="text-sm text-blue-600 hover:underline"
              >
                {showFilters ? "Hide" : "Show"} filters
              </button>
            </div>
          </div>

          {/* Leads List */}
          <div className="space-y-4">
            {mode === "lead" && leads.map((lead) => (
              <div key={lead.userId} className="bg-white rounded border border-gray-200 p-6 hover:shadow-sm transition-shadow">
                <div className="flex items-start gap-4">
                  {/* Avatar */}
                  <div className="flex-shrink-0">
                    {lead.image ? (
                      <img
                        src={lead.image}
                        alt={lead.name}
                        className="w-16 h-16 rounded-full"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-full bg-gray-200 flex items-center justify-center text-gray-500 text-xl font-semibold">
                        {lead.name.charAt(0)}
                      </div>
                    )}
                  </div>

                  {/* Main Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div>
                        <Link
                          href={`/profile/${lead.userId}`}
                          className="text-lg font-semibold text-gray-900 hover:text-blue-600"
                        >
                          {lead.name}
                        </Link>
                        {lead.headline && (
                          <p className="text-sm text-gray-600 mt-1">
                            {lead.headline}
                          </p>
                        )}
                        {lead.location && (
                          <p className="text-sm text-gray-500 mt-1">
                            📍 {lead.location}
                          </p>
                        )}
                      </div>

                      {/* Score Badge */}
                      <div className="flex flex-col items-end gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-2xl font-bold ${getGradeColor(
                              lead.scoreGrade
                            )}`}
                          >
                            {lead.scoreGrade}
                          </span>
                          <span className="text-sm text-gray-500">
                            ({lead.score}/100)
                          </span>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${getPriorityColor(
                            lead.priority
                          )}`}
                        >
                          {lead.priority.toUpperCase()}
                        </span>
                      </div>
                    </div>

                    {/* Current Position */}
                    {lead.currentTitle && (
                      <div className="mt-3">
                        <p className="text-sm font-medium text-gray-900">
                          {lead.currentTitle}
                          {lead.currentCompany && (
                            <span className="text-gray-600">
                              {" "}at {lead.currentCompany}
                            </span>
                          )}
                        </p>
                      </div>
                    )}
                    {/* Skills */}
                    {lead.skills.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {lead.skills.map((skill, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}
                    {/* Buying Signals */}
                    {lead.buyingSignals.length > 0 && (
                      <div className="mt-3">
                        <div className="flex flex-wrap gap-2">
                          {lead.buyingSignals.map((signal, idx) => (
                            <span
                              key={idx}
                              className={`px-2 py-1 text-xs rounded ${
                                signal.strength === "strong"
                                  ? "bg-green-100 text-green-700"
                                  : "bg-yellow-100 text-yellow-700"
                              }`}
                              title={signal.description}
                            >
                              ⚡ {signal.signal.replace(/_/g, " ")}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {/* Score Breakdown */}
                    <div className="mt-4 grid grid-cols-4 gap-4 text-center">
                      <div>
                        <div className="text-xs text-gray-500">Profile</div>
                        <div className="text-sm font-semibold text-gray-900">
                          {lead.scoreBreakdown.profile}/25
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500">Activity</div>
                        <div className="text-sm font-semibold text-gray-900">
                          {lead.scoreBreakdown.activity}/25
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500">Network</div>
                        <div className="text-sm font-semibold text-gray-900">
                          {lead.scoreBreakdown.network}/20
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500">Relevance</div>
                        <div className="text-sm font-semibold text-gray-900">
                          {lead.scoreBreakdown.relevance}/30
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="mt-4 flex gap-2">
                      <Link
                        href={`/sales/leads?leadId=${lead.userId}`}
                        className="px-4 py-2 bg-blue-700 text-white text-sm rounded-full hover:bg-blue-800 font-semibold"
                      >
                        View Details
                      </Link>
                      <button className="px-4 py-2 border border-gray-300 text-sm rounded-full hover:bg-gray-50 text-gray-700 font-semibold">
                        Save Lead
                      </button>
                      <button className="px-4 py-2 border border-gray-300 text-sm rounded-full hover:bg-gray-50 text-gray-700 font-semibold">
                        Send InMail
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {mode === "account" && !loading && accounts.length > 0 && (
              <div className="space-y-3">
                {accounts.map((account) => (
                  <article key={account.accountId} className="bg-white rounded border border-gray-200 p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">{account.companyName}</h3>
                        <p className="text-sm text-gray-600">
                          {account.savedLeadCount} matched leads • {account.hotLeadCount} hot leads • {account.employeeCount} employee profiles
                        </p>
                      </div>
                      <Link
                        href="/sales/leads/search?mode=account"
                        className="px-4 py-2 text-sm rounded-full bg-blue-700 text-white hover:bg-blue-800 font-semibold"
                      >
                        Open Account View
                      </Link>
                    </div>
                    <div className="mt-3 text-xs text-gray-600">
                      Top titles: {account.topTitles.join(", ") || "—"} · Top locations: {account.topLocations.join(", ") || "—"}
                    </div>
                  </article>
                ))}
              </div>
            )}

            {(mode === "lead" ? leads.length === 0 : accounts.length === 0) && !loading && (
              <div className="bg-white rounded border border-gray-200 p-12 text-center">
                <p className="text-gray-500">
                  No leads found. Try adjusting your filters.
                </p>
              </div>
            )}
            {loading && (
              <div className="bg-white rounded border border-gray-200 p-12 text-center">
                <p className="text-gray-500">Searching...</p>
              </div>
            )}
            {hasMore && (
              <div className="text-center py-4">
                <button className="px-6 py-2 bg-gray-100 text-gray-700 rounded-full hover:bg-gray-200 font-semibold text-sm">
                  Load More
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="w-80 flex-shrink-0">
          <div className="bg-white rounded border border-gray-200 p-4 sticky top-4">
            <h2 className="font-semibold text-gray-900 text-sm mb-3">Sales Alerts</h2>
            <div className="space-y-3">
              {alerts.length === 0 ? (
                <p className="text-sm text-gray-500">No alerts yet</p>
              ) : (
                alerts.slice(0, 8).map((alert) => (
                  <div key={alert.id} className="border border-gray-200 rounded p-3">
                    <div className="text-xs uppercase tracking-wide text-gray-500 mb-1">{alert.source}</div>
                    <div className="text-sm font-semibold text-gray-900">{alert.title}</div>
                    <div className="text-xs text-gray-600 mt-1">{alert.message}</div>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-[11px] text-gray-500">
                        {new Date(alert.createdAt).toLocaleDateString()}
                      </span>
                      {alert.link && (
                        <Link href={alert.link} className="text-xs text-blue-600 hover:underline">
                          Open
                        </Link>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
