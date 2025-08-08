import { Link, useLocation } from 'react-router-dom'
import { 
  HomeIcon,
  UserGroupIcon,
  AcademicCapIcon,
  CalendarDaysIcon,
  ChatBubbleLeftRightIcon,
  MagnifyingGlassIcon,
  UserCircleIcon,
  BuildingLibraryIcon
} from '@heroicons/react/24/outline'
import { useAuthStore } from '../store/authStore'

const Sidebar = () => {
  const location = useLocation()
  const { user } = useAuthStore()

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: HomeIcon },
    { name: 'My Profile', href: '/profile', icon: UserCircleIcon },
    { name: 'Messages', href: '/messages', icon: ChatBubbleLeftRightIcon },
    { name: 'Search', href: '/search', icon: MagnifyingGlassIcon },
    { name: 'My University', href: `/university/${user?.universityId}`, icon: BuildingLibraryIcon, disabled: !user?.universityId },
    { name: 'Groups', href: '/groups', icon: UserGroupIcon },
    { name: 'Events', href: '/events', icon: CalendarDaysIcon },
    { name: 'Study Groups', href: '/study-groups', icon: AcademicCapIcon },
  ]

  const isActive = (href) => {
    if (href === '/profile' && location.pathname.startsWith('/profile')) {
      return true
    }
    return location.pathname === href
  }

  return (
    <div className="hidden lg:flex lg:flex-shrink-0">
      <div className="flex flex-col w-64">
        <div className="flex flex-col flex-grow pt-20 pb-4 overflow-y-auto bg-white border-r border-gray-200">
          <div className="flex-grow flex flex-col">
            <nav className="flex-1 px-4 space-y-1">
              {navigation.map((item) => {
                if (item.disabled) return null
                
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    className={`nav-link ${
                      isActive(item.href) ? 'nav-link-active' : 'nav-link-inactive'
                    }`}
                  >
                    <item.icon className="mr-3 h-5 w-5 flex-shrink-0" />
                    {item.name}
                  </Link>
                )
              })}
            </nav>

            {/* User info at bottom */}
            <div className="flex-shrink-0 px-4 py-4 border-t border-gray-200">
              <div className="flex items-center">
                {user?.profilePicture ? (
                  <img
                    src={user.profilePicture}
                    alt={`${user.firstName} ${user.lastName}`}
                    className="w-10 h-10 rounded-full"
                  />
                ) : (
                  <div className="w-10 h-10 avatar">
                    {`${user?.firstName?.[0] || ''}${user?.lastName?.[0] || ''}`.toUpperCase()}
                  </div>
                )}
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-900">
                    {user?.firstName} {user?.lastName}
                  </p>
                  <p className="text-xs text-gray-500">
                    {user?.universityName || 'No university'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Sidebar