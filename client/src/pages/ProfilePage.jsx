import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { 
  UserPlusIcon, 
  ChatBubbleLeftRightIcon,
  AcademicCapIcon,
  MapPinIcon,
  CalendarIcon,
  PencilIcon
} from '@heroicons/react/24/outline'
import { useAuthStore } from '../store/authStore'
import api from '../services/api'
import LoadingSpinner from '../components/LoadingSpinner'
import toast from 'react-hot-toast'

const ProfilePage = () => {
  const { userId } = useParams()
  const { user: currentUser } = useAuthStore()
  const [user, setUser] = useState(null)
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [isOwnProfile, setIsOwnProfile] = useState(false)

  const targetUserId = userId || currentUser?.id

  useEffect(() => {
    if (targetUserId) {
      setIsOwnProfile(!userId || userId === currentUser?.id?.toString())
      fetchUserProfile()
      fetchUserPosts()
    }
  }, [targetUserId, currentUser?.id])

  const fetchUserProfile = async () => {
    try {
      const response = await api.get(`/users/${targetUserId}`)
      setUser(response.data.user)
    } catch (error) {
      console.error('Failed to fetch user profile:', error)
      toast.error('Failed to load profile')
    }
  }

  const fetchUserPosts = async () => {
    try {
      const response = await api.get(`/posts/user/${targetUserId}`)
      setPosts(response.data.posts)
    } catch (error) {
      console.error('Failed to fetch user posts:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleConnect = async () => {
    try {
      await api.post(`/users/${targetUserId}/connect`)
      toast.success('Connection request sent!')
      // Refresh user data to update connection status
      fetchUserProfile()
    } catch (error) {
      console.error('Failed to send connection request:', error)
      toast.error('Failed to send connection request')
    }
  }

  const getInitials = (firstName, lastName) => {
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase()
  }

  const getConnectionStatusText = (status) => {
    switch (status) {
      case 'pending': return 'Request Sent'
      case 'accepted': return 'Connected'
      case 'rejected': return 'Connect'
      default: return 'Connect'
    }
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-center py-12">
          <LoadingSpinner size="lg" />
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg">User not found</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Profile Header */}
      <div className="card p-6 mb-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between">
          <div className="flex items-center space-x-6">
            {user.profilePicture ? (
              <img
                src={user.profilePicture}
                alt={`${user.firstName} ${user.lastName}`}
                className="w-24 h-24 rounded-full"
              />
            ) : (
              <div className="w-24 h-24 avatar text-2xl">
                {getInitials(user.firstName, user.lastName)}
              </div>
            )}
            
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {user.firstName} {user.lastName}
              </h1>
              <p className="text-gray-600">@{user.username}</p>
              
              <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                {user.universityName && (
                  <div className="flex items-center space-x-1">
                    <AcademicCapIcon className="h-4 w-4" />
                    <span>{user.universityName}</span>
                  </div>
                )}
                {user.universityCountry && (
                  <div className="flex items-center space-x-1">
                    <MapPinIcon className="h-4 w-4" />
                    <span>{user.universityCountry}</span>
                  </div>
                )}
                <div className="flex items-center space-x-1">
                  <CalendarIcon className="h-4 w-4" />
                  <span>Joined {new Date(user.createdAt).toLocaleDateString()}</span>
                </div>
              </div>

              {user.major && (
                <p className="text-sm text-gray-600 mt-1">
                  {user.major} {user.yearOfStudy && `• Year ${user.yearOfStudy}`}
                </p>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center space-x-3 mt-4 md:mt-0">
            {isOwnProfile ? (
              <button className="btn btn-outline">
                <PencilIcon className="h-4 w-4 mr-2" />
                Edit Profile
              </button>
            ) : (
              <>
                <button
                  onClick={handleConnect}
                  disabled={user.connectionStatus === 'pending'}
                  className="btn btn-primary disabled:opacity-50"
                >
                  <UserPlusIcon className="h-4 w-4 mr-2" />
                  {getConnectionStatusText(user.connectionStatus)}
                </button>
                <button className="btn btn-outline">
                  <ChatBubbleLeftRightIcon className="h-4 w-4 mr-2" />
                  Message
                </button>
              </>
            )}
          </div>
        </div>

        {/* Bio */}
        {user.bio && (
          <div className="mt-6 pt-6 border-t border-gray-200">
            <p className="text-gray-700">{user.bio}</p>
          </div>
        )}

        {/* Stats */}
        <div className="mt-6 pt-6 border-t border-gray-200">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">
                {user.stats?.postsCount || 0}
              </div>
              <div className="text-sm text-gray-500">Posts</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">
                {user.stats?.connectionsCount || 0}
              </div>
              <div className="text-sm text-gray-500">Connections</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">0</div>
              <div className="text-sm text-gray-500">Groups</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">0</div>
              <div className="text-sm text-gray-500">Events</div>
            </div>
          </div>
        </div>
      </div>

      {/* Posts Section */}
      <div className="space-y-6">
        <h2 className="text-xl font-semibold text-gray-900">
          {isOwnProfile ? 'Your Posts' : `${user.firstName}'s Posts`}
        </h2>
        
        {posts.length === 0 ? (
          <div className="card p-8 text-center">
            <p className="text-gray-500">
              {isOwnProfile ? "You haven't posted anything yet" : "No posts yet"}
            </p>
          </div>
        ) : (
          posts.map((post) => (
            <div key={post.id} className="card p-6">
              {/* Post content would go here - similar to DashboardPage */}
              <div className="flex items-center space-x-3 mb-4">
                {post.user.profilePicture ? (
                  <img
                    src={post.user.profilePicture}
                    alt={`${post.user.firstName} ${post.user.lastName}`}
                    className="w-10 h-10 rounded-full"
                  />
                ) : (
                  <div className="w-10 h-10 avatar text-sm">
                    {getInitials(post.user.firstName, post.user.lastName)}
                  </div>
                )}
                <div>
                  <div className="font-medium text-gray-900">
                    {post.user.firstName} {post.user.lastName}
                  </div>
                  <div className="text-sm text-gray-500">
                    {new Date(post.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </div>
              <p className="text-gray-900 whitespace-pre-wrap">{post.content}</p>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default ProfilePage