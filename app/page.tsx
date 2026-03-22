/**
 * Home page - Landing page for IR4LLM.
 */

"use client"

import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"

export default function Home() {
  const router = useRouter()

  const handleGoToDashboard = () => {
    router.push("/dashboard")
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center">
      <div className="max-w-2xl mx-auto text-center px-4">
        <h1 className="text-5xl font-bold text-gray-900 mb-4">
          IR4LLM
        </h1>
        <p className="text-xl text-gray-600 mb-2">
          Information Retrieval via LLM
        </p>
        <p className="text-gray-500 mb-8 max-w-lg mx-auto">
          A powerful system that converts natural language requests into structured
          execution plans and executes them with full checkpointing and debugging
          capabilities.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button size="lg" onClick={handleGoToDashboard}>
            Go to Dashboard
          </Button>
          <Button
            size="lg"
            variant="outline"
            onClick={() => window.open("/api/health", "_blank")}
          >
            Check API Health
          </Button>
        </div>

        <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-6 text-left">
          <div className="bg-white rounded-lg p-6 shadow-sm">
            <h3 className="font-semibold text-lg mb-2">Natural Language</h3>
            <p className="text-sm text-gray-600">
              Enter your request in plain English and let the system generate
              an execution plan automatically.
            </p>
          </div>

          <div className="bg-white rounded-lg p-6 shadow-sm">
            <h3 className="font-semibold text-lg mb-2">Step-by-Step</h3>
            <p className="text-sm text-gray-600">
              Watch your task execute step by step with real-time progress
              updates and checkpointing.
            </p>
          </div>

          <div className="bg-white rounded-lg p-6 shadow-sm">
            <h3 className="font-semibold text-lg mb-2">Full Control</h3>
            <p className="text-sm text-gray-600">
              Pause, resume, and inspect tasks at any point with detailed
              debugging information.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
