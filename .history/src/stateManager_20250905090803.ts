import * as vscode from 'vscode';
import { AnalyticsResult } from './types';

export interface ExtensionState {
  lastAnalyzedFiles: string[];
  lastAnalyticsResults: { [filePath: string]: AnalyticsResult };
  userPreferences: {
    preferredView: 'tree' | 'dashboard';
    lastSelectedFile?: string;
    dashboardState?: any;
  };
}

export class StateManager {
  private static instance: StateManager;
  private context: vscode.ExtensionContext;
  private stateChangeListeners: ((state: ExtensionState) => void)[] = [];

  private constructor(context: vscode.ExtensionContext) {
    this.context = context;
  }

  public static getInstance(context?: vscode.ExtensionContext): StateManager {
    if (!StateManager.instance && context) {
      StateManager.instance = new StateManager(context);
    }
    return StateManager.instance;
  }

  public getGlobalState(): ExtensionState {
    return this.context.globalState.get<ExtensionState>('taskAnalyticsState', {
      lastAnalyzedFiles: [],
      lastAnalyticsResults: {},
      userPreferences: {
        preferredView: 'tree'
      }
    });
  }

  public getWorkspaceState(): ExtensionState {
    return this.context.workspaceState.get<ExtensionState>('taskAnalyticsState', {
      lastAnalyzedFiles: [],
      lastAnalyticsResults: {},
      userPreferences: {
        preferredView: 'tree'
      }
    });
  }

  public async updateGlobalState(state: Partial<ExtensionState>): Promise<void> {
    const currentState = this.getGlobalState();
    const newState = { ...currentState, ...state };
    await this.context.globalState.update('taskAnalyticsState', newState);
    this.notifyStateChange(newState);
  }

  public async updateWorkspaceState(state: Partial<ExtensionState>): Promise<void> {
    const currentState = this.getWorkspaceState();
    const newState = { ...currentState, ...state };
    await this.context.workspaceState.update('taskAnalyticsState', newState);
    this.notifyStateChange(newState);
  }

  public async saveAnalyticsResult(filePath: string, result: AnalyticsResult): Promise<void> {
    const workspaceState = this.getWorkspaceState();
    workspaceState.lastAnalyticsResults[filePath] = result;
    
    if (!workspaceState.lastAnalyzedFiles.includes(filePath)) {
      workspaceState.lastAnalyzedFiles.push(filePath);
    }

    await this.updateWorkspaceState(workspaceState);
  }

  public getLastAnalyticsResult(filePath: string): AnalyticsResult | undefined {
    const state = this.getWorkspaceState();
    return state.lastAnalyticsResults[filePath];
  }

  public getLastAnalyzedFiles(): string[] {
    return this.getWorkspaceState().lastAnalyzedFiles;
  }

  public async setUserPreference<K extends keyof ExtensionState['userPreferences']>(
    key: K, 
    value: ExtensionState['userPreferences'][K]
  ): Promise<void> {
    const globalState = this.getGlobalState();
    globalState.userPreferences[key] = value;
    await this.updateGlobalState(globalState);
  }

  public getUserPreference<K extends keyof ExtensionState['userPreferences']>(
    key: K
  ): ExtensionState['userPreferences'][K] {
    return this.getGlobalState().userPreferences[key];
  }

  public onStateChanged(listener: (state: ExtensionState) => void): vscode.Disposable {
    this.stateChangeListeners.push(listener);
    
    return new vscode.Disposable(() => {
      const index = this.stateChangeListeners.indexOf(listener);
      if (index > -1) {
        this.stateChangeListeners.splice(index, 1);
      }
    });
  }

  private notifyStateChange(state: ExtensionState): void {
    this.stateChangeListeners.forEach(listener => listener(state));
  }

  public async clearWorkspaceState(): Promise<void> {
    await this.context.workspaceState.update('taskAnalyticsState', undefined);
  }

  public async clearGlobalState(): Promise<void> {
    await this.context.globalState.update('taskAnalyticsState', undefined);
  }

  // Migration helpers for future versions
  public getStateVersion(): number {
    return this.context.globalState.get<number>('taskAnalyticsStateVersion', 1);
  }

  public async setStateVersion(version: number): Promise<void> {
    await this.context.globalState.update('taskAnalyticsStateVersion', version);
  }
}
