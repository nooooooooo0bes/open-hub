import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { 
  BuildingLibraryIcon,
  UserGroupIcon,
  CalendarDaysIcon,
  MapPinIcon,
  AcademicCapIcon
} from '@heroicons/react/24/outline'
import api from '../services/api'
import LoadingSpinner from '../components/LoadingSpinner'

const UniversityPage = () => {
  const { universityId } = useParams()
  const [university, setUniversity] = useState(null)
  const [students, setStudents] = useState([])
  const [groups, setGroups] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('students')

  useEffect(() => {
    if (universityId) {
      fetchUniversityData()
    }
  }, [universityId])

  const fetchUniversityData = async () => {
    try {
      const [universityResponse, studentsResponse, groupsResponse] = await Promise.all([
        api.get(`/universities/${universityId}`),
        api.get(`/universities/${universityId}/students`),
        api.get(`/universities/${universityId}/groups`)
      ])

      setUniversity(universityResponse.data.university)
      setStudents(studentsResponse.data.students)
      setGroups(groupsResponse.data.groups)
    } catch (error) {
      console.error('Failed to fetch university data:', error)
    } finally {
      setLoading(false)
    }
  }

  const getInitials = (firstName, lastName) => {
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase()
  }

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-center py-12">
          <LoadingSpinner size="lg" />
        </div>
      </div>
    )
  }

  if (!university) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg">University not found</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* University Header */}
      <div className="card p-6 mb-6">
        <div className="flex items-center space-x-6">
          <div className="w-20 h-20 bg-primary-100 rounded-lg flex items-center justify-center">
            {university.logo_url ? (
              <img
                src={university.logo_url}
                alt={university.name}
                className="w-16 h-16 rounded-lg"
              />
            ) : (
              <BuildingLibraryIcon className="h-10 w-10 text-primary-600" />
            )}
          </div>
          
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-gray-900">
              {university.name}
            </h1>
            <div className="flex items-center space-x-4 mt-2 text-gray-600">
              <div className="flex items-center space-x-1">
                <MapPinIcon className="h-4 w-4" />
                <span>{university.city}, {university.country}</span>
              </div>
              <div className="flex items-center space-x-1">
                <span className="text-sm">Domain: {university.domain}</span>
              </div>
              {university.verified && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                  Verified
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="mt-6 pt-6 border-t border-gray-200">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">
                {university.stats?.studentCount || 0}
              </div>
              <div className="text-sm text-gray-500">Students</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">
                {university.stats?.groupsCount || 0}
              </div>
              <div className="text-sm text-gray-500">Groups</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">
                {university.stats?.eventsCount || 0}
              </div>
              <div className="text-sm text-gray-500">Events</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">
                {new Date().getFullYear() - 1900}
              </div>
              <div className="text-sm text-gray-500">Founded</div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6">
        <nav className="flex space-x-8">
          <button
            onClick={() => setActiveTab('students')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'students'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <UserGroupIcon className="h-5 w-5 inline mr-2" />
            Students ({students.length})
          </button>
          <button
            onClick={() => setActiveTab('groups')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'groups'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <AcademicCapIcon className="h-5 w-5 inline mr-2" />
            Groups ({groups.length})
          </button>
          <button
            onClick={() => setActiveTab('events')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'events'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <CalendarDaysIcon className="h-5 w-5 inline mr-2" />
            Events (0)
          </button>
        </nav>
      </div>

      {/* Tab Content */}
      <div className="space-y-4">
        {activeTab === 'students' && (
          <>
            {students.length === 0 ? (
              <div className="card p-8 text-center">
                <p className="text-gray-500">No students found</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {students.map((student) => (
                  <div key={student.id} className="card p-4">
                    <div className="flex items-center space-x-3">
                      <Link to={`/profile/${student.id}`}>
                        {student.profilePicture ? (
                          <img
                            src={student.profilePicture}
                            alt={`${student.firstName} ${student.lastName}`}
                            className="w-12 h-12 rounded-full"
                          />
                        ) : (
                          <div className="w-12 h-12 avatar">
                            {getInitials(student.firstName, student.lastName)}
                          </div>
                        )}
                      </Link>
                      
                      <div className="flex-1 min-w-0">
                        <Link
                          to={`/profile/${student.id}`}
                          className="text-sm font-medium text-gray-900 hover:text-primary-600 truncate block"
                        >
                          {student.firstName} {student.lastName}
                        </Link>
                        <p className="text-sm text-gray-500 truncate">
                          @{student.username}
                        </p>
                        {student.major && (
                          <p className="text-xs text-gray-400 truncate">
                            {student.major} {student.yearOfStudy && `• Year ${student.yearOfStudy}`}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'groups' && (
          <>
            {groups.length === 0 ? (
              <div className="card p-8 text-center">
                <p className="text-gray-500">No groups found</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {groups.map((group) => (
                  <div key={group.id} className="card p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="text-lg font-medium text-gray-900">
                          {group.name}
                        </h3>
                        <p className="text-sm text-gray-600 mt-1">
                          {group.description}
                        </p>
                        <div className="flex items-center space-x-4 mt-3 text-sm text-gray-500">
                          <span>{group.memberCount} members</span>
                          <span>Created by {group.creator.firstName} {group.creator.lastName}</span>
                        </div>
                      </div>
                      {group.coverImage && (
                        <img
                          src={group.coverImage}
                          alt={group.name}
                          className="w-16 h-16 rounded-lg ml-4"
                        />
                      )}
                    </div>
                    <div className="mt-4">
                      <button className="btn btn-outline w-full">
                        Join Group
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'events' && (
          <div className="card p-8 text-center">
            <CalendarDaysIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">No events scheduled</p>
            <p className="text-gray-400 text-sm">Check back later for upcoming events</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default UniversityPage