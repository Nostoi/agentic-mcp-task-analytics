import * as vscode from 'vscode';
import { AnalyticsResult } from './types';

export class TaskDashboardProvider implements vscode.WebviewViewProvider {
  public static readonly viewType = 'taskAnalyticsDashboard';

  private _view?: vscode.WebviewView;
  private analytics: AnalyticsResult | null = null;

  constructor(private readonly _extensionUri: vscode.Uri) {}

  public resolveWebviewView(
    webviewView: vscode.WebviewView,
    context: vscode.WebviewViewResolveContext,
    _token: vscode.CancellationToken,
  ) {
    this._view = webviewView;

    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [this._extensionUri]
    };

    webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);

    // Handle messages from the webview
    webviewView.webview.onDidReceiveMessage(
      message => {
        switch (message.command) {
          case 'refresh':
            vscode.commands.executeCommand('agentic-tools-statistics.refreshStats');
            return;
        }
      },
      undefined,
    );
  }

  public updateAnalytics(analytics: AnalyticsResult | null) {
    this.analytics = analytics;
    if (this._view) {
      this._view.webview.postMessage({ 
        command: 'updateAnalytics', 
        analytics: analytics 
      });
    }
  }

  private _getHtmlForWebview(webview: vscode.Webview) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Task Analytics Dashboard</title>
    <style>
        body {
            font-family: var(--vscode-font-family);
            font-size: var(--vscode-font-size);
            color: var(--vscode-foreground);
            background-color: var(--vscode-editor-background);
            padding: 10px;
            margin: 0;
        }
        
        .header {
            text-align: center;
            margin-bottom: 20px;
            border-bottom: 1px solid var(--vscode-panel-border);
            padding-bottom: 10px;
        }
        
        .section {
            margin-bottom: 20px;
            padding: 15px;
            border: 1px solid var(--vscode-panel-border);
            border-radius: 5px;
            background-color: var(--vscode-editor-background);
        }
        
        .section h3 {
            margin-top: 0;
            color: var(--vscode-textLink-foreground);
        }
        
        .progress-bar {
            width: 100%;
            height: 20px;
            background-color: var(--vscode-progressBar-background);
            border-radius: 10px;
            overflow: hidden;
            margin: 5px 0;
        }
        
        .progress-fill {
            height: 100%;
            background-color: var(--vscode-progressBar-background);
            transition: width 0.3s ease;
        }
        
        .progress-fill.completed {
            background-color: #4CAF50;
        }
        
        .progress-fill.in-progress {
            background-color: #FF9800;
        }
        
        .progress-fill.pending {
            background-color: #2196F3;
        }
        
        .stat-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 10px;
            margin: 10px 0;
        }
        
        .stat-item {
            text-align: center;
            padding: 10px;
            background-color: var(--vscode-input-background);
            border-radius: 5px;
        }
        
        .stat-value {
            font-size: 1.5em;
            font-weight: bold;
            color: var(--vscode-textLink-foreground);
        }
        
        .milestone-item {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 8px 0;
            border-bottom: 1px solid var(--vscode-panel-border);
        }
        
        .milestone-item:last-child {
            border-bottom: none;
        }
        
        .milestone-name {
            flex: 1;
            font-weight: 500;
        }
        
        .milestone-progress {
            flex: 0 0 60px;
            text-align: right;
            font-size: 0.9em;
        }
        
        .status-breakdown {
            margin: 10px 0;
        }
        
        .status-item {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 5px 0;
        }
        
        .refresh-btn {
            background-color: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border: none;
            padding: 8px 16px;
            border-radius: 3px;
            cursor: pointer;
            margin: 10px 0;
            width: 100%;
        }
        
        .refresh-btn:hover {
            background-color: var(--vscode-button-hoverBackground);
        }
        
        .no-data {
            text-align: center;
            color: var(--vscode-descriptionForeground);
            padding: 40px 20px;
        }
        
        .emoji {
            margin-right: 8px;
        }
    </style>
</head>
<body>
    <div class="header">
        <h2>📊 Task Analytics Dashboard</h2>
        <button class="refresh-btn" onclick="refresh()">🔄 Refresh Statistics</button>
    </div>
    
    <div id="content">
        <div class="no-data">
            <p>No tasks.json file analyzed yet.</p>
            <p>Use "Analyze Tasks.json Statistics" command to get started.</p>
        </div>
    </div>

    <script>
        const vscode = acquireVsCodeApi();
        
        function refresh() {
            vscode.postMessage({ command: 'refresh' });
        }
        
        function updateContent(analytics) {
            const content = document.getElementById('content');
            
            if (!analytics) {
                content.innerHTML = \`
                    <div class="no-data">
                        <p>No tasks.json file analyzed yet.</p>
                        <p>Use "Analyze Tasks.json Statistics" command to get started.</p>
                    </div>
                \`;
                return;
            }
            
            const { taskStats, milestoneStats } = analytics;
            
            content.innerHTML = \`
                <div class="section">
                    <h3>📋 Task Overview</h3>
                    <div class="stat-grid">
                        <div class="stat-item">
                            <div class="stat-value">\${taskStats.totalTasks}</div>
                            <div>Total Tasks</div>
                        </div>
                        <div class="stat-item">
                            <div class="stat-value">\${taskStats.completionPercentage}%</div>
                            <div>Completed</div>
                        </div>
                    </div>
                    
                    <div class="progress-bar">
                        <div class="progress-fill completed" style="width: \${taskStats.completionPercentage}%"></div>
                    </div>
                    
                    <div class="status-breakdown">
                        \${Object.entries(taskStats.tasksByStatus).map(([status, count]) => 
                            count > 0 ? \`
                                <div class="status-item">
                                    <span>\${getStatusEmoji(status)} \${capitalizeFirst(status)}</span>
                                    <span>\${count} (\${taskStats.statusPercentages[status]}%)</span>
                                </div>
                            \` : ''
                        ).join('')}
                    </div>
                </div>
                
                <div class="section">
                    <h3>🎯 Milestone Progress</h3>
                    <div class="stat-grid">
                        <div class="stat-item">
                            <div class="stat-value">\${milestoneStats.totalMilestones}</div>
                            <div>Total Milestones</div>
                        </div>
                        <div class="stat-item">
                            <div class="stat-value">\${milestoneStats.completedMilestones}</div>
                            <div>Completed</div>
                        </div>
                    </div>
                    
                    <div class="progress-bar">
                        <div class="progress-fill completed" style="width: \${milestoneStats.milestoneCompletionPercentage}%"></div>
                    </div>
                    
                    <div style="margin-top: 15px;">
                        \${milestoneStats.milestoneDetails.map(milestone => \`
                            <div class="milestone-item">
                                <div class="milestone-name">
                                    \${milestone.isComplete ? '✅' : '🔄'} \${milestone.project.name}
                                </div>
                                <div class="milestone-progress">
                                    \${milestone.completionPercentage}%
                                </div>
                            </div>
                        \`).join('')}
                    </div>
                </div>
                
                <div style="text-align: center; margin-top: 20px; font-size: 0.8em; color: var(--vscode-descriptionForeground);">
                    Last updated: \${new Date(analytics.lastUpdated).toLocaleString()}<br>
                    Source: \${analytics.filePath.split('/').pop()}
                </div>
            \`;
        }
        
        function getStatusEmoji(status) {
            const emojis = {
                'completed': '✅',
                'done': '✅',
                'in-progress': '🔄', 
                'pending': '⏳',
                'blocked': '🚫',
                'cancelled': '❌'
            };
            return emojis[status] || '❓';
        }
        
        function capitalizeFirst(str) {
            return str.charAt(0).toUpperCase() + str.slice(1).replace('-', ' ');
        }
        
        // Listen for messages from the extension
        window.addEventListener('message', event => {
            const message = event.data;
            switch (message.command) {
                case 'updateAnalytics':
                    updateContent(message.analytics);
                    break;
            }
        });
    </script>
</body>
</html>`;
  }
}
