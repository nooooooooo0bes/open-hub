import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { MagnifyingGlassIcon, UserPlusIcon } from '@heroicons/react/24/outline'
import api from '../services/api'
import LoadingSpinner from '../components/LoadingSpinner'
import { useAuthStore } from '../store/authStore'

const SearchPage = () => {
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [universities, setUniversities] = useState([])
  const [selectedUniversity, setSelectedUniversity] = useState('')
  const [loading, setLoading] = useState(false)
  const [universitiesLoading, setUniversitiesLoading] = useState(true)
  const { user } = useAuthStore()

  useEffect(() => {
    fetchUniversities()
  }, [])

  useEffect(() => {
    if (searchQuery.trim()) {
      const debounceTimer = setTimeout(() => {
        searchUsers()
      }, 300)
      return () => clearTimeout(debounceTimer)
    } else {
      setSearchResults([])
    }
  }, [searchQuery, selectedUniversity])

  const fetchUniversities = async () => {
    try {
      const response = await api.get('/universities')
      setUniversities(response.data.universities)
    } catch (error) {
      console.error('Failed to fetch universities:', error)
    } finally {
      setUniversitiesLoading(false)
    }
  }

  const searchUsers = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (searchQuery.trim()) params.append('q', searchQuery)
      if (selectedUniversity) params.append('university', selectedUniversity)
      
      const response = await api.get(`/users?${params.toString()}`)
      setSearchResults(response.data.users)
    } catch (error) {
      console.error('Failed to search users:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleConnect = async (userId) => {
    try {
      await api.post(`/users/${userId}/connect`)
      // Update the search results to reflect the connection request
      setSearchResults(prev => 
        prev.map(user => 
          user.id === userId 
            ? { ...user, connectionStatus: 'pending' }
            : user
        )
      )
    } catch (error) {
      console.error('Failed to send connection request:', error)
    }
  }

  const getInitials = (firstName, lastName) => {
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase()
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">
          Discover Students
        </h1>
        <p className="text-gray-600">
          Find and connect with students from your university and around the world
        </p>
      </div>

      {/* Search Filters */}
      <div className="card p-6 mb-6">
        <div className="space-y-4">
          {/* Search Input */}
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name or username..."
              className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>

          {/* University Filter */}
          <div>
            <label htmlFor="university" className="block text-sm font-medium text-gray-700 mb-2">
              Filter by University
            </label>
            {universitiesLoading ? (
              <div className="input flex items-center justify-center">
                <LoadingSpinner size="sm" />
              </div>
            ) : (
              <select
                id="university"
                value={selectedUniversity}
                onChange={(e) => setSelectedUniversity(e.target.value)}
                className="input"
              >
                <option value="">All Universities</option>
                {universities.map((university) => (
                  <option key={university.id} value={university.id}>
                    {university.name} ({university.country})
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      </div>

      {/* Search Results */}
      <div className="space-y-4">
        {loading ? (
          <div className="flex justify-center py-8">
            <LoadingSpinner size="lg" />
          </div>
        ) : searchResults.length === 0 && searchQuery.trim() ? (
          <div className="text-center py-8">
            <p className="text-gray-500 text-lg">No students found</p>
            <p className="text-gray-400">Try adjusting your search criteria</p>
          </div>
        ) : searchQuery.trim() === '' ? (
          <div className="text-center py-8">
            <p className="text-gray-500 text-lg">Start typing to search for students</p>
          </div>
        ) : (
          searchResults.map((searchUser) => (
            <div key={searchUser.id} className="card p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <Link to={`/profile/${searchUser.id}`}>
                    {searchUser.profilePicture ? (
                      <img
                        src={searchUser.profilePicture}
                        alt={`${searchUser.firstName} ${searchUser.lastName}`}
                        className="w-12 h-12 rounded-full"
                      />
                    ) : (
                      <div className="w-12 h-12 avatar">
                        {getInitials(searchUser.firstName, searchUser.lastName)}
                      </div>
                    )}
                  </Link>
                  
                  <div>
                    <Link
                      to={`/profile/${searchUser.id}`}
                      className="text-lg font-medium text-gray-900 hover:text-primary-600"
                    >
                      {searchUser.firstName} {searchUser.lastName}
                    </Link>
                    <p className="text-gray-600">@{searchUser.username}</p>
                    
                    <div className="flex items-center space-x-4 mt-1 text-sm text-gray-500">
                      {searchUser.universityName && (
                        <span>{searchUser.universityName}</span>
                      )}
                      {searchUser.universityCountry && (
                        <span>• {searchUser.universityCountry}</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                {searchUser.id !== user?.id && (
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleConnect(searchUser.id)}
                      disabled={searchUser.connectionStatus === 'pending'}
                      className="btn btn-primary disabled:opacity-50"
                    >
                      <UserPlusIcon className="h-4 w-4 mr-2" />
                      {searchUser.connectionStatus === 'pending' ? 'Sent' : 'Connect'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Quick Suggestions */}
      {searchQuery.trim() === '' && (
        <div className="mt-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Suggested Connections
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="card p-4 text-center">
              <p className="text-gray-500">Students from your university</p>
              <button
                onClick={() => setSelectedUniversity(user?.universityId?.toString() || '')}
                className="btn btn-outline mt-2"
              >
                Explore
              </button>
            </div>
            <div className="card p-4 text-center">
              <p className="text-gray-500">International students</p>
              <button
                onClick={() => {
                  setSelectedUniversity('')
                  setSearchQuery('international')
                }}
                className="btn btn-outline mt-2"
              >
                Discover
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default SearchPage