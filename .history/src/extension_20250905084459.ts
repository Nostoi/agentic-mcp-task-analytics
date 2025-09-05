// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from 'vscode';
import * as path from 'path';
import { TaskAnalyticsService } from './taskAnalyticsService';
import { TaskAnalyticsTreeProvider } from './taskAnalyticsTreeProvider';
import { TaskDashboardProvider } from './taskDashboardProvider';
import { ConfigurationManager } from './configurationManager';
import { StateManager } from './stateManager';

let statusBarItem: vscode.StatusBarItem;
let treeDataProvider: TaskAnalyticsTreeProvider;
let dashboardProvider: TaskDashboardProvider;
let analyticsService: TaskAnalyticsService;
let configManager: ConfigurationManager;
let stateManager: StateManager;
let fileWatcher: vscode.FileSystemWatcher | undefined;

// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed
export function activate(context: vscode.ExtensionContext) {
	console.log('Task Analytics extension is now active!');

	// Initialize services
	analyticsService = TaskAnalyticsService.getInstance();
	treeDataProvider = new TaskAnalyticsTreeProvider();
	dashboardProvider = new TaskDashboardProvider(context.extensionUri);

	// Create status bar item
	statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
	statusBarItem.text = "$(graph) Task Analytics";
	statusBarItem.command = 'agentic-tools-statistics.showTaskDashboard';
	statusBarItem.tooltip = 'Click to show Task Analytics Dashboard';
	context.subscriptions.push(statusBarItem);

	// Register tree data provider
	const treeView = vscode.window.createTreeView('taskAnalyticsExplorer', {
		treeDataProvider: treeDataProvider,
		showCollapseAll: true
	});
	context.subscriptions.push(treeView);

	// Register webview provider
	context.subscriptions.push(
		vscode.window.registerWebviewViewProvider(TaskDashboardProvider.viewType, dashboardProvider)
	);

	// Register commands
	const analyzeCommand = vscode.commands.registerCommand('agentic-tools-statistics.analyzeTasksJson', async (uri?: vscode.Uri) => {
		await analyzeTasksJson(uri);
	});

	const showDashboardCommand = vscode.commands.registerCommand('agentic-tools-statistics.showTaskDashboard', async () => {
		await showTaskDashboard();
	});

	const refreshCommand = vscode.commands.registerCommand('agentic-tools-statistics.refreshStats', async () => {
		await refreshStatistics();
	});

	context.subscriptions.push(analyzeCommand, showDashboardCommand, refreshCommand);

	// Auto-analyze if tasks.json files are found
	checkForTasksJsonFiles();

	// Watch for tasks.json file changes
	const watcher = vscode.workspace.createFileSystemWatcher('**/tasks.json');
	watcher.onDidChange(async (uri) => {
		await analyzeTasksJson(uri);
	});
	watcher.onDidCreate(async (uri) => {
		await analyzeTasksJson(uri);
	});
	context.subscriptions.push(watcher);
}

async function analyzeTasksJson(uri?: vscode.Uri): Promise<void> {
	try {
		let targetUri = uri;
		
		if (!targetUri) {
			// Find tasks.json files in workspace
			const tasksFiles = await analyticsService.findTasksJsonFiles();
			
			if (tasksFiles.length === 0) {
				vscode.window.showWarningMessage('No tasks.json files found in workspace');
				return;
			}

			if (tasksFiles.length === 1) {
				targetUri = tasksFiles[0];
			} else {
				// Let user choose which file to analyze
				const items = tasksFiles.map(file => ({
					label: path.basename(path.dirname(file.fsPath)) + '/' + path.basename(file.fsPath),
					description: file.fsPath,
					uri: file
				}));

				const selected = await vscode.window.showQuickPick(items, {
					placeHolder: 'Select tasks.json file to analyze'
				});

				if (!selected) {
					return;
				}

				targetUri = selected.uri;
			}
		}

		// Show progress
		await vscode.window.withProgress({
			location: vscode.ProgressLocation.Notification,
			title: "Analyzing tasks.json...",
			cancellable: false
		}, async (progress) => {
			progress.report({ increment: 0 });

			const analytics = await analyticsService.analyzeTasksFile(targetUri!);
			
			progress.report({ increment: 50 });

			// Update UI components
			treeDataProvider.refresh(analytics);
			dashboardProvider.updateAnalytics(analytics);
			updateStatusBar(analytics);

			progress.report({ increment: 100 });

			vscode.window.showInformationMessage(
				`Analysis complete! Found ${analytics.taskStats.totalTasks} tasks across ${analytics.milestoneStats.totalMilestones} milestones. Overall completion: ${analytics.taskStats.completionPercentage}%`
			);
		});

	} catch (error) {
		console.error('Error analyzing tasks.json:', error);
		vscode.window.showErrorMessage(`Failed to analyze tasks.json: ${error instanceof Error ? error.message : 'Unknown error'}`);
	}
}

async function showTaskDashboard(): Promise<void> {
	const analytics = analyticsService.getCurrentAnalytics();
	
	if (!analytics) {
		const choice = await vscode.window.showInformationMessage(
			'No analytics data available. Would you like to analyze a tasks.json file first?',
			'Yes', 'No'
		);
		
		if (choice === 'Yes') {
			await analyzeTasksJson();
		}
		return;
	}

	// Create and show webview panel
	const panel = vscode.window.createWebviewPanel(
		'taskAnalyticsDashboard',
		'Task Analytics Dashboard',
		vscode.ViewColumn.One,
		{
			enableScripts: true,
			retainContextWhenHidden: true
		}
	);

	// Set the HTML content
	panel.webview.html = getWebviewContent(analytics);

	// Handle messages from webview
	panel.webview.onDidReceiveMessage(
		message => {
			switch (message.command) {
				case 'refresh':
					refreshStatistics();
					return;
			}
		},
		undefined
	);
}

async function refreshStatistics(): Promise<void> {
	const analytics = analyticsService.getCurrentAnalytics();
	if (analytics) {
		await analyzeTasksJson(vscode.Uri.file(analytics.filePath));
	} else {
		await analyzeTasksJson();
	}
}

async function checkForTasksJsonFiles(): Promise<void> {
	const tasksFiles = await analyticsService.findTasksJsonFiles();
	
	if (tasksFiles.length > 0) {
		statusBarItem.show();
		
		// Set context for when clause
		vscode.commands.executeCommand('setContext', 'workspaceHasTasksJson', true);
		
		// Auto-analyze the first file found
		if (tasksFiles.length === 1) {
			setTimeout(() => analyzeTasksJson(tasksFiles[0]), 1000);
		}
	} else {
		vscode.commands.executeCommand('setContext', 'workspaceHasTasksJson', false);
	}
}

function updateStatusBar(analytics: any): void {
	if (analytics) {
		statusBarItem.text = `$(graph) Tasks: ${analytics.taskStats.completionPercentage}% | Milestones: ${analytics.milestoneStats.completedMilestones}/${analytics.milestoneStats.totalMilestones}`;
		statusBarItem.show();
	}
}

function getWebviewContent(analytics: any): string {
	const formatted = analyticsService.formatAnalyticsForDisplay(analytics);
	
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
            padding: 20px;
            line-height: 1.6;
        }
        h1, h2, h3 { color: var(--vscode-textLink-foreground); }
        .refresh-btn {
            background-color: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border: none;
            padding: 8px 16px;
            border-radius: 3px;
            cursor: pointer;
            margin: 10px 0;
        }
        .refresh-btn:hover {
            background-color: var(--vscode-button-hoverBackground);
        }
    </style>
</head>
<body>
    <button class="refresh-btn" onclick="refresh()">🔄 Refresh Statistics</button>
    <div id="content">${formatted.replace(/\\n/g, '<br>')}</div>
    
    <script>
        const vscode = acquireVsCodeApi();
        function refresh() {
            vscode.postMessage({ command: 'refresh' });
        }
    </script>
</body>
</html>`;
}

// This method is called when your extension is deactivated
export function deactivate() {
	if (statusBarItem) {
		statusBarItem.dispose();
	}
}
