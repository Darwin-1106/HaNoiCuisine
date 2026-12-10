// Minimal ICU message reader for catalogue tests: argument and rich-text tag names used by a message
export type MessageShape = { args: string[]; tags: string[] };

const BRANCH_TYPES = new Set(['plural', 'select', 'selectordinal']);

function skipSpaces(text: string, index: number): number {
    let i = index;
    while (i < text.length && /\s/.test(text[i])) {
        i += 1;
    }
    return i;
}

function readWord(text: string, index: number): [string, number] {
    const match = /^[^\s,{}]+/.exec(text.slice(index));
    return match ? [match[0], index + match[0].length] : ['', index];
}

function parseMessage(text: string, start: number, args: Set<string>): number {
    let i = start;
    while (i < text.length && text[i] !== '}') {
        if (text[i] !== '{') {
            i += 1;
            continue;
        }
        i = parseArgument(text, i + 1, args);
    }
    return i;
}

function parseArgument(text: string, start: number, args: Set<string>): number {
    const [name, afterName] = readWord(text, skipSpaces(text, start));
    let i = afterName;
    if (!name) {
        throw new Error(`Empty argument at ${start} in "${text}"`);
    }
    args.add(name);
    i = skipSpaces(text, i);
    if (text[i] === '}') {
        return i + 1;
    }
    if (text[i] !== ',') {
        throw new Error(`Unexpected "${text[i]}" at ${i} in "${text}"`);
    }
    const [type, afterType] = readWord(text, skipSpaces(text, i + 1));
    i = skipSpaces(text, afterType);
    if (!BRANCH_TYPES.has(type)) {
        const end = text.indexOf('}', i);
        if (end < 0) {
            throw new Error(`Unclosed argument in "${text}"`);
        }
        return end + 1;
    }
    if (text[i] !== ',') {
        throw new Error(`Missing branches in "${text}"`);
    }
    i = skipSpaces(text, i + 1);
    while (text[i] !== '}') {
        let selector: string;
        [selector, i] = readWord(text, i);
        i = skipSpaces(text, i);
        if (!selector || text[i] !== '{') {
            throw new Error(`Bad branch at ${i} in "${text}"`);
        }
        i = parseMessage(text, i + 1, args);
        if (text[i] !== '}') {
            throw new Error(`Unclosed branch in "${text}"`);
        }
        i = skipSpaces(text, i + 1);
        if (i >= text.length) {
            throw new Error(`Unclosed ${type} in "${text}"`);
        }
    }
    return i + 1;
}

export function messageShape(text: string): MessageShape {
    const args = new Set<string>();
    const end = parseMessage(text, 0, args);
    if (end !== text.length) {
        throw new Error(`Unbalanced "}" in "${text}"`);
    }
    const tags = new Set([...text.matchAll(/<\/?([A-Za-z][\w-]*)>/g)].map((match) => match[1]));
    return { args: [...args].sort(), tags: [...tags].sort() };
}
