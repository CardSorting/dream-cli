export interface BundleOptions {
    path: string;
    name?: string;
    version?: string;
    backendPort?: string;
    frontendPort?: string;
    git?: boolean;
}
export declare function bundleCommand(options: BundleOptions): Promise<void>;
//# sourceMappingURL=bundle.d.ts.map