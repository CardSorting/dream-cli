export interface ConvertOptions {
    path: string;
    name?: string;
    version?: string;
    git?: boolean;
    githubAction?: boolean;
}
export declare function convertCommand(options: ConvertOptions): Promise<void>;
//# sourceMappingURL=convert.d.ts.map