import * as vscode from 'vscode';
import * as path from 'path';
import { 
  TasksJsonStructure, 
  TaskStatistics, 
  MilestoneStatistics, 
  AnalyticsResult, 
  TaskStatus,
  MilestoneDetail 
} from './types';
import { ConfigurationManager } from './configurationManager';
import { StateManager } from './stateManager';

export class TaskAnalyticsService {
  private static instance: TaskAnalyticsService;
  private currentAnalytics: AnalyticsResult | null = null;
  private configManager: ConfigurationManager;
  private stateManager: StateManager;
  private refreshTimer: NodeJS.Timeout | undefined;

  private constructor() {
    this.configManager = ConfigurationManager.getInstance();
    this.stateManager = StateManager.getInstance();
    
    // Listen for configuration changes
    this.configManager.onConfigurationChanged(config => {
      this.handleConfigurationChange(config);
    });
  }

  public static getInstance(): TaskAnalyticsService {
    if (!TaskAnalyticsService.instance) {
      TaskAnalyticsService.instance = new TaskAnalyticsService();
    }
    return TaskAnalyticsService.instance;
  }

  public initialize(context: vscode.ExtensionContext): void {
    this.stateManager = StateManager.getInstance(context);
    this.setupAutoRefresh();
  }

  private handleConfigurationChange(config: any): void {
    this.setupAutoRefresh();
  }

  private setupAutoRefresh(): void {
    // Clear existing timer
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
      this.refreshTimer = undefined;
    }

    const config = this.configManager.getConfig();
    if (config.refreshInterval > 0) {
      this.refreshTimer = setInterval(() => {
        this.refreshCurrentAnalytics();
      }, config.refreshInterval * 1000);
    }
  }

  private async refreshCurrentAnalytics(): Promise<void> {
    if (this.currentAnalytics) {
      try {
        await this.analyzeTasksFile(vscode.Uri.file(this.currentAnalytics.filePath));
      } catch (error) {
        console.error('Auto-refresh failed:', error);
      }
    }
  }

  /**
   * Find tasks.json files in the workspace
   */
  public async findTasksJsonFiles(): Promise<vscode.Uri[]> {
    if (!vscode.workspace.workspaceFolders) {
      return [];
    }

    const config = this.configManager.getConfig();
    const tasksFiles: vscode.Uri[] = [];
    
    // Check for default tasks file first
    if (config.defaultTasksFile) {
      for (const workspaceFolder of vscode.workspace.workspaceFolders) {
        const defaultFilePath = path.join(workspaceFolder.uri.fsPath, config.defaultTasksFile);
        try {
          const fileUri = vscode.Uri.file(defaultFilePath);
          await vscode.workspace.fs.stat(fileUri);
          tasksFiles.push(fileUri);
          return tasksFiles; // Return early if default file exists
        } catch {
          // Default file doesn't exist, continue with pattern search
        }
      }
    }
    
    for (const workspaceFolder of vscode.workspace.workspaceFolders) {
      try {
        for (const includePattern of config.includePatterns) {
          const files = await vscode.workspace.findFiles(
            new vscode.RelativePattern(workspaceFolder, includePattern),
            `{${config.excludePatterns.join(',')}}`
          );
          tasksFiles.push(...files);
        }
      } catch (error) {
        console.error('Error finding tasks.json files:', error);
      }
    }

    // Remove duplicates
    return tasksFiles.filter((file, index, self) => 
      index === self.findIndex(f => f.fsPath === file.fsPath)
    );
  }

  /**
   * Analyze a specific tasks.json file
   */
  public async analyzeTasksFile(fileUri: vscode.Uri): Promise<AnalyticsResult> {
    try {
      const fileContent = await vscode.workspace.fs.readFile(fileUri);
      const jsonContent = new TextDecoder().decode(fileContent);
      const tasksData: TasksJsonStructure = JSON.parse(jsonContent);

      const taskStats = this.calculateTaskStatistics(tasksData);
      const milestoneStats = this.calculateMilestoneStatistics(tasksData);

      const result: AnalyticsResult = {
        taskStats,
        milestoneStats,
        lastUpdated: new Date(),
        filePath: fileUri.fsPath
      };

      this.currentAnalytics = result;
      
      // Save to state
      await this.stateManager.saveAnalyticsResult(fileUri.fsPath, result);
      
      return result;
    } catch (error) {
      console.error('Error analyzing tasks file:', error);
      throw new Error(`Failed to analyze tasks.json: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Calculate task statistics
   */
  private calculateTaskStatistics(data: TasksJsonStructure): TaskStatistics {
    const tasks = data.tasks || [];
    const totalTasks = tasks.length;
    const config = this.configManager.getConfig();

    // Count tasks by status
    const tasksByStatus: Record<TaskStatus, number> = {
      'pending': 0,
      'in-progress': 0,
      'completed': 0,
      'done': 0,
      'blocked': 0,
      'cancelled': 0
    };

    tasks.forEach(task => {
      const status = task.status || (task.completed ? 'completed' : 'pending');
      if (status in tasksByStatus) {
        tasksByStatus[status as TaskStatus]++;
      }
    });

    // Calculate completion percentage using configured completed statuses
    const completedCount = config.completedStatuses.reduce((count, status) => {
      return count + (tasksByStatus[status as TaskStatus] || 0);
    }, 0);
    
    const completionPercentage = totalTasks > 0 ? 
      Math.round((completedCount / totalTasks) * 100) : 0;

    const statusPercentages: Record<TaskStatus, number> = {} as Record<TaskStatus, number>;
    Object.entries(tasksByStatus).forEach(([status, count]) => {
      statusPercentages[status as TaskStatus] = totalTasks > 0 ? 
        Math.round((count / totalTasks) * 100) : 0;
    });

    return {
      totalTasks,
      tasksByStatus,
      completionPercentage,
      statusPercentages
    };
  }

  /**
   * Calculate milestone statistics
   */
  private calculateMilestoneStatistics(data: TasksJsonStructure): MilestoneStatistics {
    const projects = data.projects || [];
    const tasks = data.tasks || [];
    const totalMilestones = projects.length;
    const config = this.configManager.getConfig();

    const milestoneDetails: MilestoneDetail[] = projects.map(project => {
      const projectTasks = tasks.filter(task => task.projectId === project.id);
      const completedTasks = projectTasks.filter(task => 
        task.completed || config.completedStatuses.includes(task.status)
      );

      const completionPercentage = projectTasks.length > 0 ? 
        Math.round((completedTasks.length / projectTasks.length) * 100) : 0;

      const isComplete = projectTasks.length > 0 && completedTasks.length === projectTasks.length;

      return {
        project,
        totalTasks: projectTasks.length,
        completedTasks: completedTasks.length,
        completionPercentage,
        isComplete
      };
    });

    const completedMilestones = milestoneDetails.filter(m => m.isComplete).length;
    const milestoneCompletionPercentage = totalMilestones > 0 ? 
      Math.round((completedMilestones / totalMilestones) * 100) : 0;

    return {
      totalMilestones,
      completedMilestones,
      milestoneCompletionPercentage,
      milestoneDetails
    };
  }

  /**
   * Get current analytics result
   */
  public getCurrentAnalytics(): AnalyticsResult | null {
    return this.currentAnalytics;
  }

  /**
   * Load analytics from saved state
   */
  public async loadSavedAnalytics(filePath?: string): Promise<AnalyticsResult | null> {
    if (filePath) {
      const saved = this.stateManager.getLastAnalyticsResult(filePath);
      if (saved) {
        this.currentAnalytics = saved;
        return saved;
      }
    }

    // Load the most recent analytics
    const lastFiles = this.stateManager.getLastAnalyzedFiles();
    if (lastFiles.length > 0) {
      const mostRecent = lastFiles[lastFiles.length - 1];
      const saved = this.stateManager.getLastAnalyticsResult(mostRecent);
      if (saved) {
        this.currentAnalytics = saved;
        return saved;
      }
    }

    return null;
  }

  /**
   * Dispose resources
   */
  public dispose(): void {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
      this.refreshTimer = undefined;
    }
  }

  /**
   * Format analytics for display
   */
  public formatAnalyticsForDisplay(analytics: AnalyticsResult): string {
    const { taskStats, milestoneStats } = analytics;
    
    let output = '# Task Analytics Report\\n\\n';
    
    // Task Statistics
    output += '## 📊 Task Statistics\\n\\n';
    output += `**Total Tasks:** ${taskStats.totalTasks}\\n`;
    output += `**Overall Completion:** ${taskStats.completionPercentage}%\\n\\n`;
    
    output += '### Status Breakdown:\\n';
    Object.entries(taskStats.tasksByStatus).forEach(([status, count]) => {
      const percentage = taskStats.statusPercentages[status as TaskStatus];
      const emoji = this.getStatusEmoji(status as TaskStatus);
      output += `- ${emoji} **${this.capitalizeFirst(status)}:** ${count} (${percentage}%)\\n`;
    });
    
    // Milestone Statistics
    output += '\\n## 🎯 Milestone Progress\\n\\n';
    output += `**Total Milestones:** ${milestoneStats.totalMilestones}\\n`;
    output += `**Completed Milestones:** ${milestoneStats.completedMilestones}\\n`;
    output += `**Milestone Completion:** ${milestoneStats.milestoneCompletionPercentage}%\\n\\n`;
    
    output += '### Milestone Details:\\n';
    milestoneStats.milestoneDetails.forEach(milestone => {
      const status = milestone.isComplete ? '✅' : '🔄';
      output += `${status} **${milestone.project.name}** - ${milestone.completionPercentage}% (${milestone.completedTasks}/${milestone.totalTasks})\\n`;
    });
    
    output += `\\n---\\n*Last updated: ${analytics.lastUpdated.toLocaleString()}*\\n`;
    output += `*Source: ${path.basename(analytics.filePath)}*`;
    
    return output;
  }

  private getStatusEmoji(status: TaskStatus): string {
    const emojis: Record<TaskStatus, string> = {
      'completed': '✅',
      'done': '✅',
      'in-progress': '🔄',
      'pending': '⏳',
      'blocked': '🚫',
      'cancelled': '❌'
    };
    return emojis[status] || '❓';
  }

  private capitalizeFirst(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1).replace('-', ' ');
  }
}
