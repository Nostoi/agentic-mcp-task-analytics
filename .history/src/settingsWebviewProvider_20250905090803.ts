import * as vscode from 'vscode';
import { ConfigurationManager } from './configurationManager';

export class SettingsWebviewProvider implements vscode.WebviewViewProvider {
    public static readonly viewType = 'taskAnalyticsSettings';
    
    private configManager: ConfigurationManager;
    private _view?: vscode.WebviewView;

    constructor(private readonly _extensionUri: vscode.Uri) {
        this.configManager = ConfigurationManager.getInstance();
    }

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
        webviewView.webview.onDidReceiveMessage(async data => {
            switch (data.type) {
                case 'updateSetting':
                    await this.configManager.updateConfig(data.key, data.value);
                    break;
                case 'resetDefaults':
                    await this.resetToDefaults();
                    break;
                case 'refresh':
                    webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);
                    break;
            }
        });

        // Listen for configuration changes
        this.configManager.onConfigurationChanged(() => {
            if (this._view) {
                this._view.webview.html = this._getHtmlForWebview(this._view.webview);
            }
        });
    }

    private async resetToDefaults() {
        const settings = [
            'autoAnalyze', 'autoRefresh', 'showStatusBar', 'defaultTasksFile',
            'excludePatterns', 'includePatterns', 'refreshInterval', 
            'completedStatuses', 'dashboard.theme', 'dashboard.showCharts'
        ];

        for (const setting of settings) {
            await this.configManager.updateConfig(setting, undefined);
        }

        vscode.window.showInformationMessage('Settings reset to defaults');
    }

    private _getHtmlForWebview(webview: vscode.Webview) {
        const config = this.configManager.getConfig();

        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Task Analytics Settings</title>
    <style>
        body {
            font-family: var(--vscode-font-family);
            font-size: var(--vscode-font-size);
            color: var(--vscode-foreground);
            background-color: var(--vscode-editor-background);
            padding: 16px;
            line-height: 1.6;
        }
        
        .setting-group {
            margin-bottom: 24px;
            padding: 16px;
            border: 1px solid var(--vscode-widget-border);
            border-radius: 4px;
        }
        
        .setting-group h3 {
            margin: 0 0 12px 0;
            color: var(--vscode-textLink-foreground);
            font-size: 14px;
            font-weight: 600;
        }
        
        .setting-item {
            margin-bottom: 16px;
        }
        
        .setting-item label {
            display: block;
            margin-bottom: 4px;
            font-weight: 500;
        }
        
        .setting-item input, .setting-item select, .setting-item textarea {
            width: 100%;
            padding: 6px 8px;
            border: 1px solid var(--vscode-input-border);
            background-color: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            border-radius: 2px;
            box-sizing: border-box;
        }
        
        .setting-item input[type="checkbox"] {
            width: auto;
            margin-right: 8px;
        }
        
        .setting-item .description {
            font-size: 12px;
            color: var(--vscode-descriptionForeground);
            margin-top: 4px;
        }
        
        .button-group {
            margin-top: 24px;
            display: flex;
            gap: 8px;
        }
        
        button {
            background-color: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border: none;
            padding: 8px 16px;
            border-radius: 2px;
            cursor: pointer;
            font-size: 13px;
        }
        
        button:hover {
            background-color: var(--vscode-button-hoverBackground);
        }
        
        button.secondary {
            background-color: var(--vscode-button-secondaryBackground);
            color: var(--vscode-button-secondaryForeground);
        }
        
        button.secondary:hover {
            background-color: var(--vscode-button-secondaryHoverBackground);
        }
        
        .array-input {
            display: flex;
            flex-direction: column;
            gap: 4px;
        }
        
        .array-item {
            display: flex;
            gap: 4px;
            align-items: center;
        }
        
        .array-item input {
            flex: 1;
        }
        
        .remove-btn {
            background-color: var(--vscode-errorForeground);
            color: white;
            border: none;
            border-radius: 2px;
            width: 24px;
            height: 24px;
            cursor: pointer;
            font-size: 12px;
        }
        
        .add-btn {
            margin-top: 4px;
            padding: 4px 8px;
            font-size: 12px;
        }
    </style>
</head>
<body>
    <div class="setting-group">
        <h3>🔄 Automation</h3>
        
        <div class="setting-item">
            <label>
                <input type="checkbox" id="autoAnalyze" ${config.autoAnalyze ? 'checked' : ''}>
                Auto-analyze on workspace open
            </label>
            <div class="description">Automatically analyze tasks.json files when workspace is opened</div>
        </div>
        
        <div class="setting-item">
            <label>
                <input type="checkbox" id="autoRefresh" ${config.autoRefresh ? 'checked' : ''}>
                Auto-refresh on file changes
            </label>
            <div class="description">Automatically refresh statistics when tasks.json files change</div>
        </div>
        
        <div class="setting-item">
            <label for="refreshInterval">Refresh Interval (seconds)</label>
            <input type="number" id="refreshInterval" value="${config.refreshInterval}" min="0">
            <div class="description">Automatic refresh interval (0 = disabled, only refresh on file changes)</div>
        </div>
    </div>

    <div class="setting-group">
        <h3>🎨 Display</h3>
        
        <div class="setting-item">
            <label>
                <input type="checkbox" id="showStatusBar" ${config.showStatusBar ? 'checked' : ''}>
                Show status bar
            </label>
            <div class="description">Show task analytics information in the status bar</div>
        </div>
        
        <div class="setting-item">
            <label for="dashboardTheme">Dashboard Theme</label>
            <select id="dashboardTheme">
                <option value="auto" ${config.dashboardTheme === 'auto' ? 'selected' : ''}>Auto</option>
                <option value="light" ${config.dashboardTheme === 'light' ? 'selected' : ''}>Light</option>
                <option value="dark" ${config.dashboardTheme === 'dark' ? 'selected' : ''}>Dark</option>
            </select>
            <div class="description">Dashboard theme preference</div>
        </div>
        
        <div class="setting-item">
            <label>
                <input type="checkbox" id="dashboardShowCharts" ${config.dashboardShowCharts ? 'checked' : ''}>
                Show charts in dashboard
            </label>
            <div class="description">Show charts and visual elements in the dashboard</div>
        </div>
    </div>

    <div class="setting-group">
        <h3>📁 File Discovery</h3>
        
        <div class="setting-item">
            <label for="defaultTasksFile">Default Tasks File</label>
            <input type="text" id="defaultTasksFile" value="${config.defaultTasksFile}" placeholder="e.g., tasks.json">
            <div class="description">Default tasks.json file to analyze (relative to workspace root)</div>
        </div>
        
        <div class="setting-item">
            <label>Include Patterns</label>
            <div class="array-input" id="includePatterns">
                ${config.includePatterns.map((pattern, index) => `
                <div class="array-item">
                    <input type="text" value="${pattern}" data-index="${index}">
                    <button class="remove-btn" onclick="removeArrayItem('includePatterns', ${index})">×</button>
                </div>
                `).join('')}
            </div>
            <button class="add-btn" onclick="addArrayItem('includePatterns')">+ Add Pattern</button>
            <div class="description">Glob patterns to include when searching for tasks.json files</div>
        </div>
        
        <div class="setting-item">
            <label>Exclude Patterns</label>
            <div class="array-input" id="excludePatterns">
                ${config.excludePatterns.map((pattern, index) => `
                <div class="array-item">
                    <input type="text" value="${pattern}" data-index="${index}">
                    <button class="remove-btn" onclick="removeArrayItem('excludePatterns', ${index})">×</button>
                </div>
                `).join('')}
            </div>
            <button class="add-btn" onclick="addArrayItem('excludePatterns')">+ Add Pattern</button>
            <div class="description">Glob patterns to exclude when searching for tasks.json files</div>
        </div>
    </div>

    <div class="setting-group">
        <h3>✅ Task Status</h3>
        
        <div class="setting-item">
            <label>Completed Status Values</label>
            <div class="array-input" id="completedStatuses">
                ${config.completedStatuses.map((status, index) => `
                <div class="array-item">
                    <input type="text" value="${status}" data-index="${index}">
                    <button class="remove-btn" onclick="removeArrayItem('completedStatuses', ${index})">×</button>
                </div>
                `).join('')}
            </div>
            <button class="add-btn" onclick="addArrayItem('completedStatuses')">+ Add Status</button>
            <div class="description">Task statuses that should be considered as completed</div>
        </div>
    </div>

    <div class="button-group">
        <button onclick="saveSettings()">Save Settings</button>
        <button class="secondary" onclick="resetDefaults()">Reset to Defaults</button>
        <button class="secondary" onclick="openVSCodeSettings()">Open VS Code Settings</button>
    </div>

    <script>
        const vscode = acquireVsCodeApi();
        
        function saveSettings() {
            // Save all settings
            const settings = {
                autoAnalyze: document.getElementById('autoAnalyze').checked,
                autoRefresh: document.getElementById('autoRefresh').checked,
                showStatusBar: document.getElementById('showStatusBar').checked,
                refreshInterval: parseInt(document.getElementById('refreshInterval').value) || 0,
                defaultTasksFile: document.getElementById('defaultTasksFile').value,
                'dashboard.theme': document.getElementById('dashboardTheme').value,
                'dashboard.showCharts': document.getElementById('dashboardShowCharts').checked,
                includePatterns: getArrayValues('includePatterns'),
                excludePatterns: getArrayValues('excludePatterns'),
                completedStatuses: getArrayValues('completedStatuses')
            };
            
            Object.entries(settings).forEach(([key, value]) => {
                vscode.postMessage({ type: 'updateSetting', key, value });
            });
        }
        
        function getArrayValues(id) {
            const container = document.getElementById(id);
            const inputs = container.querySelectorAll('input[type="text"]');
            return Array.from(inputs).map(input => input.value).filter(v => v.trim() !== '');
        }
        
        function addArrayItem(containerId) {
            const container = document.getElementById(containerId);
            const items = container.querySelectorAll('.array-item');
            const index = items.length;
            
            const newItem = document.createElement('div');
            newItem.className = 'array-item';
            newItem.innerHTML = \`
                <input type="text" value="" data-index="\${index}">
                <button class="remove-btn" onclick="removeArrayItem('\${containerId}', \${index})">×</button>
            \`;
            
            const addButton = container.nextElementSibling;
            container.insertBefore(newItem, addButton);
        }
        
        function removeArrayItem(containerId, index) {
            const container = document.getElementById(containerId);
            const items = container.querySelectorAll('.array-item');
            if (items[index]) {
                items[index].remove();
            }
        }
        
        function resetDefaults() {
            if (confirm('Are you sure you want to reset all settings to defaults?')) {
                vscode.postMessage({ type: 'resetDefaults' });
            }
        }
        
        function openVSCodeSettings() {
            vscode.postMessage({ type: 'openVSCodeSettings' });
        }
        
        // Auto-save on change
        document.addEventListener('change', () => {
            setTimeout(saveSettings, 100);
        });
    </script>
</body>
</html>`;
    }
}
