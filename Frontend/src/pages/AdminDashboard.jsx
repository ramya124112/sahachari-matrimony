import { useState, useEffect } from 'react'
import { Users, Shield, CreditCard, BarChart3, MessageCircle, AlertTriangle } from 'lucide-react'
import api from '../services/api'

const AdminDashboard = () => {
  const [stats, setStats] = useState([
    { label: 'Total Users', value: '-', icon: Users, color: 'primary' },
    { label: 'Active Profiles', value: '-', icon: Shield, color: 'secondary' },
    { label: 'Pending Verifications', value: '-', icon: MessageCircle, color: 'accent' },
    { label: 'Total Revenue', value: '-', icon: CreditCard, color: 'primary' },
  ])
  const [recentUsers, setRecentUsers] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const [dashboardRes, usersRes] = await Promise.all([
          api.get('/admin/dashboard'),
          api.get('/admin/users').catch(() => ({ data: { data: [] } }))
        ])
        const dashboard = dashboardRes.data.data || {}
        setStats([
          { label: 'Total Users', value: String(dashboard.totalUsers ?? '-'), icon: Users, color: 'primary' },
          { label: 'Active Profiles', value: String(dashboard.activeUsers ?? '-'), icon: Shield, color: 'secondary' },
          { label: 'Pending Verifications', value: String(dashboard.pendingKyc ?? '-'), icon: MessageCircle, color: 'accent' },
          { label: 'Total Revenue', value: `₹${Number(dashboard.monthlyRevenue || 0).toLocaleString()}`, icon: CreditCard, color: 'primary' },
        ])
        setRecentUsers((usersRes.data.data || []).slice(0, 10).map(u => ({
          id: u.id,
          name: `${u.firstName || ''} ${u.lastName || ''}`.trim(),
          email: u.email,
          status: u.isActive ? 'active' : 'inactive',
          subscription: '-',
        })))
      } catch (error) {
        console.error('Failed to load admin data', error)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const colorMap = {
    primary: { bg: 'bg-primary-100', text: 'text-primary-600' },
    secondary: { bg: 'bg-secondary-100', text: 'text-secondary-600' },
    accent: { bg: 'bg-accent-100', text: 'text-accent-600' },
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-600">Manage users and monitor platform activity</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {stats.map((stat, idx) => (
            <div key={idx} className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">{stat.label}</p>
                  <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                </div>
                <div className={`p-3 rounded-full ${colorMap[stat.color]?.bg || 'bg-gray-100'}`}>
                  <stat.icon className={`h-6 w-6 ${colorMap[stat.color]?.text || 'text-gray-600'}`} />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-lg shadow-md">
            <div className="p-6 border-b border-gray-200 flex justify-between items-center">
              <h2 className="text-xl font-semibold text-gray-900">Recent Users</h2>
              <button className="text-primary-600 hover:underline text-sm">View All</button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {recentUsers.map(user => (
                    <tr key={user.id}>
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">{user.name}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{user.email}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          user.status === 'active' ? 'bg-green-100 text-green-600' : 'bg-yellow-100 text-yellow-600'
                        }`}>
                          {user.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <button className="text-primary-600 hover:text-primary-700 font-medium">
                          {user.status === 'active' ? 'Deactivate' : 'Verify'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">Quick Actions</h2>
            </div>
            <div className="p-6 space-y-4">
              <button className="w-full flex items-center space-x-3 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition">
                <Users className="h-5 w-5 text-primary-600" />
                <span>Manage Users</span>
              </button>
              <button className="w-full flex items-center space-x-3 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition">
                <Shield className="h-5 w-5 text-secondary-600" />
                <span>Verify Profiles</span>
              </button>
              <button className="w-full flex items-center space-x-3 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition">
                <CreditCard className="h-5 w-5 text-accent-600" />
                <span>View Payments</span>
              </button>
              <button className="w-full flex items-center space-x-3 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition">
                <BarChart3 className="h-5 w-5 text-primary-600" />
                <span>Analytics</span>
              </button>
              <button className="w-full flex items-center space-x-3 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition">
                <AlertTriangle className="h-5 w-5 text-red-600" />
                <span>Reports</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AdminDashboard
