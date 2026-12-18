export interface ProjectCatalogEntry {
    id: string;
    order?: number;
    image: string;
    github?: string;
    live?: string;
}

export interface Project extends ProjectCatalogEntry {
    title: string;
    summary: string;
    details: string;
}
