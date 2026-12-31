'use client';

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react';
import { AlertTriangle, TrendingUp, Briefcase, Zap } from 'lucide-react';

const signalIcons: Record<string, any> = {
  job_change: TrendingUp,
  company_growth: Briefcase,
  funding: Zap,
  hiring: Briefcase,
  engagement: TrendingUp
};

const signalColors: Record<string, string> = {
  job_change: 'bg-blue-50 border-blue-200',
  company_growth: 'bg-green-50 border-green-200',
  funding: 'bg-purple-50 border-purple-200',
  hiring: 'bg-orange-50 border-orange-200',
  engagement: 'bg-pink-50 border-pink-200'
};

const strengthColors: Record<string, string> = {
  strong: 'bg-red-100 text-red-800 border-red-300',
  moderate: 'bg-yellow-100 text-yellow-800 border-yellow-300',
  weak: 'bg-gray-100 text-gray-800 border-gray-300'
};

export default function BuyingSignalsPage() {
  const [signals, setSignals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedType, setSelectedType] = useState<string>('all');

  useEffect(() => {
    fetchSignals();
  }, [selectedType]);

  async function fetchSignals() {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedType !== 'all') {
        params.append('type', selectedType);
      }

      const res = await fetch(`/api/sales/signals?${params}`);
      if (!res.ok) throw new Error('Failed to fetch signals');

      const data = await res.json();
      setSignals(data.signals || []);
    } catch (error) {
      console.error('Error fetching signals:', error);
    } finally {
      setLoading(false);
    }
  }
  const signalTypes = [
    { id: 'all', label: 'All Signals' }, { id: 'job_change', label: 'Job Changes' }, { id: 'company_growth', label: 'Company Growth' }, { id: 'funding', label: 'Funding' }, { id: 'hiring', label: 'Hiring' }, { id: 'engagement', label: 'Engagement' }
  ];

  return (
    <div className="min-h-screen bg-[#f3f2ef]">
        <div className="max-w-[1128px] mx-auto px-6 py-6">,
          {/* Header */}
          <div className="mb-6">
            <h1 className="text-2xl font-semibold text-gray-900 mb-1">
              Buying Signals
            </h1>
            <p className="text-gray-600 text-sm">
              Real-time alerts for hot sales opportunities in your pipeline
            </p>
          </div>

          {/* Filter Buttons */}
          <div className="mb-6 flex flex-wrap gap-2">,
            {signalTypes.map((type) => (
              <button
                key={type.id}
                onClick={() => setSelectedType(type.id)}
                className={`px-4 py-2 rounded-full font-semibold text-sm transition-all ${
                  selectedType === type.id
                    ? 'bg-blue-700 text-white'
                    : 'bg-white text-gray-700 border border-gray-200 hover:border-blue-500'
                }`}
              >,
                {type.label}
              </button>
            ))}
          </div>

          {/* Signals Grid */}, {loading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin">
                <AlertTriangle className="w-8 h-8 text-gray-400" />
              </div>
            </div>
          ) : signals.length === 0 ? (
            <div className="text-center py-12">
              <AlertTriangle className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600">No buying signals detected</p>
            </div>
          ) : (
            <div className="grid gap-4">,
              {signals.map((signal) => {
                const Icon = signalIcons[signal.type] || AlertTriangle;
                const bgColor = signalColors[signal.type] || 'bg-gray-50';

                return (
                  <div
                    key={signal.id}
                    className={`border-l-4 rounded border border-gray-200 bg-white p-6 hover:shadow-sm transition-shadow ${bgColor}`}
                  >
                    <div className="flex items-start gap-4">
                      <Icon className="w-6 h-6 text-current mt-1 flex-shrink-0" />
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="text-lg font-semibold text-gray-900">,
                            {signal.leadTitle}
                          </h3>
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-bold border ${
                              strengthColors[signal.strength]
                            }`}
                          >,
                            {signal.strength.charAt(0).toUpperCase() +
                              signal.strength.slice(1)}
                          </span>
                        </div>
                        <p className="text-gray-600 mb-2">{signal.leadCompany}</p>
                        <p className="text-gray-700 font-medium">,
                          {signal.description}
                        </p>
                        <p className="text-xs text-gray-500 mt-2">,
                          {new Date(signal.detectedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <button className="px-4 py-2 bg-blue-700 text-white rounded-full hover:bg-blue-800 transition-colors flex-shrink-0 text-sm font-semibold">
                        View Lead
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

  );
}
