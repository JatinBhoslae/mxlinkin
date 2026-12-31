'use client'

export default function Offline() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f3f2ef]">
      <div className="text-center p-8 max-w-md">
        <div className="mb-4">
          <svg
            className="mx-auto h-24 w-24 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M18.364 5.636a9 9 0 010 12.728m0 0l-2.829-2.829m2.829 2.829L21 21M15.536 8.464a5 5 0 010 7.072m0 0l-2.829-2.829m-4.243 2.829a4.978 4.978 0 01-1.414-2.83m-1.414 5.658a9 9 0 01-2.167-9.238m7.824 2.167a1 1 0 111.414 1.414m-1.414-1.414L3 3m8.293 8.293l1.414 1.414"
            />
          </svg>
        </div>
        <h1 className="text-3xl font-semibold text-gray-900 mb-2">
          You&apos;re Offline
        </h1>
        <p className="text-gray-600 mb-6 text-sm">
          It looks like you&apos;ve lost your internet connection. Don&apos;t worry, we&apos;ve cached some content for you.
        </p>
        <div className="space-y-4">
          <button
            onClick={() => window.location.reload()}
            className="bg-blue-700 text-white px-6 py-2.5 rounded-full hover:bg-blue-800 transition font-semibold text-sm"
          >
            Try Again
          </button>
          <div className="text-sm text-gray-500">
            <p>While offline, you can still:</p>
            <ul className="mt-2 space-y-1">
              <li>• View previously loaded pages</li>
              <li>• Read cached messages</li>
              <li>• Browse your profile</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
