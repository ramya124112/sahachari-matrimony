import { useState, useEffect } from 'react'
import { CreditCard, Check, Calendar, Shield } from 'lucide-react'
import api from '../services/api'

const Subscriptions = () => {
  const [selectedPlan, setSelectedPlan] = useState('monthly')
  const [loading, setLoading] = useState(false)
  const [currentPlan, setCurrentPlan] = useState('free')
  const [plans, setPlans] = useState([])
  const [subscriptions, setSubscriptions] = useState([])

  const featureLabels = {
    chat: 'Chat with matches',
    advancedSearch: 'Advanced search filters',
    verifiedBadge: 'Verified profile badge',
  }

  const formatFeatures = (features) => {
    if (!features || typeof features !== 'object') return []
    return Object.entries(features)
      .filter(([, value]) => value === true)
      .map(([key]) => featureLabels[key] || key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase()))
  }

  useEffect(() => {
    const load = async () => {
      try {
        const [plansRes, subsRes] = await Promise.all([
          api.get('/subscriptions/plans'),
          api.get('/subscriptions/me').catch(() => ({ data: { data: [] } }))
        ])
        const backendPlans = (plansRes.data.data || []).map(plan => ({
          id: plan.id,
          name: plan.name,
          price: `₹${plan.price}`,
          period: `/${plan.interval}`,
          features: formatFeatures(plan.features),
        }))
        setPlans(backendPlans)
        const mySubs = subsRes.data.data || []
        if (mySubs.length > 0) {
          setCurrentPlan(mySubs[0].planId)
        }
      } catch (error) {
        console.error('Failed to load subscription data', error)
      }
    }
    load()
  }, [])

  const handleSubscribe = async () => {
    setLoading(true)
    try {
      const plan = plans.find(p => p.id === selectedPlan)
      if (!plan) return
      const { data } = await api.post('/payments/checkout', { planId: plan.id })
      alert(`Payment initiated. Order ID: ${data.data.orderId}`)
      setCurrentPlan(plan.id)
    } catch (error) {
      console.error('Subscription failed', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Subscription Plans</h1>
          <p className="text-gray-600 mt-2">Choose a plan to unlock premium features and find your perfect match faster</p>
        </div>

        {currentPlan !== 'free' && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6 flex items-center space-x-3">
            <div className="bg-green-100 p-2 rounded-full">
              <Shield className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="font-medium text-green-800">
                Active {plans.find(p => p.id === currentPlan)?.name || 'Plan'}
              </p>
              <p className="text-sm text-green-600">Your subscription is active</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {plans.map(plan => (
            <div
              key={plan.id}
              className={`bg-white rounded-lg shadow-md p-8 relative ${selectedPlan === plan.id ? 'border-2 border-primary-500' : ''}`}
            >
              {plan.id === 'yearly' && (
                <span className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-primary-600 text-white px-4 py-1 rounded-full text-sm font-medium">
                  Best Value
                </span>
              )}

              <h2 className="text-2xl font-bold text-gray-900 mb-4">{plan.name}</h2>
              
              <div className="mb-6">
                <span className="text-4xl font-bold text-primary-600">{plan.price}</span>
                <span className="text-gray-600">{plan.period}</span>
              </div>

              <ul className="space-y-3 mb-8">
                {plan.features.map((feature, idx) => (
                  <li key={idx} className="flex items-center text-gray-600">
                    <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() => setSelectedPlan(plan.id)}
                disabled={loading || currentPlan === plan.id}
                className={`w-full py-3 rounded-lg font-semibold transition ${
                  selectedPlan === plan.id
                    ? 'bg-primary-600 text-white'
                    : currentPlan === plan.id
                    ? 'bg-gray-100 text-gray-500 cursor-not-allowed'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {currentPlan === plan.id ? 'Current Plan' : selectedPlan === plan.id ? 'Selected' : 'Select Plan'}
              </button>
            </div>
          ))}
        </div>

        <div className="mt-8 text-center">
          <button
            onClick={handleSubscribe}
            disabled={loading || currentPlan === selectedPlan}
            className="bg-primary-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-primary-700 transition disabled:opacity-50 flex items-center justify-center space-x-2 mx-auto"
          >
            <CreditCard className="h-5 w-5" />
            <span>{loading ? 'Processing...' : currentPlan === selectedPlan ? 'Plan Active' : 'Subscribe Now'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export default Subscriptions
