export interface ReleaseOptions {
    file?: string;
    name?: string;
    version?: string;
    platform?: string;
    directory?: string;
    notes?: string;
}
export declare function releaseCommand(options: ReleaseOptions): Promise<void>;
//# sourceMappingURL=release.d.ts.map