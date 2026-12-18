import { readFileSync, readdirSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import ts from 'typescript';

const host = {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic(diagnostic) {
        console.error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
        process.exitCode = 1;
    },
};
const config = ts.getParsedCommandLineOfConfigFile('tsconfig.json', {}, host);
if (!config || config.errors.length) process.exit(1);

const program = ts.createProgram(config.fileNames, config.options);
const outputs = new Map();
const emit = program.emit(undefined, (file, contents) => outputs.set(resolve(file), contents));
const diagnostics = [...ts.getPreEmitDiagnostics(program), ...emit.diagnostics];
for (const diagnostic of diagnostics) {
    console.error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
}
if (diagnostics.length || emit.emitSkipped) process.exit(1);

const outputDirectory = resolve(config.options.outDir);
const files = readdirSync(outputDirectory, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile() && entry.name.endsWith('.js'))
    .map(entry => resolve(entry.parentPath, entry.name));
const normalize = text => text.replaceAll('\r\n', '\n');
const existing = new Set(files);
const mismatches = [];
for (const [file, expected] of outputs) {
    if (!existing.has(file) || normalize(readFileSync(file, 'utf8')) !== normalize(expected)) {
        mismatches.push(relative('.', file));
    }
}
for (const file of files) {
    if (!outputs.has(file)) mismatches.push(relative('.', file));
}
if (mismatches.length) {
    console.error('Generated files differ. Run npm run build and remove obsolete outputs.');
    mismatches.forEach(file => console.error(file));
    process.exitCode = 1;
} else {
    console.log(`${outputs.size} generated files match TypeScript.`);
}
