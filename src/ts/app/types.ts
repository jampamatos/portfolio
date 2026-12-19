export interface ProjectCatalogEntry {
    id: string;
    order?: number;
    image: string;
    imageWidth?: number;
    imageHeight?: number;
    github?: string;
    live?: string;
    category?: string;
    status?: string;
    technologies?: string[];
}

export interface Project extends ProjectCatalogEntry {
    title: string;
    summary: string;
    details: string;
}
