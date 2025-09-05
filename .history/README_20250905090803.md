# Task Analytics Extension

A Visual Studio Code extension that analyzes `tasks.json` files to provide comprehensive project and milestone statistics with **persistent settings** and **configurable behavior**.

## ✨ Key Features

### 📊 Task Statistics

- **Total task count** with completion percentages
- **Status breakdown** showing pending, in-progress, completed, blocked, and cancelled tasks
- **Visual progress indicators** in the status bar and dashboard
- **Configurable completion criteria** - define which statuses count as "completed"

### 🎯 Milestone Progress

- **Project-based milestones** - each project in tasks.json is treated as a milestone
- **Completion tracking** - milestones are considered complete when all tasks are done
- **Detailed milestone view** showing individual project progress

### ⚙️ Persistent Configuration

- **Settings persist** across VS Code restarts - **no more re-setup!**
- **Visual settings panel** - configure without editing JSON
- **Workspace-specific** analytics data saved automatically
- **Auto-analyze control** - choose when the extension runs
- **Custom file patterns** - specify which tasks.json files to analyze

### 🚀 User Interface

- **Status Bar Integration** - quick overview visible at all times (configurable)
- **Tree View** - hierarchical display of statistics in the sidebar
- **Interactive Dashboard** - detailed webview with visual charts and metrics
- **Settings Panel** - easy-to-use configuration interface
- **Context Menu** - right-click on tasks.json files for instant analysis

## 🛠️ Configuration Options

Access settings through:

- **Settings Panel**: Click the gear icon in the Task Analytics sidebar
- **VS Code Settings**: Search for "Task Analytics" in VS Code settings
- **Command Palette**: `Task Analytics: Open Settings`

### Available Settings:

#### 🔄 Automation

- **Auto-analyze on workspace open** - Automatically analyze when opening projects
- **Auto-refresh on file changes** - Update statistics when tasks.json files change
- **Refresh interval** - Periodic refresh every N seconds (optional)

#### 🎨 Display

- **Show status bar** - Toggle status bar visibility
- **Dashboard theme** - Auto, light, or dark theme
- **Show charts** - Toggle visual elements in dashboard

#### 📁 File Discovery

- **Default tasks file** - Specify preferred tasks.json file (e.g., "project-tasks.json")
- **Include patterns** - Glob patterns for file discovery (default: `**/tasks.json`)
- **Exclude patterns** - Patterns to exclude (default: `**/node_modules/**`, `**/.*/**`)

#### ✅ Task Status

- **Completed statuses** - Define which statuses count as completed (default: `["completed", "done"]`)

## 🚀 Quick Start

### Automatic Setup (Recommended)

1. Open a workspace containing a `tasks.json` file
2. The extension will automatically detect and analyze the file
3. View statistics in the **Task Analytics** sidebar panel
4. Customize settings using the **Settings** tab in the sidebar

### Manual Setup

1. Use Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`)
2. Run `Task Analytics: Analyze Tasks.json Statistics`
3. Select your tasks.json file if multiple exist
4. Configure settings as needed

## 📋 Commands

All commands are available through the Command Palette:

- `Task Analytics: Analyze Tasks.json Statistics` - Analyze a specific tasks.json file
- `Task Analytics: Show Task Dashboard` - Open the interactive dashboard
- `Task Analytics: Refresh Task Statistics` - Update statistics with latest data
- `Task Analytics: Open Settings` - Open the settings configuration panel
- `Task Analytics: Reset Saved Data` - Clear all saved analytics data

## 💾 Data Persistence

The extension now saves:

- **Analytics results** - Persist across VS Code restarts
- **User preferences** - Settings sync across all workspaces
- **Workspace state** - Project-specific configuration and data
- **Last analyzed files** - Automatically reload previous analysis

No more lost data when restarting VS Code! ✅

## 📊 Example Configuration

```json
{
  "taskAnalytics.autoAnalyze": true,
  "taskAnalytics.autoRefresh": true,
  "taskAnalytics.showStatusBar": true,
  "taskAnalytics.defaultTasksFile": "project-tasks.json",
  "taskAnalytics.refreshInterval": 30,
  "taskAnalytics.completedStatuses": ["done", "finished", "completed"],
  "taskAnalytics.includePatterns": ["**/tasks.json", "**/project-tasks.json"],
  "taskAnalytics.excludePatterns": ["**/node_modules/**", "**/.*/**"],
  "taskAnalytics.dashboard.theme": "auto",
  "taskAnalytics.dashboard.showCharts": true
}
```

## 🔧 Requirements

- **VS Code Version**: 1.102.0 or higher
- **Tasks.json Format**: See supported format below
- No additional dependencies required

## 📁 Supported Tasks.json Format

The extension expects a JSON structure with:

```json
{
  "projects": [
    {
      "id": "string",
      "name": "string",
      "description": "string",
      "createdAt": "ISO date",
      "updatedAt": "ISO date"
    }
  ],
  "tasks": [
    {
      "id": "string",
      "name": "string",
      "details": "string",
      "projectId": "string",
      "parentId": "string (optional)",
      "completed": boolean,
      "status": "pending|in-progress|completed|done|blocked|cancelled",
      "createdAt": "ISO date",
      "updatedAt": "ISO date",
      "priority": number,
      "complexity": number,
      "tags": ["string"],
      "level": number,
      "dependsOn": ["string"]
    }
  ]
}
```

### Status Values

The extension recognizes these task statuses:

- `pending` - Task not started
- `in-progress` - Task currently being worked on
- `completed` - Task finished ✅
- `done` - Task finished ✅
- `blocked` - Task cannot proceed
- `cancelled` - Task abandoned

> **Note**: Both `completed` and `done` are treated as finished by default. You can customize this in settings.

## 🎯 Use Cases

- **Project Management** - Track completion across multiple projects
- **Sprint Planning** - Monitor task progress during development cycles
- **Team Coordination** - Share visual progress with team members
- **Progress Reporting** - Generate statistics for stakeholders
- **Workflow Optimization** - Identify bottlenecks and patterns

## 🔄 Migration from Previous Versions

If you're upgrading from an earlier version:

1. Your existing workflow will continue unchanged
2. New settings will use sensible defaults
3. Open the Settings panel to customize behavior
4. Previous analytics will be automatically migrated

## 🐛 Troubleshooting

### Extension not detecting tasks.json files?

1. Check your file patterns in settings
2. Ensure files aren't excluded by exclude patterns
3. Verify tasks.json format matches the expected structure

### Settings not persisting?

1. Make sure you're using VS Code 1.102.0 or higher
2. Check that workspace has write permissions
3. Try "Reset Saved Data" command and reconfigure

### Analytics not updating?

1. Check auto-refresh settings
2. Manually refresh using the command palette
3. Verify tasks.json file is valid JSON

## 📝 Release Notes

### Version 0.0.1 - Initial Release

- ✅ Persistent settings and state management
- ✅ Comprehensive configuration options
- ✅ Visual settings interface
- ✅ Auto-analysis and refresh capabilities
- ✅ Flexible file discovery patterns
- ✅ Dashboard themes and customization

## 🤝 Contributing

Issues and feature requests are welcome! Please check the [GitHub repository](https://github.com/your-username/agentic-tools-statistics) for:

- Bug reports
- Feature suggestions
- Development guidelines
- Pull request process

## 📄 License

This extension is released under the [MIT License](LICENSE).

---

**Enjoy using Task Analytics! 🎉**

For support or questions, please visit our [GitHub Issues](https://github.com/your-username/agentic-tools-statistics/issues) page.
"tasks": [
{
"id": "string",
"name": "string",
"projectId": "string",
"completed": boolean,
"status": "pending|in-progress|completed|done|blocked|cancelled",
"parentId": "string (optional)",
"level": number,
"priority": number,
"complexity": number
}
]
}

````

## What Gets Calculated

### Task Metrics
- **Total Tasks**: Count of all tasks across all projects
- **Completion Percentage**: Percentage of completed tasks
- **Status Distribution**: Breakdown by task status with percentages

### Milestone Metrics
- **Total Milestones**: Number of projects (each project = 1 milestone)
- **Completed Milestones**: Projects where ALL tasks are completed
- **Milestone Completion**: Percentage of fully completed projects
- **Individual Progress**: Per-project task completion percentages

## Installation

1. Open this extension in VS Code
2. Press `F5` to launch Extension Development Host
3. Open a workspace with tasks.json files
4. The extension will activate automatically

## Development

### Building
```bash
npm run compile
````

### Testing

```bash
npm test
```

### Watching for changes

```bash
npm run watch
```

## Requirements

- VS Code ^1.102.0
- Node.js and npm

## Extension Settings

This extension contributes the following settings:

- The extension automatically activates when tasks.json files are detected
- No additional configuration required

## Known Issues

- Currently supports one specific tasks.json format
- Large files (>1000 tasks) may take longer to analyze

## Release Notes

### 0.0.1

Initial release of Task Analytics:

- Task statistics calculation and display
- Milestone progress tracking
- Interactive dashboard with visual metrics
- Status bar integration
- Automatic workspace detection
