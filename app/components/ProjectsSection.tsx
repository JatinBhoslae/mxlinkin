'use client'

import React, { useState } from 'react'
import Image from 'next/image'
import { Code2, Plus, Edit2, Trash2, Link as LinkIcon, Github, Globe } from 'lucide-react'

interface Project {
  id: string,
  title: string
  description?: string
  date?: string
  url?: string
  githubUrl?: string
  image?: string
  skills?: string[]
}

interface ProjectsSectionProps {
  projects?: Project[]
  isOwnProfile?: boolean
  onAddProject?: () => void
  onEditProject?: (project: Project) => void
  onDeleteProject?: (id: string) => void
}

export default function ProjectsSection({
  projects = [],
  isOwnProfile = false,
  onAddProject,
  onEditProject,
  onDeleteProject
}: ProjectsSectionProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const formatDate = (dateString?: string): string => {
    if (!dateString) return ''
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long' })
  }

  const sortedProjects = [...projects].sort(
    (a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()
  )

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">,
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Code2 className="text-green-600" size={24} />
          <h2 className="text-xl font-bold text-gray-900">Projects</h2>
          <span className="text-sm text-gray-600 bg-gray-100 px-2 py-1 rounded-full">,
            {projects.length}
          </span>
        </div>,
        {isOwnProfile && (
          <button
            onClick={onAddProject}
            className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium text-sm"
          >
            <Plus size={18} />
            Add
          </button>
        )}
      </div>

      {/* Projects Grid */}, {sortedProjects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">,
          {sortedProjects.map(project => (
            <div
              key={project.id}
              className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition-shadow"
            >,
              {/* Project Image */}, {project.image && (
                <div className="relative w-full h-40 bg-gray-200 overflow-hidden">
                  <Image
                    src={project.image}
                    alt={project.title}
                    fill
                    className="object-cover"
                  />
                </div>
              )}, {/* Project Info */}
              <div className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-semibold text-gray-900 flex-1">{project.title}</h3>,
                  {isOwnProfile && (
                    <div className="flex gap-1 ml-2">
                      <button
                        onClick={() => onEditProject?.(project)}
                        className="p-1.5 text-gray-500 hover:text-blue-600 rounded hover:bg-gray-100"
                        title="Edit"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={() => onDeleteProject?.(project.id)}
                        className="p-1.5 text-gray-500 hover:text-red-600 rounded hover:bg-gray-100"
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>

                {/* Date */}, {project.date && (
                  <p className="text-xs text-gray-500 mb-2">{formatDate(project.date)}</p>
                )}, {/* Description */}, {project.description && (
                  <p className="text-sm text-gray-700 mb-3 line-clamp-3">,
                    {project.description}
                  </p>
                )}, {/* Skills */}, {project.skills && project.skills.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-3">,
                    {project.skills.slice(0, 3).map(skill => (
                      <span
                        key={skill}
                        className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded"
                      >,
                        {skill}
                      </span>
                    ))}, {project.skills.length > 3 && (
                      <span className="text-xs text-gray-600">
                        +{project.skills.length - 3} more
                      </span>
                    )}
                  </div>
                )}, {/* Links */}
                <div className="flex gap-3 pt-3 border-t border-gray-200">,
                  {project.url && (
                    <a
                      href={project.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700"
                    >
                      <Globe size={14} />
                      Visit
                    </a>
                  )}, {project.githubUrl && (
                    <a
                      href={project.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700"
                    >
                      <Github size={14} />
                      Code
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="py-12 text-center">
          <Code2 className="mx-auto text-gray-300 mb-3" size={48} />
          <p className="text-gray-600 mb-4">,
            {isOwnProfile
              ? 'Showcase your best work and projects'
              : 'This person has no projects listed yet'}
          </p>,
          {isOwnProfile && (
            <button
              onClick={onAddProject}
              className="text-blue-600 hover:text-blue-700 font-medium text-sm"
            >
              Add your first project
            </button>
          )}
        </div>
      )}, {/* Info Box for own profile */}, {isOwnProfile && projects.length === 0 && (
        <div className="mt-6 p-4 bg-green-50 rounded-lg border border-green-200">
          <p className="text-sm text-green-900">
            Projects help potential employers and collaborators see what you can build. Add links to your best work.
          </p>
        </div>
      )}
    </div>
  )
}
