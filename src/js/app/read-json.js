export async function readJson(path) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
        const response = await fetch(path, { signal: controller.signal });
        if (!response.ok)
            throw new Error(`Unable to load ${path} (${response.status}).`);
        return await response.json();
    }
    finally {
        clearTimeout(timeout);
    }
}
export function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
