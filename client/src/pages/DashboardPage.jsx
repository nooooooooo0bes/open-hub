import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { 
  PlusIcon, 
  HeartIcon, 
  ChatBubbleLeftIcon, 
  ShareIcon,
  EllipsisHorizontalIcon,
  PhotoIcon
} from '@heroicons/react/24/outline'
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid'
import { useAuthStore } from '../store/authStore'
import api from '../services/api'
import LoadingSpinner from '../components/LoadingSpinner'
import { formatDistanceToNow } from 'date-fns'
import toast from 'react-hot-toast'

const DashboardPage = () => {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [newPost, setNewPost] = useState('')
  const [postType, setPostType] = useState('general')
  const [visibility, setVisibility] = useState('public')
  const [isPosting, setIsPosting] = useState(false)
  const { user } = useAuthStore()

  useEffect(() => {
    fetchPosts()
  }, [])

  const fetchPosts = async () => {
    try {
      const response = await api.get('/posts/feed')
      setPosts(response.data.posts)
    } catch (error) {
      console.error('Failed to fetch posts:', error)
      toast.error('Failed to load posts')
    } finally {
      setLoading(false)
    }
  }

  const handleCreatePost = async (e) => {
    e.preventDefault()
    if (!newPost.trim()) return

    setIsPosting(true)
    try {
      const response = await api.post('/posts', {
        content: newPost,
        postType,
        visibility
      })
      
      setPosts([response.data.post, ...posts])
      setNewPost('')
      toast.success('Post created successfully!')
    } catch (error) {
      console.error('Failed to create post:', error)
      toast.error('Failed to create post')
    } finally {
      setIsPosting(false)
    }
  }

  const handleLikePost = async (postId) => {
    try {
      const response = await api.post(`/posts/${postId}/like`)
      
      setPosts(posts.map(post => {
        if (post.id === postId) {
          return {
            ...post,
            userLiked: response.data.liked,
            likesCount: response.data.liked ? post.likesCount + 1 : post.likesCount - 1
          }
        }
        return post
      }))
    } catch (error) {
      console.error('Failed to like post:', error)
      toast.error('Failed to like post')
    }
  }

  const getInitials = (firstName, lastName) => {
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase()
  }

  const postTypeOptions = [
    { value: 'general', label: 'General' },
    { value: 'academic', label: 'Academic' },
    { value: 'event', label: 'Event' },
    { value: 'job', label: 'Job/Internship' },
    { value: 'housing', label: 'Housing' }
  ]

  const visibilityOptions = [
    { value: 'public', label: 'Public' },
    { value: 'university', label: 'University Only' },
    { value: 'connections', label: 'Connections Only' }
  ]

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-center py-12">
          <LoadingSpinner size="lg" />
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Welcome Section */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back, {user?.firstName}!
        </h1>
        <p className="text-gray-600">
          Stay connected with your university community and beyond
        </p>
      </div>

      {/* Create Post */}
      <div className="card p-6 mb-6">
        <form onSubmit={handleCreatePost}>
          <div className="flex items-start space-x-4">
            {user?.profilePicture ? (
              <img
                src={user.profilePicture}
                alt={`${user.firstName} ${user.lastName}`}
                className="w-10 h-10 rounded-full"
              />
            ) : (
              <div className="w-10 h-10 avatar text-sm">
                {getInitials(user?.firstName, user?.lastName)}
              </div>
            )}
            <div className="flex-1">
              <textarea
                value={newPost}
                onChange={(e) => setNewPost(e.target.value)}
                placeholder="What's on your mind?"
                className="w-full p-3 border border-gray-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                rows="3"
              />
              
              <div className="flex items-center justify-between mt-4">
                <div className="flex items-center space-x-4">
                  <select
                    value={postType}
                    onChange={(e) => setPostType(e.target.value)}
                    className="text-sm border border-gray-300 rounded-md px-3 py-1 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    {postTypeOptions.map(option => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  
                  <select
                    value={visibility}
                    onChange={(e) => setVisibility(e.target.value)}
                    className="text-sm border border-gray-300 rounded-md px-3 py-1 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    {visibilityOptions.map(option => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
                  >
                    <PhotoIcon className="h-5 w-5" />
                  </button>
                  <button
                    type="submit"
                    disabled={!newPost.trim() || isPosting}
                    className="btn btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isPosting ? <LoadingSpinner size="sm" /> : 'Post'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>

      {/* Posts Feed */}
      <div className="space-y-6">
        {posts.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">No posts yet</p>
            <p className="text-gray-400">Be the first to share something!</p>
          </div>
        ) : (
          posts.map((post) => (
            <div key={post.id} className="card p-6">
              {/* Post Header */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <Link to={`/profile/${post.user.id}`}>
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
                  </Link>
                  <div>
                    <Link
                      to={`/profile/${post.user.id}`}
                      className="font-medium text-gray-900 hover:text-primary-600"
                    >
                      {post.user.firstName} {post.user.lastName}
                    </Link>
                    <div className="flex items-center space-x-2 text-sm text-gray-500">
                      <span>@{post.user.username}</span>
                      {post.user.universityName && (
                        <>
                          <span>•</span>
                          <span>{post.user.universityName}</span>
                        </>
                      )}
                      <span>•</span>
                      <span>{formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}</span>
                    </div>
                  </div>
                </div>
                <button className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
                  <EllipsisHorizontalIcon className="h-5 w-5" />
                </button>
              </div>

              {/* Post Type Badge */}
              {post.postType !== 'general' && (
                <div className="mb-3">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-100 text-primary-800">
                    {postTypeOptions.find(opt => opt.value === post.postType)?.label}
                  </span>
                </div>
              )}

              {/* Post Content */}
              <div className="mb-4">
                <p className="text-gray-900 whitespace-pre-wrap">{post.content}</p>
                {post.imageUrl && (
                  <img
                    src={post.imageUrl}
                    alt="Post image"
                    className="mt-3 rounded-lg max-w-full h-auto"
                  />
                )}
              </div>

              {/* Post Actions */}
              <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                <div className="flex items-center space-x-6">
                  <button
                    onClick={() => handleLikePost(post.id)}
                    className={`flex items-center space-x-2 text-sm ${
                      post.userLiked 
                        ? 'text-red-600 hover:text-red-700' 
                        : 'text-gray-500 hover:text-red-600'
                    } transition-colors`}
                  >
                    {post.userLiked ? (
                      <HeartSolidIcon className="h-5 w-5" />
                    ) : (
                      <HeartIcon className="h-5 w-5" />
                    )}
                    <span>{post.likesCount}</span>
                  </button>

                  <button className="flex items-center space-x-2 text-sm text-gray-500 hover:text-primary-600 transition-colors">
                    <ChatBubbleLeftIcon className="h-5 w-5" />
                    <span>{post.commentsCount}</span>
                  </button>

                  <button className="flex items-center space-x-2 text-sm text-gray-500 hover:text-primary-600 transition-colors">
                    <ShareIcon className="h-5 w-5" />
                    <span>{post.sharesCount}</span>
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default DashboardPage