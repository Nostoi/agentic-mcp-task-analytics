// Types for task analytics
export interface TasksJsonStructure {
  projects: Project[];
  tasks: Task[];
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  name: string;
  details?: string;
  projectId: string;
  parentId?: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
  priority?: number;
  complexity?: number;
  status: TaskStatus;
  tags?: string[];
  level?: number;
  dependsOn?: string[];
}

export type TaskStatus = 'pending' | 'in-progress' | 'completed' | 'done' | 'blocked' | 'cancelled';

export interface TaskStatistics {
  totalTasks: number;
  tasksByStatus: Record<TaskStatus, number>;
  completionPercentage: number;
  statusPercentages: Record<TaskStatus, number>;
}

export interface MilestoneStatistics {
  totalMilestones: number;
  completedMilestones: number;
  milestoneCompletionPercentage: number;
  milestoneDetails: MilestoneDetail[];
}

export interface MilestoneDetail {
  project: Project;
  totalTasks: number;
  completedTasks: number;
  completionPercentage: number;
  isComplete: boolean;
}

export interface AnalyticsResult {
  taskStats: TaskStatistics;
  milestoneStats: MilestoneStatistics;
  lastUpdated: Date;
  filePath: string;
}
