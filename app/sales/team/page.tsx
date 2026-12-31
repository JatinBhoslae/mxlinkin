'use client';

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react';
import { Users, UserPlus, Trash2, Share2 } from 'lucide-react';

export default function TeamCollaborationPage() {
  const [teams, setTeams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewTeamModal, setShowNewTeamModal] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamDesc, setNewTeamDesc] = useState('');

  useEffect(() => {
    fetchTeams();
  }, []);

  async function fetchTeams() {
    try {
      const res = await fetch('/api/sales/team');
      if (!res.ok) throw new Error('Failed to fetch teams');

      const data = await res.json();
      setTeams(data.teams || []);
    } catch (error) {
      console.error('Error fetching teams:', error);
    } finally {
      setLoading(false);
    }
  }

  async function createTeam(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch('/api/sales/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newTeamName, description: newTeamDesc })
      });

      if (!res.ok) throw new Error('Failed to create team');

      setShowNewTeamModal(false);
      setNewTeamName('');
      setNewTeamDesc('');
      fetchTeams();
    } catch (error) {
      console.error('Error creating team:', error);
    }
  }
  return (
    <>
      <div className="min-h-screen bg-[#f3f2ef]">
        <div className="max-w-[1128px] mx-auto px-6 py-6">
          {/* Header */}
          <div className="mb-6 flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-semibold text-gray-900 mb-1">
                Team Collaboration
              </h1>
              <p className="text-gray-600 text-sm">
                Share leads and collaborate with your sales team
              </p>
            </div>
            <button
              onClick={() => setShowNewTeamModal(true)}
              className="px-5 py-2 bg-blue-700 text-white rounded-full hover:bg-blue-800 transition-colors flex items-center gap-2 text-sm font-semibold"
            >
              <UserPlus className="w-4 h-4" />
              Create Team
            </button>
          </div>

          {/* Teams Grid */}
          {loading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin">
                <Users className="w-8 h-8 text-slate-400" />
              </div>
            </div>
          ) : teams.length === 0 ? (
            <div className="bg-white rounded border border-gray-200 p-12 text-center">
              <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                No teams yet
              </h3>
              <p className="text-gray-600 mb-6">
                Create a team to start collaborating with your colleagues
              </p>
              <button
                onClick={() => setShowNewTeamModal(true)}
                className="px-5 py-2 bg-blue-700 text-white rounded-full hover:bg-blue-800 transition-colors text-sm font-semibold"
              >
                Create Your First Team
              </button>
            </div>
          ) : (
            <div className="grid gap-4">
              {teams.map((team) => (
                <div
                  key={team.id}
                  className="bg-white rounded border border-gray-200 p-6 hover:shadow-sm transition-all"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-slate-900 mb-1">
                        {team.name}
                      </h3>
                      {team.description && (
                        <p className="text-slate-600">{team.description}</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <span className="px-3 py-1 bg-blue-100 text-blue-800 text-sm font-medium rounded-full">
                        {team._count?.sharedLeads || 0} shared leads
                      </span>
                    </div>
                  </div>

                  {/* Team Members */}
                  <div className="mb-4">
                    <h4 className="text-sm font-semibold text-slate-700 mb-2">
                      Team Members ({team.members?.length || 0})
                    </h4>
                    <div className="flex flex-wrap gap-3">
                      {team.members?.map((member: any) => (
                        <div
                          key={member.id}
                          className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-lg"
                        >
                          {member.user.image && (
                            <img
                              src={member.user.image}
                              alt={member.user.name}
                              className="w-6 h-6 rounded-full"
                            />
                          )}
                          <span className="text-sm text-slate-700">
                            {member.user.name}
                          </span>
                          <span className="text-xs px-2 py-0.5 bg-slate-200 text-slate-600 rounded-full">
                            {member.role}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <button className="px-4 py-2 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors flex items-center gap-2 text-sm font-medium">
                      <Share2 className="w-4 h-4" />
                      View Shared Leads
                    </button>
                    <button className="px-4 py-2 bg-slate-50 text-slate-700 rounded-lg hover:bg-slate-100 transition-colors flex items-center gap-2 text-sm font-medium">
                      <UserPlus className="w-4 h-4" />
                      Invite Members
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create Team Modal */}
      {showNewTeamModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded border border-gray-200 max-w-md w-full p-6">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              Create New Team
            </h2>
            <form onSubmit={createTeam}>
              <div className="mb-4">
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Team Name *
                </label>
                <input
                  type="text"
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  placeholder="e.g., Sales Team West Coast"
                  required
                />
              </div>
              <div className="mb-6">
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Description
                </label>
                <textarea
                  value={newTeamDesc}
                  onChange={(e) => setNewTeamDesc(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  placeholder="What's this team for?"
                  rows={3}
                />
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowNewTeamModal(false)}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-full hover:bg-gray-300 transition-colors font-semibold text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-700 text-white rounded-full hover:bg-blue-800 transition-colors font-semibold text-sm"
                >
                  Create Team
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
