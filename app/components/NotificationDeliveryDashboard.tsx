"use client"

import { useNotificationDelivery } from '@/app/hooks/useEnhancedNotifications'
import { getChannelIcon, getDeliveryStatusColor, getDeliveryStatusLabel } from '@/lib/enhanced-notifications-utils'
import { BarChart3, Send } from 'lucide-react'

export default function NotificationDeliveryDashboard() {
  const { notifications, metrics, loading } = useNotificationDelivery()

  return (
    <div className="space-y-6">,
      {/* Metrics Overview */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="bg-white rounded-lg shadow p-4 border-l-4 border-blue-500">
          <div className="text-sm text-gray-600">Total</div>
          <div className="text-3xl font-bold text-gray-900">{metrics.totalNotifications}</div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border-l-4 border-green-500">
          <div className="text-sm text-gray-600">Delivered</div>
          <div className="text-3xl font-bold text-green-600">{metrics.deliveredCount}</div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border-l-4 border-red-500">
          <div className="text-sm text-gray-600">Failed</div>
          <div className="text-3xl font-bold text-red-600">{metrics.failedCount}</div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border-l-4 border-purple-500">
          <div className="text-sm text-gray-600">Delivery Rate</div>
          <div className="text-3xl font-bold text-purple-600">{metrics.deliveryRate}%</div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border-l-4 border-orange-500">
          <div className="text-sm text-gray-600">Avg Time</div>
          <div className="text-3xl font-bold text-orange-600">{Math.round(metrics.averageDeliveryTime)}s</div>
        </div>
      </div>

      {/* Channel Performance */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5" />
            Channel Performance
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 p-6">,
          {Object.values(metrics.channelMetrics).map((metric) => (
            <div key={metric.channel} className="border rounded-lg p-4">
              <div className="text-2xl mb-2">{getChannelIcon(metric.channel as any)}</div>
              <p className="font-semibold text-gray-900 capitalize mb-2">{metric.channel.replace('_', ' ')}</p>
              <div className="text-sm space-y-1 text-gray-600">
                <p>Delivered: {metric.delivered}</p>
                <p>Failed: {metric.failed}</p>
                <p className="font-semibold text-blue-600">Rate: {metric.deliveryRate}%</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Deliveries */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Send className="w-5 h-5" />
            Recent Deliveries
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left font-semibold text-gray-700">Notification</th>
                <th className="px-6 py-3 text-left font-semibold text-gray-700">Channels</th>
                <th className="px-6 py-3 text-left font-semibold text-gray-700">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">,
              {loading ? (
                <tr>
                  <td colSpan={3} className="px-6 py-4 text-center text-gray-500">
                    Loading deliveries...
                  </td>
                </tr>
              ) : notifications.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-6 py-4 text-center text-gray-500">
                    No deliveries yet
                  </td>
                </tr>
              ) : (
                notifications.slice(0, 10).map((notification) => (
                  <tr key={notification.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">{notification.title}</td>
                    <td className="px-6 py-4 flex gap-1">,
                      {notification.deliveryChannels.map((channel) => (
                        <span key={channel} title={channel}>,
                          {getChannelIcon(channel)}
                        </span>
                      ))}
                    </td>
                    <td className="px-6 py-4">,
                      {Object.values(notification.deliveryStatus).map((delivery) => (
                        <span
                          key={delivery.channel}
                          className={`inline-block px-2 py-1 rounded text-xs mr-2 mb-1 text-white bg-${getDeliveryStatusColor(delivery.status)}-600`}
                        >,
                          {getDeliveryStatusLabel(delivery.status)}
                        </span>
                      ))}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
