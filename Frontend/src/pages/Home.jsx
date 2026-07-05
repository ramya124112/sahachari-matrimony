import { Link } from 'react-router-dom'
import { Heart, Shield, Users, Search } from 'lucide-react'

const Home = () => {
  return (
    <div className="min-h-screen">
      <section className="bg-gradient-to-br from-primary-500 to-secondary-600 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-6">
            Find Your Perfect Life Partner
          </h1>
          <p className="text-xl text-primary-100 mb-8 max-w-2xl mx-auto">
            Sahachari Matrimony - A trusted matrimonial platform for rural communities seeking compatible life partners based on cultural, geographical, and personal preferences.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register" className="bg-white text-primary-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition">
              Register Free
            </Link>
            <Link to="/search" className="bg-accent-500 text-white px-8 py-3 rounded-lg font-semibold hover:bg-accent-600 transition">
              Browse Profiles
            </Link>
          </div>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
            Why Choose Sahachari Matrimony?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center p-6">
              <div className="bg-primary-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Shield className="h-8 w-8 text-primary-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Verified Profiles</h3>
              <p className="text-gray-600">Mobile and email verification ensures authentic matches for your search.</p>
            </div>
            <div className="text-center p-6">
              <div className="bg-secondary-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="h-8 w-8 text-secondary-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Caste Based Matching</h3>
              <p className="text-gray-600">Find matches based on your caste, community, and rural location preferences.</p>
            </div>
            <div className="text-center p-6">
              <div className="bg-accent-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Search className="h-8 w-8 text-accent-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Smart Search</h3>
              <p className="text-gray-600">Advanced filters for age, education, occupation, income, and more.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 bg-gray-50">
        <div className="max-w-4xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
            Subscription Plans
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-white rounded-lg shadow-md p-8 text-center">
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Monthly Plan</h3>
              <p className="text-4xl font-bold text-primary-600 mb-6">₹499<span className="text-sm text-gray-600">/month</span></p>
              <ul className="text-left space-y-3 mb-8">
                <li className="flex items-center text-gray-600"><span className="mr-2 text-green-500">✓</span> Basic search filters</li>
                <li className="flex items-center text-gray-600"><span className="mr-2 text-green-500">✓</span> View profiles</li>
                <li className="flex items-center text-gray-600"><span className="mr-2 text-green-500">✓</span> Send interest requests</li>
                <li className="flex items-center text-gray-600"><span className="mr-2 text-green-500">✓</span> 20 profile views/day</li>
              </ul>
              <Link to="/register" className="bg-primary-600 text-white px-6 py-2 rounded-lg hover:bg-primary-700 transition">
                Get Started
              </Link>
            </div>

            <div className="bg-white rounded-lg shadow-md p-8 text-center border-2 border-primary-500">
              <span className="inline-block bg-primary-600 text-white px-3 py-1 rounded-full text-sm font-medium mb-2">Best Value</span>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Yearly Plan</h3>
              <p className="text-4xl font-bold text-primary-600 mb-6">₹4999<span className="text-sm text-gray-600">/year</span></p>
              <ul className="text-left space-y-3 mb-8">
                <li className="flex items-center text-gray-600"><span className="mr-2 text-green-500">✓</span> All search filters</li>
                <li className="flex items-center text-gray-600"><span className="mr-2 text-green-500">✓</span> Unlimited profile views</li>
                <li className="flex items-center text-gray-600"><span className="mr-2 text-green-500">✓</span> Priority support</li>
                <li className="flex items-center text-gray-600"><span className="mr-2 text-green-500">✓</span> Advanced matching</li>
              </ul>
              <Link to="/register" className="bg-primary-600 text-white px-6 py-2 rounded-lg hover:bg-primary-700 transition">
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default Home