import * as vscode from 'vscode';
import { AnalyticsResult, MilestoneDetail } from './types';

export class TaskAnalyticsTreeProvider implements vscode.TreeDataProvider<AnalyticsTreeItem> {
  private _onDidChangeTreeData: vscode.EventEmitter<AnalyticsTreeItem | undefined | null | void> = new vscode.EventEmitter<AnalyticsTreeItem | undefined | null | void>();
  readonly onDidChangeTreeData: vscode.Event<AnalyticsTreeItem | undefined | null | void> = this._onDidChangeTreeData.event;

  private analytics: AnalyticsResult | null = null;

  constructor() {}

  refresh(analytics: AnalyticsResult | null): void {
    this.analytics = analytics;
    this._onDidChangeTreeData.fire();
  }

  getTreeItem(element: AnalyticsTreeItem): vscode.TreeItem {
    return element;
  }

  getChildren(element?: AnalyticsTreeItem): Thenable<AnalyticsTreeItem[]> {
    if (!this.analytics) {
      return Promise.resolve([new AnalyticsTreeItem('No tasks.json analyzed yet', '', vscode.TreeItemCollapsibleState.None)]);
    }

    if (!element) {
      // Root level items
      return Promise.resolve([
        new AnalyticsTreeItem(
          'Task Overview',
          `${this.analytics.taskStats.completionPercentage}% Complete`,
          vscode.TreeItemCollapsibleState.Expanded,
          'task-overview'
        ),
        new AnalyticsTreeItem(
          'Milestone Progress',
          `${this.analytics.milestoneStats.completedMilestones}/${this.analytics.milestoneStats.totalMilestones} Complete`,
          vscode.TreeItemCollapsibleState.Expanded,
          'milestone-overview'
        )
      ]);
    }

    // Child items
    if (element.contextValue === 'task-overview') {
      return Promise.resolve(this.getTaskOverviewChildren());
    } else if (element.contextValue === 'milestone-overview') {
      return Promise.resolve(this.getMilestoneChildren());
    }

    return Promise.resolve([]);
  }

  private getTaskOverviewChildren(): AnalyticsTreeItem[] {
    if (!this.analytics) { return []; }

    const items: AnalyticsTreeItem[] = [];
    const { taskStats } = this.analytics;

    items.push(new AnalyticsTreeItem(
      `Total Tasks: ${taskStats.totalTasks}`,
      '',
      vscode.TreeItemCollapsibleState.None,
      'task-stat'
    ));

    Object.entries(taskStats.tasksByStatus).forEach(([status, count]) => {
      if (count > 0) {
        const percentage = taskStats.statusPercentages[status as keyof typeof taskStats.statusPercentages];
        const emoji = this.getStatusEmoji(status);
        items.push(new AnalyticsTreeItem(
          `${emoji} ${this.capitalizeFirst(status)}: ${count}`,
          `${percentage}%`,
          vscode.TreeItemCollapsibleState.None,
          'task-status'
        ));
      }
    });

    return items;
  }

  private getMilestoneChildren(): AnalyticsTreeItem[] {
    if (!this.analytics) { return []; }

    const items: AnalyticsTreeItem[] = [];
    const { milestoneStats } = this.analytics;

    items.push(new AnalyticsTreeItem(
      `Total Milestones: ${milestoneStats.totalMilestones}`,
      `${milestoneStats.milestoneCompletionPercentage}% Complete`,
      vscode.TreeItemCollapsibleState.None,
      'milestone-stat'
    ));

    milestoneStats.milestoneDetails.forEach(milestone => {
      const icon = milestone.isComplete ? '✅' : '🔄';
      const item = new AnalyticsTreeItem(
        `${icon} ${milestone.project.name}`,
        `${milestone.completionPercentage}% (${milestone.completedTasks}/${milestone.totalTasks})`,
        vscode.TreeItemCollapsibleState.None,
        'milestone-detail'
      );
      
      // Add tooltip with project description
      if (milestone.project.description) {
        item.tooltip = milestone.project.description;
      }
      
      items.push(item);
    });

    return items;
  }

  private getStatusEmoji(status: string): string {
    const emojis: Record<string, string> = {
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

export class AnalyticsTreeItem extends vscode.TreeItem {
  constructor(
    public readonly label: string,
    public readonly description: string,
    public readonly collapsibleState: vscode.TreeItemCollapsibleState,
    public readonly contextValue?: string
  ) {
    super(label, collapsibleState);
    this.description = description;
    this.contextValue = contextValue;
    
    // Set icons based on context
    if (contextValue === 'task-overview') {
      this.iconPath = new vscode.ThemeIcon('checklist');
    } else if (contextValue === 'milestone-overview') {
      this.iconPath = new vscode.ThemeIcon('milestone');
    } else if (contextValue === 'task-stat' || contextValue === 'task-status') {
      this.iconPath = new vscode.ThemeIcon('circle-outline');
    } else if (contextValue === 'milestone-detail') {
      this.iconPath = new vscode.ThemeIcon('project');
    }
  }
}
