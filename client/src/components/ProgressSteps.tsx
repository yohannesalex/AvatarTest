import { CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { ProgressStep } from '@/types/verification';

interface ProgressStepsProps {
  steps: ProgressStep[];
}

export default function ProgressSteps({ steps }: ProgressStepsProps) {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-5 w-5 text-green-600" />;
      case 'in_progress':
        return <Clock className="h-5 w-5 text-blue-600 animate-spin" />;
      case 'failed':
        return <AlertCircle className="h-5 w-5 text-red-600" />;
      default:
        return <div className="w-5 h-5 rounded-full bg-gray-200" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'completed':
        return 'Completed';
      case 'in_progress':
        return 'In Progress';
      case 'failed':
        return 'Failed';
      default:
        return 'Pending';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'text-green-600';
      case 'in_progress':
        return 'text-blue-600';
      case 'failed':
        return 'text-red-600';
      default:
        return 'text-gray-400';
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg border border-border-gray p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-6" data-testid="text-progress-title">
        Verification Progress
      </h3>
      
      <div className="space-y-4">
        {steps.map((step, index) => (
          <div
            key={step.id}
            className="flex items-center space-x-3"
            data-testid={`progress-step-${step.step}`}
          >
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
              step.status === 'completed' 
                ? 'bg-green-100' 
                : step.status === 'in_progress'
                ? 'bg-blue-100'
                : step.status === 'failed'
                ? 'bg-red-100'
                : 'bg-gray-100'
            }`}>
              {step.status === 'completed' || step.status === 'in_progress' || step.status === 'failed' 
                ? getStatusIcon(step.status)
                : index + 1
              }
            </div>
            
            <div className="flex-1">
              <p className={`font-medium ${
                step.status === 'pending' ? 'text-gray-400' : 'text-gray-900'
              }`} data-testid={`text-step-title-${step.step}`}>
                {step.title}
              </p>
              <p className={`text-sm ${getStatusColor(step.status)}`} data-testid={`text-step-status-${step.step}`}>
                {step.status === 'completed' && '✓'} {getStatusText(step.status)}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
