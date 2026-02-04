'use client';

import { Search, FileText, MessageSquare, TrendingUp, Users, Mail, CheckSquare, Calendar } from 'lucide-react';
import { AgentType } from '@/types/chat';

interface QuickAction {
  label: string;
  prompt: string;
  icon: React.ReactNode;
}

interface QuickActionsProps {
  agentType: AgentType;
  onSelect: (prompt: string) => void;
  disabled?: boolean;
}

const JARVISActions: QuickAction[] = [
  {
    label: 'Find Jobs',
    prompt: 'Help me find jobs that match my skills and experience',
    icon: <Search size={18} />,
  },
  {
    label: 'Review CV',
    prompt: 'Can you review my CV and suggest improvements?',
    icon: <FileText size={18} />,
  },
  {
    label: 'Interview Prep',
    prompt: 'Help me prepare for an upcoming interview',
    icon: <MessageSquare size={18} />,
  },
  {
    label: 'Career Advice',
    prompt: 'I need some career advice and guidance',
    icon: <TrendingUp size={18} />,
  },
];

const fridayActions: QuickAction[] = [
  {
    label: 'Find Candidates',
    prompt: 'Help me find candidates for an open position',
    icon: <Users size={18} />,
  },
  {
    label: 'Draft Outreach',
    prompt: 'Help me write an outreach message to a candidate',
    icon: <Mail size={18} />,
  },
  {
    label: 'Screen Candidate',
    prompt: 'Help me evaluate a candidate against job requirements',
    icon: <CheckSquare size={18} />,
  },
  {
    label: 'Plan Interview',
    prompt: 'Help me plan interview questions and structure',
    icon: <Calendar size={18} />,
  },
];

export function QuickActions({ agentType, onSelect, disabled = false }: QuickActionsProps) {
  const actions = agentType === 'JARVIS' ? JARVISActions : fridayActions;

  return (
    <div className="grid grid-cols-2 gap-3 p-4">
      {actions.map((action, index) => (
        <button
          key={index}
          onClick={() => onSelect(action.prompt)}
          disabled={disabled}
          className="flex items-center gap-3 p-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl hover:border-blue-500 hover:shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:border-gray-200"
        >
          <div className={`p-2 rounded-lg ${
            agentType === 'JARVIS'
              ? 'bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-300'
              : 'bg-purple-100 text-purple-600 dark:bg-purple-900 dark:text-purple-300'
          }`}>
            {action.icon}
          </div>
          <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
            {action.label}
          </span>
        </button>
      ))}
    </div>
  );
}
