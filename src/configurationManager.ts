import * as vscode from 'vscode';

export interface TaskAnalyticsConfig {
  autoAnalyze: boolean;
  autoRefresh: boolean;
  showStatusBar: boolean;
  defaultTasksFile: string;
  excludePatterns: string[];
  includePatterns: string[];
  refreshInterval: number;
  completedStatuses: string[];
  dashboardTheme: 'auto' | 'light' | 'dark';
  dashboardShowCharts: boolean;
}

export class ConfigurationManager {
  private static instance: ConfigurationManager;
  private config: vscode.WorkspaceConfiguration;
  private configChangeListeners: ((config: TaskAnalyticsConfig) => void)[] = [];

  private constructor() {
    this.config = vscode.workspace.getConfiguration('taskAnalytics');
    
    // Listen for configuration changes
    vscode.workspace.onDidChangeConfiguration(e => {
      if (e.affectsConfiguration('taskAnalytics')) {
        this.config = vscode.workspace.getConfiguration('taskAnalytics');
        const newConfig = this.getConfig();
        this.configChangeListeners.forEach(listener => listener(newConfig));
      }
    });
  }

  public static getInstance(): ConfigurationManager {
    if (!ConfigurationManager.instance) {
      ConfigurationManager.instance = new ConfigurationManager();
    }
    return ConfigurationManager.instance;
  }

  public getConfig(): TaskAnalyticsConfig {
    return {
      autoAnalyze: this.config.get('autoAnalyze', true),
      autoRefresh: this.config.get('autoRefresh', true),
      showStatusBar: this.config.get('showStatusBar', true),
      defaultTasksFile: this.config.get('defaultTasksFile', ''),
      excludePatterns: this.config.get('excludePatterns', ['**/node_modules/**', '**/.*/**']),
      includePatterns: this.config.get('includePatterns', ['**/tasks.json']),
      refreshInterval: this.config.get('refreshInterval', 0),
      completedStatuses: this.config.get('completedStatuses', ['completed', 'done']),
      dashboardTheme: this.config.get('dashboard.theme', 'auto') as 'auto' | 'light' | 'dark',
      dashboardShowCharts: this.config.get('dashboard.showCharts', true)
    };
  }

  public async updateConfig(key: string, value: any, target?: vscode.ConfigurationTarget): Promise<void> {
    await this.config.update(key, value, target || vscode.ConfigurationTarget.Workspace);
  }

  public onConfigurationChanged(listener: (config: TaskAnalyticsConfig) => void): vscode.Disposable {
    this.configChangeListeners.push(listener);
    
    return new vscode.Disposable(() => {
      const index = this.configChangeListeners.indexOf(listener);
      if (index > -1) {
        this.configChangeListeners.splice(index, 1);
      }
    });
  }

  public get<T>(key: string, defaultValue: T): T {
    return this.config.get(key, defaultValue);
  }

  public has(key: string): boolean {
    return this.config.has(key);
  }

  public inspect<T>(key: string): {
    key: string;
    defaultValue?: T;
    globalValue?: T;
    workspaceValue?: T;
    workspaceFolderValue?: T;
  } | undefined {
    return this.config.inspect<T>(key);
  }
}
