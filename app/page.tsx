'use client'

import React, { useState, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { FiSmile, FiSend, FiClock, FiStar, FiAlertCircle, FiRefreshCw, FiUser, FiZap, FiCoffee, FiSun, FiWind, FiShuffle, FiActivity } from 'react-icons/fi'

// ─── Constants ──────────────────────────────────────────────────────────────────

const AGENT_ID = '699d8bd8e92f677846f32097'
const AGENT_NAME = 'Greeting Agent'

const MOODS = ['Happy', 'Tired', 'Excited', 'Chill', 'Random'] as const
type Mood = (typeof MOODS)[number]

const MOOD_ICONS: Record<Mood, React.ReactNode> = {
  Happy: <FiSun className="w-3.5 h-3.5" />,
  Tired: <FiCoffee className="w-3.5 h-3.5" />,
  Excited: <FiZap className="w-3.5 h-3.5" />,
  Chill: <FiWind className="w-3.5 h-3.5" />,
  Random: <FiShuffle className="w-3.5 h-3.5" />,
}

// ─── Theme ──────────────────────────────────────────────────────────────────────

const THEME_VARS: React.CSSProperties & Record<string, string> = {
  '--background': '40 30% 96%',
  '--foreground': '30 25% 18%',
  '--card': '40 35% 98%',
  '--card-foreground': '30 25% 18%',
  '--primary': '25 55% 40%',
  '--primary-foreground': '40 30% 98%',
  '--secondary': '40 25% 90%',
  '--secondary-foreground': '30 25% 22%',
  '--accent': '15 60% 45%',
  '--accent-foreground': '40 30% 98%',
  '--muted': '40 20% 88%',
  '--muted-foreground': '30 15% 45%',
  '--border': '35 25% 82%',
  '--input': '35 20% 75%',
  '--ring': '25 55% 40%',
  '--destructive': '0 65% 50%',
}

// ─── Interfaces ─────────────────────────────────────────────────────────────────

interface GreetingEntry {
  id: string
  name: string
  mood: string
  greeting: string
  timestamp: string
}

interface ParsedGreeting {
  greeting: string
  name: string
  mood: string
}

// ─── Sample Data ────────────────────────────────────────────────────────────────

const SAMPLE_GREETINGS: GreetingEntry[] = [
  {
    id: 'sample-1',
    name: 'Alice',
    mood: 'Happy',
    greeting: 'Hello Alice! Your happiness is absolutely contagious today. Keep spreading that wonderful energy wherever you go!',
    timestamp: '2 minutes ago',
  },
  {
    id: 'sample-2',
    name: 'Marcus',
    mood: 'Tired',
    greeting: 'Hey there Marcus, I see you are feeling a bit tired. Remember, even the mightiest oak started as a small acorn. Take it easy and recharge!',
    timestamp: '5 minutes ago',
  },
  {
    id: 'sample-3',
    name: 'Sophia',
    mood: 'Excited',
    greeting: 'Wow Sophia, your excitement is electrifying! Channel that incredible energy into something amazing today. The world is your stage!',
    timestamp: '8 minutes ago',
  },
]

// ─── Helpers ────────────────────────────────────────────────────────────────────

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function parseAgentResult(result: any): ParsedGreeting {
  let parsed = result?.response?.result
  if (typeof parsed === 'string') {
    try {
      parsed = JSON.parse(parsed)
    } catch {
      // use as-is
    }
  }
  return {
    greeting: parsed?.greeting ?? '',
    name: parsed?.name ?? '',
    mood: parsed?.mood ?? '',
  }
}

function generateId(): string {
  return 'g-' + Math.random().toString(36).substring(2, 11)
}

// ─── ErrorBoundary ──────────────────────────────────────────────────────────────

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── Sub-components ─────────────────────────────────────────────────────────────

function MoodChip({
  mood,
  isSelected,
  onClick,
}: {
  mood: Mood
  isSelected: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 border ${isSelected ? 'bg-primary text-primary-foreground border-primary shadow-md' : 'bg-secondary text-secondary-foreground border-border hover:bg-muted'}`}
    >
      {MOOD_ICONS[mood]}
      {mood}
    </button>
  )
}

function GreetingCard({
  entry,
}: {
  entry: GreetingEntry
}) {
  return (
    <div className="bg-card text-card-foreground border border-border rounded-lg p-4 shadow-sm transition-all duration-200 hover:shadow-md">
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center">
            <FiUser className="w-4 h-4 text-secondary-foreground" />
          </div>
          <div>
            <span className="font-medium text-sm text-foreground">{entry.name}</span>
            {entry.mood && (
              <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                {entry.mood}
              </span>
            )}
          </div>
        </div>
        <span className="text-xs text-muted-foreground flex items-center gap-1">
          <FiClock className="w-3 h-3" />
          {entry.timestamp}
        </span>
      </div>
      <p className="text-sm text-foreground leading-relaxed pl-10">
        {entry.greeting}
      </p>
    </div>
  )
}

function AgentStatusBar({
  isActive,
}: {
  isActive: boolean
}) {
  return (
    <div className="bg-card text-card-foreground border border-border rounded-lg p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center">
            <FiActivity className="w-4 h-4 text-secondary-foreground" />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">{AGENT_NAME}</p>
            <p className="text-xs text-muted-foreground">ID: {AGENT_ID.slice(0, 8)}...</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground'}`} />
          <span className="text-xs text-muted-foreground">
            {isActive ? 'Processing...' : 'Ready'}
          </span>
        </div>
      </div>
    </div>
  )
}

// ─── Main Page ──────────────────────────────────────────────────────────────────

export default function Page() {
  const [name, setName] = useState('')
  const [selectedMood, setSelectedMood] = useState<Mood | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [currentGreeting, setCurrentGreeting] = useState<ParsedGreeting | null>(null)
  const [greetings, setGreetings] = useState<GreetingEntry[]>([])
  const [showSampleData, setShowSampleData] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  const handleMoodClick = useCallback((mood: Mood) => {
    setSelectedMood((prev) => (prev === mood ? null : mood))
  }, [])

  const handleGreet = useCallback(async () => {
    if (!name.trim()) return

    setLoading(true)
    setError(null)
    setCurrentGreeting(null)
    setActiveAgentId(AGENT_ID)

    try {
      const moodStr = selectedMood ?? ''
      const message =
        moodStr && moodStr !== 'general'
          ? `My name is ${name.trim()} and my mood is ${moodStr}. Please greet me!`
          : `My name is ${name.trim()}. Please greet me!`

      const result = await callAIAgent(message, AGENT_ID)

      if (result.success) {
        const parsed = parseAgentResult(result)
        setCurrentGreeting(parsed)

        const newEntry: GreetingEntry = {
          id: generateId(),
          name: parsed.name || name.trim(),
          mood: parsed.mood || moodStr || 'General',
          greeting: parsed.greeting || 'Greeting received!',
          timestamp: 'Just now',
        }
        setGreetings((prev) => [newEntry, ...prev])
      } else {
        setError(result?.error ?? result?.response?.message ?? 'Failed to generate greeting. Please try again.')
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [name, selectedMood])

  const handleRetry = useCallback(() => {
    setError(null)
    handleGreet()
  }, [handleGreet])

  const displayGreetings = showSampleData && greetings.length === 0 ? SAMPLE_GREETINGS : greetings
  const displayCurrentGreeting = showSampleData && !currentGreeting && !loading
    ? { greeting: SAMPLE_GREETINGS[0].greeting, name: SAMPLE_GREETINGS[0].name, mood: SAMPLE_GREETINGS[0].mood }
    : currentGreeting

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground font-sans">
        {/* Decorative top border */}
        <div className="h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-40" />

        <div className="max-w-2xl mx-auto px-4 py-8 sm:py-12">
          {/* Header */}
          <header className="text-center mb-8">
            <div className="flex items-center justify-center gap-3 mb-3">
              <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center shadow-md">
                <FiSmile className="w-6 h-6 text-primary-foreground" />
              </div>
              <h1 className="text-3xl sm:text-4xl font-semibold text-foreground tracking-tight">
                GreetBot
              </h1>
            </div>
            <p className="text-muted-foreground text-sm max-w-md mx-auto" style={{ lineHeight: '1.65' }}>
              Enter your name, pick a mood, and receive a personalized greeting crafted just for you.
            </p>

            {/* Sample Data Toggle */}
            <div className="flex items-center justify-center gap-2 mt-4">
              <span className="text-xs text-muted-foreground">Sample Data</span>
              <button
                type="button"
                role="switch"
                aria-checked={showSampleData}
                onClick={() => setShowSampleData((prev) => !prev)}
                className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-200 ${showSampleData ? 'bg-primary' : 'bg-muted'}`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform duration-200 ${showSampleData ? 'translate-x-4.5' : 'translate-x-0.5'}`}
                />
              </button>
            </div>
          </header>

          {/* Input Section */}
          <div className="bg-card text-card-foreground border border-border rounded-lg p-6 shadow-md mb-6">
            {/* Name Input */}
            <div className="mb-5">
              <label htmlFor="name-input" className="block text-sm font-medium text-foreground mb-2">
                Your Name
              </label>
              <div className="relative">
                <FiUser className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  id="name-input"
                  type="text"
                  placeholder="Enter your name..."
                  value={showSampleData && !name ? 'Alice' : name}
                  onChange={(e) => setName(e.target.value)}
                  onFocus={() => {
                    if (showSampleData && !name) setName('Alice')
                  }}
                  className="w-full pl-10 pr-4 py-2.5 rounded-md border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition-all duration-200"
                  style={{ lineHeight: '1.65' }}
                />
              </div>
            </div>

            {/* Mood Selector */}
            <div className="mb-5">
              <label className="block text-sm font-medium text-foreground mb-2">
                How are you feeling?
                <span className="text-muted-foreground font-normal ml-1">(optional)</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {MOODS.map((mood) => (
                  <MoodChip
                    key={mood}
                    mood={mood}
                    isSelected={showSampleData && !selectedMood ? mood === 'Happy' : selectedMood === mood}
                    onClick={() => handleMoodClick(mood)}
                  />
                ))}
              </div>
            </div>

            {/* Greet Button */}
            <button
              type="button"
              onClick={handleGreet}
              disabled={loading || (!name.trim() && !(showSampleData))}
              className="w-full py-3 px-6 rounded-md bg-primary text-primary-foreground font-medium text-sm flex items-center justify-center gap-2 transition-all duration-200 hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg"
            >
              {loading ? (
                <>
                  <FiRefreshCw className="w-4 h-4 animate-spin" />
                  Generating greeting...
                </>
              ) : (
                <>
                  <FiSend className="w-4 h-4" />
                  Greet Me
                </>
              )}
            </button>
          </div>

          {/* Greeting Output Card */}
          <div className="bg-card text-card-foreground border border-border rounded-lg shadow-md mb-6 overflow-hidden">
            <div className="px-6 py-4 border-b border-border bg-secondary/30">
              <h2 className="text-sm font-medium text-foreground flex items-center gap-2">
                <FiStar className="w-4 h-4 text-accent" />
                Your Greeting
              </h2>
            </div>

            <div className="p-6">
              {/* Loading State */}
              {loading && (
                <div className="flex flex-col items-center justify-center py-8">
                  <div className="flex gap-1.5 mb-3">
                    <div className="w-2.5 h-2.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2.5 h-2.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2.5 h-2.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                  <p className="text-sm text-muted-foreground">Crafting your greeting...</p>
                </div>
              )}

              {/* Error State */}
              {!loading && error && (
                <div className="bg-red-50 border border-red-200 rounded-md p-4">
                  <div className="flex items-start gap-3">
                    <FiAlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-red-800">Could not generate greeting</p>
                      <p className="text-xs text-red-600 mt-1">{error}</p>
                      <button
                        type="button"
                        onClick={handleRetry}
                        className="mt-3 text-xs px-3 py-1.5 rounded-md bg-red-100 text-red-700 hover:bg-red-200 transition-colors duration-200 flex items-center gap-1"
                      >
                        <FiRefreshCw className="w-3 h-3" />
                        Try Again
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Greeting Display */}
              {!loading && !error && displayCurrentGreeting && (
                <div className="space-y-4">
                  <div className="text-lg text-foreground leading-relaxed" style={{ lineHeight: '1.65' }}>
                    {renderMarkdown(displayCurrentGreeting.greeting)}
                  </div>
                  <div className="flex items-center gap-3 pt-2 border-t border-border">
                    {displayCurrentGreeting.name && (
                      <span className="text-xs px-2.5 py-1 rounded-full bg-secondary text-secondary-foreground flex items-center gap-1">
                        <FiUser className="w-3 h-3" />
                        {displayCurrentGreeting.name}
                      </span>
                    )}
                    {displayCurrentGreeting.mood && (
                      <span className="text-xs px-2.5 py-1 rounded-full bg-muted text-muted-foreground">
                        {displayCurrentGreeting.mood}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Empty State */}
              {!loading && !error && !displayCurrentGreeting && (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <div className="w-14 h-14 rounded-full bg-secondary flex items-center justify-center mb-4">
                    <FiStar className="w-6 h-6 text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Your greeting will appear here
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Enter your name and hit &quot;Greet Me&quot; to get started
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Recent Greetings */}
          <div className="mb-6">
            <h2 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
              <FiClock className="w-4 h-4 text-muted-foreground" />
              Recent Greetings
            </h2>

            {Array.isArray(displayGreetings) && displayGreetings.length > 0 ? (
              <div className="space-y-3">
                {displayGreetings.map((entry) => (
                  <GreetingCard key={entry.id} entry={entry} />
                ))}
              </div>
            ) : (
              <div className="bg-card text-card-foreground border border-border rounded-lg p-6 text-center shadow-sm">
                <p className="text-sm text-muted-foreground">
                  No greetings yet -- say hello!
                </p>
              </div>
            )}
          </div>

          {/* Agent Status */}
          <AgentStatusBar isActive={activeAgentId !== null} />

          {/* Footer */}
          <footer className="text-center mt-8 pb-4">
            <p className="text-xs text-muted-foreground">
              Powered by Lyzr AI Agent Platform
            </p>
          </footer>
        </div>
      </div>
    </ErrorBoundary>
  )
}
