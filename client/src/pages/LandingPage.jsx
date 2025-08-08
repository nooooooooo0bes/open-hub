import { Link } from 'react-router-dom'
import { 
  AcademicCapIcon,
  UserGroupIcon,
  ChatBubbleLeftRightIcon,
  GlobeAltIcon,
  CalendarDaysIcon,
  BookOpenIcon
} from '@heroicons/react/24/outline'

const LandingPage = () => {
  const features = [
    {
      icon: AcademicCapIcon,
      title: 'University Networks',
      description: 'Connect with students from your university and discover peers with similar academic interests.'
    },
    {
      icon: GlobeAltIcon,
      title: 'Global Connections',
      description: 'Network with students from universities worldwide and expand your international connections.'
    },
    {
      icon: ChatBubbleLeftRightIcon,
      title: 'Real-time Messaging',
      description: 'Chat with friends, study groups, and new connections with our instant messaging system.'
    },
    {
      icon: UserGroupIcon,
      title: 'Study Groups',
      description: 'Join or create study groups for your courses and collaborate with classmates.'
    },
    {
      icon: CalendarDaysIcon,
      title: 'Campus Events',
      description: 'Discover and organize campus events, workshops, and social gatherings.'
    },
    {
      icon: BookOpenIcon,
      title: 'Academic Collaboration',
      description: 'Find study partners, project collaborators, and academic mentors.'
    }
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50">
      {/* Navigation */}
      <nav className="bg-white/80 backdrop-blur-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-gradient">OpenHub</h1>
            </div>
            <div className="flex items-center space-x-4">
              <Link
                to="/login"
                className="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="btn btn-primary"
              >
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
              Connect with Students
              <span className="block text-gradient">Around the World</span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
              OpenHub is the social platform designed specifically for university students. 
              Build meaningful connections within your university and beyond.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                to="/register"
                className="btn btn-primary text-lg px-8 py-3"
              >
                Join OpenHub
              </Link>
              <Link
                to="/login"
                className="btn btn-outline text-lg px-8 py-3"
              >
                Sign In
              </Link>
            </div>
          </div>
        </div>

        {/* Decorative elements */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-bounce-subtle"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-secondary-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-bounce-subtle" style={{ animationDelay: '1s' }}></div>
        </div>
      </div>

      {/* Features Section */}
      <div className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Everything you need to connect
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Discover features designed to help university students build meaningful 
              relationships and collaborate effectively.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className="card p-6 hover:shadow-lg transition-shadow duration-300"
              >
                <div className="flex items-center justify-center w-12 h-12 bg-primary-100 rounded-lg mb-4">
                  <feature.icon className="h-6 w-6 text-primary-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="bg-primary-600 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Ready to get started?
          </h2>
          <p className="text-xl text-primary-100 mb-8 max-w-2xl mx-auto">
            Join thousands of students already connecting and collaborating on OpenHub.
          </p>
          <Link
            to="/register"
            className="inline-flex items-center px-8 py-3 border border-transparent text-lg font-medium rounded-lg text-primary-600 bg-white hover:bg-gray-50 transition-colors duration-200"
          >
            Create Your Account
          </Link>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-gray-900 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h3 className="text-2xl font-bold text-white mb-4">OpenHub</h3>
            <p className="text-gray-400 mb-4">
              Connecting university students worldwide
            </p>
            <p className="text-gray-500 text-sm">
              © 2024 OpenHub. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default LandingPage