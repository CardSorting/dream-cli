export interface ProjectInfo {
    isValid: boolean;
    error?: string;
    packageName?: string;
    port?: number;
    hasNextConfig?: boolean;
}
export declare function validateNextJsProject(projectPath: string): Promise<ProjectInfo>;
//# sourceMappingURL=validate.d.ts.map